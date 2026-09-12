const os = require('os');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// CPU 采样缓存，避免每次请求都阻塞
let lastCpuSample = null;
let lastCpuTime = 0;

// 定时采样 CPU 数据
function initCpuSampler() {
  if (lastCpuSample) return; // 已经初始化
  
  // 立即采样一次
  lastCpuSample = readCpuStat();
  lastCpuTime = Date.now();
  
  // 每 2 秒采样一次
  setInterval(() => {
    lastCpuSample = readCpuStat();
    lastCpuTime = Date.now();
  }, 2000);
}

function getCpuUsage() {
  try {
    initCpuSampler();
    
    const currentSample = readCpuStat();
    const currentTime = Date.now();
    
    if (!lastCpuSample || currentTime - lastCpuTime < 500) {
      // 如果采样间隔太短，使用预采样数据
      const prevSample = lastCpuSample;
      const prevTime = lastCpuTime;
      
      if (!prevSample) return 0;
      
      const totalDiff = currentSample.total - prevSample.total;
      const idleDiff = currentSample.idle - prevSample.idle;
      
      if (totalDiff === 0) return 0;
      return Math.round(((totalDiff - idleDiff) / totalDiff) * 100);
    }
    
    // 使用缓存的采样数据计算
    const totalDiff = currentSample.total - lastCpuSample.total;
    const idleDiff = currentSample.idle - lastCpuSample.idle;
    
    // 更新缓存
    lastCpuSample = currentSample;
    lastCpuTime = currentTime;
    
    if (totalDiff === 0) return 0;
    return Math.round(((totalDiff - idleDiff) / totalDiff) * 100);
  } catch (e) {
    return 0;
  }
}

function readCpuStat() {
  try {
    const content = fs.readFileSync('/proc/stat', 'utf8');
    const lines = content.split('\n');
    const cpuLine = lines.find(l => l.startsWith('cpu '));
    if (!cpuLine) return { idle: 0, total: 0 };
    
    const parts = cpuLine.split(/\s+/).slice(1);
    const values = parts.map(Number);
    const idle = values[3] + (values[4] || 0);
    const total = values.reduce((a, b) => a + b, 0);
    
    return { idle, total };
  } catch (e) {
    return { idle: 0, total: 0 };
  }
}

function getMemoryInfo() {
  try {
    const content = fs.readFileSync('/proc/meminfo', 'utf8');
    const lines = content.split('\n');
    const info = {};
    
    lines.forEach(line => {
      const match = line.match(/^(\w+):\s+(\d+)/);
      if (match) {
        info[match[1]] = parseInt(match[2]) * 1024;
      }
    });
    
    const total = info.MemTotal || 0;
    const free = info.MemFree || 0;
    const available = info.MemAvailable || free;
    const used = total - available;
    const usagePercent = total > 0 ? Math.round((used / total) * 100) : 0;
    
    return {
      total,
      used,
      free,
      available,
      usagePercent,
      swapTotal: info.SwapTotal || 0,
      swapUsed: (info.SwapTotal || 0) - (info.SwapFree || 0)
    };
  } catch (e) {
    const total = os.totalmem();
    const free = os.freemem();
    return {
      total,
      used: total - free,
      free,
      available: free,
      usagePercent: total > 0 ? Math.round(((total - free) / total) * 100) : 0,
      swapTotal: 0,
      swapUsed: 0
    };
  }
}

