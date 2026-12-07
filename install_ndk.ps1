$ErrorActionPreference = "Stop"

$sdkPath = "C:\Users\thush\AppData\Local\Android\Sdk"
$cmdlineToolsZip = "$sdkPath\cmdline-tools.zip"
$cmdlineToolsDir = "$sdkPath\cmdline-tools"
$latestDir = "$cmdlineToolsDir\latest"

Write-Host "Downloading Android Command Line Tools..."
Invoke-WebRequest -Uri "https://dl.google.com/android/repository/commandlinetools-win-11076708_latest.zip" -OutFile $cmdlineToolsZip

Write-Host "Extracting Command Line Tools..."
if (Test-Path $cmdlineToolsDir) { Remove-Item -Recurse -Force $cmdlineToolsDir }
Expand-Archive -Path $cmdlineToolsZip -DestinationPath $sdkPath
Rename-Item -Path "$sdkPath\cmdline-tools" -NewName "latest"
New-Item -ItemType Directory -Force -Path $cmdlineToolsDir | Out-Null
Move-Item -Path "$sdkPath\latest" -Destination $cmdlineToolsDir
Remove-Item -Force $cmdlineToolsZip

$sdkmanager = "$latestDir\bin\sdkmanager.bat"

Write-Host "Accepting licenses..."
Start-Process -FilePath cmd.exe -ArgumentList "/c echo y| $sdkmanager --licenses" -Wait -NoNewWindow

Write-Host "Installing NDK 27.1.12297006..."
Start-Process -FilePath cmd.exe -ArgumentList "/c $sdkmanager `"ndk;27.1.12297006`"" -Wait -NoNewWindow

Write-Host "Installation Complete!"
