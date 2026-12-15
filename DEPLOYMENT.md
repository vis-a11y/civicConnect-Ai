# CivicConnect AI — Deployment Guide

This repository uses a 2-tier architecture (**React SPA** + **Node.js/Express API** + **MongoDB**) with built-in Node.js keyword routing (no Python or ML service required).

Supported deployment topologies:
1. **Docker Compose** (MongoDB + Node API + Nginx React SPA)
2. **Split Cloud Hosting** (e.g. Render Blueprint, Railway, or Vercel for frontend + Render/Railway for Node API + MongoDB Atlas)
3. **Single-Service Monolithic Node Server** (`SERVE_CLIENT=true` serving `client/dist` alongside `/api` and `/uploads`)

---

## 1. Environment Variables Checklist

### Backend (`server/`)
See [server/.env.example](server/.env.example):
- `PORT`: Listening port (defaults to `5000`; injected automatically by PaaS hosts)
- `NODE_ENV`: `production`
- `MONGO_URI`: MongoDB Atlas or self-hosted MongoDB connection string
- `JWT_SECRET`: Strong random secret (minimum 32–64 characters)
- `JWT_EXPIRES_IN`: Token lifetime (default `7d`)
- `CLIENT_URL`: Comma-separated allowed frontend origins (e.g. `https://civicconnect.vercel.app`)
- `UPLOAD_DIR`: Local disk directory for uploaded images (mount a persistent volume in production, or swap to S3/Cloudinary for ephemeral containers)
- `SERVE_CLIENT`: Set `true` only when serving `client/dist` from the Node server
- `ALLOW_PUBLIC_ROLE_REGISTRATION`: Set `false` in production (`render.yaml` defaults to `false` with auto-generated `ADMIN_INVITE_CODE` / `STAFF_INVITE_CODE`) to restrict public self-signup to `citizen` unless an invite code is supplied
- `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_CITIZEN_EMAIL`, `SEED_CITIZEN_PASSWORD`: Used by `npm run seed` in production (`NODE_ENV=production`) without falling back to dev defaults

### Frontend (`client/`)
See [client/.env.example](client/.env.example):
- `VITE_API_URL`:
  - `/api` when behind the same origin (Vite dev proxy, Nginx reverse proxy, or `SERVE_CLIENT=true`)
  - `https://<your-api-domain>/api` when hosting frontend separately (Vercel / Netlify / Render Static Site)

---

## 2. Option A: Docker Compose

```bash
copy .env.example .env
# Edit .env with a secure JWT_SECRET (and optional MONGO_URI for Atlas)
docker compose up --build -d
```

Seed demo data inside the running API container (optional):

```bash
docker compose exec server npm run seed
```

Services:
- **Frontend (Nginx)**: `http://localhost:3000`
- **Node API**: `http://localhost:5000/api/health`

---

## 3. Option B: Render Blueprint (`render.yaml`)

1. Push the repository to GitHub (`.gitignore` excludes `.env`, `node_modules`, and `uploads`).
2. In Render Dashboard -> **New +** -> **Blueprint**, select your repository (`render.yaml` is at root).
3. Configure the prompted `sync: false` secrets:
   - `civicconnect-api`:
     - `MONGO_URI`: Your MongoDB Atlas connection string
     - `CLIENT_URL`: URL of `civicconnect-web` (e.g. `https://civicconnect-web.onrender.com`)
   - `civicconnect-web`:
     - `VITE_API_URL`: `https://civicconnect-api.onrender.com/api`
4. Trigger a redeploy of `civicconnect-web` after setting `VITE_API_URL` (Vite embeds `VITE_*` variables at build time).

---

## 4. Option C: Vercel (Frontend) + Railway/Render (Backend)

1. **Deploy `server/`** to Railway or Render using [server/Dockerfile](server/Dockerfile) or `npm start`.
2. **Deploy `client/` to Vercel**:
   - Set **Root Directory** to `client`
   - Set **Environment Variable** `VITE_API_URL=https://<your-api-domain>/api`
   - `client/vercel.json` is already configured for SPA client-side routing rewrites.
3. Update `CLIENT_URL` on the API service to match your Vercel URL.

---

## 5. Option D: Single-Server Monolithic Deployment

Build the frontend and let Express serve both API and SPA:

```bash
npm run install:all
npm run build:client
# Set SERVE_CLIENT=true in server/.env (and VITE_API_URL=/api during build)
npm run start:server
```