function getDiskUsage() {
  const mounts = [];
  
  // 方法1: 尝试使用 Node.js statfs
  try {
    // 检查 statfs 是否可用
    if (typeof fs.statfs === 'function') {
      const mountPoints = getMountPoints();
      
      for (const mp of mountPoints) {
        try {
          const stats = fs.statfs(mp);
          const total = stats.blocks * stats.bsize;
          const free = stats.bavail * stats.bsize;
          const used = total - free;
          
          if (total > 0 && total < 1024 * 1024 * 1024 * 1024) {
            const usagePercent = Math.round((used / total) * 100);
            mounts.push({
              path: mp,
              total,
              used,
              free,
              usagePercent
            });
          }
        } catch (e) {
          // 跳过无法获取信息的挂载点
        }
      }
    }
  } catch (e) {
    // statfs 不可用，使用 df 命令
  }
  
  // 方法2: 如果 statfs 返回空，使用 df 命令
  if (mounts.length === 0) {
    try {
      const dfOutput = execSync('df -B1', { encoding: 'utf8', timeout: 5000 });
      const lines = dfOutput.trim().split('\n').slice(1); // 跳过表头
      
      for (const line of lines) {
        const parts = line.trim().split(/\s+/);
        if (parts.length >= 6) {
          const filesystem = parts[0];
          const total = parseInt(parts[1]);
          const used = parseInt(parts[2]);
          const available = parseInt(parts[3]);
          const usagePercent = parseInt(parts[4]);
          const mountPoint = parts[5];
          
          // 过滤虚拟文件系统和特殊挂载点
          if (!mountPoint.startsWith('/sys') && 
              !mountPoint.startsWith('/proc') &&
              !mountPoint.startsWith('/dev') &&
              !filesystem.startsWith('tmpfs') &&
              !filesystem.startsWith('overlay')) {
            
            mounts.push({
              path: mountPoint,
              total,
              used,
              free: available,
              usagePercent
            });
          }
        }
      }
    } catch (e) {
      // df 命令也失败了，使用 os 模块的基本信息
      try {
        // 至少返回根分区信息
        if (fs.existsSync('/')) {
          mounts.push({
            path: '/',
            total: 0,
            used: 0,
            free: 0,
            usagePercent: 0
          });
        }
      } catch (e2) {}
    }
  }
  
  // 按使用率排序
  mounts.sort((a, b) => b.usagePercent - a.usagePercent);
  return mounts;
}

function getMountPoints() {
  const mountPoints = new Set();
  
  try {
    // 尝试读取 /proc/mounts
    const mountContent = fs.readFileSync('/proc/mounts', 'utf8');
    const mountLines = mountContent.split('\n').filter(l => l.trim());
    
    mountLines.forEach(line => {
      const parts = line.split(' ');
      if (parts.length >= 2) {
        const mountPoint = parts[1];
        // 过滤掉虚拟文件系统
        if (!mountPoint.startsWith('/proc') && 
            !mountPoint.startsWith('/sys') && 
            !mountPoint.startsWith('/dev') &&
            mountPoint !== '/run' &&
            !mountPoint.startsWith('/run/')) {
          mountPoints.add(mountPoint);
        }
      }
    });
  } catch (e) {
    // /proc/mounts 不可用，至少添加根目录
    mountPoints.add('/');
  }
  
  return Array.from(mountPoints);
}

function getServerInfo() {
  initCpuSampler(); // 确保采样器已初始化
  
  const cpuUsage = getCpuUsage();
  const memoryInfo = getMemoryInfo();
  const diskUsage = getDiskUsage();
  
  // 计算整体负载指数（简化估算）
  const loadAvg = os.loadavg();
  const bandwidthUsage = Math.round(
    cpuUsage * 0.4 + 
    memoryInfo.usagePercent * 0.3 + 
    (loadAvg[0] / os.cpus().length * 100) * 0.3
  );
  
  return {
    hostname: os.hostname(),
    platform: os.platform(),
    arch: os.arch(),
    cpuModel: os.cpus()[0]?.model || 'Unknown',
    cpuCores: os.cpus().length,
    uptime: os.uptime(),
    loadAvg: os.loadavg(),
    cpu: {
      usage: cpuUsage,
      cores: os.cpus().length
    },
    memory: {
      total: memoryInfo.total,
      used: memoryInfo.used,
      free: memoryInfo.free,
      available: memoryInfo.available,
      usage: memoryInfo.usagePercent,
      formattedTotal: formatBytes(memoryInfo.total),
      formattedUsed: formatBytes(memoryInfo.used)
    },
    disk: diskUsage.map(d => ({
      ...d,
      formattedTotal: formatBytes(d.total),
      formattedUsed: formatBytes(d.used),
      formattedFree: formatBytes(d.free)
    })),
    bandwidth: {
      usage: Math.min(100, Math.max(0, bandwidthUsage))
    },
    timestamp: Date.now()
  };
}

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  if (bytes < 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

module.exports = {
  getServerInfo,
  getCpuUsage,
  getMemoryInfo,
  getDiskUsage,
  initCpuSampler
};
