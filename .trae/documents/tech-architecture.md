# AZKPOP 技术架构文档

## 1. 架构设计

```mermaid
flowchart TB
    subgraph Frontend["前端层"]
        A1["React 应用"]
        A2["状态管理 Zustand"]
        A3["路由 React Router"]
    end
    
    subgraph Components["组件层"]
        B1["播放器组件"]
        B2["公告栏组件"]
        B3["推荐模块组件"]
        B4["艺人专区组件"]
        B5["用户信息组件"]
    end
    
    subgraph Services["服务层"]
        C1["音频服务"]
        C2["API 服务"]
        C3["存储服务"]
    end
    
    subgraph Backend["后端层 (预留)"]
        D1["Express API"]
        D2["管理后台 API"]
    end
    
    subgraph Data["数据层"]
        E1["Mock 数据"]
        E2["LocalStorage"]
    end
    
    A1 --> A2
    A1 --> A3
    A1 --> B1
    A1 --> B2
    A1 --> B3
    A1 --> B4
    A1 --> B5
    
    B1 --> C1
    B2 --> C2
    B3 --> C2
    B4 --> C2
    B5 --> C2
    
    C1 --> E2
    C2 --> E1
    C3 --> E2
    
    C2 --> D1
    C2 --> D2
```

---

## 2. 技术说明

### 2.1 前端技术栈
- **框架**：React 18 + TypeScript
- **构建工具**：Vite 5
- **样式方案**：Tailwind CSS 3 + CSS Modules
- **状态管理**：Zustand（轻量级，易于跨端复用）
- **路由**：React Router 6
- **UI 组件**：Headless UI（无样式组件，便于自定义）
- **图标**：Lucide React
- **动画**：Framer Motion
- **音频处理**：Howler.js + Web Audio API（波形可视化）
- **图表**：Recharts（管理后台数据可视化）

### 2.2 初始化工具
- Vite + React + TypeScript 模板

### 2.3 后端技术栈（预留）
- **框架**：Express 4
- **数据库**：SQLite（轻量级，易于桌面端打包）
- **ORM**：Prisma

### 2.4 跨端适配预留
- **桌面端**：Electron（可直接复用前端代码）
- **移动端**：React Native（组件逻辑可复用）

---

## 3. 路由定义

| 路由路径 | 页面名称 | 说明 |
|----------|----------|------|
| `/` | 首页 | 包含公告栏、推荐、艺人专区、用户侧栏 |
| `/album/:id` | 专辑详情页 | 展示专辑信息和歌曲列表 |
| `/artist/:id` | 艺人专区页 | 展示艺人信息和作品 |
| `/user` | 用户中心 | 个人资料和收藏管理 |
| `/user/member` | 会员中心 | 会员状态和权益 |
| `/admin` | 管理后台首页 | 数据概览 |
| `/admin/users` | 用户管理 | 用户列表和管理 |
| `/admin/content` | 内容审核 | 歌曲请求和上传审核 |
| `/admin/monitor` | 服务器监控 | 服务器性能监控 |
| `/search` | 搜索结果页 | 搜索结果展示 |
| `/playlist` | 播放列表页 | 当前播放列表管理 |

---

## 4. API 定义

### 4.1 专辑相关

```typescript
interface Album {
  id: string;
  name: string;
  artist: string;
  artistId: string;
  cover: string;
  releaseDate: string;
  type: 'full' | 'mini' | 'single';
  tracks: Track[];
}

interface Track {
  id: string;
  name: string;
  artist: string;
  albumId: string;
  duration: number;
  audioUrl: string;
  cover: string;
}

// GET /api/albums - 获取专辑列表
// GET /api/albums/:id - 获取专辑详情
// GET /api/albums/new-releases - 获取新发布专辑（公告栏）
```

### 4.2 艺人相关

```typescript
interface Artist {
  id: string;
  name: string;
  avatar: string;
  bio: string;
  fans: number;
  albums: Album[];
  mvs: MV[];
}

interface MV {
  id: string;
  title: string;
  cover: string;
  videoUrl: string;
  views: number;
}

// GET /api/artists - 获取艺人列表
// GET /api/artists/:id - 获取艺人详情
// GET /api/artists/:id/albums - 获取艺人专辑
```

### 4.3 用户相关

```typescript
interface User {
  id: string;
  uid: string;
  nickname: string;
  avatar: string;
  tags: string[];
  isMember: boolean;
  memberExpiry?: string;
  favorites: {
    tracks: string[];
    albums: string[];
    artists: string[];
  };
}

// GET /api/user/profile - 获取用户信息
// PUT /api/user/profile - 更新用户信息
// POST /api/user/request-song - 求歌曲请求
// POST /api/user/upload-song - 上传歌曲
```

### 4.4 推荐相关

```typescript
interface Recommendation {
  tracks: Track[];
  reason: string;
}

// GET /api/recommendations/today - 获取今日推荐
// GET /api/recommendations/personal - 获取个性化推荐
```

### 4.5 管理后台相关

