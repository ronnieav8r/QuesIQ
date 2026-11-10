param(
  [string]$DeviceId = 'emulator-5554',
  [ValidateSet('all', 'navigation', 'forms', 'recovery', 'resume', 'resume_pdf', 'resume_docx')]
  [string]$Flow = 'all'
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$repoRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..'))
$toolRoot = Join-Path $repoRoot '.codex-local\maestro-cli-2.12.1'
$maestro = Join-Path $toolRoot 'dist\maestro\bin\maestro.bat'
$zip = Join-Path $toolRoot 'maestro.zip'
$release = 'https://github.com/mobile-dev-inc/Maestro/releases/download/cli-2.12.1/maestro.zip'
$expectedSha256 = '54DBB0716425626604973CBB374C585CA30272375D9CE15177A1152765DDD9D7'

if (-not (Test-Path -LiteralPath $maestro)) {
  New-Item -ItemType Directory -Force -Path $toolRoot | Out-Null
  if (-not (Test-Path -LiteralPath $zip)) {
    Write-Host 'Downloading the pinned Maestro CLI into ignored local tooling...'
    Invoke-WebRequest -Uri $release -OutFile $zip
  }
  if ((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne $expectedSha256) {
    throw 'The Maestro archive SHA256 does not match the pinned release.'
  }
  Expand-Archive -LiteralPath $zip -DestinationPath (Join-Path $toolRoot 'dist')
}

$javaRoot = if ($env:JAVA_HOME -and (Test-Path -LiteralPath (Join-Path $env:JAVA_HOME 'bin\java.exe'))) {
  $env:JAVA_HOME
} else {
  Join-Path $env:LOCALAPPDATA 'QuesIQ\jdk-21.0.12.1'
}
$androidSdk = if ($env:ANDROID_HOME -and (Test-Path -LiteralPath (Join-Path $env:ANDROID_HOME 'platform-tools\adb.exe'))) {
  $env:ANDROID_HOME
} else {
  Join-Path $env:LOCALAPPDATA 'Android\Sdk'
}
$adb = Join-Path $androidSdk 'platform-tools\adb.exe'
if (-not (Test-Path -LiteralPath (Join-Path $javaRoot 'bin\java.exe'))) { throw 'Java 17+ is required.' }
if (-not (Test-Path -LiteralPath $adb)) { throw 'Android SDK Platform Tools are required.' }
if (-not (Test-Path -LiteralPath $maestro)) { throw 'Maestro did not extract correctly.' }

$devices = & $adb devices
if ($LASTEXITCODE -ne 0 -or -not ($devices -match "(?m)^$([regex]::Escape($DeviceId))\s+device\s*$")) {
  throw "Android emulator $DeviceId is not ready."
}
if (-not ((& $adb -s $DeviceId shell getprop sys.boot_completed).Trim() -eq '1')) {
  throw "Android emulator $DeviceId has not completed boot."
}
if (-not ((& $adb -s $DeviceId shell pm path com.quesiq.interview) -match '^package:')) {
  throw 'The QuesIQ Interview Android development client is not installed.'
}
foreach ($port in 3100, 8081) {
  $probe = [Net.Sockets.TcpClient]::new()
  try { $probe.Connect('127.0.0.1', $port) }
  catch { throw "Local port $port is not reachable. Start the local Interview API and Metro before running Maestro." }
  finally { $probe.Dispose() }
  & $adb -s $DeviceId reverse "tcp:$port" "tcp:$port" | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "adb reverse failed for port $port." }
}

$env:JAVA_HOME = $javaRoot
$env:ANDROID_HOME = $androidSdk
$env:ANDROID_SDK_ROOT = $androidSdk
$env:MAESTRO_CLI_NO_ANALYTICS = '1'
$env:MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED = 'true'
$env:PATH = (Join-Path $androidSdk 'platform-tools') + ';' + (Join-Path $javaRoot 'bin') + ';' + $env:PATH

$launchUrl = 'quesiq-interview://expo-development-client/?url=http%3A%2F%2F127.0.0.1%3A8081'
& $adb -s $DeviceId shell am force-stop com.quesiq.interview
& $adb -s $DeviceId shell am start -a android.intent.action.VIEW -d $launchUrl com.quesiq.interview | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'The Android development client did not accept the local Metro launch URL.' }

$outputDir = Join-Path $repoRoot '.codex-local\maestro-navigation-run'
$navigationFlow = Join-Path $repoRoot '.maestro\interview-native-navigation.yaml'
$formsFlow = Join-Path $repoRoot '.maestro\interview-native-forms.yaml'
$recoveryFlow = Join-Path $repoRoot '.maestro\interview-native-process-recovery.yaml'
$resumeFlow = Join-Path $repoRoot '.maestro\interview-native-resume.yaml'
$resumePdfFlow = Join-Path $repoRoot '.maestro\interview-native-resume-pdf.yaml'
$resumeDocxFlow = Join-Path $repoRoot '.maestro\interview-native-resume-docx.yaml'
$resumeCases = @(
  [pscustomobject]@{ Mode = 'resume'; Local = (Join-Path $repoRoot '.maestro\fixtures\QuesIQ-Maestro-Resume.txt'); Device = '/sdcard/Download/QuesIQ-Maestro-Resume.txt' },
  [pscustomobject]@{ Mode = 'resume_pdf'; Local = (Join-Path $repoRoot '.maestro\fixtures\QuesIQ-Maestro-Resume.pdf'); Device = '/sdcard/Download/QuesIQ-Maestro-Resume.pdf' },
  [pscustomobject]@{ Mode = 'resume_docx'; Local = (Join-Path $repoRoot '.maestro\fixtures\QuesIQ-Maestro-Resume.docx'); Device = '/sdcard/Download/QuesIQ-Maestro-Resume.docx' }
)
$selectedFlows = @(switch ($Flow) {
  'navigation' { @($navigationFlow) }
  'forms' { @($formsFlow) }
  'recovery' { @($recoveryFlow) }
  'resume' { @($resumeFlow) }
  'resume_pdf' { @($resumePdfFlow) }
  'resume_docx' { @($resumeDocxFlow) }
  default { @($navigationFlow, $formsFlow, $recoveryFlow, $resumeFlow, $resumePdfFlow, $resumeDocxFlow) }
})
$pushedFixtures = [Collections.Generic.List[string]]::new()
Push-Location $repoRoot
try {
  foreach ($case in $resumeCases) {
    if ($Flow -notin @('all', $case.Mode)) { continue }
    & $adb -s $DeviceId push $case.Local $case.Device | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "The disposable $($case.Mode) fixture could not be copied to the emulator." }
    $pushedFixtures.Add($case.Device)
  }
  & $maestro test --udid $DeviceId --no-ansi --test-output-dir $outputDir @selectedFlows
  $testExitCode = $LASTEXITCODE
} finally {
  Pop-Location
  foreach ($deviceFile in $pushedFixtures) { & $adb -s $DeviceId shell rm -f $deviceFile | Out-Null }
}
if ($testExitCode -ne 0) { throw "Maestro native flows failed. Debug artifacts: $outputDir" }
Write-Host "Maestro native flows passed. Debug artifacts: $outputDir"
