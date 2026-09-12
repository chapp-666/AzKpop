@echo off
echo ========================================
echo  AZKPOP 后端服务器启动中...
echo ========================================
echo.

cd /d "%~dp0"

echo [1/2] 正在安装依赖...
call npm install

if %errorlevel% neq 0 (
    echo.
    echo [错误] 依赖安装失败！
    pause
    exit /b 1
)

echo.
echo [2/2] 正在启动服务器...
echo.
node server.js

pause
