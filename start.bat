@echo off
title UnnamedTech Support Bot
color 0A

echo ========================================
echo   UnnamedTech Support Bot
echo ========================================
echo.

:loop
echo [%date% %time%] Starting bot...
node bot.js

echo.
echo [%date% %time%] Bot stopped. Restarting in 5 seconds...
timeout /t 5 /nobreak >nul
goto loop
