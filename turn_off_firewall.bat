@echo off
NET SESSION >nul 2>&1
IF %ERRORLEVEL% NEQ 0 (
    echo This script requires Administrator privileges.
    echo Please right-click locally on this file and select "Run as Administrator".
    pause
    exit /b
)

echo Disabling Windows Firewall...
NetSh Advfirewall set allprofiles state off
echo.
echo Firewall Disabled.
echo.
echo WARNING: Your computer is now more vulnerable.
echo It is recommended to re-enable it later using: NetSh Advfirewall set allprofiles state on
pause
