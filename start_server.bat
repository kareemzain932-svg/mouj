@echo off
taskkill /F /IM node.exe /T >nul 2>&1
echo Starting Hotel Management Server...
cd server
if not exist node_modules (
    echo Installing dependencies...
    call npm install
)

echo.
echo ===================================================
echo   Hotel Management System is Starting...
echo   Please wait while we launch the browser.
echo ===================================================
echo.

:: Launch browser in background after 4 seconds
:: Launch Chrome in App Mode (No address bar) after 4 seconds to ensure server is ready
start /B cmd /c "timeout /t 4 >nul & start "" chrome --app=http://localhost:3000"

:: Start Node.js Server
node server.js
pause
