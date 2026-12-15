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
    echo Pastikan XAMPP atau PHP 8.2+ sudah terpasang.
    pause
    exit /b 1
)

echo Menggunakan PHP: %PHP_BIN%

if not exist "vendor\autoload.php" (
    echo Menginstall dependency Composer...
    call composer install --no-interaction
    if errorlevel 1 (
        echo [ERROR] composer install gagal.
        pause
        exit /b 1
    )
)

if not exist ".env" (
    echo Membuat file .env dari .env.example...
    copy /y ".env.example" ".env" >nul
    "%PHP_BIN%" artisan key:generate --ansi
    if errorlevel 1 (
        echo [ERROR] Gagal membuat APP_KEY.
        pause
        exit /b 1
    )
)

echo Mengecek / membuat database MySQL...
"%PHP_BIN%" artisan db:create
if errorlevel 1 (
    echo.
    echo [ERROR] Pastikan MySQL di XAMPP sudah Start ^(port 3306^).
    echo Jika masih gagal, cek apakah service MySQL Server 8.0 sedang memakai port 3306.
    pause
    exit /b 1
)

echo Menjalankan migrasi database...
"%PHP_BIN%" artisan migrate --force
if errorlevel 1 (
    echo [ERROR] Migrasi database gagal.
    pause
    exit /b 1
)

echo Menjalankan seeder katalog dan akun demo...
"%PHP_BIN%" artisan db:seed --force
if errorlevel 1 (
    echo [ERROR] Seeding database gagal.
    pause
    exit /b 1
)

echo.
echo ========================================================
echo   Last Surprise API siap digunakan!
echo   Base URL   : http://127.0.0.1:8000/api
echo   Produk     : http://127.0.0.1:8000/api/products
echo   Akun Demo  : demo / demo@lastsurprise.test
echo   Password   : password
echo ========================================================
echo Tekan Ctrl+C untuk menghentikan server.
echo.

"%PHP_BIN%" artisan serve --host=127.0.0.1 --port=8000
