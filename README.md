# AZKPOP - K-Pop 音乐流媒体播放器

![AZKPOP](public/icon.png)

一款专注于 K-Pop 音乐的现代化流媒体播放器 Web 应用。

## ✨ 功能特性

- 🎧 **音乐播放** - 支持 MP3/FLAC 格式，配备波形可视化效果
- 📀 **专辑管理** - 专辑浏览、详情查看、文件上传，支持 WebP 图片格式
- 👤 **用户系统** - JWT 认证登录、个人中心、收藏管理
- 🏆 **排行榜** - 歌曲播放排名展示
- 🎨 **管理后台** - 数据概览、服务器监控、审核管理

## 🛠️ 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | React 18 + TypeScript + Vite 6 |
| 样式 | Tailwind CSS 3 |
| 状态管理 | Zustand |
| 路由 | React Router DOM 7 |
| 图表 | Recharts |
| 动画 | Framer Motion |
| 后端 | Node.js + Express |
| 认证 | JWT |

## 🚀 快速开始

### 环境要求

- Node.js 18+
- npm 或 yarn

### 启动服务

```bash
# 安装前端依赖
npm install

# 安装后端依赖
cd server && npm install

# 安装登录服务依赖
cd ../Login && npm install

# 启动后端服务（端口 3001）
cd ../server && node server.js

# 启动登录服务（端口 3000）
cd ../Login && node server-json.js

# 启动前端服务（端口 5173）
npm run dev
```

### 访问地址

- 前端: http://localhost:5173
- 后端 API: http://localhost:3001
- 登录服务: http://localhost:3000

## 📁 项目结构

```
Azkpop/
├── src/          # 前端源码
│   ├── components/   # UI组件
│   ├── pages/        # 页面
│   ├── stores/       # 状态管理
│   └── mocks/        # 模拟数据
├── server/       # 后端API服务
│   ├── data/         # 数据文件
│   └── public/       # 静态资源
├── Login/        # 用户认证服务
│   ├── models/       # 数据模型
│   └── routes/       # 认证路由
├── deploy/       # 部署脚本
└── public/       # 前端静态资源
```

## 📊 当前数据

- 专辑数量: 5
- 歌曲数量: 19
- 总文件大小: ~217MB

## 📝 操作指南

详细的操作指南请查看 [OPERATION_GUIDE.md](OPERATION_GUIDE.md)。

## 🚀 部署到 Linux 服务器

一键部署脚本已提供，支持开机自启和自动重启功能。

```bash
bash deploy/install.sh
```

详细部署说明请查看 [deploy/README.md](deploy/README.md)。

## 📄 许可证

MIT License
