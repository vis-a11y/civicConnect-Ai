# CivicConnect AI

**CivicConnect AI** is a full-stack, multi-tenant municipal grievance routing and resolution platform built with React, Node.js/Express, and MongoDB. Citizens submit civic complaints with location details and photo evidence; the backend automatically classifies the issue category and urgency in Node.js, routes it to the responsible municipal department, notifies assigned officers, and tracks resolution end-to-end.

---

## Architecture Overview

```mermaid
flowchart LR
    C["Citizen / Staff / Admin (React 18 SPA)"] -->|REST + JWT / Multipart| API["Express 5 API (/api)"]
    API -->|Rule-based classification| AI["Node Classifier (aiService.js)"]
    AI -->|Category & Priority| ROUTE["Department Auto-Router"]
    ROUTE --> DB[("MongoDB (Mongoose 9)")]
    API -->|Image Uploads| FS["Local Storage (/uploads)"]
    DB -->|Queue & Live Metrics| C
```

---

## Core Capabilities

- **Automated Issue Classification & Routing:** Built-in Node.js rule engine ([aiService.js](server/src/services/aiService.js)) classifies submissions into 10 civic categories (`POTHOLE`, `GARBAGE`, `STREETLIGHT`, `WATER`, `DRAINAGE`, `TRAFFIC`, `PUBLIC_SAFETY`, `PARK`, `ENCROACHMENT`, `OTHER`) and 4 priority levels (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`) without requiring an external ML server.
- **Multi-Tenant Municipal Isolation:** Supports multiple municipal corporations; non-admin staff queues and dashboard counts are scoped to their assigned municipality.
- **7 Role-Based Workflows:** `citizen`, `police`, `municipal`, `hospital`, `ngo`, `department`, and `admin` with protected routes, strict JWT auth, and account suspension support.
- **Evidence & Resolution Proof:** Supports multi-image grievance uploads (up to 5 images, 5 MB each: JPEG, PNG, WEBP, GIF) and staff resolution proof uploads via Multer.
- **Interactive Collaboration & Notifications:** Two-way citizen/department commenting, 1–5 star citizen satisfaction ratings after resolution, live notification bell + Notification Hub filtering, and public complaint lookup by full ObjectId or 6-character tracking suffix (`/track`).
- **Admin Command Center:** Real-time metrics, department efficiency matrix, municipality filtering, manual route overrides, department/municipality CRUD, user role/tenant management, and CSV user export.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 7 (`@rollup/wasm-node` + `esbuild-wasm` overrides for restricted Windows environments), Tailwind CSS 3, React Router 7, Axios, Lucide React, React Hot Toast |
| **Backend** | Node.js (ESM), Express 5, Mongoose 9 / MongoDB, JWT (`jsonwebtoken`), `bcryptjs`, Multer, Helmet, CORS, Express Rate Limit, Morgan |
| **Deployment & CI** | Docker & Docker Compose (`nginx:1.27-alpine`, `node:22-alpine`), Render Blueprint (`render.yaml`), Vercel (`vercel.json`), Netlify (`_redirects`), GitHub Actions (`.github/workflows/ci.yml`) |

---

## Project Structure

```text
CivicConnect-AI/
├── client/                     # React + Tailwind SPA (Vite 7)
│   ├── public/                 # Static assets (vite.svg, _redirects)
│   └── src/
│       ├── api/                # Axios client & modular API helpers
│       ├── components/         # Layout (Navbar, AppLayout, RoleRoute), UI primitives, ErrorBoundary
│       ├── context/            # AuthProvider & useAuth hook
│       ├── pages/              # Landing, Auth, Citizen, Department, Admin, Notifications, Public
│       └── utils/              # Media/asset URL resolver
├── server/                     # Express 5 + Mongoose 9 API
│   ├── src/
│   │   ├── config/             # MongoDB connection
│   │   ├── controllers/        # Auth, Grievances, Departments, Municipalities, Notifications, Dashboard
│   │   ├── middleware/         # JWT protect/authorize, Multer upload, error mapper
│   │   ├── models/             # User, Grievance, Department, Municipality, Assignment, Notification
│   │   ├── routes/             # REST route definitions
│   │   ├── services/           # Pure Node.js aiService & notificationService
│   │   └── utils/              # Default municipality/department bootstrap & JWT generator
│   └── seed.js                 # Database cleanup & initial real data seeder
├── .github/workflows/ci.yml    # GitHub Actions CI (client lint/build & server syntax check)
├── .vscode/extensions.json     # Recommended VS Code extensions
├── docker-compose.yml          # Multi-container Mongo + API + Nginx stack
├── render.yaml                 # Render Blueprint deployment spec
└── DEPLOYMENT.md               # Production & cloud deployment guide
```

---

## Default Department Routing Map

| Code | Department | Auto-Routed Categories |
| :--- | :--- | :--- |
| `PWD` | Public Works & Roads | `POTHOLE`, `STREETLIGHT`, `DRAINAGE` |
| `SWM` | Sanitation & Waste Management | `GARBAGE` |
| `WSB` | Water Supply Board | `WATER` |
| `TPS` | Traffic & Public Safety | `TRAFFIC`, `PUBLIC_SAFETY` |
| `PUP` | Parks & Urban Planning | `PARK`, `ENCROACHMENT` |
| `MGC` | Municipal General Cell | `OTHER` |

---

## Quick Start (Local Development)

### Prerequisites
- Node.js `>= 20.19` or `>= 22.12` (tested on Node 22 / 24)
- MongoDB Atlas URI or local MongoDB instance

### 1. Configure & Start Backend (`server/`)

```cmd
cd server
npm install
copy .env.example .env
```

Edit `server\.env` to set `MONGO_URI` and a strong `JWT_SECRET`, then seed initial data and start the API server:

```cmd
npm run seed
npm run dev
```

API runs at `http://localhost:5000` (health check: `GET /api/health`).

### 2. Start Frontend (`client/`)

In a second terminal:

```cmd
cd client
npm install
npm run dev
```

Frontend runs at `http://localhost:5173` (proxies `/api` and `/uploads` to `http://localhost:5000`).

### Root Workspace Scripts

From the repository root [package.json](package.json):

| Command | Action |
| :--- | :--- |
| `npm run seed` | Seed MongoDB via `server/seed.js` |
| `npm run dev:server` | Start backend with Nodemon |
| `npm run dev:client` | Start Vite dev server |
| `npm run lint:client` | Run ESLint with `--max-warnings 0` |
| `npm run build:client` | Build production frontend into `client/dist` |

---

## Default Login Accounts & Seeded Data (`npm run seed`)

Running `npm run seed` cleans legacy demo entries and seeds **2 real municipal corporations** (`Brihanmumbai Municipal Corporation` [`BMC`] and `Municipal Corporation of Delhi` [`MCD`]), **6 routing departments**, **2 initial civic grievances** (Mumbai & New Delhi), and quick-login accounts across all 7 roles (available on the `/auth` Sign In screen):

| Role | Email | Default Password | Municipality Scope |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@civicconnect.in` | `CivicAdmin@2026` | All municipalities |
| **Citizen** | `ananya.patel@civicconnect.in` | `CivicUser@2026` | Brihanmumbai (`BMC`) |
| **Police** | `police@civicconnect.in` | `CivicPolice@2026` | `BMC` / `TPS` |
| **Municipal** | `municipal@civicconnect.in` | `CivicMunicipal@2026` | `BMC` / `PWD` |
| **Hospital** | `hospital@civicconnect.in` | `CivicHospital@2026` | `BMC` / `MGC` |
| **NGO** | `ngo@civicconnect.in` | `CivicNgo@2026` | `BMC` / `PUP` |
| **Department** | `department@civicconnect.in` | `CivicDept@2026` | Delhi (`MCD`) / `PWD` |

> **Production Security:** Override seeded Admin/Citizen/Staff credentials with `SEED_ADMIN_*`, `SEED_CITIZEN_*`, and `SEED_STAFF_PASSWORD` in `.env`, and set `ALLOW_PUBLIC_ROLE_REGISTRATION=false` along with `ADMIN_INVITE_CODE` / `STAFF_INVITE_CODE` to restrict public registration to Citizens unless an invite code is provided.

---

## Frontend Routes

| Route | Access | Page |
| :--- | :--- | :--- |
| `/` | Public | Landing page with live aggregate platform metrics |
| `/auth` | Public | Login (with one-click role loaders) & Registration |
| `/track` | Public | Track grievance progress by full ID or 6-char suffix |
| `/citizen/portal` | `citizen` | Report issue with GPS & up to 5 photo uploads |
| `/citizen/grievances` | `citizen` | Grievance timeline, comments, proof & 1–5 star rating |
| `/citizen/profile` | `citizen` | Profile, default municipality & password settings |
| `/department/workspace` | Staff & `admin` | Pending/Active/Closed lanes, claim, resolve/reject & reply |
| `/admin/dashboard` | `admin` | Metrics, performance matrix, manual overrides, user/tenant CRUD, CSV export |
| `/notifications` | Authenticated | Notification hub (All/Unread filter, mark read, delete) |
| `/profile` | Authenticated | User profile & password management |

---

## API Reference

### Health
- `GET /api/health` — Returns API status and live MongoDB connection readiness (`200 OK` or `503 DEGRADED`)

### Auth & Users (`/api/auth`)
- `POST /api/auth/register` — Register account (`inviteCode` checked when `ALLOW_PUBLIC_ROLE_REGISTRATION=false`)
- `POST /api/auth/login` — Authenticate and receive JWT
- `GET /api/auth/me` (alias `/api/auth/profile`) — Current authenticated user profile
- `PATCH /api/auth/profile` — Update name, phone, or citizen default municipality
- `PATCH /api/auth/password` — Change password after verifying current password
- `GET /api/auth/users` — List all users *(Admin)*
- `PATCH /api/auth/users/:id` — Update role, `isActive`, `municipality`, or `department` *(Admin; blocks self-demotion/self-suspension)*
- `PATCH /api/auth/users/:id/role` — Update user role *(Admin)*

### Grievances (`/api/grievances`)
- `GET /api/grievances/track/:id` — Public tracking lookup (supports 24-char ObjectId or 6+ hex suffix)
- `POST /api/grievances` — Create grievance *(Citizen; multipart `images` up to 5 files + `location` JSON + `municipality`)*
- `GET /api/grievances/mine` — List citizen's own grievances *(Citizen)*
- `GET /api/grievances` — Filtered/paginated queue *(Staff/Admin; supports `status`, `category`, `priority`, `department`, `municipality`, `search`, `myDepartment`, `page`, `limit`)*
- `GET /api/grievances/:id` — Detailed grievance lookup *(Owner citizen, municipality staff, or Admin)*
- `PATCH /api/grievances/:id/status` — Update status, `resolutionNote`, and optional `resolutionImage` *(Staff/Admin)*
- `PATCH /api/grievances/:id/assign` — Claim or assign grievance officer/department *(Staff/Admin)*
- `POST /api/grievances/:id/comments` — Post citizen or staff comment
- `POST /api/grievances/:id/rate` — Submit 1–5 rating on resolved grievance *(Reporting Citizen)*

### Departments & Municipalities
- `GET /api/departments` — List active departments (all departments for Admin)
- `POST /api/departments` — Create department *(Admin)*
- `PATCH /api/departments/:id` — Update department *(Admin)*
- `GET /api/municipalities` — List active municipalities (`?all=true` includes inactive)
- `POST /api/municipalities` — Create municipality *(Admin)*
- `PATCH /api/municipalities/:id` — Update municipality *(Admin)*

### Notifications & Dashboard
- `GET /api/notifications` — Recent notifications for current user
- `PATCH /api/notifications/:id/read` (also `PUT`) — Mark notification read
- `PATCH /api/notifications/read-all` (also `PUT`) — Mark all notifications read
- `DELETE /api/notifications/:id` — Delete notification
- `GET /api/dashboard/public` — Public aggregate counts (`totalGrievances`, `resolvedCount`, `activeMunicipalities`, `processingSpeedAvg`)
- `GET /api/dashboard` — Role-scoped grievance counters
- `GET /api/dashboard/admin/metrics` — System KPIs & category breakdown *(Admin)*
- `GET /api/dashboard/admin/performance` — Per-department resolution matrix *(Admin)*
- `POST /api/dashboard/admin/override` — Manually re-route grievance to target department *(Admin)*

---

## Verification & Deployment

Run checks before pushing or deploying:

```cmd
npm run lint:client
npm run build:client
node --check server\src\server.js server\src\app.js server\seed.js
```

For full production deployment steps (**Docker Compose**, **Render Blueprint**, **Vercel**, **Netlify**, and single-server **`SERVE_CLIENT=true`** hosting), see [DEPLOYMENT.md](DEPLOYMENT.md).
