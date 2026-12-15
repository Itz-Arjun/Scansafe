@echo off
setlocal
cd /d "%~dp0"

title ScanSafe - Product Authentication and Traceability System
color 0E

echo ================================================================
echo   SCANSAFE - QR-Based Product Authentication and Traceability
echo ================================================================
echo.

:: 1. Check if Node.js is installed
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not found in your system PATH!
    echo Please install Node.js v18 or higher from https://nodejs.org/
    echo.
    pause
    exit /b 1
)

:: 2. Ensure environment configuration exists
if not exist ".env.local" (
    echo Setting up local environment configuration...
    if exist ".env.example" (
        copy ".env.example" ".env.local" >nul 2>nul
    )
)

if not exist ".env.local" (
    echo JWT_SECRET=scansafe_jwt_super_secret_local_dev_key_2026 > .env.local
    echo QR_SIGNING_SECRET=scansafe_qr_hmac_sha256_local_dev_key_2026 >> .env.local
)

:: 3. Check and install dependencies if missing
if not exist "node_modules\" (
    echo Dependencies not detected. Running npm install...
    call npm install
    if %errorlevel% neq 0 (
        echo.
        echo [ERROR] Failed to install dependencies.
        pause
        exit /b 1
    )
)

:: 4. Clear stale .next cache to prevent Next.js "missing required error components" error
if exist ".next\" (
    echo Cleaning previous .next cache...
    rmdir /s /q ".next" >nul 2>nul
)

echo.
echo [INFO] Starting ScanSafe server on http://localhost:3000 ...
echo [INFO] Press Ctrl+C in this terminal window anytime to stop the server.
echo.

:: Open default browser after 5 seconds in background
start "" cmd /c "timeout /t 5 /nobreak >nul && start http://localhost:3000"

:: Start the Next.js development server
call npm run dev

if %errorlevel% neq 0 (
    echo.
    echo [INFO] Server stopped.
)

pause
