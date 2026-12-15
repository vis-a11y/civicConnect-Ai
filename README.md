# CivicConnect AI

**CivicConnect AI** is a production-ready, multi-tenant municipal grievance routing and resolution platform built with **React 18**, **Node.js / Express 5**, and **MongoDB / Mongoose 9**.

Citizens report local infrastructure or safety issues with GPS coordinates and photo evidence; the backend automatically classifies the complaint category and urgency via a zero-dependency Node.js rule engine, routes it to the appropriate municipal department within the citizen's jurisdiction, notifies department staff, and tracks resolution end-to-end with audit trails, citizen comments, resolution proof images, and satisfaction ratings.

---

## Table of Contents

- [Architecture & Data Flow](#architecture--data-flow)
- [Data Model (ER Diagram)](#data-model-er-diagram)
- [Grievance Lifecycle](#grievance-lifecycle)
- [Classification & Priority Engine](#classification--priority-engine)
- [Security & Multi-Tenancy Controls](#security--multi-tenancy-controls)
- [Tech Stack & Workspace Layout](#tech-stack--workspace-layout)
- [Local Development Setup](#local-development-setup)
- [Default Accounts & Seeded Data](#default-accounts--seeded-data)
- [Environment Variables Reference](#environment-variables-reference)
- [Frontend Routes & Role Matrix](#frontend-routes--role-matrix)
- [REST API Reference](#rest-api-reference)
- [Deployment Quick Reference](#deployment-quick-reference)

---

## Architecture & Data Flow

```mermaid
flowchart LR
    subgraph Client["Frontend (React 18 + Vite 7 SPA)"]
        UI["Role Portals & Public Tracker"]
        API_C["Axios Client + JWT Interceptor"]
        UI --> API_C
    end

    subgraph Server["Backend (Node.js + Express 5 API)"]
        SEC["Helmet + CORS + Rate Limiter (300/15m)"]
        AUTH["JWT RBAC Middleware (protect / authorize)"]
        UPLOAD["Multer Upload Filter (Images <= 5MB)"]
        ENGINE["Node Classifier (aiService.js)"]
        ROUTER["Department Auto-Router"]
        NOTIF["Notification Dispatcher"]
        SEC --> AUTH --> UPLOAD --> ENGINE --> ROUTER --> NOTIF
    end

    subgraph Storage["Persistence"]
        DB[("MongoDB Atlas / Mongo 7")]
        FS["Uploads Volume (/uploads)"]
    end

    API_C -->|"/api/* + /uploads/*"| SEC
    UPLOAD --> FS
    ROUTER --> DB
    NOTIF --> DB
```

---

## Data Model (ER Diagram)

```mermaid
erDiagram
    MUNICIPALITY ||--o{ USER : scopes
    MUNICIPALITY ||--o{ GRIEVANCE : owns
    DEPARTMENT ||--o{ USER : staffs
    DEPARTMENT ||--o{ GRIEVANCE : handles
    USER ||--o{ GRIEVANCE : submits
    USER ||--o{ GRIEVANCE : assigned_to
    GRIEVANCE ||--o{ ASSIGNMENT : tracks
    DEPARTMENT ||--o{ ASSIGNMENT : receives
    GRIEVANCE ||--o{ NOTIFICATION : triggers
    USER ||--o{ NOTIFICATION : receives

    MUNICIPALITY {
        ObjectId _id
        String name
        String state
        String code
        Boolean isActive
    }
    DEPARTMENT {
        ObjectId _id
        String name
        String code
        Array categories
        Boolean isActive
    }
    USER {
        ObjectId _id
        String name
        String email
        String role
        Boolean isActive
    }
    GRIEVANCE {
        ObjectId _id
        String title
        String category
        String priority
        String status
        Number rating
        Date resolvedAt
    }
    ASSIGNMENT {
        ObjectId _id
        String status
        String note
    }
    NOTIFICATION {
        ObjectId _id
        String type
        Boolean read
    }
```

---

## Grievance Lifecycle

```mermaid
stateDiagram-v2
    [*] --> SUBMITTED: Citizen submits form + images
    SUBMITTED --> AI_REVIEW: aiService classifies text
    AI_REVIEW --> ASSIGNED: Active department matched
    AI_REVIEW --> IN_PROGRESS: Officer claims or updates
    ASSIGNED --> IN_PROGRESS: Department begins work
    IN_PROGRESS --> RESOLVED: Resolution note + optional proof image
    ASSIGNED --> REJECTED: Rejection reason recorded
    IN_PROGRESS --> REJECTED: Rejection reason recorded
    RESOLVED --> [*]: Citizen rates 1-5 stars
    REJECTED --> [*]
```

* Admins can override routing at any stage via **Manual Route Override** (`POST /api/dashboard/admin/override`), logging a system comment, `Assignment` history entry, and citizen notification.

---

## Classification & Priority Engine

Implemented natively in [aiService.js](server/src/services/aiService.js) (zero external ML runtime required):

### 1. Category Keyword Rules & Department Mapping

| Category | Trigger Keywords | Default Dept (`Code`) |
| :--- | :--- | :--- |
| `POTHOLE` | `pothole`, `road`, `asphalt`, `crater`, `pavement`, `highway`, `bump`, `pit` | Public Works & Roads (`PWD`) |
| `STREETLIGHT` | `streetlight`, `street light`, `lamp`, `dark`, `bulb`, `pole`, `lighting`, `wire`, `sparking` | Public Works & Roads (`PWD`) |
| `DRAINAGE` | `drain`, `drainage`, `sewer`, `sewage`, `clogged`, `flood`, `waterlogging`, `manhole`, `gutter` | Public Works & Roads (`PWD`) |
| `GARBAGE` | `garbage`, `trash`, `waste`, `dump`, `litter`, `rubbish`, `bin`, `sanitation`, `odor`, `smell`, `debris` | Sanitation & Waste (`SWM`) |
| `WATER` | `water`, `pipe`, `leak`, `burst`, `tap`, `supply`, `pipeline`, `shortage`, `drinking`, `tanker` | Water Supply Board (`WSB`) |
| `TRAFFIC` | `traffic`, `signal`, `jam`, `congestion`, `parking`, `intersection`, `accident`, `crosswalk` | Traffic & Public Safety (`TPS`) |
| `PUBLIC_SAFETY` | `safety`, `crime`, `theft`, `assault`, `harassment`, `fire`, `danger`, `emergency`, `violence`, `stray` | Traffic & Public Safety (`TPS`) |
| `PARK` | `park`, `garden`, `playground`, `bench`, `tree`, `lawn`, `grass`, `recreation` | Parks & Urban Planning (`PUP`) |
| `ENCROACHMENT` | `encroachment`, `illegal`, `footpath`, `sidewalk`, `unauthorized`, `hawker`, `squatter`, `vendor` | Parks & Urban Planning (`PUP`) |
| `OTHER` | Fallback when no category keywords match | Municipal General Cell (`MGC`) |

### 2. Priority & Confidence Calculation
- **`CRITICAL`**: `fire`, `live wire`, `electrocution`, `collapse`, `emergency`, `critical`, `fatal`, `gas leak`, `sparking`
- **`HIGH`**: `severe`, `dangerous`, `urgent`, `major`, `blocked`, `broken`, `overflowing`, `burst`, `unsafe`, `hazard`, `flooding`
- **`LOW`**: `minor`, `small`, `paint`, `trim`, `suggestion`, `cosmetic`
- **`MEDIUM`**: Default when no urgency modifier matches
- **Confidence Score:** `min(0.95, 0.68 + matchedKeywords * 0.08)` (defaults to `0.5` when no category keywords match)

---

## Security & Multi-Tenancy Controls

- **Authentication & Passwords:** `bcryptjs` (12 salt rounds), password excluded by default (`select: false`), JWT verification in `protect` middleware, and account suspension (`isActive: false`) checked on both login and token validation.
- **Role & Admin Guardrails:** `authorize(...)` RBAC middleware; admins cannot suspend their own account or remove their own `admin` role via `PATCH /api/auth/users/:id`.
- **Optional Registration Gate:** Setting `ALLOW_PUBLIC_ROLE_REGISTRATION=false` restricts public signup to `citizen` unless a valid `ADMIN_INVITE_CODE` or `STAFF_INVITE_CODE` is submitted.
- **Tenant Isolation:** Non-admin staff views and grievance actions verify municipality access; citizens can only view, comment on, and rate their own submissions (public tracking endpoints strip PII).
- **HTTP & Upload Hardening:** `helmet` security headers, normalized multi-origin `CLIENT_URL` CORS validation (handles trailing slashes), `2MB` JSON limit, `/api` rate limiting (`RATE_LIMIT_MAX`), Multer MIME filtering (`jpeg`, `jpg`, `png`, `webp`, `gif` up to `5MB`), Escaped RegExp search filters, and centralized error mapping (`400`, `401`, `403`, `404`, `409`, `503`).

---

## Tech Stack & Workspace Layout

| Layer | Stack & Tooling |
| :--- | :--- |
| **Frontend** | React 18, Vite `^7.3.8` (`@rollup/wasm-node` + `esbuild-wasm` npm overrides for Windows Application Control environments), Tailwind CSS 3, React Router 7, Axios, Lucide React, React Hot Toast, ESLint 8 |
| **Backend** | Node.js ESM (`>=20` / tested on Node 22 & 24), Express `^5.1.0`, Mongoose `^9.13.5`, `jsonwebtoken`, `bcryptjs`, Multer, Helmet, CORS, Express Rate Limit, Morgan |
| **Infra & CI** | Docker (`node:22-alpine`, `nginx:1.27-alpine`), Docker Compose, Render (`render.yaml`), Vercel (`client/vercel.json`), Netlify (`client/public/_redirects`), GitHub Actions (`.github/workflows/ci.yml`), VS Code recommendations (`.vscode/extensions.json`) |

```text
CivicConnect-AI/
├── client/                     # React 18 + Tailwind + Vite 7 SPA
│   ├── public/                 # Static files & Netlify SPA redirect rule
│   └── src/
│       ├── api/                # Axios instance + domain API modules
│       ├── components/         # AppLayout, Navbar, RoleRoute, ErrorBoundary, UI primitives
│       ├── context/            # AuthProvider & useAuth (with silent /auth/me session sync)
│       ├── pages/              # Landing, AuthPage, Citizen, Department, Admin, Notifications, Track
│       └── utils/              # Cross-origin /uploads media URL resolver
├── server/                     # Express 5 + Mongoose 9 REST API
│   ├── src/
│   │   ├── config/             # MongoDB connection
│   │   ├── controllers/        # Auth, Grievances, Departments, Municipalities, Notifications, Dashboard
│   │   ├── middleware/         # protect/authorize, Multer storage, errorHandler
│   │   ├── models/             # User, Grievance, Department, Municipality, Assignment, Notification
│   │   ├── routes/             # Express routers
│   │   ├── services/           # aiService & notificationService
│   │   └── utils/              # bootstrapDefaults (legacy index cleanup + real tenants), token
│   └── seed.js                 # Idempotent dummy-cleanup & initial real data seeder
├── .github/workflows/ci.yml    # Automated client lint/build + server syntax check
├── .vscode/extensions.json     # ESLint, Tailwind, Prettier, React snippets, MongoDB extension hints
├── docker-compose.yml          # MongoDB + Server + Nginx Client containers
├── render.yaml                 # Render Blueprint (Node API + Static Web)
└── DEPLOYMENT.md               # Step-by-step cloud deployment guide
```

---

## Local Development Setup

### Prerequisites
- **Node.js** `>= 20.19` or `>= 22.12` (verified setup uses Node 22/24)
- **MongoDB Atlas** cluster (allow access IP or `0.0.0.0/0` in Network Access) or local MongoDB

### 1. Backend (`server/`)

```cmd
cd server
npm install
copy .env.example .env
```

Update `server\.env` with your `MONGO_URI` and a strong `JWT_SECRET`, then seed real baseline data and start the API:

```cmd
npm run seed
npm run dev
```

Verify API health at `http://localhost:5000/api/health`.

### 2. Frontend (`client/`)

```cmd
cd client
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` and `/uploads` requests directly to `http://localhost:5000`.

### 3. Root Scripts ([package.json](package.json))

| Script | Purpose |
| :--- | :--- |
| `npm run install:all` | Clean-install dependencies in `server/` and `client/` (`npm ci`) |
| `npm run seed` | Run `server/seed.js` |
| `npm run dev:server` | Start backend with Nodemon |
| `npm run dev:client` | Start Vite frontend dev server |
| `npm run lint:client` | Run ESLint (`--max-warnings 0`) |
| `npm run build:client` | Build production frontend bundle into `client/dist` |

---

## Default Accounts & Seeded Data

Running `npm run seed` cleans legacy demo records (`Central City Demo`, placeholder users, and old sample data) and ensures:
- **2 Real Municipalities:** `Brihanmumbai Municipal Corporation` (`BMC`, Maharashtra) and `Municipal Corporation of Delhi` (`MCD`, Delhi)
- **6 Active Departments:** `PWD`, `SWM`, `WSB`, `TPS`, `PUP`, `MGC`
- **2 Real Sample Grievances:** Dadar TT Circle drainage issue (`Mumbai`, `BMC`) and Connaught Place streetlight issue (`New Delhi`, `MCD`)
- **7 Quick-Login Accounts** (clickable right on `/auth?mode=login`):

| Role | Email | Default Password | Municipality Scope |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@civicconnect.in` | `CivicAdmin@2026` | All municipalities |
| **Citizen** | `ananya.patel@civicconnect.in` | `CivicUser@2026` | Brihanmumbai (`BMC`) |
| **Police** | `police@civicconnect.in` | `CivicPolice@2026` | `BMC` / `TPS` |
| **Municipal** | `municipal@civicconnect.in` | `CivicMunicipal@2026` | `BMC` / `PWD` |
| **Hospital** | `hospital@civicconnect.in` | `CivicHospital@2026` | `BMC` / `MGC` |
| **NGO** | `ngo@civicconnect.in` | `CivicNgo@2026` | `BMC` / `PUP` |
| **Department** | `department@civicconnect.in` | `CivicDept@2026` | Delhi (`MCD`) / `PWD` |

---

## Environment Variables Reference

### Backend ([server/.env.example](server/.env.example))

| Variable | Default / Example | Description |
| :--- | :--- | :--- |
| `PORT` | `5000` | API listening port (`0.0.0.0` binding) |
| `NODE_ENV` | `development` / `production` | Controls Morgan log format & runtime mode |
| `MONGO_URI` | *(required)* | MongoDB connection string |
| `JWT_SECRET` | *(required)* | Signing key for JWT authentication |
| `JWT_EXPIRES_IN` | `7d` | Token expiration duration |
| `CLIENT_URL` | `http://localhost:5173` | Comma-separated allowed CORS origins |
| `UPLOAD_DIR` | `uploads` | Filesystem path for uploaded images |
| `RATE_LIMIT_MAX` | `300` | Max `/api` requests per 15-minute window per IP |
| `SERVE_CLIENT` | `false` | Set `true` for monolithic serving of `client/dist` |
| `ALLOW_PUBLIC_ROLE_REGISTRATION` | `true` (`false` in prod) | Restrict non-citizen self-registration when `false` |
| `ADMIN_INVITE_CODE` | *(optional)* | Invite code required to register `admin` when restricted |
| `STAFF_INVITE_CODE` | *(optional)* | Invite code required for staff roles when restricted |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | `admin@civicconnect.in` | Custom seeded admin credentials |
| `SEED_CITIZEN_EMAIL` / `SEED_CITIZEN_PASSWORD` | `ananya.patel@civicconnect.in` | Custom seeded citizen credentials |
| `SEED_STAFF_PASSWORD` | *(role defaults)* | Shared override password for seeded staff accounts |

### Frontend ([client/.env.example](client/.env.example))

| Variable | Default / Example | Description |
| :--- | :--- | :--- |
| `VITE_API_URL` | `/api` | Backend API base URL baked into production builds (use full `https://<api-host>/api` when hosting cross-origin on Vercel/Render Static) |

---

## Frontend Routes & Role Matrix

| Route | Allowed Roles | Capabilities |
| :--- | :--- | :--- |
| `/` | Public | Live aggregate metrics from `/api/dashboard/public` |
| `/auth` | Public | Sign In (role buttons + password visibility toggle) & Registration (with optional `inviteCode`) |
| `/track` | Public | Grievance lookup by full ObjectId or 6+ hex suffix |
| `/citizen/portal` | `citizen` | Submit complaints with browser GPS geolocation & up to 5 images |
| `/citizen/grievances` | `citizen` | Progress timeline, copy/share tracking ID, comments & 1–5 star ratings |
| `/citizen/profile` | `citizen` | Profile details, default municipality & password update |
| `/department/workspace` | `police`, `hospital`, `ngo`, `municipal`, `department`, `admin` | Filterable Pending/Active/Closed Kanban lanes, claim issue, upload proof image, resolve/reject & reply |
| `/admin/dashboard` | `admin` | KPIs, cross-department matrix, grievance filter/override, user role/status management, CSV export, department & municipality CRUD |
| `/notifications` | Authenticated | Notification inbox with All/Unread filters, mark read & delete |
| `/profile` | Authenticated | Shared profile & password management |

---

## REST API Reference

| Group | Method & Endpoint | Access | Notes |
| :--- | :--- | :--- | :--- |
| **System** | `GET /api/health` | Public | Returns `200 OK` when MongoDB connected, `503 DEGRADED` otherwise |
| **Auth** | `POST /api/auth/register` | Public | Supports `inviteCode` check when public staff signup is disabled |
| **Auth** | `POST /api/auth/login` | Public | Returns `{ token, user }`; blocks suspended users (`403`) |
| **Auth** | `GET /api/auth/me` · `/api/auth/profile` | Authenticated | Populates `municipality` and `department` |
| **Auth** | `PATCH /api/auth/profile` · `/api/auth/password` | Authenticated | Profile edit & verified password change |
| **Users** | `GET /api/auth/users` | `admin` | Lists all users (passwords omitted) |
| **Users** | `PATCH /api/auth/users/:id` · `/role` | `admin` | Updates role, active status, municipality, or department |
| **Grievances** | `GET /api/grievances/track/:id` | Public | Matches 24-char ObjectId or 6–23 hex suffix (`#abc123`) |
| **Grievances** | `POST /api/grievances` | `citizen` | Multipart `images` (max 5) + `location` JSON + `municipality` |
| **Grievances** | `GET /api/grievances/mine` | `citizen` | Citizen's submitted grievances |
| **Grievances** | `GET /api/grievances` | Staff / `admin` | Query params: `status`, `category`, `priority`, `department`, `municipality`, `search`, `myDepartment`, `page`, `limit` |
| **Grievances** | `GET /api/grievances/:id` | Owner / Staff / `admin` | Municipality-scoped for staff |
| **Grievances** | `PATCH /api/grievances/:id/status` | Staff / `admin` | Multipart optional `resolutionImage` + `resolutionNote` |
| **Grievances** | `PATCH /api/grievances/:id/assign` | Staff / `admin` | Claims ticket or assigns target user/department |
| **Grievances** | `POST /api/grievances/:id/comments` | Owner / Staff / `admin` | Appends comment & dispatches notification |
| **Grievances** | `POST /api/grievances/:id/rate` | Reporting `citizen` | Integer `1–5` once `status === "RESOLVED"` |
| **Tenants** | `GET / POST / PATCH` `/api/departments` | Auth / `admin` | Read active departments; create/update for Admin |
| **Tenants** | `GET / POST / PATCH` `/api/municipalities` | Public / `admin` | `?all=true` returns inactive records too |
| **Alerts** | `GET /api/notifications` | Authenticated | Latest 50 notifications with `status` virtual |
| **Alerts** | `PATCH` (or `PUT`) `/api/notifications/:id/read` · `/read-all` | Authenticated | Mark single or all notifications read |
| **Alerts** | `DELETE /api/notifications/:id` | Authenticated | Remove owned notification |
| **Metrics** | `GET /api/dashboard/public` | Public | Aggregate grievance total, avg resolution time & municipality count |
| **Metrics** | `GET /api/dashboard` | Authenticated | Role-scoped status counters |
| **Metrics** | `GET /api/dashboard/admin/metrics` · `/performance` | `admin` | Optional `?municipality=<id>` filter |
| **Metrics** | `POST /api/dashboard/admin/override` | `admin` | Re-routes grievance (`grievanceId`, `targetDepartment`, `note`) |

---

## Deployment Quick Reference

- **Docker Compose:** `copy .env.example .env && docker compose up --build -d` (Frontend on `:3000`, API on `:5000`, MongoDB on `:27017`).
- **Render Blueprint:** Connect repository via **New + → Blueprint** ([render.yaml](render.yaml)). If configuring the backend manually as a **Docker** service on Render, set **Root Directory** = `server`, **Dockerfile Path** = `./Dockerfile`, **Docker Build Context Directory** = `.`, and **Health Check Path** = `/api/health`.
- **Vercel / Netlify:** Deploy `client/` (`npm ci && npm run build`, output `dist`, env `VITE_API_URL=https://<your-api-url>/api`) using [client/vercel.json](client/vercel.json) or [client/public/_redirects](client/public/_redirects).

See [DEPLOYMENT.md](DEPLOYMENT.md) for complete cloud environment and production hardening checklists.
