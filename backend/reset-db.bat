@echo off
setlocal
cd /d "%~dp0"

set "PHP_BIN="
if exist "C:\xampp\php\php.exe" (
    "C:\xampp\php\php.exe" -r "exit(PHP_VERSION_ID>=80200?0:1);" >nul 2>&1
    if not errorlevel 1 (
        set "PHP_BIN=C:\xampp\php\php.exe"
    )
)

if not defined PHP_BIN (
    where php >nul 2>&1
    if not errorlevel 1 (
        php -r "exit(PHP_VERSION_ID>=80200?0:1);" >nul 2>&1
        if not errorlevel 1 (
            set "PHP_BIN=php"
        )
    )
)

if not defined PHP_BIN (
    echo [ERROR] PHP ^>= 8.2 tidak ditemukan di C:\xampp\php\php.exe maupun di PATH.
    pause
    exit /b 1
)

"%PHP_BIN%" artisan db:create
if errorlevel 1 (
    echo [ERROR] Pastikan MySQL di XAMPP sudah Start ^(port 3306^).
    pause
    exit /b 1
)

echo Mereset database ^(migrate:fresh --seed^)...
"%PHP_BIN%" artisan migrate:fresh --seed --force
if errorlevel 1 (
    echo [ERROR] Reset database gagal.
    pause
    exit /b 1
)

echo Database berhasil direset dan diisi ulang.
pause
