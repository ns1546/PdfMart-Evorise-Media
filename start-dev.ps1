# PowerShell launcher for Fullstack MERN E-Commerce
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "Starting Fullstack MERN E-Commerce Application" -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan

$root = $PSScriptRoot

Write-Host "[1/3] Starting MongoDB Daemon (Port 27017)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd 'C:\Users\User\.gemini\antigravity\brain\ee86b8be-05d2-482d-82d7-c7c85b287cf2\scratch\mongo'; node test-start.js"

Start-Sleep -Seconds 3

Write-Host "[2/3] Starting Backend API Server (Port 5000)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\Backend'; node server.js"

Start-Sleep -Seconds 2

Write-Host "[3/3] Starting Frontend Vite Server (Port 5173)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\Frontend'; npm run dev"

Write-Host "========================================================" -ForegroundColor Green
Write-Host "All services started successfully!" -ForegroundColor Green
Write-Host "Frontend: http://localhost:5173" -ForegroundColor Green
Write-Host "Backend:  http://localhost:5000/api/health" -ForegroundColor Green
Write-Host "========================================================" -ForegroundColor Green

