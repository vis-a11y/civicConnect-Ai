# CivicConnect AI

Full-stack municipal grievance routing and resolution platform built with React, Node.js/Express, and MongoDB.

## Stack

- **Frontend**: React 18, Vite, Tailwind CSS, React Router, Axios
- **Backend**: Node.js, Express 5, MongoDB / Mongoose, JWT + bcrypt, Multer
- **Routing**: Built-in Node.js keyword & priority grievance router (no separate ML server required)

## 1. Start Node API

```bash
cd server
npm install
copy .env.example .env
```

Edit `.env` and set your MongoDB URI and JWT secret, then seed default municipalities, departments, demo users, and sample grievances:

```bash
npm run seed
npm run dev
```

API: `http://localhost:5000`

## 2. Start React Frontend

```bash
cd client
npm install
npm run dev
```

Frontend: `http://localhost:5173`

## Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for Docker Compose (`docker-compose.yml`), Render Blueprint (`render.yaml`), Vercel/Netlify SPA routing, CI checks (`.github/workflows/ci.yml`), and production environment hardening.

## Default Login Accounts (after `npm run seed`)

Running `npm run seed` in `server/` removes legacy demo records (`Central City Demo`, placeholder users, and sample dummy grievances) and provisions:
- **Admin**: `admin@civicconnect.in` / `CivicAdmin@2026` (override via `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`)
- **Citizen**: `ananya.patel@civicconnect.in` / `CivicUser@2026` (override via `SEED_CITIZEN_EMAIL` / `SEED_CITIZEN_PASSWORD`)
- **Police**: `police@civicconnect.in` / `CivicPolice@2026`
- **Municipal**: `municipal@civicconnect.in` / `CivicMunicipal@2026`
- **Hospital**: `hospital@civicconnect.in` / `CivicHospital@2026`
- **NGO**: `ngo@civicconnect.in` / `CivicNgo@2026`
- **Department**: `department@civicconnect.in` / `CivicDept@2026`
- **2 Municipal Corporations**: Brihanmumbai Municipal Corporation (`BMC`, Maharashtra) and Municipal Corporation of Delhi (`MCD`, Delhi)
- **6 Routing Departments**: `PWD`, `SWM`, `WSB`, `TPS`, `PUP`, `MGC`
- **2 Initial Grievances** (Mumbai & New Delhi)

In production (`ALLOW_PUBLIC_ROLE_REGISTRATION=false`), register new staff/admin accounts with `STAFF_INVITE_CODE` / `ADMIN_INVITE_CODE` on `/auth?mode=register`.

## Main API Endpoints

### Auth & Users
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me` (alias: `/api/auth/profile`)
- `PATCH /api/auth/profile`
- `PATCH /api/auth/password`
- `GET /api/auth/users` (admin)
- `PATCH /api/auth/users/:id` (admin)
- `PATCH /api/auth/users/:id/role` (admin)

### Grievances
- `GET /api/grievances/track/:id` (public, supports full ObjectId or 6+ hex suffix)
- `POST /api/grievances` (citizen, multipart `images` up to 5 files + `location` JSON)
- `GET /api/grievances/mine` (citizen)
- `GET /api/grievances` (staff/admin)
- `GET /api/grievances/:id`
- `PATCH /api/grievances/:id/status` (staff/admin, optional `resolutionImage`)
- `PATCH /api/grievances/:id/assign` (staff/admin)
- `POST /api/grievances/:id/comments`
- `POST /api/grievances/:id/rate` (citizen)

### Departments & Municipalities
- `GET /api/departments`
- `POST /api/departments` (admin)
- `PATCH /api/departments/:id` (admin)
- `GET /api/municipalities` (`?all=true` for inactive)
- `POST /api/municipalities` (admin)
- `PATCH /api/municipalities/:id` (admin)

### Notifications
- `GET /api/notifications`
- `PATCH /api/notifications/:id/read` (also `PUT`)
- `PATCH /api/notifications/read-all` (also `PUT`)
- `DELETE /api/notifications/:id`

### Dashboard & Admin Routing
- `GET /api/dashboard/public` (public aggregate metrics)
- `GET /api/dashboard`
- `GET /api/dashboard/admin/metrics` (admin)
- `GET /api/dashboard/admin/performance` (admin)
- `POST /api/dashboard/admin/override` (admin)
"# civicConnect-Ai" 
