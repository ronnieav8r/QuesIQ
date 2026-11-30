# Interview recorded upload pilot

Local implementation and hosted database checkpoint: 2026-11-30. This prepares an owner-only Coaching test. It does not activate the hosted service or certify an iPhone recording.

## Frozen first test

- Model: `gpt-transcribe` through `POST /v1/audio/transcriptions` with a completed M4A file. The published model tariff reviewed 2026-11-30 is $0.0045 per audio minute. The frozen local accounting rate is 4,500 micro-USD per 60 seconds. OpenAI's transcription response may omit usage or report token-shaped usage; only explicit provider duration settles the app hold automatically. Otherwise keep the $1.10 operation reservation unresolved for provider-side reconciliation. The existing Coaching pilot allows $5 per session and $20 lifetime application accounting, including older usage and holds. It is not a guaranteed OpenAI invoice cap.
- Route: authenticated, 4 MiB audio and 4 MiB plus 32 KiB multipart limits. The server reads a nonfragmented M4A sample table and rejects clips whose reported duration exceeds 180 seconds. This metadata validation plus the native answer timer is suitable for a single owner test; decoded-duration enforcement or server normalization is still required before broader public activation.
- Switch: `INTERVIEW_RECORDED_UPLOAD_PILOT_ENABLED=1` in addition to the existing `INTERVIEW_COACHING_PILOT_ENABLED=1` and owner account setting. Off by default. With the switch on, a new native Coaching session pins the recorded adapter and `gpt-transcribe`. Other practice modes, Story Lab, Mock Interview, and existing sessions do not change hosted routes. The service checks the owner again at upload.
- Replay: request ID and audio hash are inserted before provider dispatch. A completed same-file retry returns the saved transcript; uncertain or in-flight requests cannot dispatch a second time under the same ID. The backend does not keep the uploaded audio. The existing single-instance Coaching supervisor runs transcript redaction at startup and daily while the upload pilot is enabled. `scripts/interview/recorded-replay-cleanup.ts` also supports a dry run and `--apply`. Completed transcripts older than seven days are redacted while duplicate-protection tombstones remain. User deletion cascades to these records.

## Local evidence and limits

Focused M4A parser, service, route and accounting tests passed; the owner/mode, exact endpoint/body, duration, flag-off and single-dispatch guards passed with mocked network. The first 0098 DDL rehearsal revealed an incorrect `users` reference; it was corrected to the hosted `user` table. A fresh `public`/`drizzle` backup was restored into isolated Postgres 17, and 0098 applied there with all existing row counts preserved. The hosted Interview database then accepted 0098 in one transaction; the journal is at 98 and the runtime role has SELECT/INSERT/UPDATE on the new table. The shared local database is unchanged. The full repository migration chain cannot initialize an empty database because its `user` baseline is external.

No paid OpenAI request, hosted deploy, current signed build or physical iPhone test occurred at this checkpoint. The application budget ledger held $8.113636 of the $20 lifetime allowance before this migration. Provider usage shape, actual transcript quality, upload latency and invoice cost are unverified.

## Activation sequence

1. Confirm the existing OpenAI key configuration without exposing the key. The backup, restored rehearsal, and hosted migration are complete; preserve the private backup through rollout verification.
2. Deploy the reviewed server code to the dedicated owner Interview service and enable `INTERVIEW_RECORDED_UPLOAD_PILOT_ENABLED=1` there only. Verify the existing supervisor starts daily replay-transcript cleanup, new owner Coaching sessions pin `recordedTurnVersion: 1` and `gpt-transcribe`, and nonowners and other modes do not gain upload access.
3. Install a current signed iOS candidate containing the recorded screen. Run one short owner Coaching clip, inspect request replay, response usage type, provider request ID, stage timing, text quality, saved session and account/global allowance. Reconcile unresolved holds with OpenAI usage/cost reporting before repeating a paid attempt. Stop on a mismatch or uncertain outcome.
4. After the measured pilot, decide whether to activate First Impression, Rapid Fire and spoken Story Lab with their own budget and retention controls. Mock Interview remains the separate Realtime device gate for the four-mode release.

The owner previously authorized reuse of the existing key and a $20 total application allowance. A fresh hosted activation or paid sample should be scoped to the remaining allowance and the reviewed deployment. No password, API key or other secret is needed in chat.
