@echo off
title Launch Charmis Bridal Studio
echo ========================================================
echo Starting Charmis Bridal Studio Full-Stack App...
echo ========================================================
echo.
echo 1. Starting Backend Server on port 5000...
start "Charmis Backend (Port 5000)" cmd /k "cd /d %~dp0server && npm run dev"

echo 2. Starting Frontend App on port 5173...
start "Charmis Frontend (Port 5173)" cmd /k "cd /d %~dp0 && npm run dev"

echo.
echo ========================================================
echo Both servers launched in separate windows!
echo Customer App: http://localhost:5173
echo Admin Console: http://localhost:5173/admin (pass: admin123)
echo ========================================================
pause
