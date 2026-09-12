#!/bin/bash

APP_DIR=$(cd "$(dirname "$0")/.." && pwd)
LOG_DIR="$APP_DIR/logs"

mkdir -p "$LOG_DIR"

echo "=========================================="
echo "    AZKPOP 一键启动"
echo "=========================================="
echo ""

if ! command -v node &> /dev/null; then
    echo "错误: 未找到 Node.js"
    exit 1
fi

echo "✓ Node.js 版本: $(node -v)"
echo ""

echo "正在启动后端服务..."
cd "$APP_DIR/server"
nohup node server.js > "$LOG_DIR/backend.log" 2>&1 &
BACKEND_PID=$!
echo "✓ 后端服务已启动 (PID: $BACKEND_PID)"
sleep 2

echo "正在启动登录服务..."
cd "$APP_DIR/Login"
nohup node server.js > "$LOG_DIR/login.log" 2>&1 &
LOGIN_PID=$!
echo "✓ 登录服务已启动 (PID: $LOGIN_PID)"
sleep 2

echo "正在启动前端服务..."
cd "$APP_DIR"
nohup npm run preview -- --host 0.0.0.0 --port 5173 > "$LOG_DIR/frontend.log" 2>&1 &
FRONTEND_PID=$!
echo "✓ 前端服务已启动 (PID: $FRONTEND_PID)"
sleep 3

echo "$BACKEND_PID" > "$LOG_DIR/backend.pid"
echo "$LOGIN_PID" > "$LOG_DIR/login.pid"
echo "$FRONTEND_PID" > "$LOG_DIR/frontend.pid"

echo ""
echo "=========================================="
echo "    所有服务已在后台启动！"
echo "=========================================="
echo ""
echo "服务状态："
echo "  后端服务: http://localhost:3001"
echo "  登录服务: http://localhost:3000"
echo "  前端服务: http://localhost:5173"
echo ""
echo "日志文件："
echo "  后端日志: $LOG_DIR/backend.log"
echo "  登录日志: $LOG_DIR/login.log"
echo "  前端日志: $LOG_DIR/frontend.log"
echo ""
echo "停止服务命令："
echo "  bash deploy/stop.sh"
echo ""

if [ -n "$DISPLAY" ]; then
    echo "终端窗口将在3秒后关闭..."
    sleep 3
    exit 0
fi
