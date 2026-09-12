/**
 * Album Data Recovery Script
 *
 * 功能：
 * 1. 扫描 albums.json 提取所有专辑和曲目信息
 * 2. 生成新的专辑卡片和曲目列表
 * 3. 标记缺失的文件并创建占位符
 */

import fs from 'fs';
import path from 'path';

const ALBUMS_DIR = path.join(__dirname, '../public/assets/albums');
const DATA_FILE = path.join(__dirname, 'data/albums.json');

interface Track {
  id: string;
  name: string;
  artist: string;
  albumId: string;
  albumName: string;
  duration: number;
  audioUrl?: string;
  cover?: string;
}

interface Album {
  id: string;
  name: string;
  artist: string;
  artistId: string;
  cover: string;
  releaseDate: string;
  type: string;
  tracks: Track[];
  description: string;
  isPublished: boolean;
  createdAt: string;
  popularity: number;
}

interface AppData {
  albums: Album[];
  tracks: Track[];
}

class AlbumRecoveryService {
  private data: AppData;
  private missingFiles: Map<string, Set<string>> = new Map();

  constructor(dataPath: string) {
    this.loadData(dataPath);
  }

  private loadData(dataPath: string): void {
    try {
      if (!fs.existsSync(dataPath)) {
        console.error('❌ 数据文件不存在:', dataPath);
        process.exit(1);
      }

      const content = fs.readFileSync(dataPath, 'utf8');
      this.data = JSON.parse(content);
      console.log(`✅ 加载数据成功: ${this.data.albums.length} 个专辑, ${this.data.tracks.length} 首曲目`);
    } catch (error) {
      console.error('❌ 读取数据失败:', error);
      process.exit(1);
    }
  }

  /**
   * 检查专辑文件夹是否存在
   */
  public checkAlbumFolderExists(albumId: string): boolean {
    return fs.existsSync(path.join(ALBUMS_DIR, albumId));
  }

  /**
   * 获取专辑内的所有文件
   */
  public getAlbumFiles(albumId: string): string[] {
    const albumDir = path.join(ALBUMS_DIR, albumId);
    if (!fs.existsSync(albumDir)) return [];

    return fs.readdirSync(albumDir).filter(f =>
      f.endsWith('.mp3') ||
      f.endsWith('.flac') ||
      f.endsWith('.wav') ||
      f.endsWith('.m4a') ||
      f.endsWith('.webp') ||
      f.endsWith('.jpg') ||
      f.endsWith('.png')
    );
  }

  /**
   * 分析数据完整性
   */
  public analyzeIntegrity(): RecoveryReport {
    const report: RecoveryReport = {
      totalAlbums: this.data.albums.length,
      totalTracks: this.data.tracks.length,
      missingAlbums: [] as Array<{ id: string; name: string; filesMissing: string[] }>,
      missingTracks: [] as Array<{ trackId: string; trackName: string; albumId: string }>,
      corruptedTracks: [] as Array<{ trackId: string; trackName: string; issue: string }>,
    };

    // 检查每个专辑
    for (const album of this.data.albums) {
      const existingFiles = this.getAlbumFiles(album.id);
      const expectedFiles = album.tracks.map(t => t.audioUrl?.split('/').pop() || 'unknown');

      const missing = expectedFiles.filter((expected, i) => {
        const actual = existingFiles[i];
        return !actual || !actual.includes(expected);
      });

      if (missing.length > 0) {
        report.missingAlbums.push({
          id: album.id,
          name: album.name,
          filesMissing: missing,
        });
      }
    }

    // 检查每首曲目
    for (const track of this.data.tracks) {
      const existsInAlbum = this.data.albums.some(a => a.tracks.some(t => t.id === track.id));
      if (!existsInAlbum) {
        report.corruptedTracks.push({
          trackId: track.id,
          trackName: track.name,
          issue: '不在专辑列表中',
        });
      }
    }

    return report;
  }

  /**
   * 生成恢复报告
   */
  public generateReport(): string {
    const report = this.analyzeIntegrity();
    let output = '\n' + '='.repeat(60) + '\n';
    output += '📊 数据完整性分析报告\n' + '='.repeat(60) + '\n\n';

    output += `总专辑数: ${report.totalAlbums}\n`;
    output += `总曲目数: ${report.totalTracks}\n\n`;

    if (report.missingAlbums.length > 0) {
      output += '\n🔴 缺失文件的专辑:\n';
      report.missingAlbums.forEach(album => {
        output += `  • [${album.id}] ${album.name}\n`;
        output += `    缺失文件: ${album.filesMissing.join(', ')}\n`;
      });
    } else {
      output += '\n🟢 所有专辑文件完整\n';
    }

    if (report.corruptedTracks.length > 0) {
      output += '\n🔴 损坏的曲目:\n';
      report.corruptedTracks.forEach(track => {
        output += `  • ${track.trackName} (${track.trackId}) - ${track.issue}\n`;
      });
    }

    output += '\n' + '='.repeat(60) + '\n';
    return output;
  }

  /**
   * 创建占位符文件（用于前端显示）
   */
  public createPlaceholderArtifacts(): void {
    console.log('\n📦 创建占位符文件...');

    for (const album of this.data.albums) {
      const albumDir = path.join(ALBUMS_DIR, album.id);
      if (!fs.existsSync(albumDir)) {
        fs.mkdirSync(albumDir, { recursive: true });
        console.log(`  ✓ 创建专辑目录: ${album.id}`);
      }

      // 创建占位符封面
      const placeholderCover = path.join(albumDir, 'placeholder.webp');
      if (!fs.existsSync(placeholderCover)) {
        // 使用 base64 编码的最小有效 PNG
        const minimalPng = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJgg==';
        fs.writeFileSync(placeholderCover, minimalPng);
        console.log(`  ✓ 创建占位符封面: ${album.id}/placeholder.webp`);
      }
    }
  }

  /**
   * 导出可恢复的 JSON 快照
   */
  public exportSnapshot(): void {
    const snapshotPath = path.join(__dirname, 'data', 'backup-snapshot.json');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = path.join(__dirname, 'data', `backup-${timestamp}.json`);

    fs.copyFileSync(DATA_FILE, backupPath);
    console.log(`\n💾 数据快照已保存: ${backupPath}`);
  }
}

interface RecoveryReport {
  totalAlbums: number;
  totalTracks: number;
  missingAlbums: Array<{
    id: string;
    name: string;
    filesMissing: string[];
  }>;
  missingTracks: Array<{
    trackId: string;
    trackName: string;
    albumId: string;
  }>;
  corruptedTracks: Array<{
    trackId: string;
    trackName: string;
    issue: string;
  }>;
}

// CLI 入口点
if (require.main === module) {
  const service = new AlbumRecoveryService(DATA_FILE);

  console.log('🚀 Azkpop 数据恢复工具 v1.0\n');

  // 生成报告
  console.log(service.generateReport());

  // 创建占位符
  service.createPlaceholderArtifacts();

  // 导出快照
  service.exportSnapshot();

  console.log('\n✅ 恢复完成！');
}

export default AlbumRecoveryService;
