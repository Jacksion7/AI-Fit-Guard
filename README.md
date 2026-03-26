# AI FitGuard

前后端一体仓库（运行形态为前后端分离）：
- 前端：React + Vite + Tailwind
- AI：TensorFlow.js + MoveNet（姿态）/ YOLO（食物识别）
- 后端：Node.js (Express)
- 存储：PostgreSQL
- 部署：Docker Compose + Nginx reverse proxy + Certbot HTTPS

## 本地开发

### 1) 前端
```bash
npm install
npm run dev
```

前端默认通过 `/api` 访问后端（见 `.env.example`）。

### 2) 后端
```bash
cd backend
npm install
npm run dev
```

后端环境变量参考：`backend/.env.example`（不要提交 `.env`）。

### 3) 数据库
推荐使用 Docker Compose 起 Postgres：
```bash
docker compose up -d db
```

首次启动会自动执行 `backend/db/init.sql` 初始化表结构与种子数据。

## 生产部署（UCD VM / Docker）
完整部署说明见：
- [backend-deployment.md](docs/backend-deployment.md)

## 关键页面
- 训练入口：`/workout`
- 饮食识别：`/diet`
- 登录/历史：`/login`、`/history`
- 后台管理：`/admin`

## 重要说明
- 本仓库已忽略 `dist/`、`.env*`、`.trae/` 等本地文件（见 `.gitignore`）。
- 若你使用命令行 git 并希望保持邮箱私密，请在本机配置 GitHub 提供的 noreply 邮箱。
