@echo off
title MERN E-Commerce Launcher
echo ========================================================
echo Starting Fullstack MERN E-Commerce Application
echo ========================================================

echo [1/3] Starting MongoDB Daemon (Port 27017)...
start "MongoDB Service" cmd /k "cd /d C:\Users\User\.gemini\antigravity\brain\ee86b8be-05d2-482d-82d7-c7c85b287cf2\scratch\mongo && node test-start.js"

timeout /t 3 /nobreak >nul

echo [2/3] Starting Backend API Server (Port 5000)...
start "Backend API" cmd /k "cd /d %~dp0Backend && node server.js"

timeout /t 2 /nobreak >nul

echo [3/3] Starting Frontend Vite Server (Port 5173)...
start "Frontend Storefront" cmd /k "cd /d %~dp0Frontend && npm run dev"

echo ========================================================
echo Services are launching in separate windows:
echo - Frontend: http://localhost:5173
echo - Backend:  http://localhost:5000/api/health
echo ========================================================
pause

