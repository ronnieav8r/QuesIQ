import { coachingPilot, recordedUploadPilot } from "./coaching-pilot";
import { sweepTranscriptions } from "./transcription-lifecycle";
import { redactExpiredRecordedTranscripts } from "./recorded-retention";

type Supervisor = { start?: Promise<void>; lastSuccess: number; lastRecordedCleanup?: number; timer?: ReturnType<typeof setInterval> };
const state = globalThis as typeof globalThis & { interviewTranscriptionSupervisor?: Supervisor };

/** Single-instance pilot watchdog. Durable retry state survives restarts; host outages remain a pilot limitation. */
export async function ensureTranscriptionSupervisor() {
  if (!coachingPilot()) throw new Error("Coaching pilot is disabled.");
  const supervisor = state.interviewTranscriptionSupervisor ??= { lastSuccess: 0 };
  if (!supervisor.start) {
    supervisor.start = (async () => {
      const cleanRecorded = async () => {
        if (!recordedUploadPilot() || Date.now() - (supervisor.lastRecordedCleanup ?? 0) < 24 * 60 * 60 * 1000) return;
        supervisor.lastRecordedCleanup = Date.now();
        try { console.info("Interview recorded transcript cleanup completed.", { redacted: await redactExpiredRecordedTranscripts() }); }
        catch { console.error("Interview recorded transcript cleanup failed; it will retry on the next daily cycle."); }
      };
      // Resume the durable deadlines. A rolling replacement must not kill a call
      // still supervised by the old process; stale/deadline checks handle orphans.
      await sweepTranscriptions();
      supervisor.lastSuccess = Date.now();
      await cleanRecorded();
      let busy = false;
      supervisor.timer = setInterval(async () => {
        if (busy) return;
        busy = true;
        try { await sweepTranscriptions(); supervisor.lastSuccess = Date.now(); await cleanRecorded(); }
        catch { console.error("Interview transcription cleanup failed; new connections pause until recovery."); }
        finally { busy = false; }
      }, 2000);
      supervisor.timer.unref();
    })().catch(error => { supervisor.start = undefined; throw error; });
  }
  await supervisor.start;
  if (Date.now() - supervisor.lastSuccess > 10_000) throw new Error("Transcription supervisor is unavailable.");
}
