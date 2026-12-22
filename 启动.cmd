@echo off
cd /d "%~dp0"
if exist "src-tauri\target\release\daysdone.exe" (
 start "" "src-tauri\target\release\daysdone.exe"
) else (
 set "PATH=%USERPROFILE%\.cargo\bin;%PATH%"
 call npm.cmd start
)
