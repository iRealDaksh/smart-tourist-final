@echo off
echo ========================================
echo Starting ML-Integrated STTSE System
echo ========================================

echo.
echo [1/3] Starting AI Service (Port 5000)...
start "AI Service" cmd /k "cd /d %~dp0 && python ai_service.py"

echo.
echo [2/3] Waiting for AI Service to initialize...
timeout /t 5 /nobreak > nul

echo.
echo [3/3] Starting Frontend Server (Port 3000)...
start "Frontend Server" cmd /k "cd /d %~dp0\frontend && npm start"

echo.
echo ========================================
echo ML-Integrated STTSE System Started!
echo ========================================
echo.
echo Services:
echo - AI Service: http://localhost:5000
echo - Frontend: http://localhost:3000
echo - ML Monitor: http://localhost:3000/ml-monitor
echo.
echo Press any key to stop all services...
pause > nul

echo.
echo Stopping all services...
taskkill /f /im python.exe 2>nul
taskkill /f /im node.exe 2>nul
echo All services stopped.
pause
