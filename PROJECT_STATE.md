# QuesIQ-dev restart pointer

2026-11-30 owner-only Coaching recorded-upload pilot is live on the dedicated
Interview service at server commit `d662e19` (deploy `dep-dc6p7ieq1p3s73dhrrq0`).
The corrected 0098 migration is applied after a fresh backup and isolated
restore rehearsal. One fictional 8.5-second AAC upload returned the exact
spoken sentence; its provider-reported duration settled at $0.000675, with a
provider request ID. The app admission ledger now holds $8.114311 of $20.
Daily seven-day transcript cleanup logged success. Current signed iPhone
development build 0.1.0 (3) succeeded and its IPA was inspected at
[Expo build 1829f66b](https://expo.dev/accounts/a2rks-llc/projects/quesiq-interview/builds/1829f66b-75f8-4fa6-a696-45c505290dcf).
Phone capture, playback, interruptions, hotel connection and all-mode quality
are still unverified. Read the
[recorded upload pilot record](docs/rebuild/INTERVIEW_RECORDED_UPLOAD_PILOT_2026-11-30.md)
and [execution ledger](docs/rebuild/INTERVIEW_EXECUTION_STATUS.md) for the next steps.
The owner's pre-existing onboarding document edit was left untouched.

2026-11-26 product direction: the owner wants all four Interview modes in the
iOS release. First Impression, Rapid Fire, Coaching, and spoken Story Lab creation
will move to bounded, button-controlled turns; Mock Interview stays Realtime.
The new controlled-turn screen and Story Lab capture flow are implemented as a
local prototype. Only new owner Coaching sessions use recorded upload in the
hosted service; other modes and older sessions retain their pinned routes. See the
[iOS turn-based direction](docs/rebuild/INTERVIEW_IOS_TURN_BASED_DIRECTION_2026-11-26.md)
and the [execution ledger](docs/rebuild/INTERVIEW_EXECUTION_STATUS.md).
The older signed-build and device evidence below remains historical.

Latest local server/mobile verification: 2026-11-30. The prior iOS export and Android emulator evidence belong to earlier checkpoints; physical iPhone retest remains open.
Earlier 2026-11-10 stop review: the checkout was `codex/interview-mobile` at `ff29b2b` before checkpoint commit `911d2d0`; no app code or tests changed in that review. The user's pre-existing `docs/rebuild/INTERVIEW_ONBOARDING_2026-09-16.md` edit was left untouched. Local work resumed later on November 10.

## Current phase

- 2026-11-30 hosted recorded-upload pilot: owner-only Coaching pin, migration,
  deploy, one complete paid transcription, provider usage accounting and cleanup
  passed. Signed iOS development build 3 succeeded and its IPA was inspected.
  The current handoff is the [pilot record](docs/rebuild/INTERVIEW_RECORDED_UPLOAD_PILOT_2026-11-30.md)
  and the execution ledger; physical iPhone and broader release gates remain open.

- 2026-11-26 controlled-turn prototype (historical checkpoint): new native First Impression, Rapid Fire,
  and Coaching sessions use Record/Done/editable transcript/Send in local
  development. Typed turns use the same explicit submission. Story Lab now has
  bounded prompted voice or typed capture into original notes. Authenticated
  multipart routes, replay-safe request records and migration 0098 are staged
  locally. Mock Interview and older session routing remain Realtime/legacy as
  pinned. Provider activation, local DB migration, hosted deploy, current signed
  iPhone build and actual audio quality are open. Provider-free checks passed:
  native 29 suites/190 tests, focused permission fallback, Interview services,
  46 browser journeys, root/mobile typechecks and lint, readiness and final iOS
  Hermes export. See the execution ledger for exact scope and dates.

- 2026-11-10 auth recovery checkpoint: fixed a travel/offline startup defect that erased saved mobile tokens after any refresh failure. A rejected token now clears sign-in; network and retryable backend failures retain it for later retry. The refresh API now distinguishes invalid tokens (401) from service/database failures (retryable 503), and the tab layout redirects after definitive token loss. Focused auth/route tests, local mobile auth/history services, simulated unreachable database 503, native 28 suites/185 tests, mobile/root typechecks, mobile lint (0 errors; pre-existing warnings), and full Interview static/services/46-browser gate passed. The original signed IPA and hosted API do not include these local changes. The updated native JavaScript has not yet been exported or run on the emulator; see [execution ledger](docs/rebuild/INTERVIEW_EXECUTION_STATUS.md).

- 2026-11-10 local follow-up: current source exported as an iOS Hermes bundle (5.7 MB). The headless Android Maestro suite passed 6/6 in 5m39s after adding PDF and DOCX file-picker flows; a separate focused flow then passed with a Word-generated DOCX fixture. Each format showed the original filename and extracted fictional text, then discarded the review. No matching file remained in app cache or Downloads. The local API showed extraction POSTs; no paid provider or hosted action was used. See the [Maestro record](docs/rebuild/INTERVIEW_MAESTRO_LOCAL_2026-11-06.md) and [execution ledger](docs/rebuild/INTERVIEW_EXECUTION_STATUS.md). No new signed iPhone build.

- 2026-11-10 dependency-path review: `npm audit --omit=dev` still reports 15 affected package entries (0 critical, 3 high), tracing to five underlying advisories. The high entries are one Expo Router/query-string/decoder chain that may affect untrusted native links; current SDK 57 has no compatible npm-proposed patch. Glob/minimatch are in Expo fingerprint/build tooling and deepmerge in inherited Jest configuration. This is exposure triage, not release security acceptance. See the [audit](docs/rebuild/INTERVIEW_DEPENDENCY_AUDIT_2026-11-06.md).

- 2026-11-06 local stopping point: fixed Android native resume upload after a real picker run exposed Expo's unsupported URI-shaped multipart part; preserved the picker filename separately. A fictional text file now extracts and appears in review, then is discarded without a preparation save. Combined headless Android Maestro passed 4/4 flows in 4m26s; preparation services, mobile 179 tests, root/mobile typecheck, root lint and mobile lint (0 errors/62 warnings) pass. The local API and Metro are stopped; the fixture was removed. See [Maestro record](docs/rebuild/INTERVIEW_MAESTRO_LOCAL_2026-11-06.md) and [execution ledger](docs/rebuild/INTERVIEW_EXECUTION_STATUS.md). The old signed iPhone IPA and hosted service do not contain this local fix.

- 2026-11-06 dependency security checkpoint: locally patched Next, Auth.js, Zod and compatible transitive packages. `npm audit --omit=dev` decreased from 25 findings (4 critical/8 high) to 15 (0 critical/3 high); the remaining high entries are one Expo Router/query-string/decoder chain whose npm fix crosses to Router 58. Mobile 179 tests, full Interview gate including 46 browser journeys, Next production build, static readiness, and Expo Doctor passed at the stages recorded in the [audit](docs/rebuild/INTERVIEW_DEPENDENCY_AUDIT_2026-11-06.md). No hosted deployment or signed iPhone build; release triage remains open.

- 2026-11-06 process recovery checkpoint: added a third headless Android Maestro flow. After background process death, the Expo development client requires reopening the local Metro server; the corrected focused flow passed and Home rendered with no active-answer control. This is a development-client UI check, not active microphone or signed-device recovery. See the Maestro record.

- 2026-11-06 SDK 57 patch checkpoint: `npx expo-doctor` now passes 21/21 after aligning ten mobile Expo packages. Mobile 179 tests, typecheck, lint (0 errors), 46/46 Interview browser journeys, iOS Hermes export, x86_64 Android debug build, and the rebuilt APK's two Maestro flows passed. An npm production-dependency audit reports 25 advisories (8 low, 5 moderate, 8 high, 4 critical); shared Next/Auth/Zod versions were unchanged by this update, and the reported Expo Router fix crosses to SDK 58. Resolve and review advisories before release. No new signed iPhone build, paid call, or deployment. See the execution ledger and remaining-gates register.

- 2026-11-06 native forms checkpoint: combined Maestro run passed 2/2 flows. It also verified unsaved target Keep editing/Discard, Android resume picker cancellation, and Saved questions; local API logs showed no preparation, Story Lab, or session write. `E2E_AI_MODE` does not generally mock mobile provider calls, so the flows remain nonpaid and avoid Start live practice. See [Maestro record](docs/rebuild/INTERVIEW_MAESTRO_LOCAL_2026-11-06.md).

- 2026-11-06 native Maestro checkpoint: `npm run test:mobile:maestro` passed on the headless Android emulator against the local API. The repeatable flow covers all five tabs, all four Practice mode selections, Progress, and Story Lab draft retention/discard. It performs no saved content or practice-session write. [Setup and limits](docs/rebuild/INTERVIEW_MAESTRO_LOCAL_2026-11-06.md). iPhone and audio gates remain open.

- 2026-11-06 local checkpoint: fixed Coaching ending when iOS briefly reports `inactive` during first microphone permission; a true `background` transition still ends capture and stops a late grant. Mobile 26 suites/179 tests, mobile typecheck/lint (0 errors), root lint, readiness (41 pass/2 manual warnings/0 fail), and 46/46 browser journeys pass. An x86_64 Android debug APK compiled and opened against the local API in a headless emulator; Home, Practice, Story Lab, History and Me rendered. This is local Android smoke evidence, not physical iPhone microphone, speaker or hotel-tunnel acceptance. No paid provider calls, hosted deployment, or iPhone build. See [execution ledger](docs/rebuild/INTERVIEW_EXECUTION_STATUS.md).

- 2026-10-06 signed iPhone build 0.1.0 (2) succeeded: [Expo build 7007ded7](https://expo.dev/accounts/a2rks-llc/projects/quesiq-interview/builds/7007ded7-0a24-4dd1-b442-a819385f03bd), source `a8f85cc`, registered iPhone provisioned. IPA inspection confirmed bundle ID, version/build, microphone declaration and signing profile. This development client needs Metro through the desktop launcher; install and physical Coaching audio retest remain open. See [build record](docs/rebuild/INTERVIEW_IPHONE_BUILD_2026-10-06.md).

- 2026-09-27 owner Coaching pilot activated: user approved reuse of the existing OpenAI key and $20 total application allowance, accepting that it is not a provider invoice cap. Dedicated Interview Render deploy dep-dasnhlg473hc7394d80g is live at a613939; only the configured owner account and Coaching mode are enabled. Five-minute sessions, $5 session allowance, lifetime $20 admission accounting and supervised transcription shutdown apply. Build, focused lint, beta/voice-safety/pilot and execution tests passed. Hosted headless test verified WebRTC connect, generated speech, completed transcription and confirmed provider shutdown. Audio holds $1.35 and recorded text usage $0.002274 remain in the test ledger; unused review allowance released. Physical iPhone mic/option-5 retest remains open. See [pilot evidence](docs/rebuild/INTERVIEW_COACHING_PILOT_2026-09-27.md). This supersedes older statements that all paid AI is disabled; public activation and other modes remain blocked.

- 2026-09-23 iPhone coaching cleanup fix: user-provided native trace points to chained-coaching-session.tsx unmount pause(). Expo useAudioPlayer releases its shared object before our later passive cleanup; removed the redundant unmount pause while retaining active-session stop/pause and transport/file cleanup. Regression mock now models hook release order and rejects use after release. New test reproduced the failure before the fix; full native suite177/177 and mobile TypeScript pass afterward. Device retest remains open. This does not prove why the component unmounted; existing non-active AppState safety handling may end a session during a permission dialog and remains a separate first-permission behavior to verify. No provider activation, backend deploy or new native build. Home-screen onboarding remains discussion-only.

- 2026-09-23 signed build queued: iPhone registration verified; active ad hoc profile8QRABY9YZB covers the registered iPhone. EAS confirmed credentials ready. a2rks-llc Free plan had0/15 iOS builds used and no overage before submission. Submitted first internal development build b36d4f0b-4f5e-4f33-971a-790f56538ddc (version0.1.0/build1), using remote frozen credentials. Build uses uploaded working-tree changes; reported Git HEAD992e788 is not a complete source snapshot. No store submission or installation. Build result pending.

- 2026-09-23 Apple signing follow-up: restored user Apple session and verified A2RKS, LLC team2FKFMHK49J. Registered com.quesiq.interview and created an Apple Distribution Certificate through EAS. No devices were registered; generated an Expo website device-registration link and waiting for user to complete it on their iPhone. Provisioning profile and cloud build remain pending. No passwords, session cookies or private keys copied into docs.

- 2026-09-23 iPhone preparation follow-up: SDK57 patches aligned; Expo Doctor21/21, TypeScript, native176 tests and iOS Hermes export pass. Corrected EAS archive has844 files with local env/signing/generated-native files excluded. EAS has no Apple team or project signing credentials; user Apple login is next. Windows blocked native iOS prebuild. No cloud build or credential changes. Details: docs/rebuild/INTERVIEW_EAS_PREPARATION_2026-09-23.md.

- 2026-09-23 Expo setup: created and linked @a2rks-llc/quesiq-interview (project ID 2b7b5307-d69e-4188-9392-c1e67d7d7b0d). apps/mobile/eas.json defines an internal physical-iPhone development-client profile using the hosted Interview API and EXPO_PUBLIC_DEV_AUTO_SIGN_IN=false. No cloud build, signing/provisioning change, device installation or store submission. Next: inspect build archive and confirm Apple signing/device registration before the first cloud build. EAS resolved the iOS development profile successfully; hosted /health returned HTTP 200. Run EAS commands from apps/mobile.

Interview mobile v1 only. Resend and the restricted owner Coaching pilot are live. Gmail reset and Hotmail verification both have provider delivery confirmation and user link testing, while earlier automated account-state checks remain unresolved. Continue local deterministic and native emulator checks while the user's iPhone is unavailable; physical Coaching acceptance remains a separate gate. The detailed acceptance record is docs/rebuild/INTERVIEW_EXECUTION_STATUS.md; email work is in docs/rebuild/INTERVIEW_ONBOARDING_2026-09-16.md.

## Current working state

QuesIQ-dev is on `codex/interview-mobile`; the dedicated owner Coaching backend runs `d662e19` with recorded uploads enabled only for new owner sessions. Auto-deploy remains off. Current iPhone development build 3 was submitted from `3bb0f52`; the older October build 2 remains historical.

- Resend replaces Brevo in the shared account-email adapter and Interview configuration gate. Local tests, lint and production build pass. No schema/dependency changes.
- Hosted quesiq-interview-api retains Resend onboarding and runs the owner Coaching recorded-upload pilot at `d662e19` (deploy `dep-dc6p7ieq1p3s73dhrrq0`). Health200, blocked Study404, unauthenticated mobile-route401 and one owner upload passed. Auto-deploy remains off; environment updates can trigger deployment.
- Brevo local access, active sender and domain authentication were verified. User authorized Render ranges74.220.49.0/24 and74.220.57.0/24. Gmail receipt/verification and hosted login previously passed; the user now confirms testing the Gmail reset link. Independent final reset/account-state verification remains open. Three Hotmail attempts still lacked delivery/bounce evidence at the last check.
- User approved bounded Gmail and Hotmail account tests. Exact recipients and evidence are in the onboarding record. Test credentials/tokens remain only in ignored .codex-local files. Never print them.
- Resend key is saved in ignored .env.resend.local and merged into Render. quesiq.com is API-confirmed verified. One Hotmail verification and one Gmail reset sent through hosted app; Resend reports both delivered. Brevo key is unused but not revoked.

## Next steps

1. When the owner has a phone window, install signed iPhone development build 3 and run one short Coaching record, review, Send and saved-session check. Check first microphone permission, playback, interruptions, network recovery and hotel option 5 separately. Reconcile provider invoice usage before a wider paid test.
2. Continue provider-free Story Lab web parity and native regression work. Design separate bounded budget/retention activation for First Impression, Rapid Fire and spoken Story Lab; Mock Interview stays on its Realtime gate. Do not infer all-mode readiness from the owner Coaching sample. Android runtime testing is outside the immediate iOS critical path, though shared-code regression still applies.
3. Evaluate the supported Expo SDK/Router upgrade path in isolation. The remaining high decoder advisory can be reached through Expo Router query parsing; npm proposes major Router 58, and a direct decoder override crosses breaking module/behavior changes. Do not use `npm audit fix --force` on this worktree. Continue provider-free accessibility checks and reconcile final Gmail/Hotmail account state separately without requesting passwords or resending emails automatically.
4. Before broader activation, close paid quality/cost, provider termination, privacy/deletion, reviewer access, store and release gates. The recorded hosted pilot admits only the configured owner and Coaching mode. See the remaining-gates register.

## Restart prompt

The owner accepted the iOS turn-based direction on 2026-11-26. Read this pointer, AGENTS.md, the execution ledger, pilot record, new interaction plan and remaining-gates register before Interview-only implementation. Start from the owner Coaching hosted sample and build 3 status. The November 10 code/test evidence and build 2 are historical baselines. Resend and the owner Coaching pilot are live; preserve the documented account-state discrepancy. Keep secrets private and do not broaden the paid pilot.

## Boundaries

No QuesIQ-live/other-lane changes, mailbox routing changes, or store release. Keep Test Coaching / no audio as the local preview default. Existing access tokens may survive a password reset for their remaining15-minute lifetime; refresh tokens are revoked. Loopback test suites must never target hosted Supabase.
