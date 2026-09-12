const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { getServerInfo, getDiskUsage } = require('./utils/systemInfo');

const app = express();
const PORT = 8000;

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

app.use('/assets', (req, res, next) => {
  const ext = path.extname(req.path).toLowerCase();
  if (ext === '.flac') {
    res.set('Content-Type', 'audio/flac');
  } else if (ext === '.mp3') {
    res.set('Content-Type', 'audio/mpeg');
  } else if (ext === '.wav') {
    res.set('Content-Type', 'audio/wav');
  } else if (ext === '.m4a') {
    res.set('Content-Type', 'audio/mp4');
  } else if (ext === '.ogg') {
    res.set('Content-Type', 'audio/ogg');
  }
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.header('Access-Control-Max-Age', '86400');
  next();
}, express.static(path.join(__dirname, 'public', 'assets')));

// 为 artists 路径添加服务
app.use('/artists', (req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.header('Access-Control-Max-Age', '86400');
  next();
}, express.static(path.join(__dirname, 'public', 'artists')));

const ALBUMS_DIR = path.join(__dirname, 'public', 'assets', 'albums');
const DATA_FILE = path.join(__dirname, 'data', 'albums.json');
const SCAN_REPORT_FILE = path.join(__dirname, 'data', 'scan-report.json');

function ensureDirectoryExists(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
    console.log(`✓ 创建目录: ${dirPath}`);
  }
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

const AUDIO_EXTENSIONS = ['.mp3', '.wav', '.flac', '.m4a', '.ogg'];
const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
const META_EXTENSIONS = ['.json', '.txt'];

function isAudioFile(ext) {
  return AUDIO_EXTENSIONS.includes(ext.toLowerCase());
}

function isImageFile(ext) {
  return IMAGE_EXTENSIONS.includes(ext.toLowerCase());
}

function isMetaFile(ext) {
  return META_EXTENSIONS.includes(ext.toLowerCase());
}

ensureDirectoryExists(path.join(__dirname, 'data'));
ensureDirectoryExists(ALBUMS_DIR);

function loadAlbumsData() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const data = fs.readFileSync(DATA_FILE, 'utf8');
      return JSON.parse(data);
    }
  } catch (e) {
    console.error('读取专辑数据失败:', e);
  }
  return { albums: [], tracks: [] };
}

function saveAlbumsData(data) {
  try {
    const tmpFile = DATA_FILE + '.tmp';
    fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmpFile, DATA_FILE); // POSIX 原子操作
    return true;
  } catch (e) {
    console.error('保存专辑数据失败:', e);
    return false;
  }
}

function scanAlbumFiles(albumDir, albumId) {
  const files = fs.readdirSync(albumDir);
  const scanResult = {
    albumId,
    albumDir,
    files: [],
    audioCount: 0,
    imageCount: 0,
    metaCount: 0,
    totalSize: 0
  };

  files.forEach(fileName => {
    const filePath = path.join(albumDir, fileName);
    const stats = fs.statSync(filePath);
    
    if (stats.isFile()) {
      const ext = path.extname(fileName).toLowerCase();
      let fileType = 'other';
      
      if (isAudioFile(ext)) {
        fileType = 'audio';
        scanResult.audioCount++;
      } else if (isImageFile(ext)) {
        fileType = 'image';
        scanResult.imageCount++;
      } else if (isMetaFile(ext)) {
        fileType = 'metadata';
        scanResult.metaCount++;
      }

      const fileInfo = {
        fileName,
        filePath,
        fileUrl: `/assets/albums/${albumId}/${fileName}`,
        fileSize: stats.size,
        fileSizeFormatted: formatBytes(stats.size),
        extension: ext,
        mimeType: getMimeType(ext),
        type: fileType,
        createdAt: stats.birthtime.toISOString(),
        modifiedAt: stats.mtime.toISOString(),
        accessedAt: stats.atime.toISOString(),
        isDirectory: false
      };

      scanResult.files.push(fileInfo);
      scanResult.totalSize += stats.size;
    }
  });

  scanResult.totalSizeFormatted = formatBytes(scanResult.totalSize);
  return scanResult;
}

