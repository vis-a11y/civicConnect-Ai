# CivicConnect AI

Full-stack municipal grievance routing and resolution platform built with React, Node.js/Express, and MongoDB.

## Stack

- **Frontend**: React 18, Webpack 5, Tailwind CSS, React Router, Axios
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

## Demo Accounts (after `npm run seed`)

- **Admin**: `admin@civicconnect.ai` / `password123`
- **Citizen**: `citizen@example.com` / `password123`
- **Police**: `police@department.gov` / `password123`
- **Municipal**: `municipal@department.gov` / `password123`
- **Hospital**: `hospital@department.gov` / `password123`
- **NGO**: `ngo@department.gov` / `password123`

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
- `GET /api/dashboard`
- `GET /api/dashboard/admin/metrics` (admin)
- `GET /api/dashboard/admin/performance` (admin)
- `POST /api/dashboard/admin/override` (admin)
