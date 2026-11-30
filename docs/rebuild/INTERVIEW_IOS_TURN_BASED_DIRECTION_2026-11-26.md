# Interview iOS turn-based direction

Decision recorded: 2026-11-26. The owner wants all four Interview practice modes
in the iOS release. First Impression, Rapid Fire, and Coaching should use
explicit, bounded turns instead of a persistent live transcription connection.
Mock Interview remains the one live, conversational Realtime mode. Story Lab's
spoken creation flow should use controlled turns too; its web features are not
intentionally web-only.

This approved direction has a local implementation prototype as of November 26
and an owner-only recorded-upload preparation as of November 30. See the
[recorded pilot plan](INTERVIEW_RECORDED_UPLOAD_PILOT_2026-11-30.md).
It updates the interaction direction in the earlier Phase 4/5 contracts without
rewriting their historical acceptance evidence. The execution ledger and
remaining-gates register govern verification and release claims.

## Local implementation checkpoint

- New native Coaching, First Impression, and Rapid Fire sessions pin version 1
  of the recorded-turn adapter in development. Production sessions keep the
  existing adapter until file transcription, pricing, and signed-device gates
  pass. Older sessions retain their saved engine. Mock Interview stays Realtime.
- The new screen records a bounded M4A clip after a user tap, stops on Done or
  timeout, uploads it, and offers editable transcript review before Send. A
  typed answer follows the same explicit turn path. Coaching choices and
  server-owned progression remain deliberate. The saved artifact still passes
  through the existing session persistence and review flow.
- Story Lab now has three explicit capture prompts for a new story or
  introduction. The user can record or type each answer, edit the transcript,
  and add it to original notes; the existing reviewed save and optional AI
  draft remain. The native prompts are fixed; the web builder's generated
  follow-up questions, alternate spins, and detail-level coaching are not yet
  native parity.
- Authenticated, bounded multipart transcription routes and a durable
  request-ID replay table are implemented for both practice and Story Lab.
  Migration 0098 was applied to the dedicated Interview database on November
  30 after a restored-copy rehearsal. `gpt-transcribe` now has a frozen
  owner-pilot tariff and exact request guard, but hosted upload remains off
  until deployment and a separate owner-only switch. The route
  returns an unavailable error before dispatch when the switch is off.
  No original audio is stored by the backend. A seven-day transcript-redaction
  script retains replay tombstones; hosted scheduling is still open.
- The recorded workflow is a prototype until the hosted migration, measured
  provider usage and quality, provider-free route integration, signed
  iPhone build, and physical audio tests pass. No new paid or hosted action is
  implied by this local code.

## Why change

The current native controlled flow uses a live WebRTC transcription connection
but still requires Done answering and, for Coaching, explicit follow-up choices.
It then waits for final transcription, text generation, and full-file speech
playback. That is a turn-based interaction carrying live-connection complexity.
The real iPhone delay and user-perceived quality have not been measured, so this
decision does not assert a latency or cost improvement.

## Target learner flow

| Surface | Target behavior |
| --- | --- |
| First Impression | Present one opening question; user starts and ends one bounded recording or types; show the transcript/critique; allow one deliberate retry or Finish. |
| Rapid Fire | Present one question at a time; explicit answer submission advances according to the pinned count, without mid-run coaching. Review after the run. |
| Coaching | Explicit answer submission; show feedback and a deliberate Try again, More feedback, Ask Que, or Move on choice. |
| Story Lab | Preserve manual editing and reviewed AI drafts; add the missing spoken introduction/story capture and follow-up as bounded turns. Inventory the web-only feedback and alternate views before declaring parity. |
| Mock Interview | Retain the pinned Realtime conversation, natural follow-ups, and post-session review. Do not silently change an existing session's engine. |

For controlled modes, the initial iOS interaction should be Record, Done, then
show an editable final transcript before Send commits the answer. A failed or
misheard transcription can be retried or corrected without advancing the
exercise. Show validated feedback text as soon as it is ready and preserve spoken
playback when available; playback failure must not hide text or controls. Test
whether the confirmation tap is worthwhile in a small iPhone prototype before
freezing the UI. Do not auto-start the microphone after playback, resume, or app
reopening. Typed input remains a first-class fallback.

## Implementation sequence

1. **Freeze contracts and inventory parity.** Map native/web controls for all
   four modes and Story Lab, including saved reviews. Define the new recording,
   transcript, retry, choice, and interruption states. Preserve server-owned
   question progression, operation replay, saved artifacts, and legacy session
   routing. Keep Mock on Realtime. Record which optional web dashboard elements
   belong in the launch scope separately.
2. **Build a bounded native recording adapter.** Use iOS recording to a temporary
   app file; validate permission, duration, size, format, and empty input. Stop
   capture on Done, End, background/interruption, account switch, and unmount.
   Clean temporary files after confirmed upload or discard. Avoid a long-lived
   transcription connection for the three controlled practice modes and Story Lab.
3. **Add authenticated file transcription.** Give the mobile client a bounded
   upload route with owner/session/operation checks, provider request accounting,
   replay safety, explicit retry semantics, and no retained original audio. The
   existing browser turn-based server has file-transcription code, but the native
   controlled-turn contract currently accepts transcript text only; reuse its
   reviewed behavior rather than assuming the routes are interchangeable. Choose
   the provider model and tariff only during a separately bounded activation
   review. Preserve test-mode provider interception.
4. **Wire controlled turns and Story Lab.** Feed only a user-committed transcript into
   the existing server-controlled turn operation. Make transcription, generation,
   and speech failures distinguishable. Keep the committed answer visible and
   recoverable; never advance twice on repeated taps or uncertain responses.
   Keep feedback text and controls usable when speech playback fails.
5. **Verify locally, then on iPhone.** Test unit/service contracts, mocked audio
   upload and failure/replay paths, browser/native parity, current iOS Hermes
   export, build configuration, and signed package. An owner-only TestFlight build
   must exercise all four modes, Story Lab capture, first permission, Bluetooth/
   speaker routing, interruptions, network loss, save/reopen, and accessibility.
   Measure actual stage timing, quality, and cost rather than inferring gains.

## Release boundaries

- The recorded hosted pilot enables only the owner's Coaching mode. Releasing
  four modes requires controlled backend activation, paid quality/cost evidence,
  and a new signed iOS candidate containing the final source.
- The old signed development IPA predates the latest local fixes. Local tests and
  iOS export do not establish physical iPhone behavior or App Store readiness.
- Full hands-free operation is not a release prerequisite for First Impression,
  Rapid Fire, Coaching, or Story Lab. Mock's Realtime quality and lifecycle remain
  a separate, required iPhone gate for a four-mode release.
- No Android work is on this plan's critical path unless a shared-code change
  requires a minimal regression check.
