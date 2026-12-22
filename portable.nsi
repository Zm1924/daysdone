Unicode true
Name "DaysDone"
OutFile "dist\windows\DaysDone-0.1.0-win-x64.exe"
RequestExecutionLevel user
SilentInstall silent
AutoCloseWindow true
SetCompressor /SOLID lzma
Section
  InitPluginsDir
  SetOutPath "$PLUGINSDIR\DaysDone"
  File /r "dist\windows\win-unpacked\*"
  ExecWait '"$PLUGINSDIR\DaysDone\daysdone.exe"' $0
  SetErrorLevel $0
  SetOutPath "$TEMP"
SectionEnd
