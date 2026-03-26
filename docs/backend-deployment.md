# 后端与部署（Docker + Node/Express + PostgreSQL + Nginx + Certbot）

本项目采用前后端一体仓库，但运行形态为前后端分离服务：
- 前端：Vite 构建产物 `dist/`，由 Nginx 静态托管
- 后端：Node.js (Express) 提供 `/api/*` REST API
- 存储：PostgreSQL
- 安全：Nginx 反向代理 + Certbot 管理 HTTPS 证书

## 1. 组件与端口
- PostgreSQL：容器内 `5432`（compose 暴露到宿主机 `5432` 仅用于调试，可按需关闭）
- API：容器内 `3001`（compose 暴露 `3001`，Nginx 同时反代 `/api`）
- Nginx：`80/443`

## 2. 本地开发（推荐）

### 2.1 启动数据库与 API（Docker）
在项目根目录：
```bash
docker compose up -d db api
```

### 2.2 前端开发服务
```bash
npm install
npm run dev
```

前端已配置 `/api` 代理到 `http://localhost:3001`（见 [vite.config.js](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/vite.config.js)）。

### 2.3 构建前端并启动 Nginx（可选）
```bash
npm run build
docker compose up -d web
```

## 3. 生产部署（UCD VM / Docker）

### 3.1 准备环境变量
建议用 VM 上的 `.env`（不要提交到仓库）：
- `POSTGRES_DB`
- `POSTGRES_USER`
- `POSTGRES_PASSWORD`
- `FRONTEND_ORIGIN`（例如 `https://your-domain.example`）
- `DOMAIN`（用于 HTTPS 配置）
- `JWT_SECRET`（用于登录态 JWT 签名，生产环境必须设置）
- `ADMIN_API_KEY`（可选：用于后台管理 API 的 x-admin-key 访问）

管理员有两种方式通过校验（二选一）：
- 数据库用户 `users.is_admin=true`（推荐）
- 请求头携带 `x-admin-key: ${ADMIN_API_KEY}`（适合无 UI 的运维脚本）

前端后台页面（`/admin`）支持在页面顶部临时填写 Admin Key（保存在 sessionStorage，关闭浏览器标签页后失效）。

### 3.2 首次签发证书（Certbot）
本仓库提供了 ACME challenge 的目录挂载（`/.well-known/acme-challenge/`）。

典型流程：
1) 先以 HTTP 方式启动 web：
```bash
docker compose up -d db api web
```

2) 运行一次签发命令（将 `your-domain.example` 与邮箱替换）：
```bash
docker compose run --rm certbot certonly \
  --webroot -w /var/www/certbot \
  -d your-domain.example \
  --email you@example.com \
  --agree-tos --no-eff-email
```

3) 让 Nginx 自动启用 HTTPS：
- 设置 `.env` 中的 `DOMAIN=your-domain.example`
- 重启 `web` 服务（web 容器会检测证书文件是否存在，存在则自动启用 HTTPS 配置）：
```bash
docker compose restart web
```

证书续期由 `certbot` 服务周期性执行 `certbot renew`。

## 4. API 概览
- `GET /api/health`
- `GET /api/workout-groups`
- `GET /api/exercises?groupId=chest`
- `GET /api/exercises/:exerciseId`
- `GET /api/motion-standards`
- `GET /api/motion-standards/:standardId`
- `GET /api/nutrition/search?q=apple`
- `GET /api/nutrition/barcode/:barcode`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/training/sessions`
- `PATCH /api/training/sessions/:id`
- `GET /api/training/sessions`
- `GET /api/training/sessions/:id`
- `PUT /api/admin/workout-groups/:id`
- `DELETE /api/admin/workout-groups/:id`
- `PUT /api/admin/exercises/:id`
- `DELETE /api/admin/exercises/:id`
- `PUT /api/admin/motion-standards/:id`（发布：version 自动 +1）
- `DELETE /api/admin/motion-standards/:id`

## 5. 数据初始化
Postgres 容器首次启动会执行：
- [init.sql](file:///Users/zjl/Desktop/Study/Program/4-2/TRAE/AI%20FitGuard/backend/db/init.sql)

该脚本创建表并插入初始的 group/exercise/standard 数据。
