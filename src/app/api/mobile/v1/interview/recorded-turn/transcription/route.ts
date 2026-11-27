import { NextResponse } from "next/server";
import { resolveRequestUser } from "@/server/mobile-auth/mobile-auth";
import { mobileApiError } from "@/server/mobile-auth/responses";
import { InterviewLimitError } from "@/server/interview/beta-safety";
import { MAX_RECORDED_BODY_BYTES, RecordedTranscriptionError, recordedTranscription, validateRecordedFields } from "@/server/interview/recorded-transcription";

export const runtime = "nodejs";
export async function POST(request: Request) {
  const user = await resolveRequestUser(request);
  if (!user) return mobileApiError("unauthorized", "Sign in is required.", 401);
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("multipart/form-data;")) return mobileApiError("invalid_payload", "Multipart audio is required.", 400);
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > MAX_RECORDED_BODY_BYTES) return mobileApiError("audio_too_large", "The recording is too large.", 413);
  try {
    const reader = request.body?.getReader();
    if (!reader) throw new RecordedTranscriptionError("invalid_payload", "A recording is required.", 400);
    const chunks: Uint8Array[] = []; let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_RECORDED_BODY_BYTES) { await reader.cancel(); throw new RecordedTranscriptionError("audio_too_large", "The recording is too large.", 413); }
      chunks.push(value);
    }
    const bytes = Buffer.concat(chunks);
    let form: FormData;
    try { form = await new Request(request.url, { method: "POST", headers: { "content-type": request.headers.get("content-type")! }, body: bytes }).formData(); }
    catch { throw new RecordedTranscriptionError("invalid_payload", "Invalid multipart recording.", 400); }
    if ([...form.keys()].some(k => !["sessionId", "requestId", "audio"].includes(k)) || ["sessionId", "requestId", "audio"].some(k => form.getAll(k).length !== 1)) throw new RecordedTranscriptionError("invalid_payload", "Invalid recording fields.", 400);
    const sessionId = form.get("sessionId"); const requestId = form.get("requestId"); const audio = form.get("audio");
    validateRecordedFields(sessionId, requestId, audio);
    const input = new Uint8Array(await audio.arrayBuffer());
    if (input.length < 12 || Buffer.from(input.subarray(4, 8)).toString("ascii") !== "ftyp") throw new RecordedTranscriptionError("invalid_audio", "An M4A recording is required.", 400);
    return NextResponse.json(await recordedTranscription({ userId: user.id, sessionId: sessionId as string, requestId: requestId as string, audio: input }));
  } catch (error) {
    if (error instanceof RecordedTranscriptionError) return mobileApiError(error.code, error.message, error.status);
    if (error instanceof InterviewLimitError) return mobileApiError(error.code, error.message, error.status);
    return mobileApiError("transcription_uncertain", "Transcription could not be confirmed. Use a new request to try again.", 503);
  }
}
