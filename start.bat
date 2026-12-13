@echo off
cd /d "%~dp0"

if exist "bin\node.exe" (
  start "DentalNotesServer" /MIN "bin\node.exe" "server.mjs"
) else (
  start "DentalNotesServer" /MIN node "server.mjs"
)

timeout /t 1 /nobreak >nul

:: Separate user-data-dir keeps Dental Notes isolated from regular Edge tabs
:: and lets /WAIT detect when you close the window with Alt+F4
start "" /WAIT msedge --app=http://127.0.0.1:4173 --user-data-dir="%TEMP%\DentalNotesEdge" --no-first-run --no-default-browser-check

:: Tell server.mjs to exit cleanly so USB can be unplugged immediately
powershell -NoProfile -Command "try { Invoke-RestMethod -Method Post -Uri 'http://127.0.0.1:4173/api/shutdown' | Out-Null } catch {}"