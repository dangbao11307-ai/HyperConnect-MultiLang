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
title Cai Dat Da Ngon Ngu (Tieng Viet + English) - Xiaomi HyperConnect 2.0.5.610

set "TARGET_DIR=C:\Program Files\MI\HyperConnect\2.0.5.610"
set "BUILD_DIR=%~dp0build"

echo ====================================================================
echo   CAI DAT GOI DA NGON NGU XIAOMI HYPERCONNECT (INTERCONNECTIVITY)
echo   Phien ban: 2.0.5.610  ^|  Ho tro: Tieng Viet / English / Tieng Trung
echo ====================================================================
echo.

if not exist "%TARGET_DIR%\hyperConnect.exe" (
    echo [LOI] Khong tim thay thu muc cai dat: "%TARGET_DIR%"
    pause
    exit /b 1
)

if not exist "%BUILD_DIR%\app.asar" (
    echo [LOI] Khong tim thay file goi ngon ngu: "%BUILD_DIR%\app.asar"
    pause
    exit /b 1
)

if not exist "%BUILD_DIR%\hyperConnect.exe" (
    echo [LOI] Khong tim thay file thuc thi: "%BUILD_DIR%\hyperConnect.exe"
    pause
    exit /b 1
)

echo [1/4] Dang dong Xiaomi HyperConnect de cap nhat...
taskkill /F /IM hyperConnect.exe >nul 2>&1
timeout /t 2 /nobreak >nul

echo [2/4] Dang sao luu ban goc (.bak)...
if not exist "%TARGET_DIR%\hyperConnect.exe.bak" (
    copy /Y "%TARGET_DIR%\hyperConnect.exe" "%TARGET_DIR%\hyperConnect.exe.bak" >nul
    if %errorLevel% neq 0 (
        echo [LOI] Khong the sao luu hyperConnect.exe! Hay thu dong ung dung va chay lai.
        pause
        exit /b 1
    )
    echo       Da tao ban sao luu hyperConnect.exe.bak
) else (
    echo       Da co san ban sao luu hyperConnect.exe.bak
)

if not exist "%TARGET_DIR%\resources\app.asar.bak" (
    copy /Y "%TARGET_DIR%\resources\app.asar" "%TARGET_DIR%\resources\app.asar.bak" >nul
    if %errorLevel% neq 0 (
        echo [LOI] Khong the sao luu app.asar!
        pause
        exit /b 1
    )
    echo       Da tao ban sao luu resources\app.asar.bak
) else (
    echo       Da co san ban sao luu resources\app.asar.bak
)

echo [3/4] Dang cai dat goi da ngon ngu (Tieng Viet + English)...
copy /Y "%BUILD_DIR%\hyperConnect.exe" "%TARGET_DIR%\hyperConnect.exe" >nul
if %errorLevel% neq 0 (
    echo [LOI] Khong the ghi de hyperConnect.exe ^(co the file dang bi khoa^).
    pause
    exit /b 1
)

copy /Y "%BUILD_DIR%\app.asar" "%TARGET_DIR%\resources\app.asar" >nul
if %errorLevel% neq 0 (
    echo [LOI] Khong the ghi de resources\app.asar! Dang khoi phuc ban goc...
    copy /Y "%TARGET_DIR%\hyperConnect.exe.bak" "%TARGET_DIR%\hyperConnect.exe" >nul
    pause
    exit /b 1
)

echo [4/4] Cai dat HOAN TAT! Dang mo lai Ket noi Xiaomi (Interconnectivity)...
explorer.exe "%TARGET_DIR%\hyperConnect.exe"

echo.
echo ====================================================================
echo   THANH CONG! Ung dung da mo voi giao dien Tieng Viet.
echo   Dai ca co the doi qua lai Tieng Viet / English / Tieng Trung tai:
echo   Cai dat (Settings) -^> Chung (General) -^> Ngon ngu hien thi
echo ====================================================================
echo.
timeout /t 5
exit /b 0
