@echo off
setlocal

:: ─────────────────────────────────────────────────────────────────────────────
:: Launcher: EMC Admission Operan — Offline Mode dengan TrakCare Sync
:: File ini membuka emc-admission-app.html di Chrome dengan CORS dinonaktifkan
:: agar sinkronisasi data TrakCare (apps.emc.id) dapat berjalan secara offline.
::
:: PERINGATAN: Gunakan window Chrome ini HANYA untuk aplikasi IPAW.
::             Jangan gunakan untuk browsing internet biasa.
:: ─────────────────────────────────────────────────────────────────────────────

:: Path ke file HTML (harus satu folder dengan file .bat ini)
set "APP_HTML=%~dp0emc-admission-app.html"

if not exist "%APP_HTML%" (
  echo ERROR: File emc-admission-app.html tidak ditemukan.
  echo Pastikan file .bat dan file .html berada di folder yang sama.
  pause
  exit /b 1
)

:: Cari instalasi Chrome secara otomatis
set "CHROME_EXE="
for %%i in (
  "%ProgramFiles%\Google\Chrome\Application\chrome.exe"
  "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
  "%LocalAppData%\Google\Chrome\Application\chrome.exe"
  "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
  "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
) do (
  if not defined CHROME_EXE (
    if exist %%i set "CHROME_EXE=%%i"
  )
)

if not defined CHROME_EXE (
  echo ERROR: Chrome atau Edge tidak ditemukan secara otomatis.
  echo Edit baris di bawah ini sesuai lokasi instalasi browser Anda:
  echo   set "CHROME_EXE=C:\Path\To\chrome.exe"
  pause
  exit /b 1
)

:: Profil khusus di folder Temp agar tidak mengganggu profil browser utama
set "PROFILE_DIR=%TEMP%\ipaw-offline-profile"

echo Membuka EMC Admission Operan (Offline Mode)...
echo Browser : %CHROME_EXE%
echo Profil  : %PROFILE_DIR%
echo.

start "" "%CHROME_EXE%" ^
  --disable-web-security ^
  --allow-file-access-from-files ^
  --disable-features=IsolateOrigins,site-per-process ^
  --user-data-dir="%PROFILE_DIR%" ^
  "%APP_HTML%"

endlocal
