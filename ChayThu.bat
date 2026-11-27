@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ===============================================
echo   CHI TIEU GIA DINH - ban web (chay thu tren may)
echo   Dia chi: http://localhost:8123
echo   Giu cua so nay mo trong luc dung. Dong cua so = tat.
echo ===============================================
start "" http://localhost:8123
where py >nul 2>nul && (py -m http.server 8123 --bind 127.0.0.1 & goto :eof)
python -m http.server 8123 --bind 127.0.0.1
if errorlevel 1 (
  echo.
  echo Khong tim thay Python. Hay chay 1_CaiDat.bat cua ban cu truoc, hoac dua ung dung len mang theo HUONG_DAN.md.
  pause
)