```typescript
interface AdminStats {
  users: number;
  plays: number;
  newUsers: number;
  serverLoad: {
    cpu: number;
    memory: number;
    bandwidth: number;
  };
}

// GET /api/admin/stats - 获取统计数据
// GET /api/admin/users - 获取用户列表
// GET /api/admin/requests - 获取歌曲请求列表
// GET /api/admin/uploads - 获取上传审核列表
// PUT /api/admin/requests/:id - 处理请求
// PUT /api/admin/uploads/:id - 审核上传
```

---

## 5. 组件架构

### 5.1 核心组件树

```
App
├── Layout
│   ├── Header (导航栏)
│   ├── Sidebar (用户信息侧栏)
│   └── PlayerBar (底部播放栏)
│       ├── PlayerInfo (歌曲信息)
│       ├── PlayerControls (播放控制)
│       ├── ProgressBar (进度条)
│       ├── WaveformVisualizer (波形动效)
│       └── PlayerActions (功能按钮)
├── Pages
│   ├── HomePage
│   │   ├── AnnouncementBanner (专辑回归公告栏)
│   │   ├── TodayRecommend (今日推荐)
│   │   └── ArtistZones (艺人专区)
│   ├── AlbumDetailPage
│   ├── ArtistPage
│   ├── UserCenterPage
│   └── AdminPages
└── Modals
    ├── PlaylistModal (播放列表)
    ├── RequestSongModal (求歌曲)
    ├── UploadSongModal (上传歌曲)
    └── SettingsModal (设置)
```

### 5.2 状态管理

```typescript
// stores/playerStore.ts
interface PlayerState {
  currentTrack: Track | null;
  playlist: Track[];
  isPlaying: boolean;
  currentTime: number;
  volume: number;
  play: (track: Track) => void;
  pause: () => void;
  next: () => void;
  prev: () => void;
  seek: (time: number) => void;
  setVolume: (volume: number) => void;
}

// stores/userStore.ts
interface UserState {
  user: User | null;
  isLoggedIn: boolean;
  login: (user: User) => void;
  logout: () => void;
  updateProfile: (data: Partial<User>) => void;
}
```

---

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    User ||--o{ Favorite : has
    User ||--o| Member : has
    Album ||--o{ Track : contains
    Artist ||--o{ Album : releases
    Artist ||--o{ MV : has
    User {
        string id PK
        string uid
        string nickname
        string avatar
        string[] tags
    }
    Member {
        string id PK
        string userId FK
        string level
        datetime expiry
    }
    Album {
        string id PK
        string name
        string artistId FK
        string cover
        date releaseDate
        string type
    }
    Track {
        string id PK
        string name
        string albumId FK
        int duration
        string audioUrl
    }
    Artist {
        string id PK
        string name
        string avatar
        string bio
        int fans
    }
    MV {
        string id PK
        string title
        string artistId FK
        string videoUrl
        int views
    }
    Favorite {
        string id PK
        string userId FK
        string itemType
        string itemId
    }
```

### 6.2 Mock 数据结构

项目初期使用 Mock 数据，数据存储在 `src/mocks/` 目录：

```
src/mocks/
├── albums.ts      # 专辑数据
├── artists.ts     # 艺人数据
├── tracks.ts      # 歌曲数据
├── users.ts       # 用户数据
└── index.ts       # 数据导出
```

---

## 7. 音频波形可视化方案

### 7.1 技术实现
- 使用 Web Audio API 的 AnalyserNode 获取音频频谱数据
- 使用 Canvas 2D 绘制波形
- 支持多种波形样式：条形、波浪、圆环

### 7.2 性能优化
- 使用 requestAnimationFrame 进行动画循环
- 降低采样率减少计算量
- 支持 GPU 加速（will-change: transform）

---

## 8. 项目目录结构

```
azkpop/
├── public/
│   └── assets/
│       ├── audio/        # 音频文件
│       └── images/       # 图片资源
├── src/
│   ├── components/       # 可复用组件
│   │   ├── common/       # 通用组件
│   │   ├── player/       # 播放器相关组件
│   │   └── admin/        # 管理后台组件
│   ├── pages/            # 页面组件
│   ├── layouts/          # 布局组件
│   ├── stores/           # 状态管理
│   ├── hooks/            # 自定义 Hooks
│   ├── services/         # API 服务
│   ├── utils/            # 工具函数
│   ├── mocks/            # Mock 数据
│   ├── types/            # TypeScript 类型定义
│   ├── styles/           # 全局样式
│   ├── App.tsx
│   └── main.tsx
├── .trae/
│   └── documents/        # 项目文档
├── index.html
├── vite.config.ts
├── tailwind.config.js
├── tsconfig.json
└── package.json
```

---

## 9. 开发阶段规划

### 阶段一：基础框架搭建
- 项目初始化
- 路由配置
- 布局组件开发
- 全局样式配置

### 阶段二：核心功能开发
- 播放器组件开发
- 首页各模块开发
- 用户信息侧栏开发

### 阶段三：页面完善
- 专辑详情页
- 艺人专区页
- 用户中心

### 阶段四：管理后台
- 后台布局
- 数据统计
- 内容审核
- 服务器监控

### 阶段五：优化与测试
- 性能优化
- 响应式适配
- 交互细节打磨
