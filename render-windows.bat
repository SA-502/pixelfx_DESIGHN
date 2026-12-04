@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js is not installed. Get the LTS version from https://nodejs.org then run this again. & pause & exit /b 1)
set TARGET=%~1
if "%TARGET%"=="" set TARGET=*
echo Rendering "%TARGET%" on all cores...
node tools\render-par.mjs "%TARGET%" --sheet --gif
echo.
echo Results are in the records folder.
pause
