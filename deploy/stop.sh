#!/bin/bash

APP_DIR=$(cd "$(dirname "$0")/.." && pwd)
LOG_DIR="$APP_DIR/logs"

echo "=========================================="
echo "    AZKPOP 一键停止"
echo "=========================================="
echo ""

stop_service() {
    local pid_file="$1"
    local service_name="$2"
    
    if [ -f "$pid_file" ]; then
        local pid=$(cat "$pid_file")
        if kill -0 "$pid" 2>/dev/null; then
            kill "$pid"
            echo "✓ $service_name 已停止 (PID: $pid)"
        else
            echo "⚠ $service_name 进程不存在"
        fi
        rm -f "$pid_file"
    else
        echo "⚠ $service_name PID 文件不存在"
    fi
}

stop_service "$LOG_DIR/frontend.pid" "前端服务"
stop_service "$LOG_DIR/backend.pid" "后端服务"
stop_service "$LOG_DIR/login.pid" "登录服务"

echo ""
echo "=========================================="
echo "    所有服务已停止！"
echo "=========================================="