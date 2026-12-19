@echo off
chcp 65001 >nul
setlocal

set "SCRIPT_DIR=%~dp0"
if "%SCRIPT_DIR:~-1%"=="\" set "SCRIPT_DIR=%SCRIPT_DIR:~0,-1%"

set "PS_SCRIPT=%SCRIPT_DIR%\tree.ps1"
set "PROJECT_DIR=%SCRIPT_DIR%"
set "SAVE_TO=%SCRIPT_DIR%\tree-report.txt"

if not exist "%PS_SCRIPT%" (
    echo [ERROR] tree.ps1 not found next to this .bat
    pause
    exit /b 1
)

echo Building project tree...
echo.

powershell -NoProfile -ExecutionPolicy Bypass -File "%PS_SCRIPT%" -Path "%PROJECT_DIR%" -SaveTo "%SAVE_TO%"

echo.
pause
endlocal
