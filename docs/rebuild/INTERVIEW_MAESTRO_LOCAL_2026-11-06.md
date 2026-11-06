# Interview native Maestro local smoke

Verified 2026-11-06 on the `QuesIQ_Pixel_9_API_36` headless Android emulator, the locally built development client, the local Interview API, and Metro. This is a repeatable native UI check; it is not iPhone or voice acceptance.

## Run on this Windows workstation

The local Postgres container and installed Android development client are prerequisites. Start these in separate PowerShell terminals from `QuesIQ-dev`:

```powershell
# Local API, with provider calls mocked and development sign-in enabled.
$env:DEV_AUTH_BYPASS_ENABLED='1'
$env:E2E_TEST_MODE='1'
$env:E2E_AI_MODE='mock'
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

From `QuesIQ-dev`, run `npm run test:mobile:maestro`. The runner checks Java, ADB, the emulator, the installed app, and local ports 3100/8081; sets `adb reverse`; opens the SDK 57 development-client URL; and runs [the flow](../../.maestro/interview-native-navigation.yaml). It installs pinned Maestro CLI 2.12.1 only in ignored `.codex-local` if absent, verifies the archive SHA256, and disables CLI analytics for the run. It does not change the machine's permanent `PATH` or Java settings. Debug artifacts remain in ignored `.codex-local/maestro-navigation-run/`.

## Accepted result and limits

The final `npm run test:mobile:maestro` run passed. It loaded Home from the local API, visited all five tabs, selected and verified all four Practice modes, opened Progress, and checked that a typed Story Lab draft survived a tab switch and was removed only after choosing Discard. The flow never starts a practice session, saves material, or requests AI. Local dev sign-in or refresh may create local auth state. Earlier setup failures and corrected runs remain in ignored Maestro debug folders.

This confirms visible Android navigation and draft behavior under the local API. Microphone permissions, speech recognition, audio output, interruption recovery, real provider quality/cost, hotel connection, signed iPhone behavior, and physical-device accessibility remain separate gates in [the remaining-gates register](INTERVIEW_V1_REMAINING_GATES.md).