function getMimeType(ext) {
  const mimeMap = {
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.flac': 'audio/flac',
    '.m4a': 'audio/mp4',
    '.ogg': 'audio/ogg',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.json': 'application/json',
    '.txt': 'text/plain'
  };
  return mimeMap[ext.toLowerCase()] || 'application/octet-stream';
}

function generateFullScanReport() {
  const scanReport = {
    scanTime: new Date().toISOString(),
    albums: [],
    summary: {
      totalAlbums: 0,
      totalFiles: 0,
      totalAudioFiles: 0,
      totalImageFiles: 0,
      totalMetaFiles: 0,
      totalSize: 0
    }
  };

  if (!fs.existsSync(ALBUMS_DIR)) {
    scanReport.summary.message = '专辑目录不存在';
    return scanReport;
  }

  const albumDirs = fs.readdirSync(ALBUMS_DIR).filter(item => {
    const itemPath = path.join(ALBUMS_DIR, item);
    return fs.statSync(itemPath).isDirectory();
  });

  albumDirs.forEach(albumId => {
    const albumDir = path.join(ALBUMS_DIR, albumId);
    const albumScan = scanAlbumFiles(albumDir, albumId);
    
    scanReport.albums.push(albumScan);
    scanReport.summary.totalAlbums++;
    scanReport.summary.totalFiles += albumScan.files.length;
    scanReport.summary.totalAudioFiles += albumScan.audioCount;
    scanReport.summary.totalImageFiles += albumScan.imageCount;
    scanReport.summary.totalMetaFiles += albumScan.metaCount;
    scanReport.summary.totalSize += albumScan.totalSize;
  });

  scanReport.summary.totalSizeFormatted = formatBytes(scanReport.summary.totalSize);
  
  try {
    fs.writeFileSync(SCAN_REPORT_FILE, JSON.stringify(scanReport, null, 2), 'utf8');
    console.log('✓ 扫描报告已保存至:', SCAN_REPORT_FILE);
  } catch (e) {
    console.error('保存扫描报告失败:', e);
  }

  return scanReport;
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let destDir = ALBUMS_DIR;
    
    if (req.params.albumId) {
      destDir = path.join(ALBUMS_DIR, req.params.albumId);
      ensureDirectoryExists(destDir);
    }
    
    cb(null, destDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    const basename = path.basename(file.originalname, ext);
    const safeBasename = basename.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '_');
    cb(null, `${safeBasename}-${uniqueSuffix}${ext}`);
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024
  }
});

