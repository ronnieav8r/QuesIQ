import test from "node:test";
import assert from "node:assert/strict";
import { eligibleRecordedSession, recordedTranscription, RecordedTranscriptionError, validateRecordedFields, validateStoryRecordedFields, MAX_RECORDED_AUDIO_BYTES } from "./recorded-transcription";
import type { RecordedInput } from "./recorded-transcription";
import type { sessions } from "@/server/db/schema";
import { POST } from "@/app/api/mobile/v1/interview/recorded-turn/transcription/route";
import { POST as storyPost } from "@/app/api/mobile/v1/interview/story-lab/transcription/route";

const sessionId = "01900000-0000-4000-8000-000000000001";
const requestId = "01900000-0000-4000-8000-000000000002";
const input = { userId: "owner", sessionId, requestId, audio: new Uint8Array([1, 2]) };

test("only owned, active, pinned controlled sessions are eligible", () => {
  const row = { userId: "owner", endedAt: null, status: "created", modeKey: "coaching", contextSnapshot: { modeKey: "coaching", recordedTurnVersion: 1, executionConfig: { effective: { enabled: true, engine: "turn_based" } } } } as typeof sessions.$inferSelect;
  assert.equal(eligibleRecordedSession(row, "owner"), true);
  assert.equal(eligibleRecordedSession(row, "other"), false);
  assert.equal(eligibleRecordedSession({ ...row, endedAt: new Date() }, "owner"), false);
  assert.equal(eligibleRecordedSession({ ...row, modeKey: "mock_interview" }, "owner"), false);
  assert.equal(eligibleRecordedSession({ ...row, contextSnapshot: { ...row.contextSnapshot, recordedTurnVersion: undefined } }, "owner"), false);
  assert.equal(eligibleRecordedSession({ ...row, contextSnapshot: { ...row.contextSnapshot, executionConfig: undefined } }, "owner"), false);
});

test("route rejects an invalid bearer before reading the body", async () => {
  const response = await POST(new Request("http://localhost/api", { method: "POST", headers: { authorization: "Bearer invalid" }, body: "ignored" }));
  assert.equal(response.status, 401);
  const storyResponse = await storyPost(new Request("http://localhost/api", { method: "POST", headers: { authorization: "Bearer invalid" }, body: "ignored" }));
  assert.equal(storyResponse.status, 401);
});

test("validates ID, audio type, empty audio and size", () => {
  const good = new File(["audio"], "answer.m4a", { type: "audio/mp4" });
  assert.doesNotThrow(() => validateRecordedFields(sessionId, requestId, good));
  assert.doesNotThrow(() => validateStoryRecordedFields(requestId, good));
  assert.throws(() => validateStoryRecordedFields("invalid", good), RecordedTranscriptionError);
  for (const [sid, audio] of [["bad", good], [sessionId, new File([], "a.m4a", {type:"audio/mp4"})], [sessionId, new File(["x"], "a.wav", {type:"audio/wav"})], [sessionId, new File([new Uint8Array(MAX_RECORDED_AUDIO_BYTES + 1)], "a.m4a", {type:"audio/mp4"})]] as const) {
    assert.throws(() => validateRecordedFields(sid, requestId, audio), RecordedTranscriptionError);
  }
});

test("ownership check, replay, changed audio, pending and uncertain never duplicate dispatch", async () => {
  let saved: { audioHash: string; status: "processing" | "completed" | "uncertain"; transcript: string | null } | undefined;
  let calls = 0; let authorized = false; let fail = false;
  const deps = {
    authorized: async () => authorized,
    claim: async (_: RecordedInput, audioHash: string) => { if (saved) return false; saved = { audioHash, status: "processing", transcript: null }; return true; },
    read: async () => saved,
    finish: async (_: RecordedInput, status: "completed" | "uncertain", transcript?: string) => { saved = { ...saved!, status, transcript: transcript ?? null }; },
    transcribe: async () => { calls++; if (fail) throw Error("provider failed"); return "answer"; },
  };
  await assert.rejects(recordedTranscription(input, deps), (e: RecordedTranscriptionError) => e.code === "session_not_found");
  authorized = true;
  assert.equal((await recordedTranscription(input, deps)).transcript, "answer");
  assert.equal((await recordedTranscription(input, deps)).transcript, "answer");
  await assert.rejects(recordedTranscription({...input, audio: new Uint8Array([3])}, deps), (e: RecordedTranscriptionError) => e.code === "request_conflict");
  assert.equal(calls, 1);
  saved = undefined; fail = true;
  await assert.rejects(recordedTranscription(input, deps));
  await assert.rejects(recordedTranscription(input, deps), (e: RecordedTranscriptionError) => e.code === "transcription_uncertain");
  assert.equal(calls, 2);
  saved!.status = "processing";
  await assert.rejects(recordedTranscription(input, deps), (e: RecordedTranscriptionError) => e.code === "transcription_pending");
  assert.equal(calls, 2);
});

test("Story Lab can replay without a session and rejects changed audio", async () => {
  const story = { userId: "owner", storyLab: true, requestId, audio: new Uint8Array([4]) };
  let saved: { audioHash: string; status: "processing" | "completed" | "uncertain"; transcript: string | null } | undefined;
  let calls = 0;
  const deps = {
    authorized: async (request: RecordedInput) => request.storyLab === true && !request.sessionId,
    claim: async (_: RecordedInput, audioHash: string) => { if (saved) return false; saved = { audioHash, status: "processing", transcript: null }; return true; },
    read: async () => saved,
    finish: async (_: RecordedInput, status: "completed" | "uncertain", transcript?: string) => { saved = { ...saved!, status, transcript: transcript ?? null }; },
    transcribe: async () => { calls++; return "story"; },
  };
  assert.equal((await recordedTranscription(story, deps)).transcript, "story");
  assert.equal((await recordedTranscription(story, deps)).transcript, "story");
  await assert.rejects(recordedTranscription({ ...story, audio: new Uint8Array([5]) }, deps), (e: RecordedTranscriptionError) => e.code === "request_conflict");
  assert.equal(calls, 1);
});
