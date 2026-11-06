# Interview native Maestro local smoke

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

From `QuesIQ-dev`, run `npm run test:mobile:maestro`. The runner checks Java, ADB, the emulator, the installed app, and local ports 3100/8081; sets `adb reverse`; opens the SDK 57 development-client URL; and runs the [navigation flow](../../.maestro/interview-native-navigation.yaml) and [forms flow](../../.maestro/interview-native-forms.yaml). It installs pinned Maestro CLI 2.12.1 only in ignored `.codex-local` if absent, verifies the archive SHA256, and disables CLI analytics for the run. It does not change the machine's permanent `PATH` or Java settings. Debug artifacts remain in ignored `.codex-local/maestro-navigation-run/`.

## Accepted result and limits

The final combined `npm run test:mobile:maestro` run passed both flows (2/2 in 2m34s). They loaded Home from the local API, visited all five tabs, selected and verified all four Practice modes, opened Progress, and checked that a typed Story Lab draft survived a tab switch and was removed only after choosing Discard. The forms flow kept and then discarded an unsaved job-target edit, opened and canceled the Android resume picker, and opened Saved questions. Neither flow starts a practice session, saves material, or requests AI. The local API log showed one auth refresh POST and no Story Lab, preparation, or session write during the combined run. `E2E_TEST_MODE` enables the local development sign-in path; it does not make every Interview provider call synthetic. Earlier setup failures and corrected runs remain in ignored Maestro debug folders.

This confirms visible Android navigation, draft behavior and picker cancellation under the local API. Microphone permissions, speech recognition, audio output, interruption recovery, real provider quality/cost, hotel connection, signed iPhone behavior, physical-file handling and physical-device accessibility remain separate gates in [the remaining-gates register](INTERVIEW_V1_REMAINING_GATES.md).
