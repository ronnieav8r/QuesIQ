import { createHash } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { interviewRecordedTranscriptions as recordings, sessions } from "@/server/db/schema";
import { startAiRun, completeAiRun } from "@/server/ai-runs/ai-runs";
import { getOpenAiApiKey } from "@/server/openai/keys";
import { recordAudioUsage } from "./audio-accounting";
import { transcriptionUsage } from "./audio-safety";
import { recordedUploadPilot } from "./coaching-pilot";
import { m4aDurationSeconds } from "./m4a-duration";

export const MAX_RECORDED_AUDIO_BYTES = 4 * 1024 * 1024;
export const MAX_RECORDED_BODY_BYTES = MAX_RECORDED_AUDIO_BYTES + 32 * 1024;
const MODEL = "gpt-transcribe";
export const MAX_RECORDED_SECONDS = 180;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export class RecordedTranscriptionError extends Error {
  constructor(public code: string, message: string, public status: number) { super(message); }
}
export type RecordedInput = { sessionId?: string; storyLab?: boolean; requestId: string; audio: Uint8Array; userId: string; durationSeconds?: number };
export function validateRecordedFields(sessionId: unknown, requestId: unknown, audio: unknown): asserts audio is File {
  if (typeof sessionId !== "string" || !uuid.test(sessionId)) throw new RecordedTranscriptionError("invalid_payload", "A valid session ID is required.", 400);
  validateStoryRecordedFields(requestId, audio);
}
export function validateStoryRecordedFields(requestId: unknown, audio: unknown): asserts audio is File {
  if (typeof requestId !== "string" || !uuid.test(requestId)) throw new RecordedTranscriptionError("invalid_payload", "A valid request ID is required.", 400);
  if (!(audio instanceof File) || !["audio/mp4", "audio/m4a", "audio/x-m4a"].includes(audio.type.toLowerCase())) throw new RecordedTranscriptionError("invalid_audio", "An M4A recording is required.", 400);
  if (!audio.size) throw new RecordedTranscriptionError("invalid_audio", "The recording is empty.", 400);
  if (audio.size > MAX_RECORDED_AUDIO_BYTES) throw new RecordedTranscriptionError("audio_too_large", "The recording is too large.", 413);
}

