@echo off
setlocal
cd /d "%~dp0"

echo Menyalakan Backend Laravel di jendela baru...
start "Last Surprise Backend (Laravel)" cmd /k "cd /d %~dp0backend && start.bat"

echo.
echo ========================================================
echo   Last Surprise Full-Stack
echo   Frontend : http://localhost:5173
echo   Backend  : http://127.0.0.1:8000/api
echo ========================================================
echo Pastikan MySQL di XAMPP Control Panel sudah Start.
echo.

npm run dev
