# Azapp统一用户中心

支持Azapp和AzKpop双站点的一号通行系统，实现统一注册、统一登录、跨站会话共享。

## 项目结构

```
Login/
├── models/
│   ├── User.js              # 用户模型
│   ├── Session.js           # 会话模型
│   ├── UserLog.js           # 用户日志模型
│   └── EmailVerification.js # 邮箱验证模型
├── routes/
│   └── auth.js              # 认证路由
├── middleware/
│   └── auth.js              # 认证中间件
├── utils/
│   ├── crypto.js            # 加密工具
│   ├── email.js             # 邮件服务
│   └── image-to-base64.js   # 图片转换工具
├── data/                     # JSON数据存储
├── public/
│   ├── login.html           # 登录页面
│   └── icon.png             # 图标
├── server.js                # 主服务入口
├── package.json
├── .env.example             # 环境变量示例
└── README.md
```

## 核心特性

- ✅ **统一用户数据** - 全局唯一用户，账号全局唯一
- ✅ **跨站登录共享** - 一处登录，全平台保持登录状态
- ✅ **实时数据同步** - 昵称/头像修改实时同步，无数据不一致
- ✅ **密码安全加密** - bcrypt加盐加密存储
- ✅ **基础安全防护** - 防越权、会话管理、操作日志
- ✅ **JSON文件存储** - 无需数据库，开箱即用
- ✅ **邮箱验证码登录** - 支持邮箱验证码注册/登录

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境

复制 `.env.example` 为 `.env` 并修改配置：

```env
JWT_SECRET=your-secret-key
COOKIE_DOMAIN=.your-domain.com
```

### 3. 启动服务

```bash
npm start
```

## API接口

| 接口 | 方法 | 说明 |
|------|------|------|
| /api/auth/register | POST | 用户注册 |
| /api/auth/login | POST | 用户登录 |
| /api/auth/logout | POST | 用户登出 |
| /api/auth/profile | GET | 获取用户信息 |
| /api/auth/profile | PUT | 更新用户资料 |
| /api/auth/password | PUT | 修改密码 |
| /api/auth/refresh | POST | 刷新会话 |
| /api/auth/check | GET | 检查登录状态 |
| /api/auth/send-code | POST | 发送邮箱验证码 |
| /api/auth/login-with-code | POST | 邮箱验证码登录/注册 |

## 技术栈

- Node.js + Express
- JSON 文件存储
- bcryptjs（密码加密）
- cookie-parser（Cookie管理）
- nodemailer（邮件服务）

## 许可证

MIT
