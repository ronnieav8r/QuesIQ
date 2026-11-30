# Interview V1 remaining gates

2026-11-26 iOS scope decision: the release target includes all four practice
modes. First Impression, Rapid Fire, Coaching, and spoken Story Lab creation
will use bounded, explicit turns; Mock Interview retains Realtime. A local
prototype is implemented, but it is not release evidence. See the
[iOS turn-based plan](INTERVIEW_IOS_TURN_BASED_DIRECTION_2026-11-26.md).

- 2026-11-30 owner Coaching pilot: corrected 0098 migration, dedicated hosted
  deploy and one generated-speech M4A transcription passed. The exact fictional
  sentence returned, with provider duration usage and request ID; the app
  admission ledger is $8.114311/$20 after releasing unused review allowance.
  Signed iPhone development build 3 succeeded and its IPA was inspected. A generated clip
  does not verify physical capture, playback, interruption, hotel travel or
  broader mode activation. See the [pilot record](INTERVIEW_RECORDED_UPLOAD_PILOT_2026-11-30.md).

- 2026-11-26 local prototype: the controlled native session screen now records
  bounded turns or accepts text, reviews editable transcription before Send,
  and uses existing server-controlled question/choice progression and artifact
  saving. Story Lab has three prompted capture turns for new material. New
  authenticated multipart routes keep request-ID replay records; migration
  0098 is staged but unapplied. The current file model is blocked by audio
  pricing/activation, and production session routing stays on the old adapter.
  Open: supported model/tariff and bounds; migration and authenticated route
  integration; adaptive web Story Lab follow-ups and alternate views; current
  signed iPhone build; actual capture/playback/interruptions/network/cost;
  broader mode activation. Local mock tests and an iOS export do not close these.

- 2026-11-10 auth recovery update: local source now retains a saved native session across network/503 refresh failures, rejects invalid refresh tokens with 401, and redirects after definitive token loss. Native unit, API service, simulated loopback database outage, and full Interview browser gates passed. The current auth change has not been exported to iOS Hermes, run on an Android emulator, built into a signed IPA, or tested across a real phone/network transition. Those runtime/device checks remain open.

- 2026-11-10 local follow-up: current-code iOS Hermes export passed. Six Android Maestro flows passed, including actual text/PDF/DOCX picker extraction, filename review and discard. A focused rerun passed with a Word-generated DOCX; no matching fixture remained in emulator Downloads or app cache. These are emulator and bundle checks, not signed iPhone, audio, or release acceptance. The 15 dependency entries were mapped to five underlying advisories; Expo Router's decoder path remains a possible native-link availability risk. See [Maestro](INTERVIEW_MAESTRO_LOCAL_2026-11-06.md) and [dependency review](INTERVIEW_DEPENDENCY_AUDIT_2026-11-06.md).

- 2026-11-06 text resume update: a real `.txt` file passed Android emulator picker, local extraction, review and discard after the native multipart fix. At that date, PDF/DOCX actual picker uploads were unverified; the November 10 update above closes the emulator-format gap. iPhone file handling remains unverified, and the source fix is absent from the older signed IPA.

- 2026-11-06 security update: local Next/Auth.js/Zod and compatible transitive patches removed the four critical npm audit entries; 15 findings remain, including three high entries in an Expo Router/query-string/decoder chain. See [dependency audit](INTERVIEW_DEPENDENCY_AUDIT_2026-11-06.md). This is local source only; release exposure triage and compatibility review remain open.

- 2026-11-06 Android process check: Maestro verified a background process kill followed by reopening the Expo development client and local Metro server; Home returned without a visible active-answer control. Active microphone cleanup, saved-session durability, signed build behavior, and physical-device recovery are still open.

- 2026-11-06 SDK patch baseline: Expo Doctor 21/21 and the full local regression, iOS Hermes export, Android build, and rebuilt-APK Maestro flows passed. At that checkpoint, `npm audit --omit=dev` reported 25 findings (8 low, 5 moderate, 8 high, 4 critical); the later security update above reduced this count. Shared Next/Auth/Zod versions were unchanged in the SDK-only pass. No physical iPhone or release acceptance follows from these local results.

