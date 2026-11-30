import { and, eq, lt } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { interviewRecordedTranscriptions as recordings } from "@/server/db/schema";

/** Keep request tombstones for replay protection, but remove transcript text after seven days. */
export async function redactExpiredRecordedTranscripts(now = new Date()) {
  const cutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const changed = await getDb().update(recordings)
    .set({ transcript: null, status: "uncertain", updatedAt: now })
    .where(and(eq(recordings.status, "completed"), lt(recordings.createdAt, cutoff)))
    .returning({ id: recordings.id });
  return changed.length;
}