app.post('/api/albums', (req, res) => {
  try {
    const albumId = `album-${Date.now()}-${uuidv4().substring(0, 8)}`;
    const albumDir = path.join(ALBUMS_DIR, albumId);
    ensureDirectoryExists(albumDir);
    
    res.json({
      success: true,
      albumId: albumId,
      albumDir: albumDir,
      message: '专辑目录创建成功'
    });
  } catch (error) {
    console.error('创建专辑失败:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/albums/:albumId/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: '没有文件被上传' });
    }

    const albumId = req.params.albumId;
    const fileUrl = `/assets/albums/${albumId}/${req.file.filename}`;

    // 加载现有数据
    const data = loadAlbumsData();

    // 确保专辑记录存在（若不存在则创建）
    let albumIndex = data.albums.findIndex(a => a.id === albumId);
    if (albumIndex < 0) {
      albumIndex = data.albums.length;
      data.albums.push({
        id: albumId,
        name: '',
        artist: '',
        artistId: '',
        cover: '',
        releaseDate: '',
        type: 'mini',
        tracks: [],
        description: '',
        isPublished: true,
        createdAt: new Date().toISOString(),
        popularity: 0
      });
    }

    // 创建曲目对象并挂载到专辑和全局列表
    const newTrack = {
      id: `track-${Date.now()}-${uuidv4().substring(0, 8)}`,
      name: req.file.originalname.replace(/\.[^.]+$/, ''),
      artist: '',
      artistId: '',
      albumId,
      albumName: data.albums[albumIndex].name || '',
      duration: null,
      audioUrl: fileUrl,
      cover: null
    };
    data.albums[albumIndex].tracks.push(newTrack);
    data.tracks.push(newTrack);

    // 原子写入：先写临时文件再 rename，防止崩溃导致 JSON 损坏
    const tmpFile = DATA_FILE + '.tmp';
    fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmpFile, DATA_FILE); // POSIX 原子操作

    console.log(`✅ [Upload] ${newTrack.name} → ${albumId} (${formatBytes(req.file.size)})`);

    res.json({
      success: true,
      track: newTrack,
      message: '文件与元数据已同步保存'
    });
  } catch (error) {
    console.error('文件上传失败:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.delete('/api/albums/:albumId/files/:fileName', (req, res) => {
  try {
    const { albumId, fileName } = req.params;
    const filePath = path.join(ALBUMS_DIR, albumId, fileName);
    
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      res.json({ success: true, message: '文件删除成功' });
    } else {
      res.status(404).json({ success: false, error: '文件不存在' });
    }
  } catch (error) {
    console.error('文件删除失败:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.delete('/api/albums/:albumId', (req, res) => {
  try {
    const albumId = req.params.albumId;
    const albumDir = path.join(ALBUMS_DIR, albumId);
    
    if (fs.existsSync(albumDir)) {
      fs.rmSync(albumDir, { recursive: true, force: true });
      res.json({ success: true, message: '专辑文件夹删除成功' });
    } else {
      res.status(404).json({ success: false, error: '专辑文件夹不存在' });
    }
  } catch (error) {
    console.error('删除专辑失败:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/albums', (req, res) => {
  try {
    if (!fs.existsSync(ALBUMS_DIR)) {
      return res.json({ success: true, albums: [] });
    }

    const albums = fs.readdirSync(ALBUMS_DIR)
      .filter(item => {
        const itemPath = path.join(ALBUMS_DIR, item);
        return fs.statSync(itemPath).isDirectory();
      })
      .map(albumId => {
        const albumDir = path.join(ALBUMS_DIR, albumId);
        const files = fs.readdirSync(albumDir);
        const audioFiles = files.filter(f => isAudioFile(path.extname(f)));
        const imageFiles = files.filter(f => isImageFile(path.extname(f)));
        
        return {
          albumId,
          files: files.length,
          audioCount: audioFiles.length,
          imageCount: imageFiles.length,
          createdAt: fs.statSync(albumDir).birthtime
        };
      });

    res.json({ success: true, albums });
  } catch (error) {
    console.error('获取专辑列表失败:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/albums/:albumId/files', (req, res) => {
  try {
    const albumId = req.params.albumId;
    const albumDir = path.join(ALBUMS_DIR, albumId);
    
    if (!fs.existsSync(albumDir)) {
      return res.status(404).json({ success: false, error: '专辑文件夹不存在' });
    }

    const files = fs.readdirSync(albumDir).map(fileName => {
      const filePath = path.join(albumDir, fileName);
      const stats = fs.statSync(filePath);
      const ext = path.extname(fileName).toLowerCase();
      
      let type = 'other';
      if (isAudioFile(ext)) type = 'audio';
      else if (isImageFile(ext)) type = 'image';
      else if (isMetaFile(ext)) type = 'metadata';
      
      return {
        fileName,
        fileUrl: `/assets/albums/${albumId}/${fileName}`,
        filePath,
        fileSize: stats.size,
        fileSizeFormatted: formatBytes(stats.size),
        mimeType: getMimeType(ext),
        type,
        createdAt: stats.birthtime.toISOString(),
        modifiedAt: stats.mtime.toISOString()
      };
    });

    res.json({ success: true, files });
  } catch (error) {
    console.error('获取文件列表失败:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/albums/:albumId/scan', (req, res) => {
  try {
    const albumId = req.params.albumId;
    const albumDir = path.join(ALBUMS_DIR, albumId);
    
    if (!fs.existsSync(albumDir)) {
      return res.status(404).json({ success: false, error: '专辑文件夹不存在' });
    }

    const scanResult = scanAlbumFiles(albumDir, albumId);
    
    res.json({ 
      success: true, 
      scanTime: new Date().toISOString(),
      album: scanResult 
    });
  } catch (error) {
    console.error('专辑扫描失败:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/scan', (req, res) => {
  try {
    const report = generateFullScanReport();
    res.json({ success: true, report });
  } catch (error) {
    console.error('全量扫描失败:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/scan/report', (req, res) => {
  try {
    if (fs.existsSync(SCAN_REPORT_FILE)) {
      const report = JSON.parse(fs.readFileSync(SCAN_REPORT_FILE, 'utf8'));
      res.json({ success: true, report });
    } else {
      const report = generateFullScanReport();
      res.json({ success: true, report });
    }
  } catch (error) {
    console.error('获取扫描报告失败:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/data', (req, res) => {
  try {
    const data = loadAlbumsData();
    res.json({ success: true, ...data });
  } catch (error) {
    console.error('获取数据失败:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/data', express.json(), (req, res) => {
  try {
    const { albums, tracks } = req.body;
    const success = saveAlbumsData({ albums, tracks });
    if (success) {
      res.json({ success: true, message: '数据保存成功' });
    } else {
      res.status(500).json({ success: false, error: '数据保存失败' });
    }
  } catch (error) {
    console.error('保存数据失败:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/storage-info', (req, res) => {
  try {
    function getDirSize(dirPath) {
      let size = 0;
      if (!fs.existsSync(dirPath)) return 0;
      
      const files = fs.readdirSync(dirPath);
      files.forEach(file => {
        const filePath = path.join(dirPath, file);
        const stats = fs.statSync(filePath);
        if (stats.isFile()) {
          size += stats.size;
        } else if (stats.isDirectory()) {
          size += getDirSize(filePath);
        }
      });
      return size;
    }

    const totalSize = getDirSize(ALBUMS_DIR);
    const albumCount = fs.existsSync(ALBUMS_DIR) 
      ? fs.readdirSync(ALBUMS_DIR).filter(item => {
          return fs.statSync(path.join(ALBUMS_DIR, item)).isDirectory();
        }).length 
      : 0;

    res.json({
      success: true,
      storagePath: ALBUMS_DIR,
      totalSize,
      albumCount,
      formattedSize: formatBytes(totalSize)
    });
  } catch (error) {
    console.error('获取存储信息失败:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/health', (req, res) => {
  try {
    const healthReport = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      storage: {
        albumsDirExists: fs.existsSync(ALBUMS_DIR),
        dataFileExists: fs.existsSync(DATA_FILE),
        scanReportExists: fs.existsSync(SCAN_REPORT_FILE)
      },
      endpoints: {
        data: '/api/data',
        scan: '/api/scan',
        storageInfo: '/api/storage-info'
      }
    };
    
    res.json({ success: true, ...healthReport });
  } catch (error) {
    console.error('健康检查失败:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ===== 系统状态与公告 API（管理后台前端调用）=====
// 用户数据目录：优先 azapp-login 真实数据，其次 azkpop Login 数据
const USER_DATA_DIRS = [
  path.join(__dirname, '..', '..', 'azapp-login', 'data'),
  path.join(__dirname, '..', 'Login', 'data'),
  path.join(__dirname, 'data'),
];

function findUserDataDir() {
  for (const dir of USER_DATA_DIRS) {
    if (fs.existsSync(path.join(dir, 'users.json'))) return dir;
  }
  return USER_DATA_DIRS[USER_DATA_DIRS.length - 1];
}

const ANNOUNCEMENTS_FILE = path.join(__dirname, 'data', 'announcements.json');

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

async function scanAlbumFolder(folderPath, folderName) {
  const files = fs.readdirSync(folderPath);
  const audioFiles = files.filter(f => AUDIO_EXTENSIONS.includes(path.extname(f).toLowerCase()));
  const imageFiles = files.filter(f => IMAGE_EXTENSIONS.includes(path.extname(f).toLowerCase()));

  if (audioFiles.length === 0) return null;

  const tracks = [];
  let albumName = '';
  let artist = '';
  let releaseDate = '';
  let coverFileName = '';
  let embeddedCover = null;

  const coverCandidates = imageFiles.filter(f =>
    /cover|folder|album|front/i.test(path.parse(f).name)
  );
  if (coverCandidates.length > 0) {
    coverFileName = coverCandidates[0];
  } else if (imageFiles.length > 0) {
    coverFileName = imageFiles[0];
  }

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

  const parsed = parseFolderName(folderName);
  if (!albumName) albumName = parsed.album;
  if (!artist) artist = parsed.artist;
  if (!releaseDate) releaseDate = new Date().toISOString().split('T')[0];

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
    embeddedCover,
    trackCount: tracks.length,
    tracks,
  };
}

// 服务器真实状态
app.get('/api/system/status', (req, res) => {
  try {
    const info = getServerInfo();
    res.json({ success: true, data: info });
  } catch (error) {
    console.error('获取服务器状态失败:', error);
    res.status(500).json({ success: false, message: '获取服务器状态失败' });
  }
});

// 存储信息
app.get('/api/system/storage', (req, res) => {
  try {
    const diskUsage = getDiskUsage();

    const assetsPath = ALBUMS_DIR;
    let albumCount = 0;
    let totalSize = 0;

    if (fs.existsSync(assetsPath)) {
      const assets = fs.readdirSync(assetsPath);
      albumCount = assets.length;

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
    res.status(500).json({ success: false, message: '获取存储信息失败' });
  }
});

// 用户列表
app.get('/api/system/users', (req, res) => {
  try {
    const usersPath = path.join(findUserDataDir(), 'users.json');

    if (!fs.existsSync(usersPath)) {
      return res.json({ success: true, users: [] });
    }

    const users = JSON.parse(fs.readFileSync(usersPath, 'utf8'));
    const userList = Array.isArray(users) ? users.map(u => ({
      id: u.id,
      account: u.account,
      nickname: u.nickname,
      email: u.email,
      avatar: u.avatar_url || u.avatar,
      createdAt: u.created_at || u.createdAt,
      isAdmin: u.is_admin || u.isAdmin || false
    })) : [];

    res.json({ success: true, users: userList });
  } catch (error) {
    console.error('获取用户列表失败:', error);
    res.status(500).json({ success: false, users: [] });
  }
});

// 歌手列表（优先 artists.json，否则从专辑数据提取）
app.get('/api/system/artists', (req, res) => {
  try {
    const artistsPath = path.join(findUserDataDir(), 'artists.json');

    if (fs.existsSync(artistsPath)) {
      const artists = JSON.parse(fs.readFileSync(artistsPath, 'utf8'));
      return res.json({ success: true, artists: Array.isArray(artists) ? artists : [] });
    }

    const data = loadAlbumsData();
    const albums = Array.isArray(data.albums) ? data.albums : [];
    const artistMap = new Map();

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

    return res.json({ success: true, artists: Array.from(artistMap.values()) });
  } catch (error) {
    console.error('获取歌手列表失败:', error);
    res.status(500).json({ success: false, artists: [] });
  }
});

// 用户统计
app.get('/api/system/stats', (req, res) => {
  try {
    const dataDir = findUserDataDir();
    const usersPath = path.join(dataDir, 'users.json');
    const logsPath = path.join(dataDir, 'user_logs.json');

    let userCount = 0;
    let todayActive = 0;
    const now = new Date();
    const today = now.toISOString().split('T')[0];

    if (fs.existsSync(usersPath)) {
      const users = JSON.parse(fs.readFileSync(usersPath, 'utf8'));
      userCount = Array.isArray(users) ? users.length : 0;
    }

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

    let albumCount = 0;
    if (fs.existsSync(ALBUMS_DIR)) {
      albumCount = fs.readdirSync(ALBUMS_DIR).length;
    }

    res.json({
      success: true,
      data: {
        totalUsers: userCount,
        todayActive,
        totalPlays: 0,
        albumCount
      }
    });
  } catch (error) {
    console.error('获取统计数据失败:', error);
    res.status(500).json({ success: false, message: '获取统计数据失败' });
  }
});

// 公告（轮播图）读取
app.get('/api/announcements', (req, res) => {
  try {
    let announcements = [];
    if (fs.existsSync(ANNOUNCEMENTS_FILE)) {
      announcements = JSON.parse(fs.readFileSync(ANNOUNCEMENTS_FILE, 'utf8'));
    }
    res.json({ success: true, announcements: Array.isArray(announcements) ? announcements : [] });
  } catch (error) {
    console.error('获取公告数据失败:', error);
    res.status(500).json({ success: false, announcements: [] });
  }
});

// 公告（轮播图）保存
app.post('/api/announcements', express.json(), (req, res) => {
  try {
    const { announcements } = req.body;
    if (!Array.isArray(announcements)) {
      return res.status(400).json({ success: false, message: 'announcements 必须为数组' });
    }
    fs.writeFileSync(ANNOUNCEMENTS_FILE, JSON.stringify(announcements, null, 2), 'utf8');
    res.json({ success: true });
  } catch (error) {
    console.error('保存公告数据失败:', error);
    res.status(500).json({ success: false, message: '保存公告数据失败' });
  }
});

// 扫描本地目录中的专辑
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

// 批量导入专辑
app.post('/api/albums/batch-import', async (req, res) => {
  try {
    const { albums: albumsToImport } = req.body;
    if (!Array.isArray(albumsToImport) || albumsToImport.length === 0) {
      return res.status(400).json({ success: false, message: '没有要导入的专辑' });
    }

    const data = loadAlbumsData();
    const existingAlbums = Array.isArray(data.albums) ? data.albums : [];
    const existingTracks = Array.isArray(data.tracks) ? data.tracks : [];

    const importedAlbums = [];
    const importedTracks = [];
    const errors = [];

    for (const item of albumsToImport) {
      try {
        const rescanned = await scanAlbumFolder(item.folderPath, item.folderName);
        if (!rescanned) {
          errors.push(`${item.folderName}: 无可导入音频`);
          continue;
        }

        const finalAlbumName = item.albumName || rescanned.albumName;
        const finalArtist = item.artist || rescanned.artist;
        const finalReleaseDate = item.releaseDate || rescanned.releaseDate;

        const albumId = `album-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
        const destDir = path.join(ALBUMS_DIR, albumId);
        fs.mkdirSync(destDir, { recursive: true });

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

        const newTracks = [];
        for (const track of rescanned.tracks) {
          const srcFile = path.join(item.folderPath, track.fileName);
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
      } catch (e) {
        errors.push(`${item.folderName}: ${e.message}`);
      }
    }

    existingTracks.push(...importedTracks);
    saveAlbumsData({ albums: existingAlbums, tracks: existingTracks });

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

// OAuth: 转发到 AzappLogin 第一方简化端点 /api/auth/oauth/login(消费授权码并签发会话,免 client_secret)
app.get("/api/auth/oauth/login", async (req, res) => {
  const { code, client_id, redirect_uri } = req.query;
  if (!code || !client_id || !redirect_uri) {
    return res.json({ success: false, message: "缺少参数" });
  }
  try {
    const loginRes = await fetch(
      "http://127.0.0.1:8001/api/auth/oauth/login?code=" + encodeURIComponent(code) +
      "&client_id=" + encodeURIComponent(client_id) +
      "&redirect_uri=" + encodeURIComponent(redirect_uri),
      { method: "GET", headers: { Accept: "application/json" } }
    );
    const data = await loginRes.json();
    if (!data.success || !data.data || !data.data.user) {
      return res.json({ success: false, message: (data && data.message) || "登录失败" });
    }
    const u = data.data.user;
    res.json({
      success: true,
      data: {
        user: {
          id: "user-" + u.id,
          uid: String(u.id),
          nickname: u.nickname || u.account || "用户",
          avatar: u.avatarUrl || u.avatar_url || "/default-avatar.svg",
          tags: [],
          isMember: false,
          favorites: { tracks: [], albums: [], artists: [] }
        },
        token: data.data.token || null,
        refreshToken: data.data.refreshToken || null
      }
    });
  } catch (e) {
    res.json({ success: false, message: "OAuth 登录失败: " + e.message });
  }
});

// ===== MV 管理(数据文件 data/mvs.json) =====
const MV_DATA_FILE = path.join(__dirname, 'data', 'mvs.json');

function loadMvsData() {
  try {
    if (fs.existsSync(MV_DATA_FILE)) return JSON.parse(fs.readFileSync(MV_DATA_FILE, 'utf8'));
  } catch (e) { console.error('读取 MV 数据失败:', e); }
  return [];
}
function saveMvsData(list) {
  try {
    const tmp = MV_DATA_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(list, null, 2), 'utf8');
    fs.renameSync(tmp, MV_DATA_FILE);
    return true;
  } catch (e) { console.error('保存 MV 数据失败:', e); return false; }
}

app.get('/api/mvs', (req, res) => {
  res.json({ success: true, mvs: loadMvsData() });
});

app.post('/api/mvs', express.json(), (req, res) => {
  try {
    const { title, artistId, artistName, trackId, trackName, embedCode, cover, views } = req.body || {};
    if (!title || !embedCode) return res.json({ success: false, message: '缺少标题或嵌入代码' });
    const list = loadMvsData();
    const mv = {
      id: 'mv-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8),
      title, artistId: artistId || '', artistName: artistName || '',
      trackId: trackId || '', trackName: trackName || '',
      embedCode, cover: cover || '', views: views || 0,
      createdAt: new Date().toISOString()
    };
    list.unshift(mv);
    saveMvsData(list);
    res.json({ success: true, mv });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.put('/api/mvs/:id', express.json(), (req, res) => {
  try {
    const list = loadMvsData();
    const i = list.findIndex(m => m.id === req.params.id);
    if (i < 0) return res.status(404).json({ success: false, message: 'MV 不存在' });
    list[i] = { ...list[i], ...(req.body || {}), id: list[i].id };
    saveMvsData(list);
    res.json({ success: true, mv: list[i] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.delete('/api/mvs/:id', (req, res) => {
  try {
    const list = loadMvsData();
    const next = list.filter(m => m.id !== req.params.id);
    if (next.length === list.length) return res.status(404).json({ success: false, message: 'MV 不存在' });
    saveMvsData(next);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ===== 批量上传(多文件) =====
const ALBUM_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;
app.post('/api/albums/:albumId/batch-upload', (req, res, next) => {
  if (!ALBUM_ID_RE.test(req.params.albumId)) return res.status(400).json({ success: false, message: '非法的专辑 ID' });
  next();
}, upload.array('files', 100), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: '没有文件被上传' });
    }
    const albumId = req.params.albumId;
    const data = loadAlbumsData();
    let albumIndex = data.albums.findIndex(a => a.id === albumId);
    if (albumIndex < 0) {
      albumIndex = data.albums.length;
      data.albums.push({
        id: albumId, name: '', artist: '', artistId: '', cover: '',
        releaseDate: '', type: 'mini', tracks: [], description: '',
        isPublished: true, createdAt: new Date().toISOString(), popularity: 0
      });
    }
    const added = [];
    for (const file of req.files) {
      const newTrack = {
        id: 'track-' + Date.now() + '-' + uuidv4().substring(0, 8),
        name: file.originalname.replace(/\.[^.]+$/, ''),
        artist: '', artistId: '', albumId,
        albumName: data.albums[albumIndex].name || '',
        duration: null, audioUrl: '/assets/albums/' + albumId + '/' + file.filename, cover: null
      };
      data.albums[albumIndex].tracks.push(newTrack);
      data.tracks.push(newTrack);
      added.push(newTrack);
    }
    saveAlbumsData(data);
    res.json({ success: true, count: added.length, tracks: added });
  } catch (error) {
    console.error('批量上传失败:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ===== 从 AZMUSIC 导入收藏(服务端代理,避免跨域) =====
app.get("/api/import/azmusic-favorites", async (req, res) => {
  const { base, userId } = req.query;
  if (!base || !userId) {
    return res.json({ success: false, message: "缺少 base/userId 参数" });
  }
  if (!/^https?:\/\//.test(String(base))) {
    return res.json({ success: false, message: "base 必须是 http(s) 地址" });
  }
  try {
    const favRes = await fetch(base + "/api/azmusic/favorites/" + encodeURIComponent(userId));
    const favData = await favRes.json();
    const favorites = favData && favData.favorites ? favData.favorites : null;
    if (!favorites) {
      return res.json({ success: false, message: (favData && favData.message) || "获取 AZMUSIC 收藏失败" });
    }
    let azmusicTracks = [];
    try {
      const dataRes = await fetch(base + "/api/data");
      const data = await dataRes.json();
      const albums = (data && data.albums) || [];
      for (const album of albums) {
        for (const t of album.tracks || []) {
          azmusicTracks.push({
            id: t.id,
            name: (t.name || "").trim(),
            artist: (t.artist || album.artist || "").trim()
          });
        }
      }
    } catch (e) { /* 曲目映射拉取失败不阻塞导入 */ }
    res.json({ success: true, favorites, azmusicTracks });
  } catch (e) {
    res.json({ success: false, message: "导入失败: " + e.message });
  }
});

app.listen(PORT, () => {
  console.log('\n========================================');
  console.log('🎵 AZKPOP 后端服务器已启动');
  console.log('========================================');
  console.log(`📡 服务器地址: http://localhost:${PORT}`);
  console.log(`📁 存储路径: ${ALBUMS_DIR}`);
  console.log(`💾 数据文件: ${DATA_FILE}`);
  console.log(`📋 扫描报告: ${SCAN_REPORT_FILE}`);
  console.log('========================================');
  console.log('可用 API 端点:');
  console.log('  GET    /api/health                 - 健康检查');
  console.log('  GET    /api/data                   - 获取专辑和歌曲数据');
  console.log('  POST   /api/data                   - 保存专辑和歌曲数据');
  console.log('  POST   /api/albums                 - 创建新专辑');
  console.log('  POST   /api/albums/:id/upload       - 上传文件');
  console.log('  GET    /api/albums                  - 获取专辑列表');
  console.log('  GET    /api/albums/:id/files        - 获取专辑文件');
  console.log('  GET    /api/albums/:id/scan         - 扫描单个专辑');
  console.log('  GET    /api/scan                    - 全量扫描所有专辑');
  console.log('  GET    /api/scan/report             - 获取最新扫描报告');
  console.log('  DELETE /api/albums/:id              - 删除专辑');
  console.log('  DELETE /api/albums/:id/files/:name  - 删除文件');
  console.log('  GET    /api/storage-info            - 获取存储信息');
  console.log('========================================\n');

  // 确保必要目录存在
  ensureDirectoryExists(path.join(__dirname, 'data'));
  ensureDirectoryExists(path.join(__dirname, 'public', 'assets', 'albums'));
  ensureDirectoryExists(path.join(__dirname, 'public', 'artists'));

  console.log('🔍 执行初始化扫描...');
  try {
    const initialReport = generateFullScanReport();
    console.log(`✓ 扫描完成: 发现 ${initialReport.summary.totalAlbums} 个专辑，${initialReport.summary.totalFiles} 个文件`);
    console.log(`📊 总文件大小: ${initialReport.summary.totalSizeFormatted}`);
  } catch (e) {
    console.error('初始化扫描失败:', e);
  }
  console.log('\n🚀 服务器已就绪！\n');
});
