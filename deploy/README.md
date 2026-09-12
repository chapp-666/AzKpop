# AZKPOP Linux 部署指南

## 快速开始

### 前置要求

- Linux 服务器（Ubuntu/Debian/CentOS 等）
- Node.js 18 或更高版本
- npm 或 yarn
- systemd（大多数现代 Linux 发行版都包含）
- sudo 权限

### 一键部署

1. 将项目上传到服务器
2. 进入项目目录
3. 运行一键部署脚本：

```bash
cd /path/to/Azkpop
chmod +x deploy/*.sh
bash deploy/install.sh
```

### 部署后访问

- 前端: http://your-server-ip:5173
- 后端 API: http://your-server-ip:3001
- 登录服务: http://your-server-ip:3000

## 服务管理

### 查看服务状态

```bash
# 查看所有服务
sudo systemctl status azkpop azkpop-backend azkpop-login

# 单独查看
sudo systemctl status azkpop          # 前端
sudo systemctl status azkpop-backend  # 后端
sudo systemctl status azkpop-login    # 登录服务
```

### 启动/停止/重启服务

```bash
# 启动所有服务
sudo systemctl start azkpop

# 停止所有服务
sudo systemctl stop azkpop

# 重启所有服务
sudo systemctl restart azkpop
```

### 查看日志

```bash
# 实时查看前端日志
sudo journalctl -u azkpop -f

# 实时查看后端日志
sudo journalctl -u azkpop-backend -f

# 实时查看登录服务日志
sudo journalctl -u azkpop-login -f

# 查看最近 100 行日志
sudo journalctl -u azkpop -n 100
```

### 日志文件位置

- 前端日志: `logs/frontend.log` 和 `logs/frontend-error.log`
- 后端日志: `logs/backend.log` 和 `logs/backend-error.log`
- 登录服务日志: `logs/login.log` 和 `logs/login-error.log`

## 更新应用

当你有新版本代码时，运行更新脚本：

```bash
bash deploy/update.sh
```

## 卸载应用

如果需要卸载服务（不删除项目文件）：

```bash
bash deploy/uninstall.sh
```

## 使用 Nginx 反向代理（推荐生产环境）

1. 安装 Nginx:

```bash
# Ubuntu/Debian
sudo apt update
sudo apt install nginx

# CentOS/RHEL
sudo yum install nginx
```

2. 复制配置文件:

```bash
sudo cp deploy/nginx.conf /etc/nginx/sites-available/azkpop
sudo ln -s /etc/nginx/sites-available/azkpop /etc/nginx/sites-enabled/
```

3. 编辑配置文件，修改 `server_name` 为你的域名或 IP:

```bash
sudo nano /etc/nginx/sites-available/azkpop
```

4. 测试配置并重启 Nginx:

```bash
sudo nginx -t
sudo systemctl restart nginx
```

## 防火墙配置

确保防火墙允许相关端口：

```bash
# Ubuntu/Debian (ufw)
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 5173/tcp
sudo ufw allow 3000/tcp
sudo ufw allow 3001/tcp

# CentOS/RHEL (firewalld)
sudo firewall-cmd --permanent --add-port=80/tcp
sudo firewall-cmd --permanent --add-port=443/tcp
sudo firewall-cmd --permanent --add-port=5173/tcp
sudo firewall-cmd --permanent --add-port=3000/tcp
sudo firewall-cmd --permanent --add-port=3001/tcp
sudo firewall-cmd --reload
```

## 特性说明

### 开机自启

所有服务都配置为开机自动启动，无需手动干预。

### 自动重启

如果任何服务意外崩溃，systemd 会在 5 秒后自动重启该服务。

### 日志管理

- 所有服务输出都记录到独立的日志文件
- 也可以通过 journalctl 查看系统级日志

## 故障排查

### 服务无法启动

1. 检查端口是否被占用:

```bash
netstat -tlnp | grep -E ':(5173|3000|3001)'
```

2. 查看详细错误日志:

```bash
sudo journalctl -u azkpop -n 50 --no-pager
```

3. 检查 Node.js 版本:

```bash
node -v
```

### 依赖安装失败

尝试清理 npm 缓存并重新安装:

```bash
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

## 文件结构

```
deploy/
├── install.sh          # 一键部署脚本
├── update.sh           # 更新脚本
├── uninstall.sh        # 卸载脚本
├── nginx.conf          # Nginx 配置示例
├── azkpop.service.template      # 前端服务配置模板
├── azkpop-backend.service       # 后端服务配置模板
├── azkpop-login.service         # 登录服务配置模板
└── README.md           # 本文件
```
