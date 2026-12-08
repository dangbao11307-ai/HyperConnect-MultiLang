@echo off
setlocal EnableExtensions

:: Check Administrator privileges; request standard Windows UAC elevation if needed
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo Dang yeu cau quyen Administrator qua Windows UAC...
    powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
    exit /b
)

chcp 65001 >nul
title Khoi Phuc Ban Goc - Xiaomi HyperConnect 2.0.5.610

set "TARGET_DIR=C:\Program Files\MI\HyperConnect\2.0.5.610"

echo ====================================================================
echo   KHOI PHUC BAN GOC XIAOMI HYPERCONNECT 2.0.5.610
echo ====================================================================
echo.

if not exist "%TARGET_DIR%\hyperConnect.exe.bak" (
    echo [THONG BAO] Khong tim thay file sao luu hyperConnect.exe.bak.
    pause
    exit /b 1
)

if not exist "%TARGET_DIR%\resources\app.asar.bak" (
    echo [THONG BAO] Khong tim thay file sao luu resources\app.asar.bak.
    pause
    exit /b 1
)

echo [1/3] Dang dong Xiaomi HyperConnect...
taskkill /F /IM hyperConnect.exe >nul 2>&1
timeout /t 2 /nobreak >nul

echo [2/3] Dang khoi phuc file goc...
copy /Y "%TARGET_DIR%\hyperConnect.exe.bak" "%TARGET_DIR%\hyperConnect.exe" >nul
copy /Y "%TARGET_DIR%\resources\app.asar.bak" "%TARGET_DIR%\resources\app.asar" >nul

echo [3/3] Da khoi phuc thanh cong! Dang mo lai ung dung...
explorer.exe "%TARGET_DIR%\hyperConnect.exe"
timeout /t 4
exit /b 0