- 2026-11-06 local forms update: a second headless Android Maestro flow passed unsaved job-target Keep editing/Discard, resume picker cancellation, and Saved questions. The local API log showed no preparation, Story Lab, or session write; `E2E_AI_MODE` is not a general mobile provider mock, so no practice session was started. Physical-file and audio gates remain open. See [Maestro record](INTERVIEW_MAESTRO_LOCAL_2026-11-06.md).

- 2026-11-06 native UI automation: the repeatable [Maestro flow](INTERVIEW_MAESTRO_LOCAL_2026-11-06.md) passed on a headless Android emulator for five-tab navigation, four mode selections, Progress, and unsaved Story Lab draft retention/discard. Audio, live-quality, physical-device, signed-iPhone and release gates below remain open.

- 2026-11-06 local update: the first-microphone-permission `inactive` regression and true-background cleanup pass deterministic native tests; an Android emulator loaded all five tabs against the local API. Physical iPhone permission/audio/option-5 hotel travel, Android device audio, and signed-build acceptance remain open. The 2026-10-06 IPA predates the local fix; no new build or provider spend occurred. See [execution status](INTERVIEW_EXECUTION_STATUS.md).

- 2026-10-06 signed iPhone development build 0.1.0 (2) succeeded at [Expo build 7007ded7](https://expo.dev/accounts/a2rks-llc/projects/quesiq-interview/builds/7007ded7-0a24-4dd1-b442-a819385f03bd). IPA/version/signing profile inspected; install and actual iPhone Coaching behavior remain unverified. See [build evidence](INTERVIEW_IPHONE_BUILD_2026-10-06.md).

- 2026-09-27 owner Coaching pilot activated: user approved reuse of the existing OpenAI key and $20 total application allowance, accepting that it is not a provider invoice cap. Dedicated Interview Render deploy dep-dasnhlg473hc7394d80g is live at a613939; only the configured owner account and Coaching mode are enabled. Five-minute sessions, $5 session allowance, lifetime $20 admission accounting and supervised transcription shutdown apply. Build, focused lint, beta/voice-safety/pilot and execution tests passed. Hosted headless test verified WebRTC connect, generated speech, completed transcription and confirmed provider shutdown. Audio holds $1.35 and recorded text usage $0.002274 remain in the test ledger; unused review allowance released. Physical iPhone mic/option-5 retest remains open. See [pilot evidence](INTERVIEW_COACHING_PILOT_2026-09-27.md). This supersedes older statements that all paid AI is disabled; public activation and other modes remain blocked.


Updated 2026-11-10. Local regression and emulator verification do not authorize any gate below.
Chained voice safeguards are implemented locally; see INTERVIEW_CHAINED_VOICE_SAFETY.md.
The execution ledger owns local acceptance. No public-release readiness claim.

The [chained voice activation proof package](INTERVIEW_CHAINED_VOICE_ACTIVATION_PROOF.md)
is complete as documentation only (2026-09-10). It specifies evidence and future
tests without closing any live gate. Provider support clarification was deferred
by the user on 2026-09-12 and is not a required next step. Independent local work
may proceed without a support response; live safeguards and paid-test gates remain.

| Gate | Status | Required evidence / next decision |
| --- | --- | --- |
| Paid AI quality | Unrun | Approve bounded budget and blinded human review across four role families/two experience levels, weak/strong/ambiguous/adversarial answers; retain held-out cases and report severe truthfulness/ownership violations |
| Real costs and allowances | One restricted transcription measured; broader gate open | Owner sample settled $0.000675 from provider-reported duration. Reconcile provider invoice, remaining holds, failures/retries and setup/evaluation costs before broader pricing or activation. |
| Voice cost bounds | Restricted owner pilot active; general gate open | The $20 application allowance is not a provider invoice cap. Reconcile real provider usage, duration and speech output before broader audio activation. |
| Realtime termination | Restricted owner pilot tested; general gate open | Hosted WebRTC connect and server-confirmed stop passed once. Host-failure recovery and reliable provider usage/termination remain unverified for broader activation. Full Realtime control remains separate. |
| Android physical operation | Unrun | Install an approved build on an identified device; verify microphone/speaker, Bluetooth routes, interruptions, reconnect and WiFi/cellular transitions |
| iPhone signing/installation | Signed build 3 inspected; install unverified | Build 0.1.0 (3) `1829f66b` succeeded for the registered iPhone; its IPA has the expected bundle/version, microphone declaration, profile and code signature files. Test actual microphone, speaker and hotel tunnel on-device. Development JavaScript requires Metro. Build 2 is historical. |
| Native durability | Unrun physically | Process-kill/reopen, disk failure and interrupted saves; verify committed text, account isolation and no automatic microphone restart |
| File preparation | Android emulator cancellation and `.txt`/PDF/DOCX extraction, original-name review and discard passed; physical devices open | Check real user files, file-copy cleanup, review-before-confirm and account isolation on Android/iPhone devices; do not infer physical picker behavior from the emulator |
| Accessibility/input | September12 local fixes/tests accepted; physical checks open | Screen reader, focus order, dynamic text, keyboard avoidance, touch targets and device navigation across all five tabs/four modes |
| Latency/battery/thermal | Unmeasured | Identified device/OS/build/network and sample counts; first-audio P50/P95, failures/recovery, sustained usage and thermal behavior |
| Hosted backend/auth | Owner recorded-upload deploy and headless sample pass; final account/device checks open | Latest server commit `d662e19` is live; owner Coaching session pin and recorded upload passed. Exercise latest native auth and real network transitions later. Gmail/Hotmail provider delivery and user link testing confirmed; reconcile earlier account-state results in the onboarding record. |
| Privacy/retention/deletion | Release review pending | Review actual collection/retention, account deletion across product and usage records, backups, provider disclosure and user-facing policy URLs |
| Store/distribution | Not prepared for submission | Development build 3 is not a TestFlight/App Store package. Review store assets/metadata, support URLs, sign-in requirements, export compliance and platform declarations before submission. |
| Release operations | Not authorized | Reviewed commit/integration, staging migration and restore rehearsal, secrets/configuration ownership, monitoring, rollback and rollout decision |
| Dependency security | Local patch and initial exposure triage recorded; release review pending | `npm audit --omit=dev` reports 15 affected package entries (7 low, 5 moderate, 3 high, 0 critical) from five underlying advisories. Evaluate the Expo Router/query-string/decoder native-link path and SDK 58 compatibility with routing regressions before release. See dependency audit. |

September12 local accessibility/input review: [scope and evidence](INTERVIEW_LOCAL_ACCESSIBILITY_REVIEW_2026-09-12.md). Sign-in, microphone state and save recovery defects are fixed with deterministic coverage; this does not close physical accessibility acceptance. Accepted baseline is committed locally as ec0118c; push/integration and operational release remain separate.

## Future matched evaluation protocol

Before spending, record approved models/prompt versions, tariff dates, total budget,
sample size, operator and stop conditions. Use the same reviewed speech set for
names, specialist terms and accents, with explicit permission to use each clip.
Use matched scenarios/talk ratios for voice comparisons. Separate transcription,
generation, TTS/Realtime, corrections and evaluation; include failures and retries.
Randomize order, keep a held-out set and report sample/exclusion counts. Measure
provider usage independently of duration-based estimates. Report human usefulness,
grounding and truthfulness alongside costs and latency; do not select a cheaper
path on unmatched text-only figures. Do not promote a candidate automatically.

No new live budget, model choice, subscription allowance or rollout date is chosen
by this register. Prepare one separately scoped next gate after local handoff.
