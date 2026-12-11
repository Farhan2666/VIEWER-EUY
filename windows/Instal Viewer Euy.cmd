@echo off
setlocal
title Instal Viewer Euy
if /i not "%PROCESSOR_ARCHITECTURE%"=="AMD64" if /i not "%PROCESSOR_ARCHITEW6432%"=="AMD64" (
    echo Paket ini memerlukan Windows x64.
    pause
    exit /b 1
)
if not exist "%~dp0Paket\Viewer Euy.ps1" (
    echo Ekstrak seluruh file ZIP terlebih dahulu.
    pause
    exit /b 1
)
if /i "%~1"=="--verify" (
    powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Paket\Viewer Euy.ps1" -Install -Verify
    exit /b
)
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0Paket\Viewer Euy.ps1" -Install
set "VIEWER_EUY_RESULT=%ERRORLEVEL%"
if not "%VIEWER_EUY_RESULT%"=="0" pause
exit /b %VIEWER_EUY_RESULT%
