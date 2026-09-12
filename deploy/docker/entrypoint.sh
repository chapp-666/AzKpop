#!/bin/sh

set -e

APP_DIR=$(pwd)

echo "========================================"
echo "🎵 AZKPOP 启动脚本"
echo "========================================"
echo "工作目录: $APP_DIR"
echo "========================================"

echo "📦 安装前端依赖..."
cd $APP_DIR
npm install

echo "📦 安装后端依赖..."
cd $APP_DIR/server
npm install

echo "📦 安装登录服务依赖..."
cd $APP_DIR/Login
npm install

echo "🏗️  构建前端..."
cd $APP_DIR
npm run build

echo "📁 创建数据目录..."
mkdir -p $APP_DIR/server/data
mkdir -p $APP_DIR/server/public/assets/albums
mkdir -p $APP_DIR/server/public/artists
mkdir -p $APP_DIR/Login/data

if [ ! -f $APP_DIR/server/data/albums.json ]; then
    echo '{"albums": [], "tracks": []}' > $APP_DIR/server/data/albums.json
    echo "✅ 创建 albums.json"
fi

if [ ! -f $APP_DIR/server/data/scan-report.json ]; then
    echo '{"scanTime": "'$(date -u +%Y-%m-%dT%H:%M:%SZ)'", "albums": [], "summary": {"totalAlbums": 0, "totalFiles": 0, "totalAudioFiles": 0, "totalImageFiles": 0, "totalMetaFiles": 0, "totalSize": 0}}' > $APP_DIR/server/data/scan-report.json
    echo "✅ 创建 scan-report.json"
fi

if [ ! -f $APP_DIR/Login/data/users.json ]; then
    echo '[]' > $APP_DIR/Login/data/users.json
    echo "✅ 创建 users.json"
fi

if [ ! -f $APP_DIR/Login/data/sessions.json ]; then
    echo '[]' > $APP_DIR/Login/data/sessions.json
    echo "✅ 创建 sessions.json"
fi

if [ ! -f $APP_DIR/Login/data/email_verifications.json ]; then
    echo '[]' > $APP_DIR/Login/data/email_verifications.json
    echo "✅ 创建 email_verifications.json"
fi

if [ ! -f $APP_DIR/Login/data/user_logs.json ]; then
    echo '[]' > $APP_DIR/Login/data/user_logs.json
    echo "✅ 创建 user_logs.json"
fi

echo "========================================"
echo "🚀 启动所有服务..."
echo "========================================"

cd $APP_DIR

npm run preview &
PREVIEW_PID=$!
echo "✅ 前端服务已启动 (PID: $PREVIEW_PID)"

cd $APP_DIR/server
npm start &
SERVER_PID=$!
echo "✅ 后端服务已启动 (PID: $SERVER_PID)"

cd $APP_DIR/Login
npm start &
LOGIN_PID=$!
echo "✅ 登录服务已启动 (PID: $LOGIN_PID)"

echo "========================================"
echo "🎉 所有服务启动完成!"
echo "========================================"

wait $PREVIEW_PID $SERVER_PID $LOGIN_PID