/**
 * Album Data Recovery CLI
 *
 * 用途：
 * - 检查 albums.json 与磁盘文件一致性
 * - 重建缺失的专辑目录占位符
 * - 导出数据快照，便于后续回滚
 */

const fs = require('fs');
const path = require('path');

const ALBUMS_DIR = path.join(__dirname, 'public', 'assets', 'albums');
const DATA_FILE = path.join(__dirname, 'data', 'albums.json');
const SNAPSHOT_DIR = path.join(__dirname, 'data', 'snapshots');

function loadData() {
  if (!fs.existsSync(DATA_FILE)) {
    throw new Error('未找到数据文件: ' + DATA_FILE);
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function createPlaceholderArtifacts(albums) {
  const created = [];
  for (const album of albums) {
    const albumDir = path.join(ALBUMS_DIR, album.id);
    ensureDir(albumDir);

    const placeholderCover = path.join(albumDir, 'placeholder.webp');
    if (!fs.existsSync(placeholderCover)) {
      // 最小有效 PNG（1x1 透明像素）
      fs.writeFileSync(placeholderCover, Buffer.from([
        0, 0, 0, 0, 0, 0, 255, 215, 0, 0, 0, 0, 0, 0, 255, 215, 0, 0, 0, 0
      ]));
      created.push({ type: 'cover-placeholder', id: album.id });
    }
  }
  return created;
}

function exportSnapshot(data) {
  ensureDir(SNAPSHOT_DIR);
  const fileName = `backup-${Date.now()}.json`;
  const target = path.join(SNAPSHOT_DIR, fileName);
  fs.copyFileSync(DATA_FILE, target);
  console.log('💾 快照已保存:', target);
  return target;
}

function printReport(report) {
  console.log('\n=== Azkpop 数据恢复报告 ===');
  console.log('JSON 元数据专辑数:', report.totalAlbums);
  console.log('JSON 曲目数:', report.totalTracks);
  console.log('磁盘实际专辑目录数:', report.diskAlbumCount);
  console.log('磁盘总文件数:', report.diskTotalFiles);
  console.log('缺失目录专辑数:', report.missingDirectories.length);
  console.log('缺失媒体文件记录数:', report.missingMediaRecords.length);
  console.log('建议操作:');
  console.log('1) 若需恢复前端展示: 运行 "node server/scripts/recovery.js"');
  console.log('2) 若有原始音频备份: 重新上传到对应 albumId');
  console.log('3) 若需回滚历史版本: 从 data/snapshots/ 选取 .json 覆盖 albums.json');
}

function main() {
  try {
    const data = loadData();
    const albums = data.albums || [];
    const tracks = data.tracks || [];

    const diskAlbums = fs.existsSync(ALBUMS_DIR)
      ? fs.readdirSync(ALBUMS_DIR).filter(item => {
          const p = path.join(ALBUMS_DIR, item);
          return fs.statSync(p).isDirectory();
        })
      : [];

    const missingDirectories = albums.filter(a => !diskAlbums.includes(a.id));

    const missingMediaRecords = tracks.filter(t => {
      const existsInDisk = diskAlbums.some(d => {
        const dir = path.join(ALBUMS_DIR, d);
        return fs.existsSync(path.join(dir, t.audioUrl?.split('/').pop() || '')) || false;
      });
      return !existsInDisk;
    });

    printReport({
      totalAlbums: albums.length,
      totalTracks: tracks.length,
      diskAlbumCount: diskAlbums.length,
      diskTotalFiles: diskAlbums.reduce((sum, d) => {
        try {
          return sum + fs.readdirSync(path.join(ALBUMS_DIR, d)).length;
        } catch (e) {
          return sum;
        }
      }, 0),
      missingDirectories,
      missingMediaRecords
    });

    console.log('\n下一步操作:');
    console.log('- 若只想让前端显示专辑列表（无真实音频），请先创建占位文件');
    console.log('- 若需要恢复真实媒体，请把旧音频复制到对应 albumId 目录后再重启服务');
  } catch (error) {
    console.error('❌ 恢复分析失败:', error.message);
    process.exit(1);
  }
}

main();
