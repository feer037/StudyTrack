@echo off
title StudyTrack
echo.
echo  Liberando puertos...
for /f "tokens=5" %%a in ('netstat -aon ^| find ":3001 " ^| find "LISTENING"') do taskkill /PID %%a /F >nul 2>&1
for /f "tokens=5" %%a in ('netstat -aon ^| find ":5173 " ^| find "LISTENING"') do taskkill /PID %%a /F >nul 2>&1
echo  Iniciando StudyTrack...
echo.

cd /d "%~dp0server"
start "StudyTrack - Backend" cmd /k "npm run dev"

timeout /t 2 /nobreak >nul

cd /d "%~dp0client"
start "StudyTrack - Frontend" cmd /k "npm run dev"

timeout /t 4 /nobreak >nul

start http://localhost:5173

echo  App opened at http://localhost:5173
echo.
