@echo off
REM KaamSetu Admin Panel setup (Windows)
REM Pehle Node.js chahiye: https://nodejs.org
REM Agar Windows "Windows protected your PC" dikhaye to "More info" > "Run anyway" dabao.
cd /d %~dp0
where node >nul 2>nul
if errorlevel 1 (
  echo  [ERROR] Node.js nahi mila. https://nodejs.org se install karke dobara chalao.
  pause
  exit /b 1
)
call npm install
echo.
echo  Admin Panel: http://localhost:5174  (Login: admin@kaamsetu.in / admin123)
echo  Backend ke liye pehle backend folder mein setup.bat chalao (port 4100).
echo  Band karne ke liye Ctrl+C.
echo.
call npm start
pause
