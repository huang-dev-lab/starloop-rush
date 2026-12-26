@echo off
setlocal
set "EDGE=C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" set "EDGE=C:\Program Files\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" (
  echo Microsoft Edge was not found.
  pause
  exit /b 1
)
set "PROFILE=%~dp0StarloopEdgeProfile"
if not exist "%PROFILE%" mkdir "%PROFILE%"
set "GAME=%~dp0StarloopRush.html"
if not exist "%GAME%" (
  echo Game HTML was not found.
  pause
  exit /b 1
)
if exist "%~dp0StarloopRush-Update.ps1" (
  powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0StarloopRush-Update.ps1" -GamePath "%GAME%"
)
start "" "%EDGE%" --user-data-dir="%PROFILE%" --no-first-run --no-default-browser-check "%GAME%"
endlocal
