# Interview native Maestro local smoke

2026-11-10 follow-up: `npm run test:mobile:maestro` now runs six flows. The headless Android suite passed 6/6 in 5m39s (`.codex-local/maestro-navigation-run/2026-11-10_094314/`), adding actual PDF and DOCX picker, extraction, original-name review, and discard checks. The first DOCX fixture was deliberately minimal; after replacing it with a Word-generated OOXML file, the focused `-Flow resume_docx` passed (`2026-11-10_095018/`). The PDF and DOCX fixtures are fictional and checked in. The runner removes all three selected Downloads fixtures even after a flow failure; a post-run check found none in Downloads or matching picker-cache paths. The November 6 4/4 result below remains historical evidence.

Verified 2026-11-06 on the `QuesIQ_Pixel_9_API_36` headless Android emulator, the locally built development client, the local Interview API, and Metro. This is a repeatable native UI check; it is not iPhone or voice acceptance.

## Run on this Windows workstation

The local Postgres container and installed Android development client are prerequisites. Start these in separate PowerShell terminals from `QuesIQ-dev`:

```powershell
# Local API with development sign-in enabled. This does not mock every provider path.
$env:DEV_AUTH_BYPASS_ENABLED='1'
$env:E2E_TEST_MODE='1'
npm run dev:local
```

```powershell
# Metro development server.
Set-Location apps/mobile
$env:NODE_PATH=(Join-Path (Get-Location) 'node_modules')
npm run start -- --dev-client --host lan --port 8081
```

Start the existing Android AVD without a desktop window if it is not running:

```powershell
$emulator=Join-Path $env:LOCALAPPDATA 'Android\Sdk\emulator\emulator.exe'
Start-Process -FilePath $emulator -ArgumentList @('-avd','QuesIQ_Pixel_9_API_36','-no-window','-no-audio') -WindowStyle Hidden
```

From `QuesIQ-dev`, run `npm run test:mobile:maestro`. The runner checks Java, ADB, the emulator, the installed app, and local ports 3100/8081; sets `adb reverse`; opens the SDK 57 development-client URL; and runs the [navigation flow](../../.maestro/interview-native-navigation.yaml), [forms flow](../../.maestro/interview-native-forms.yaml), [process recovery flow](../../.maestro/interview-native-process-recovery.yaml), [text resume flow](../../.maestro/interview-native-resume.yaml), [PDF resume flow](../../.maestro/interview-native-resume-pdf.yaml), and [DOCX resume flow](../../.maestro/interview-native-resume-docx.yaml). For a focused rerun, pass `-Flow navigation`, `forms`, `recovery`, `resume`, `resume_pdf`, or `resume_docx` to `scripts/mobile/run-maestro-local.ps1`. The runner places only the selected fictional resume fixtures in the emulator's Downloads and removes them afterward. It installs pinned Maestro CLI 2.12.1 only in ignored `.codex-local` if absent, verifies the archive SHA256, and disables CLI analytics for the run. It does not change the machine's permanent `PATH` or Java settings. Debug artifacts remain in ignored `.codex-local/maestro-navigation-run/`.

## Accepted result and limits

The latest combined `npm run test:mobile:maestro` run passed **4/4 flows in 4m26s** (`.codex-local/maestro-navigation-run/2026-11-06_175127/`). They loaded Home from the local API, visited all five tabs, verified all four Practice mode selections, opened Progress, checked unsaved Story Lab and job-target drafts, canceled the Android picker, opened Saved questions, recovered from an Android background process kill, and selected a fictional text resume through Android Downloads. The resume flow verified the original filename and extracted text on the review screen, then discarded the review. The local API log showed resume extraction POSTs and no preparation save PUT, practice-session POST, or Coaching provider route. The runner removed the fixture from Downloads; no `.txt` copy remained in the app cache. None of the flows starts a practice session or requests AI. `E2E_TEST_MODE` enables the local development sign-in path; it does not make every Interview provider call synthetic.

The real-file check found and fixed a native upload defect: Expo SDK 57's fetch serializer rejects React Native URI-shaped multipart parts. The app now sends an `expo-file-system` `File`; the API accepts an optional bounded `originalName` field because the File's multipart name is the random picker cache name. The API preserves the existing no-save extraction behavior. [Expo SDK 57 FileSystem](https://docs.expo.dev/versions/v57.0.0/sdk/filesystem/) documents multipart uploads with `File`, and [DocumentPicker](https://docs.expo.dev/versions/v57.0.0/sdk/document-picker/) documents the immediate cache copy. Failed exploratory flows and screenshots remain in earlier ignored debug folders; the final run above is the accepted evidence.

Process recovery follow-up: the original two flows passed again, and the focused recovery flow passed after a failed first version. That first version stopped at the Expo development-client launcher after `killApp`; the capture was the launcher, not an app crash. The corrected flow selects the local Metro server from that launcher, then verifies Home renders and no Done answering control is visible. Debug artifacts include the failed full run under `2026-11-06_164748/`, the failed deep-link-only run under `2026-11-06_165428/`, and the accepted focused run under `2026-11-06_170241/`. This exercises Android background process death and development-client reopening, not production restart, active microphone cleanup, or durable saved-session recovery. The flow does not start a practice session or request AI.

This confirms Android emulator navigation, draft behavior, picker cancellation, and actual text, PDF, and DOCX extraction/review/discard against the local API. The DOCX follow-up used a Word-generated document. Microphone permissions, speech recognition, audio output, active-audio interruption recovery, real provider quality/cost, hotel connection, signed iPhone behavior, and physical-device accessibility remain separate gates in [the remaining-gates register](INTERVIEW_V1_REMAINING_GATES.md).
