#!/bin/bash

# AZKPOP 更新脚本
# 使用方法: bash update.sh

set -e

APP_DIR=$(pwd)

echo "=========================================="
echo "    AZKPOP 更新脚本"
echo "=========================================="
echo ""

# 停止服务
echo "正在停止服务..."
sudo systemctl stop azkpop.service

# 拉取最新代码（如果是 git 仓库）
if [ -d ".git" ]; then
    echo "正在拉取最新代码..."
    git pull
fi

# 更新依赖
echo "正在更新前端依赖..."
cd "$APP_DIR"
npm install

echo "正在更新后端依赖..."
cd "$APP_DIR/server"
npm install

echo "正在更新登录服务依赖..."
cd "$APP_DIR/Login"
npm install

# 重新构建前端
echo "正在重新构建前端..."
cd "$APP_DIR"
npm run build

# 启动服务
echo "正在启动服务..."
sudo systemctl start azkpop.service

echo ""
echo "=========================================="
echo "    更新完成！"
echo "=========================================="
echo ""
