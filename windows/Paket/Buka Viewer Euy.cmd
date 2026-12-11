@echo off
setlocal
title Viewer Euy
if /i "%~1"=="--verify" (
    powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Viewer Euy.ps1" -Verify
    exit /b
)
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Viewer Euy.ps1"
set "VIEWER_EUY_RESULT=%ERRORLEVEL%"
if not "%VIEWER_EUY_RESULT%"=="0" pause
exit /b %VIEWER_EUY_RESULT%
