#!/bin/bash

set -e

# AZKPOP 一键部署脚本
# 使用方法: bash install.sh

APP_DIR=$(pwd)
SERVICE_USER=$(whoami)

echo "=========================================="
echo "    AZKPOP 一键部署脚本"
echo "=========================================="
echo ""

# 检查是否在正确的目录
if [ ! -f "$APP_DIR/package.json" ]; then
    echo "错误: 请在项目根目录运行此脚本"
    exit 1
fi

# 检查 Node.js 是否安装
if ! command -v node &> /dev/null; then
    echo "错误: 未找到 Node.js，请先安装 Node.js 18 或更高版本"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "错误: Node.js 版本过低，需要 18 或更高版本"
    exit 1
fi

echo "✓ Node.js 版本检查通过"
echo "  Node.js 版本: $(node -v)"
echo ""

# 安装 npm 依赖
echo "正在安装前端依赖..."
cd "$APP_DIR"
npm install
echo "✓ 前端依赖安装完成"
echo ""

echo "正在安装后端依赖..."
cd "$APP_DIR/server"
npm install
echo "✓ 后端依赖安装完成"
echo ""

echo "正在安装登录服务依赖..."
cd "$APP_DIR/Login"
npm install
echo "✓ 登录服务依赖安装完成"
echo ""

# 构建前端
echo "正在构建前端..."
cd "$APP_DIR"
npm run build
echo "✓ 前端构建完成"
echo ""

# 创建日志目录
mkdir -p "$APP_DIR/logs"
mkdir -p "$APP_DIR/server/public/assets/albums"
mkdir -p "$APP_DIR/Login/data"
echo "✓ 目录结构创建完成"
echo ""

# 配置 systemd 服务
echo "正在配置 systemd 服务..."

# 替换模板中的变量
sed "s|{{APP_DIR}}|$APP_DIR|g; s|{{USER}}|$SERVICE_USER|g" "$APP_DIR/deploy/azkpop.service.template" > "$APP_DIR/deploy/azkpop.service"
sed "s|{{APP_DIR}}|$APP_DIR|g; s|{{USER}}|$SERVICE_USER|g" "$APP_DIR/deploy/azkpop-backend.service" > "$APP_DIR/deploy/azkpop-backend.tmp"
sed "s|{{APP_DIR}}|$APP_DIR|g; s|{{USER}}|$SERVICE_USER|g" "$APP_DIR/deploy/azkpop-login.service" > "$APP_DIR/deploy/azkpop-login.tmp"

# 复制服务文件
sudo cp "$APP_DIR/deploy/azkpop.service" /etc/systemd/system/azkpop.service
sudo cp "$APP_DIR/deploy/azkpop-backend.tmp" /etc/systemd/system/azkpop-backend.service
sudo cp "$APP_DIR/deploy/azkpop-login.tmp" /etc/systemd/system/azkpop-login.service

# 清理临时文件
rm -f "$APP_DIR/deploy/azkpop-backend.tmp" "$APP_DIR/deploy/azkpop-login.tmp"

# 重新加载 systemd
sudo systemctl daemon-reload

# 启用服务开机自启
sudo systemctl enable azkpop.service
sudo systemctl enable azkpop-backend.service
sudo systemctl enable azkpop-login.service

echo "✓ systemd 服务配置完成"
echo ""

# 启动服务
echo "正在启动服务..."
sudo systemctl start azkpop.service

echo ""
echo "=========================================="
echo "    部署完成！"
echo "=========================================="
echo ""
echo "服务管理命令："
echo "  查看状态:  sudo systemctl status azkpop"
echo "  查看后端:  sudo systemctl status azkpop-backend"
echo "  查看登录:  sudo systemctl status azkpop-login"
echo ""
echo "  停止服务:  sudo systemctl stop azkpop"
echo "  启动服务:  sudo systemctl start azkpop"
echo "  重启服务:  sudo systemctl restart azkpop"
echo ""
echo "  查看日志:  sudo journalctl -u azkpop -f"
echo "  查看后端日志: sudo journalctl -u azkpop-backend -f"
echo "  查看登录日志: sudo journalctl -u azkpop-login -f"
echo ""
echo "默认端口："
echo "  前端: 5173 (或通过 nginx 反向代理)"
echo "  后端: 3001"
echo "  登录服务: 3000"
echo ""
