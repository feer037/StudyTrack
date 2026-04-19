# StudyTrack

A full-stack study tracking application with analytics, streak tracking, and progress visualization.

## Tech Stack

- **Frontend**: React + Vite + TailwindCSS + Recharts
- **Backend**: Node.js + Express
- **Database**: PostgreSQL + Prisma ORM
- **Auth**: JWT + bcrypt
- **Deployment**: Docker Compose

## Quick Start (Local Dev)

### Prerequisites
- Node.js 18+
- PostgreSQL running locally (or use Docker)

### 1. Clone and set up environment

```bash
cp .env.example server/.env
# Edit server/.env with your DATABASE_URL and JWT_SECRET
```

### 2. Install dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 3. Set up database

```bash
cd server
npx prisma db push        # push schema to database
npx prisma generate       # generate Prisma client
```

### 4. Start dev servers

**Terminal 1 – Backend:**
```bash
cd server
npm run dev
```

**Terminal 2 – Frontend:**
```bash
cd client
npm run dev
```

Open http://localhost:5173

---

## Docker Compose (Production-like)

```bash
cp .env.example .env
docker compose up --build
```

Open http://localhost:5173

---

## Environment Variables

| Variable | Description | Example |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://user:pass@localhost:5432/study_tracker` |
| `JWT_SECRET` | Secret for signing JWTs | `a-long-random-string` |
| `PORT` | Backend port | `3001` |
| `CLIENT_URL` | Frontend URL (for CORS) | `http://localhost:5173` |

---

## API Reference

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | — | Register new user |
| POST | `/api/auth/login` | — | Login |
| GET | `/api/auth/me` | ✓ | Get current user |
| PUT | `/api/auth/profile` | ✓ | Update profile/password |
| GET | `/api/subjects` | ✓ | List subjects |
| POST | `/api/subjects` | ✓ | Create subject |
| PUT | `/api/subjects/:id` | ✓ | Update subject |
| DELETE | `/api/subjects/:id` | ✓ | Delete subject |
| GET | `/api/sessions` | ✓ | List sessions (paginated, filterable) |
| POST | `/api/sessions` | ✓ | Create session |
| PUT | `/api/sessions/:id` | ✓ | Update session |
| DELETE | `/api/sessions/:id` | ✓ | Delete session |
| GET | `/api/metrics/summary` | ✓ | Totals, streaks, averages |
| GET | `/api/metrics/heatmap` | ✓ | Daily activity heatmap |
| GET | `/api/metrics/by-subject` | ✓ | Time per subject |
| GET | `/api/metrics/over-time` | ✓ | Sessions over last 30 days |
| GET | `/api/metrics/difficulty-trend` | ✓ | Avg difficulty per week |
