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
set "GAME="
for %%F in ("%~dp0*.html") do set "GAME=%%~fF"
if not defined GAME (
  echo Game HTML was not found.
  pause
  exit /b 1
)
start "" "%EDGE%" --user-data-dir="%PROFILE%" --no-first-run --no-default-browser-check "%GAME%"
endlocal
