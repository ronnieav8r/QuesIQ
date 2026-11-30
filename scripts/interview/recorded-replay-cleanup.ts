import { and, eq, lt, sql } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { interviewRecordedTranscriptions as recordings } from "@/server/db/schema";

async function main() {
  if (process.argv.slice(2).some(arg => arg !== "--apply")) throw new Error("Usage: recorded-replay-cleanup.ts [--apply]");
  const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const where = and(eq(recordings.status, "completed"), lt(recordings.createdAt, cutoff));
  const db = getDb();
  const [count] = await db.select({ total: sql<number>`count(*)::int` }).from(recordings).where(where);
  if (!process.argv.includes("--apply")) {
    console.log(`Dry run: ${count.total} completed replay transcripts older than 7 days. Use --apply to redact text while retaining request tombstones.`);
    return;
  }
  const changed = await db.update(recordings).set({ transcript: null, status: "uncertain", updatedAt: new Date() }).where(where).returning({ id: recordings.id });
  console.log(`Redacted ${changed.length} old transcripts; request IDs and audio hashes remain for duplicate protection until account deletion.`);
}

void main().catch(error => { console.error(error instanceof Error ? error.message : "Replay cleanup failed."); process.exitCode = 1; }).finally(async () => {
  await (globalThis as typeof globalThis & { quesiqPool?: { end(): Promise<void> } }).quesiqPool?.end();
});
