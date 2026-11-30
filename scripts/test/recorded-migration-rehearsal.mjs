import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { Pool } from "pg";

const source = new URL(process.env.DATABASE_URL ?? "");
assert.ok(["localhost", "127.0.0.1"].includes(source.hostname) && source.port === "5433" && source.pathname === "/quesiq_local", "Use the verified loopback QuesIQ database only.");
const database = `quesiq_recorded_test_${randomBytes(5).toString("hex")}`;
assert.match(database, /^quesiq_recorded_test_[a-f0-9]{10}$/);
const testUrl = new URL(source); testUrl.pathname = `/${database}`;
const admin = new Pool({ connectionString: source.toString() });
let created = false;
let testPool;
try {
  await admin.query(`CREATE DATABASE "${database}"`);
  created = true;
  testPool = new Pool({ connectionString: testUrl.toString() });
  // The repository migration chain expects the externally established user baseline.
  // Rehearse this migration against only the parent tables it declares.
  await testPool.query('CREATE TABLE "user" (id text PRIMARY KEY)');
  await testPool.query("CREATE TABLE sessions (id uuid PRIMARY KEY)");
  const migration = readFileSync(new URL("../../drizzle/0098_interview_recorded_transcriptions.sql", import.meta.url), "utf8");
  for (const statement of migration.split("--> statement-breakpoint").map(part => part.trim()).filter(Boolean)) await testPool.query(statement);
  const table = await testPool.query("SELECT to_regclass('public.interview_recorded_transcriptions') AS name");
  assert.equal(table.rows[0].name, "interview_recorded_transcriptions");
  const userId = randomUUID(), requestId = randomUUID();
  await testPool.query('INSERT INTO "user" (id) VALUES ($1)', [userId]);
  const values = [userId, "story_lab", requestId, "test-hash", "processing"];
  await testPool.query("INSERT INTO interview_recorded_transcriptions (user_id, scope, request_id, audio_hash, status) VALUES ($1,$2,$3,$4,$5)", values);
  await assert.rejects(testPool.query("INSERT INTO interview_recorded_transcriptions (user_id, scope, request_id, audio_hash, status) VALUES ($1,$2,$3,$4,$5)", values), error => error.code === "23505");
  await testPool.query('DELETE FROM "user" WHERE id = $1', [userId]);
  const after = await testPool.query("SELECT count(*)::int AS count FROM interview_recorded_transcriptions WHERE user_id = $1", [userId]);
  assert.equal(after.rows[0].count, 0);
  console.log("Recorded DDL rehearsal passed: isolated parent tables, request replay uniqueness, nullable Story Lab session, and user deletion cascade.");
} finally {
  await testPool?.end();
  if (created) {
    await admin.query("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND pid <> pg_backend_pid()", [database]);
    await admin.query(`DROP DATABASE "${database}"`);
  }
  await admin.end();
}