type Stored = { audioHash: string; status: "processing" | "completed" | "uncertain"; transcript: string | null };
type Dependencies = {
  authorized: (input: RecordedInput) => Promise<boolean>;
  claim: (input: RecordedInput, hash: string) => Promise<boolean>;
  read: (input: RecordedInput) => Promise<Stored | undefined>;
  finish: (input: RecordedInput, status: "completed" | "uncertain", transcript?: string) => Promise<void>;
  transcribe: (input: RecordedInput) => Promise<string>;
};
const scope = (input: RecordedInput) => input.storyLab ? "story_lab" : `session:${input.sessionId}`;
const key = (input: RecordedInput) => and(eq(recordings.userId, input.userId), eq(recordings.scope, scope(input)), eq(recordings.requestId, input.requestId));
export function eligibleRecordedSession(row: typeof sessions.$inferSelect | undefined, userId: string) {
  const snapshot = row?.contextSnapshot;
  return !!row && row.userId === userId && !row.endedAt && row.status === "created" && ["coaching", "first_impression", "rapid_fire"].includes(row.modeKey)
    && snapshot?.modeKey === row.modeKey && snapshot.recordedTurnVersion === 1
    && snapshot.executionConfig?.effective.enabled === true && snapshot.executionConfig.effective.engine === "turn_based";
}
const defaults: Dependencies = {
  async authorized(input) {
    if (input.storyLab) return !input.sessionId;
    if (!input.sessionId) return false;
    const [row] = await getDb().select().from(sessions).where(and(eq(sessions.id, input.sessionId), eq(sessions.userId, input.userId))).limit(1);
    return eligibleRecordedSession(row, input.userId);
  },
  async claim(input, audioHash) {
    const rows = await getDb().insert(recordings).values({ userId: input.userId, sessionId: input.sessionId, scope: scope(input), requestId: input.requestId, audioHash, status: "processing" }).onConflictDoNothing().returning({ id: recordings.id });
    return rows.length === 1;
  },
  async read(input) { return (await getDb().select().from(recordings).where(key(input)).limit(1))[0]; },
  async finish(input, status, transcript) { await getDb().update(recordings).set({ status, transcript, updatedAt: new Date() }).where(key(input)); },
  async transcribe(input) {
    const apiKey = getOpenAiApiKey("interview");
    if (!apiKey) throw new Error("Transcription is unavailable.");
    if (!input.durationSeconds || input.durationSeconds > MAX_RECORDED_SECONDS) throw new RecordedTranscriptionError("invalid_audio", "Recording duration could not be verified.", 400);
    const run = await startAiRun({ model: MODEL, rawJson: { mimeType: "audio/mp4", recordedTurn: true, requestId: input.requestId, recordedDurationSeconds: input.durationSeconds }, runType: "interview_transcription", sessionId: input.sessionId, userId: input.userId });
    let providerRequestId: string | undefined;
    try {
      const form = new FormData();
      form.append("model", MODEL);
      form.append("file", new Blob([new Uint8Array(input.audio)], { type: "audio/mp4" }), "answer.m4a");
      const response = await run.fetch("https://api.openai.com/v1/audio/transcriptions", { method: "POST", headers: { Authorization: `Bearer ${apiKey}`, "X-Client-Request-Id": input.requestId }, body: form });
      providerRequestId = response.headers.get("x-request-id") ?? undefined;
      if (!response.ok) throw new Error("Transcription provider failed.");
      const body = await response.json() as { text?: unknown; usage?: unknown };
      if (typeof body.text !== "string" || body.text.length > 12_000) throw new Error("Invalid transcription response.");
      await completeAiRun(run.id, { status: "succeeded", providerRequestId, rawJson: { textLength: body.text.length, usageType: body.usage && typeof body.usage === "object" && "type" in body.usage ? String(body.usage.type) : "absent" } });
      await recordAudioUsage(run.id, transcriptionUsage(MODEL, body.usage));
      return body.text.trim();
    } catch (error) {
      await completeAiRun(run.id, { status: "failed", errorMessage: "Recorded transcription failed.", providerRequestId });
      throw error;
    }
  },
};
export async function recordedTranscription(input: RecordedInput, deps: Dependencies = defaults) {
  if (!await deps.authorized(input)) throw new RecordedTranscriptionError("session_not_found", "An active recorded-turn session was not found.", 404);
  let durationSeconds: number | undefined;
  if (deps === defaults) {
    let pilot: ReturnType<typeof recordedUploadPilot>;
    try { pilot = recordedUploadPilot(); } catch { pilot = null; }
    if (!pilot || input.userId !== pilot.userId || input.storyLab) throw new RecordedTranscriptionError("transcription_unavailable", "Uploaded transcription is not active for this mode yet. Type your answer for now.", 503);
    try { durationSeconds = m4aDurationSeconds(input.audio); }
    catch { throw new RecordedTranscriptionError("invalid_audio", "The recording could not be read as M4A. Record it again or type your answer.", 400); }
    if (durationSeconds > MAX_RECORDED_SECONDS) throw new RecordedTranscriptionError("audio_too_long", "The recording is too long. Try a shorter answer.", 413);
  }
  const hash = createHash("sha256").update(input.audio).digest("hex");
  if (!await deps.claim(input, hash)) {
    const prior = await deps.read(input);
    if (!prior || prior.audioHash !== hash) throw new RecordedTranscriptionError("request_conflict", "This request ID belongs to different audio.", 409);
    if (prior.status === "completed" && prior.transcript !== null) return { requestId: input.requestId, transcript: prior.transcript };
    throw new RecordedTranscriptionError(prior.status === "processing" ? "transcription_pending" : "transcription_uncertain", "This recording cannot be automatically retried. Use a new request to try again.", 409);
  }
  try {
    const transcript = await deps.transcribe(durationSeconds === undefined ? input : { ...input, durationSeconds });
    await deps.finish(input, "completed", transcript);
    return { requestId: input.requestId, transcript };
  } catch (error) {
    await deps.finish(input, "uncertain").catch(() => {});
    throw error;
  }
}
