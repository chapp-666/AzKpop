# AZKPOP 操作指南

## 目录
1. [WebP图片格式支持](#1-webp图片格式支持)
2. [管理后台访问](#2-管理后台访问)
3. [添加新专辑步骤](#3-添加新专辑步骤)

---

## 1. WebP图片格式支持

### ✅ 系统完全支持WebP格式！

WebP是现代浏览器广泛支持的高效图片格式，AZKPOP项目：
- ✅ Vite构建工具内置支持WebP
- ✅ React组件可以直接渲染WebP图片
- ✅ WebP相比JPG/PNG体积更小、加载更快

### 如何切换到WebP格式

#### 方法1：修改单个路径（推荐）

如果您的专辑封面使用WebP格式，只需在 [src/mocks/index.ts](file:///c:/Users/阿泽Aza/Desktop/Azkpop/src/mocks/index.ts) 中更新路径：

```typescript
// 之前
cover: "/assets/albums/armageddon/cover.jpg",

// 改为WebP
cover: "/assets/albums/armageddon/cover.webp",
```

#### 方法2：批量更新所有路径

如果您所有图片都使用WebP格式，我可以帮您批量更新Mock数据文件。

---

## 2. 管理后台访问

### 🎯 访问方式

**方法1：通过导航栏访问（推荐）**
1. 打开应用首页 [http://localhost:5173/](http://localhost:5173/)
2. 点击顶部导航栏最右侧的「**管理后台**」按钮
3. 即可进入管理后台页面

**方法2：直接访问URL**
- 在浏览器地址栏输入：`http://localhost:5173/admin`

### 管理后台功能

当前管理后台包含以下模块：
- 📊 **数据概览** - 总用户数、今日活跃、播放统计
- 🖥️ **服务器监控** - CPU、内存、带宽使用情况
- 📋 **待处理请求** - 用户求歌请求和上传审核

---

## 3. 添加新专辑步骤

### 📁 完整步骤指南

#### 第一步：准备文件

在添加新专辑前，请准备好以下文件：
- 专辑封面图片（建议尺寸：1000x1000像素以上）
- 专辑中的所有歌曲文件（MP3/WAV/FLAC格式均可）

#### 第二步：创建专辑文件夹

在 `public/assets/albums/` 目录下创建新文件夹，文件夹命名规则：
- 使用专辑英文名
- 单词间用连字符（-）分隔
- 全小写字母

**示例：**
```
public/assets/albums/new-album-name/
```

#### 第三步：放入文件

将准备好的文件放入新文件夹：
```
public/assets/albums/new-album-name/
├── cover.jpg          ← 专辑封面（或cover.webp）
├── 01-first-song.mp3  ← 第一首歌曲
├── 02-second-song.mp3 ← 第二首歌曲
└── ...                ← 其他歌曲
```

#### 第四步：更新Mock数据

编辑 [src/mocks/index.ts](file:///c:/Users/阿泽Aza/Desktop/Azkpop/src/mocks/index.ts) 文件，添加新专辑信息。

**1. 添加新歌曲（Track）：**

在 `mockTracks` 数组中添加新歌曲对象：

```typescript
{
  id: "track-9",  // 确保ID唯一
  name: "新歌名称",
  artist: "歌手名",
  artistId: "artist-1",  // 对应歌手ID
  albumId: "album-7",    // 新专辑的ID（下一步创建）
  albumName: "新专辑名",
  duration: 180,         // 歌曲时长（秒）
  audioUrl: "/assets/albums/new-album-name/01-song.mp3",
  cover: "/assets/albums/new-album-name/cover.jpg",
},
```

**2. 添加新专辑（Album）：**

在 `mockAlbums` 数组中添加新专辑对象：

```typescript
{
  id: "album-7",  // 新专辑ID
  name: "新专辑名",
  artist: "歌手名",
  artistId: "artist-1",
  cover: "/assets/albums/new-album-name/cover.jpg",
  releaseDate: "2024-06-01",  // 发行日期
  type: "mini",  // "full"=正规专辑，"mini"=迷你专辑，"single"=单曲
  tracks: mockTracks.filter((t) => t.albumId === "album-7"),
  description: "专辑描述",
},
```

**3. 添加到艺人专辑列表（可选）：**

如果新专辑属于现有艺人，检查 `mockArtists` 数组中对应的艺人对象，确保其 `albums` 属性会自动包含新专辑（通过 `filter` 函数）。

**4. 添加到公告栏（可选）：**

如果新专辑是最新回归，可以添加到 `mockAnnouncements` 数组：

```typescript
{
  id: "ann-4",
  albumId: "album-7",
  albumName: "新专辑名",
  artist: "歌手名",
  cover: "/assets/albums/new-album-name/cover.jpg",
  releaseDate: "2024-06-01",
  title: "歌手名 新专辑震撼回归",
},
```

#### 第五步：验证

保存文件后，Vite会自动热更新页面：
1. 检查首页是否显示新专辑公告
2. 进入艺人专区查看新专辑是否出现
3. 点击新专辑进入详情页测试播放

---

## 🎨 快速示例

### 添加aespa新专辑示例

假设要添加aespa的新专辑 "Next Level"：

1. **创建文件夹：**
   ```
   public/assets/albums/next-level/
   ```

2. **放入文件：**
   ```
   next-level/
   ├── cover.jpg
   └── 01-next-level.mp3
   ```

3. **修改 Mock 数据：**
   - 添加新Track（id: "track-9"）
   - 添加新Album（id: "album-7"）
   - 可选：添加到公告栏

完成后，新专辑就会出现在应用中了！

---

## 💡 提示

- 歌曲ID和专辑ID请确保唯一，不要与现有ID冲突
- 图片格式可以是 JPG、PNG 或 WebP，效果相同
- 如果需要支持多种格式，可以使用图片源集（srcset）
