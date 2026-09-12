#!/bin/bash

# AZKPOP 卸载脚本
# 使用方法: bash uninstall.sh

set -e

echo "=========================================="
echo "    AZKPOP 卸载脚本"
echo "=========================================="
echo ""

# 停止服务
echo "正在停止服务..."
sudo systemctl stop azkpop.service 2>/dev/null || true
sudo systemctl stop azkpop-backend.service 2>/dev/null || true
sudo systemctl stop azkpop-login.service 2>/dev/null || true

# 禁用服务开机自启
echo "正在禁用开机自启..."
sudo systemctl disable azkpop.service 2>/dev/null || true
sudo systemctl disable azkpop-backend.service 2>/dev/null || true
sudo systemctl disable azkpop-login.service 2>/dev/null || true

# 删除服务文件
echo "正在删除服务文件..."
sudo rm -f /etc/systemd/system/azkpop.service
sudo rm -f /etc/systemd/system/azkpop-backend.service
sudo rm -f /etc/systemd/system/azkpop-login.service

# 重新加载 systemd
sudo systemctl daemon-reload

echo ""
echo "=========================================="
echo "    卸载完成！"
echo "=========================================="
echo ""
echo "注意：项目文件和数据文件未被删除，如需完全清理请手动删除项目目录"
echo ""
