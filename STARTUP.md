# AI FitGuard Startup (Frontend + Backend + Local DB)

## 0) Project Root
```
/Users/zjl/Desktop/Study/Program/4-2/TRAE/AI FitGuard
```

## 1) Frontend env (root)
Create `.env.local` in project root:
```
VITE_API_BASE=http://localhost:3001/api
VITE_USE_LOCAL_DB=true
```

## 2) Backend env (backend/.env)
Create `backend/.env`:
```
PORT=3001
DATABASE_URL=postgres://aifitguard:aifitguard_password@localhost:5432/aifitguard
FRONTEND_ORIGIN=http://localhost:5173
```

## 3) Start Postgres
From project root:
```
docker compose up -d db
```

## 4) Start Backend (new terminal)
```
cd /Users/zjl/Desktop/Study/Program/4-2/TRAE/AI\ FitGuard/backend
npm install
npm run dev
```

## 5) Start Frontend (new terminal)
```
cd /Users/zjl/Desktop/Study/Program/4-2/TRAE/AI\ FitGuard
npm install
npm run dev
```

## 6) Download Commons Videos (optional but recommended)
From project root:
```
npm run download:commons-videos
```

## 7) Local Exercise DB (optional, one-time)
```
npm run download:exercise-db
npm run build:exercise-db
```

## 8) Quick Checks
- Frontend: http://localhost:5173/
- Backend health: http://localhost:3001/api/health

