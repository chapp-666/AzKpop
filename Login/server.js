const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const { getServerInfo, getMemoryInfo, getDiskUsage } = require('./utils/systemInfo');
const { DB_PATH } = require('./models/db');

const app = express();
const PORT = process.env.PORT || 8000;

// 部署根目录 - 所有数据存储在 /deploy/projects/azkpop/ 下
const DEPLOY_DIR = process.env.DEPLOY_DIR || path.join(__dirname, '..', '..', 'deploy', 'projects', 'azkpop');

// 数据目录 - 存放 JSON 数据文件
const DATA_DIR = DB_PATH;

// 静态资源目录 - 存放专辑文件等
const ASSETS_DIR = process.env.ASSETS_DIR || path.join(DEPLOY_DIR, 'assets');

// 日志目录
const LOG_DIR = process.env.LOG_DIR || path.join(DEPLOY_DIR, 'logs');

// 前端构建产物目录
const PUBLIC_DIR = process.env.PUBLIC_DIR || path.join(__dirname, '..', 'dist');

// 确保目录存在
[DATA_DIR, ASSETS_DIR, LOG_DIR].forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
});

app.use(cors({
    origin: [
        process.env.SITE_AZAPP_DOMAIN || 'http://localhost:3001',
        process.env.SITE_AZKPOP_DOMAIN || 'http://localhost:3002',
        'http://localhost:5173'
    ],
    credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// 静态资源服务 - 专辑文件等
app.use('/assets', express.static(ASSETS_DIR));

// 本地已有音频资源（server/public/assets 目录）
const LOCAL_ASSETS_DIR = path.join(__dirname, '..', 'server', 'public', 'assets');
if (fs.existsSync(LOCAL_ASSETS_DIR)) {
    app.use('/assets', express.static(LOCAL_ASSETS_DIR));
}

// 前端构建产物服务
if (fs.existsSync(PUBLIC_DIR)) {
    app.use(express.static(PUBLIC_DIR));
}

app.use('/api/auth', authRoutes);

// 登录页面
const loginHtmlPath = path.join(PUBLIC_DIR, 'login.html');
app.get('/', (req, res) => {
    if (fs.existsSync(loginHtmlPath)) {
        res.sendFile(loginHtmlPath);
    } else {
        res.json({ success: true, message: '服务正常运行', port: PORT });
    }
});

app.get('/login', (req, res) => {
    if (fs.existsSync(loginHtmlPath)) {
        res.sendFile(loginHtmlPath);
    } else {
        res.json({ success: true, message: '登录页面未部署' });
    }
});

app.get('/api/health', (req, res) => {
    res.json({ success: true, message: '服务正常运行' });
});

// 数据 API - 返回专辑、曲目和轮播图数据
app.get('/api/data', (req, res) => {
    try {
        const albumsPath = path.join(DATA_DIR, 'albums.json');
        const tracksPath = path.join(DATA_DIR, 'tracks.json');
        const announcementsPath = path.join(DATA_DIR, 'announcements.json');

        let albums = [];
        let tracks = [];
        let announcements = [];

        if (fs.existsSync(albumsPath)) {
            albums = JSON.parse(fs.readFileSync(albumsPath, 'utf8'));
        }
        if (fs.existsSync(tracksPath)) {
            tracks = JSON.parse(fs.readFileSync(tracksPath, 'utf8'));
        }
        if (fs.existsSync(announcementsPath)) {
            announcements = JSON.parse(fs.readFileSync(announcementsPath, 'utf8'));
        }

        res.json({ success: true, albums, tracks, announcements });
    } catch (error) {
        console.error('获取数据失败:', error);
        res.json({ success: true, albums: [], tracks: [], announcements: [] });
    }
});

// 保存数据 API
app.post('/api/data', (req, res) => {
    try {
        const { albums, tracks, announcements } = req.body;
        fs.writeFileSync(path.join(DATA_DIR, 'albums.json'), JSON.stringify(albums, null, 2), 'utf8');
        fs.writeFileSync(path.join(DATA_DIR, 'tracks.json'), JSON.stringify(tracks, null, 2), 'utf8');
        // announcements 可选，若有则保存
        if (Array.isArray(announcements)) {
            fs.writeFileSync(path.join(DATA_DIR, 'announcements.json'), JSON.stringify(announcements, null, 2), 'utf8');
        }
        res.json({ success: true });
    } catch (error) {
        console.error('保存数据失败:', error);
        res.status(500).json({ success: false, message: '保存数据失败' });
    }
});

// 轮播图（首页公告）API - 单独读取
app.get('/api/announcements', (req, res) => {
    try {
        const announcementsPath = path.join(DATA_DIR, 'announcements.json');
        let announcements = [];
        if (fs.existsSync(announcementsPath)) {
            announcements = JSON.parse(fs.readFileSync(announcementsPath, 'utf8'));
        }
        res.json({ success: true, announcements: Array.isArray(announcements) ? announcements : [] });
    } catch (error) {
        console.error('获取轮播图数据失败:', error);
        res.status(500).json({ success: false, announcements: [] });
    }
});

// 轮播图（首页公告）API - 单独保存
app.post('/api/announcements', (req, res) => {
    try {
        const { announcements } = req.body;
        if (!Array.isArray(announcements)) {
            return res.status(400).json({ success: false, message: 'announcements 必须为数组' });
        }
        fs.writeFileSync(path.join(DATA_DIR, 'announcements.json'), JSON.stringify(announcements, null, 2), 'utf8');
        res.json({ success: true });
    } catch (error) {
        console.error('保存轮播图数据失败:', error);
        res.status(500).json({ success: false, message: '保存轮播图数据失败' });
    }
});

// ===== 批量本地文件导入 =====
const AUDIO_EXTS = ['.mp3', '.wav', '.flac', '.m4a', '.ogg'];
const IMAGE_EXTS = ['.jpg', '.jpeg', '.png', '.webp'];

// 解析音频元数据（动态 import music-metadata，ESM 兼容）
async function parseAudioFile(filePath) {
    try {
        const { parseFile } = await import('music-metadata');
        const metadata = await parseFile(filePath);
        return {
            title: metadata.common.title || '',
            artist: metadata.common.artist || '',
            album: metadata.common.album || '',
            albumartist: metadata.common.albumartist || '',
            year: metadata.common.year || null,
            track: metadata.common.track ? metadata.common.track.no : null,
            duration: metadata.format.duration ? Math.round(metadata.format.duration) : 0,
            picture: metadata.common.picture && metadata.common.picture.length > 0
                ? { format: metadata.common.picture[0].format, data: metadata.common.picture[0].data }
                : null,
        };
    } catch (e) {
        return null;
    }
}

// 从文件夹名解析"歌手 - 专辑"
function parseFolderName(folderName) {
    const separators = [' - ', ' – ', ' — ', '-', '–', '—'];
    for (const sep of separators) {
        if (folderName.includes(sep)) {
            const parts = folderName.split(sep);
            if (parts.length >= 2) {
                return { artist: parts[0].trim(), album: parts.slice(1).join(sep).trim() };
            }
        }
    }
    return { artist: '', album: folderName.trim() };
}

// 扫描单个专辑文件夹
async function scanAlbumFolder(folderPath, folderName) {
    const files = fs.readdirSync(folderPath);
    const audioFiles = files.filter(f => AUDIO_EXTS.includes(path.extname(f).toLowerCase()));
    const imageFiles = files.filter(f => IMAGE_EXTS.includes(path.extname(f).toLowerCase()));

    if (audioFiles.length === 0) return null;

    const tracks = [];
    let albumName = '';
    let artist = '';
    let releaseDate = '';
    let coverFileName = '';
    let embeddedCover = null;

    // 优先使用文件夹中名为 cover/folder/album 的图片
    const coverCandidates = imageFiles.filter(f =>
        /cover|folder|album|front/i.test(path.parse(f).name)
    );
    if (coverCandidates.length > 0) {
        coverFileName = coverCandidates[0];
    } else if (imageFiles.length > 0) {
        coverFileName = imageFiles[0];
    }

    // 解析音频文件元数据
    for (const audioFile of audioFiles) {
        const filePath = path.join(folderPath, audioFile);
        const meta = await parseAudioFile(filePath);
        const stat = fs.statSync(filePath);

        if (meta) {
            tracks.push({
                fileName: audioFile,
                fileSize: stat.size,
                title: meta.title || path.parse(audioFile).name,
                artist: meta.artist || '',
                duration: meta.duration,
                trackNumber: meta.track,
            });
            if (!albumName && meta.album) albumName = meta.album;
            if (!artist && meta.artist) artist = meta.artist;
            if (!releaseDate && meta.year) releaseDate = String(meta.year);
            // 若无外部封面，尝试取内嵌封面
            if (!coverFileName && !embeddedCover && meta.picture) {
                embeddedCover = meta.picture;
            }
        } else {
            tracks.push({
                fileName: audioFile,
                fileSize: stat.size,
                title: path.parse(audioFile).name,
                artist: '',
                duration: 0,
                trackNumber: null,
            });
        }
    }

    // 文件夹名作为后备
    const parsed = parseFolderName(folderName);
    if (!albumName) albumName = parsed.album;
    if (!artist) artist = parsed.artist;
    if (!releaseDate) releaseDate = new Date().toISOString().split('T')[0];

    // 按 trackNumber 排序
    tracks.sort((a, b) => {
        if (a.trackNumber && b.trackNumber) return a.trackNumber - b.trackNumber;
        return a.fileName.localeCompare(b.fileName);
    });

    return {
        folderPath,
        folderName,
        albumName,
        artist,
        releaseDate,
        coverFileName,
        hasEmbeddedCover: !!embeddedCover,
        embeddedCover, // 临时传递，导入时使用
        trackCount: tracks.length,
        tracks,
    };
}

// 扫描目录 API
app.post('/api/albums/scan-folder', async (req, res) => {
    try {
        const { folderPath } = req.body;
        if (!folderPath) {
            return res.status(400).json({ success: false, message: '请提供 folderPath' });
        }

        const absPath = path.resolve(folderPath);
        if (!fs.existsSync(absPath) || !fs.statSync(absPath).isDirectory()) {
            return res.status(400).json({ success: false, message: '目录不存在或不是文件夹' });
        }

        const items = fs.readdirSync(absPath);
        const results = [];

        for (const item of items) {
            const itemPath = path.join(absPath, item);
            try {
                const stat = fs.statSync(itemPath);
                if (stat.isDirectory()) {
                    const scanned = await scanAlbumFolder(itemPath, item);
                    if (scanned) results.push(scanned);
                }
            } catch (e) {
                console.error(`扫描 ${item} 失败:`, e.message);
            }
        }

        // 去除 embeddedCover 字段（不返回给前端，太大）
        const lightResults = results.map(r => ({
            folderPath: r.folderPath,
            folderName: r.folderName,
            albumName: r.albumName,
            artist: r.artist,
            releaseDate: r.releaseDate,
            coverFileName: r.coverFileName,
            hasEmbeddedCover: r.hasEmbeddedCover,
            trackCount: r.trackCount,
            tracks: r.tracks,
        }));

        res.json({ success: true, albums: lightResults, total: lightResults.length });
    } catch (error) {
        console.error('扫描目录失败:', error);
        res.status(500).json({ success: false, message: '扫描目录失败: ' + error.message });
    }
});

// 批量导入 API
app.post('/api/albums/batch-import', async (req, res) => {
    try {
        const { albums: albumsToImport } = req.body;
        if (!Array.isArray(albumsToImport) || albumsToImport.length === 0) {
            return res.status(400).json({ success: false, message: '没有要导入的专辑' });
        }

        // 读取现有数据
        const albumsPath = path.join(DATA_DIR, 'albums.json');
        const tracksPath = path.join(DATA_DIR, 'tracks.json');
        let existingAlbums = [];
        let existingTracks = [];
        if (fs.existsSync(albumsPath)) existingAlbums = JSON.parse(fs.readFileSync(albumsPath, 'utf8'));
        if (fs.existsSync(tracksPath)) existingTracks = JSON.parse(fs.readFileSync(tracksPath, 'utf8'));

        const importedAlbums = [];
        const importedTracks = [];
        const errors = [];

        // 专辑文件存储根目录
        const albumsAssetDir = path.join(ASSETS_DIR, 'albums');
        if (!fs.existsSync(albumsAssetDir)) {
            fs.mkdirSync(albumsAssetDir, { recursive: true });
        }

        for (const item of albumsToImport) {
            try {
                // 重新扫描以获取 embeddedCover
                const rescanned = await scanAlbumFolder(item.folderPath, item.folderName);
                if (!rescanned) {
                    errors.push(`${item.folderName}: 无可导入音频`);
                    continue;
                }

                // 使用前端可能修改过的字段
                const finalAlbumName = item.albumName || rescanned.albumName;
                const finalArtist = item.artist || rescanned.artist;
                const finalReleaseDate = item.releaseDate || rescanned.releaseDate;

                // 生成 albumId
                const albumId = `album-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
                const destDir = path.join(albumsAssetDir, albumId);
                fs.mkdirSync(destDir, { recursive: true });

                // 复制封面
                let coverUrl = '';
                if (rescanned.coverFileName) {
                    const srcCover = path.join(item.folderPath, rescanned.coverFileName);
                    const ext = path.extname(rescanned.coverFileName);
                    const destCover = path.join(destDir, `cover${ext}`);
                    fs.copyFileSync(srcCover, destCover);
                    coverUrl = `/assets/albums/${albumId}/cover${ext}`;
                } else if (rescanned.embeddedCover) {
                    const ext = rescanned.embeddedCover.format.includes('png') ? '.png' : '.jpg';
                    const destCover = path.join(destDir, `cover${ext}`);
                    fs.writeFileSync(destCover, rescanned.embeddedCover.data);
                    coverUrl = `/assets/albums/${albumId}/cover${ext}`;
                }

                // 复制音频文件并创建 track 记录
                const newTracks = [];
                for (const track of rescanned.tracks) {
                    const srcFile = path.join(item.folderPath, track.fileName);
                    // 生成安全的文件名
                    const safeName = track.fileName.replace(/[^a-zA-Z0-9\u4e00-\u9fa5._-]/g, '_');
                    const destFile = path.join(destDir, safeName);
                    fs.copyFileSync(srcFile, destFile);

                    const trackId = `track-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
                    const trackRecord = {
                        id: trackId,
                        name: track.title,
                        artist: track.artist || finalArtist,
                        artistId: finalArtist,
                        albumId: albumId,
                        albumName: finalAlbumName,
                        duration: track.duration || 0,
                        audioUrl: `/assets/albums/${albumId}/${safeName}`,
                        cover: coverUrl,
                    };
                    newTracks.push(trackRecord);
                    importedTracks.push(trackRecord);
                }

                // 创建专辑记录
                const albumRecord = {
                    id: albumId,
                    name: finalAlbumName,
                    artist: finalArtist,
                    artistId: finalArtist,
                    cover: coverUrl,
                    releaseDate: finalReleaseDate,
                    type: newTracks.length >= 6 ? 'full' : newTracks.length >= 3 ? 'mini' : 'single',
                    tracks: newTracks,
                    description: '',
                    isPublished: true,
                    createdAt: new Date().toISOString(),
                    popularity: 0,
                };
                existingAlbums.push(albumRecord);
                importedAlbums.push(albumRecord);

                writeLog('info', `批量导入专辑: ${finalAlbumName} - ${finalArtist} (${newTracks.length} 首)`);
            } catch (e) {
                errors.push(`${item.folderName}: ${e.message}`);
            }
        }

        // 保存更新后的数据
        existingTracks.push(...importedTracks);
        fs.writeFileSync(albumsPath, JSON.stringify(existingAlbums, null, 2), 'utf8');
        fs.writeFileSync(tracksPath, JSON.stringify(existingTracks, null, 2), 'utf8');

        res.json({
            success: true,
            importedCount: importedAlbums.length,
            trackCount: importedTracks.length,
            errors: errors.length > 0 ? errors : undefined,
        });
    } catch (error) {
        console.error('批量导入失败:', error);
        res.status(500).json({ success: false, message: '批量导入失败: ' + error.message });
    }
});

// 服务器状态 API - 返回真实服务器数据
app.get('/api/system/status', (req, res) => {
    try {
        const info = getServerInfo();
        res.json({
            success: true,
            data: info
        });
    } catch (error) {
        console.error('获取服务器状态失败:', error);
        res.status(500).json({
            success: false,
            message: '获取服务器状态失败'
        });
    }
});

// 存储信息 API - 返回真实存储数据
app.get('/api/system/storage', (req, res) => {
    try {
        const diskUsage = getDiskUsage();
        
        // 统计 assets 目录
        const assetsPath = ASSETS_DIR;
        let albumCount = 0;
        let totalSize = 0;
        
        if (fs.existsSync(assetsPath)) {
            const assets = fs.readdirSync(assetsPath);
            albumCount = assets.length;
            
            // 计算总大小
            const getSize = (dirPath) => {
                let size = 0;
                try {
                    const items = fs.readdirSync(dirPath);
                    for (const item of items) {
                        const itemPath = path.join(dirPath, item);
                        const stats = fs.statSync(itemPath);
                        if (stats.isDirectory()) {
                            size += getSize(itemPath);
                        } else {
                            size += stats.size;
                        }
                    }
                } catch (e) {}
                return size;
            };
            totalSize = getSize(assetsPath);
        }
        
        res.json({
            success: true,
            data: {
                storagePath: assetsPath,
                albumCount,
                totalSize,
                formattedSize: formatBytes(totalSize),
                disks: diskUsage
            }
        });
    } catch (error) {
        console.error('获取存储信息失败:', error);
        res.status(500).json({
            success: false,
            message: '获取存储信息失败'
        });
    }
});

// 用户列表 API - 返回真实用户数据
app.get('/api/system/users', (req, res) => {
    try {
        const usersPath = path.join(DATA_DIR, 'users.json');
        
        if (!fs.existsSync(usersPath)) {
            return res.json({ success: true, users: [] });
        }
        
        const users = JSON.parse(fs.readFileSync(usersPath, 'utf8'));
        const userList = Array.isArray(users) ? users.map(u => ({
            id: u.id,
            account: u.account,
            nickname: u.nickname,
            email: u.email,
            avatar: u.avatar,
            createdAt: u.createdAt,
            isAdmin: u.isAdmin || false
        })) : [];
        
        res.json({ success: true, users: userList });
    } catch (error) {
        console.error('获取用户列表失败:', error);
        res.status(500).json({ success: false, users: [] });
    }
});

// 歌手列表 API - 返回真实歌手数据
app.get('/api/system/artists', (req, res) => {
    try {
        const artistsPath = path.join(DATA_DIR, 'artists.json');
        
        if (fs.existsSync(artistsPath)) {
            const artists = JSON.parse(fs.readFileSync(artistsPath, 'utf8'));
            return res.json({ success: true, artists: Array.isArray(artists) ? artists : [] });
        }
        
        // 如果没有 artists.json，从专辑数据中提取歌手信息
        const albumsPath = path.join(DATA_DIR, 'albums.json');
        if (fs.existsSync(albumsPath)) {
            const albums = JSON.parse(fs.readFileSync(albumsPath, 'utf8'));
            const artistMap = new Map();
            
            if (Array.isArray(albums)) {
                albums.forEach(album => {
                    if (album.artist && !artistMap.has(album.artistId)) {
                        artistMap.set(album.artistId || album.artist, {
                            id: album.artistId || album.artist,
                            name: album.artist,
                            avatar: album.artistAvatar || '',
                            bio: album.artistBio || '',
                            albumCount: 1,
                            fans: 0
                        });
                    } else if (artistMap.has(album.artistId)) {
                        const artist = artistMap.get(album.artistId);
                        artist.albumCount++;
                    }
                });
            }
            
            return res.json({ success: true, artists: Array.from(artistMap.values()) });
        }
        
        res.json({ success: true, artists: [] });
    } catch (error) {
        console.error('获取歌手列表失败:', error);
        res.status(500).json({ success: false, artists: [] });
    }
});

// 用户统计 API - 返回真实用户数据
app.get('/api/system/stats', (req, res) => {
    try {
        const usersPath = path.join(DATA_DIR, 'users.json');
        const logsPath = path.join(DATA_DIR, 'user_logs.json');
        
        let userCount = 0;
        let todayActive = 0;
        const now = new Date();
        const today = now.toISOString().split('T')[0];
        
        // 读取用户数据
        if (fs.existsSync(usersPath)) {
            const users = JSON.parse(fs.readFileSync(usersPath, 'utf8'));
            userCount = Array.isArray(users) ? users.length : 0;
        }
        
        // 读取日志数据计算今日活跃用户
        if (fs.existsSync(logsPath)) {
            const logs = JSON.parse(fs.readFileSync(logsPath, 'utf8'));
            if (Array.isArray(logs)) {
                const activeUsers = new Set();
                logs.forEach(log => {
                    if (log.timestamp && log.timestamp.startsWith(today)) {
                        activeUsers.add(log.userId);
                    }
                });
                todayActive = activeUsers.size;
            }
        }
        
        res.json({
            success: true,
            data: {
                totalUsers: userCount,
                todayActive,
                totalPlays: 0, // 播放量可后续扩展
                albumCount: getAlbumCount()
            }
        });
    } catch (error) {
        console.error('获取统计数据失败:', error);
        res.status(500).json({
            success: false,
            message: '获取统计数据失败'
        });
    }
});

function getAlbumCount() {
    try {
        if (fs.existsSync(ASSETS_DIR)) {
            return fs.readdirSync(ASSETS_DIR).length;
        }
        return 0;
    } catch (e) {
        return 0;
    }
}

function formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// 日志工具函数
function writeLog(type, message, data = null) {
    try {
        const timestamp = new Date().toISOString();
        const logEntry = {
            timestamp,
            type,
            message,
            ...(data && { data })
        };
        
        // 控制台输出
        console.log(`[${timestamp}] [${type}] ${message}`);
        
        // 写入日志文件
        const logFile = path.join(LOG_DIR, `${type}_${new Date().toISOString().split('T')[0]}.log`);
        fs.appendFileSync(logFile, JSON.stringify(logEntry) + '\n', 'utf8');
    } catch (e) {
        console.error('写入日志失败:', e.message);
    }
}

// 将 console.error 也写入日志
const originalError = console.error;
console.error = (...args) => {
    originalError.apply(console, args);
    try {
        const timestamp = new Date().toISOString();
        const logFile = path.join(LOG_DIR, `error_${new Date().toISOString().split('T')[0]}.log`);
        fs.appendFileSync(logFile, `[${timestamp}] ${args.join(' ')}\n`, 'utf8');
    } catch (e) {}
};

// SPA 路由回退：所有未匹配的路由都返回 index.html（支持前端路由）
app.get('*', (req, res) => {
    const indexPath = path.join(PUBLIC_DIR, 'index.html');
    if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
    } else {
        res.status(404).json({ success: false, message: '页面未找到' });
    }
});

app.use((err, req, res, next) => {
    writeLog('error', '服务器内部错误', {
        path: req.path,
        method: req.method,
        error: err.message,
        stack: err.stack
    });
    res.status(500).json({ success: false, message: '服务器内部错误' });
});

app.listen(PORT, () => {
    writeLog('info', '服务器启动', {
        port: PORT,
        deployDir: DEPLOY_DIR,
        dataDir: DATA_DIR,
        assetsDir: ASSETS_DIR,
        logDir: LOG_DIR,
        publicDir: PUBLIC_DIR
    });
    
    console.log('========================================');
    console.log('  AZkpop 服务器已启动');
    console.log('========================================');
    console.log(`  访问地址: http://localhost:${PORT}`);
    console.log(`  登录页面: http://localhost:${PORT}/login`);
    console.log(`  健康检查: http://localhost:${PORT}/api/health`);
    console.log(`  系统状态: http://localhost:${PORT}/api/system/status`);
    console.log('----------------------------------------');
    console.log(`  部署目录: ${DEPLOY_DIR}`);
    console.log(`  数据目录: ${DATA_DIR}`);
    console.log(`  资源目录: ${ASSETS_DIR}`);
    console.log(`  日志目录: ${LOG_DIR}`);
    console.log(`  前端目录: ${PUBLIC_DIR}`);
    console.log('========================================');
});
