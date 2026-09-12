# AZKPOP · K-Pop 流媒体播放器

一款专注于 K-Pop 音乐的现代化流媒体播放器 Web 应用，支持专辑 / 歌手浏览、歌单收藏、在线播放，并提供配套的独立账号系统与 Android 端（Capacitor）。

## ✨ 功能特性

- **音乐库浏览** — 专辑、歌手、曲目结构化展示
- **在线播放** — 支持进度、音量、上下曲、播放模式
- **收藏与歌单** — 曲目 / 专辑 / 歌手收藏，自建歌单
- **账号体系** — 内置独立用户中心（`Login/`），并与 Azapp 统一认证打通（OAuth 授权码登录）
- **移动端** — 基于 Capacitor 打包 Android App，可同步构建
- **部署脚本** — 自带 `deploy/` 服务化配置与 `Dockerfile`

## 🧱 技术栈

| 层 | 选型 |
|---|---|
| 前端 | React 18 + TypeScript + Vite |
| 样式 | Tailwind CSS + PostCSS |
| 状态 | Zustand |
| 路由 | React Router |
| 后端 | Node.js + Express（`server/`） |
| 账号 | 独立登录服务（`Login/`）+ OAuth 2.0 |
| 移动端 | Capacitor（Android） |

## 📁 目录结构

```
azkpop/
├── src/                 # 前端源码（页面 / 组件 / 状态 / 请求）
├── public/              # 静态资源
├── server/              # 音乐与用户后端（API、静态资源服务）
├── Login/               # 独立账号系统（注册 / 登录 / 会话 / OAuth 客户端）
├── deploy/              # systemd 服务与部署脚本
├── Dockerfile           # 容器构建
├── index.html           # 前端入口
└── package.json
```

## 🚀 快速开始

```bash
npm install
npm run dev            # 前端开发服务器（Vite）

node server/server.js  # 音乐 / 用户后端
node Login/server.js   # 账号服务（可选，需要独立登录时）
```

构建与 Android 打包：

```bash
npm run build             # 产出 dist/
npm run android:sync      # 同步到 Android 工程
npm run android:build     # 打 Debug 包
```

## ⚙️ 环境变量

前端 `.env`：

| 变量 | 说明 |
|---|---|
| `VITE_API_URL` | 后端 API 地址 |
| `VITE_LOGIN_URL` | 账号服务地址 |

服务端与账号服务见 `Login/.env.example`（端口、数据目录、静态资源目录、日志目录、Cookie 域、OAuth 客户端等）。

## 📌 说明

仓库已移除音频（FLAC）、封面图、字体等媒体文件与 `.env` 密钥配置，因此**播放功能需要你自行往资源目录放入音频文件**后才能正常工作；代码与接口逻辑完整保留。

## 📄 License

MIT
