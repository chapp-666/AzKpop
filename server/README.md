# AZKPOP 专辑文件存储系统

## 📋 系统概述

本系统将专辑文件存储从浏览器 localStorage 迁移到服务器本地文件系统，解决了文件持久化存储的问题。

## 🎯 核心功能

- ✅ **本地文件系统存储**: 所有专辑音频和图片文件存储在服务器本地
- ✅ **按专辑分目录**: 每个专辑有独立的文件夹
- ✅ **RESTful API**: 提供完整的文件管理接口
- ✅ **文件管理界面**: 管理后台提供可视化文件管理
- ✅ **实时存储统计**: 显示存储空间使用情况

## 📁 目录结构

```
Azkpop/
├── server/
│   ├── public/
│   │   └── assets/
│   │       └── albums/          ← 专辑文件存储目录
│   │           ├── album-xxx1/
│   │           │   ├── song1.mp3
│   │           │   └── cover.jpg
│   │           ├── album-xxx2/
│   │           │   ├── track1.mp3
│   │           │   └── cover.png
│   │           └── ...
│   ├── server.js                 ← 后端服务主文件
│   ├── package.json
│   └── start.bat                 ← Windows 启动脚本
└── src/
    ├── components/
    │   └── admin/
    │       └── AddAlbumModal.tsx ← 修改为使用后端 API
    ├── pages/
    │   └── AdminDashboard.tsx   ← 新增文件管理界面
    └── utils/
        └── albumFileManager.ts   ← API 客户端工具
```

## 🚀 启动步骤

### 1. 启动后端服务器

**方式一：使用启动脚本（推荐）**
```bash
cd server
start.bat
```

**方式二：手动启动**
```bash
cd server
npm install      # 首次运行需要安装依赖
npm start       # 或 node server.js
```

后端服务器将启动在 `http://localhost:3001`

### 2. 启动前端开发服务器

```bash
# 在项目根目录
npm run dev
```

前端应用将启动在 `http://localhost:5173`

## 📡 API 端点

| 方法   | 端点                        | 功能              |
|--------|-----------------------------|-------------------|
| POST   | `/api/albums`               | 创建新专辑文件夹   |
| POST   | `/api/albums/:id/upload`    | 上传文件到专辑     |
| GET    | `/api/albums`               | 获取所有专辑列表    |
| GET    | `/api/albums/:id/files`     | 获取专辑文件列表    |
| DELETE | `/api/albums/:id`           | 删除专辑文件夹     |
| DELETE | `/api/albums/:id/files/:name` | 删除指定文件      |
| GET    | `/api/storage-info`         | 获取存储信息       |

## 💡 使用说明

### 上传新专辑

1. 访问管理后台 `/admin`
2. 点击「专辑管理」→「添加专辑」
3. 填写专辑信息并上传音频文件和封面图片
4. 系统自动创建专辑文件夹并保存文件

### 管理文件

1. 访问管理后台 `/admin`
2. 点击「文件管理」标签
3. 左侧显示所有专辑文件夹列表
4. 点击专辑名称查看该专辑的所有文件
5. 可以查看文件详情或删除文件

### 文件访问

上传的文件通过以下 URL 访问：
- 音频文件: `http://localhost:3001/assets/albums/{albumId}/{filename}`
- 图片文件: `http://localhost:3001/assets/albums/{albumId}/{filename}`

## ⚙️ 配置说明

### 存储路径配置

默认存储路径：`server/public/assets/albums`

如需修改，在 `server/server.js` 中找到：
```javascript
const ALBUMS_DIR = path.join(__dirname, 'public', 'assets', 'albums');
```

### 上传限制

- 单个文件最大: 50MB
- 支持音频格式: MP3, WAV, FLAC, M4A, OGG
- 支持图片格式: JPG, PNG, WebP, GIF

如需修改限制，编辑 `server/server.js` 中的 Multer 配置：
```javascript
limits: {
  fileSize: 50 * 1024 * 1024  // 50MB
}
```

## 🔧 故障排除

### 问题：后端服务器启动失败

**检查项：**
1. 端口 3001 是否被占用
   ```bash
   netstat -ano | findstr :3001
   ```
2. Node.js 版本是否支持（需要 v14+）
   ```bash
   node --version
   ```

### 问题：文件上传失败

**检查项：**
1. 后端服务器是否正在运行
2. 存储目录是否存在并有写入权限
3. 文件大小是否超过限制

### 问题：文件无法播放

**检查项：**
1. 专辑数据中的文件 URL 是否正确
2. 后端服务器是否正在运行
3. 文件是否被误删除

## 📊 监控和维护

### 查看存储统计

访问 `http://localhost:3001/api/storage-info` 获取：
- 总存储路径
- 已用空间
- 专辑数量

### 手动清理

如需清理所有专辑文件：
```bash
# 方式一：通过界面
管理后台 → 文件管理 → 清空所有文件（谨慎使用）

# 方式二：手动删除
rm -rf server/public/assets/albums/*
```

## 🔐 安全建议

1. **生产环境**：添加身份验证和权限控制
2. **文件验证**：增加文件类型和内容的严格验证
3. **存储限制**：根据磁盘空间设置合理的存储上限
4. **定期备份**：定期备份 `server/public/assets` 目录
5. **访问控制**：限制 API 访问频率，防止滥用

## 📝 升级说明

如果从 localStorage 迁移：
1. 确保后端服务器正常运行
2. 访问 `/admin` → 「文件管理」
3. 确认新上传的文件已存储到本地目录
4. 原有 localStorage 中的数据不受影响

## 🤝 技术支持

如遇到问题，请检查：
1. 后端服务器日志输出
2. 浏览器控制台错误信息
3. 网络请求是否正常（浏览器 F12 → Network）

---

**创建时间**: 2024年
**版本**: 1.0
