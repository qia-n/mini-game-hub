@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo 没有找到 Node.js，请先安装 Node.js 后再双击本文件。
  pause
  exit /b 1
)
node server\lan-server.js
pause
