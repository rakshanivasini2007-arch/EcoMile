# EcoMile — Transportation & Carbon Management Platform

**EcoMile** is a full-stack web application that empowers commuters, universities, and organizations to track daily travel emissions, compare greener transport routes, earn server-verified EcoPoints, unlock rewards, and export Scope 3-ready CSV sustainability reports.

---

## Tech Stack

- **Frontend:** React 18 (Vite), Tailwind CSS, React Router v6, Recharts, Lucide Icons
- **Backend:** Node.js, Express.js REST API (`routes/`, `controllers/`, `middleware/`, `utils/`, `config/`)
- **Database:** Prisma ORM with SQLite (zero-config local setup; PostgreSQL-ready)
- **Auth & Security:** JWT authentication, bcrypt password hashing, Zod validation, Helmet, CORS, server-authoritative emissions math

---

## Project Structure

```
.
├── .env.example
├── README.md
├── server/
│   ├── .env.example
│   ├── package.json
│   ├── prisma/
│   │   ├── schema.prisma        # User, EmissionFactor, Trip, Reward, Redemption
│   │   └── seed.js              # Realistic Coimbatore routes & demo accounts
│   └── src/
│       ├── app.js
│       ├── server.js
│       ├── config/              # env.js, prisma.js
│       ├── controllers/         # Auth, Trips, Dashboard, Factors, Rewards, Admin, Users
│       ├── middleware/          # auth.js, errorHandler.js, validate.js
│       ├── routes/              # Modular Express routers
│       └── utils/               # emissions.js, stats.js, jwt.js, csv.js
└── client/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js           # Proxies /api -> http://localhost:5000
    ├── tailwind.config.js
    └── src/
        ├── api/                 # Fetch client & CSV downloader
        ├── components/          # Layout, CarbonPreviewWidget, TripModal, KPI cards, etc.
        ├── context/             # AuthContext, ToastContext
        ├── pages/               # Landing, Login, Register, Dashboard, TripLogger, History, Rewards, Admin, Settings
        └── utils/               # Mode metadata, formatters, Coimbatore locations
```

---

## Quick Start (Local Development)

### 1. Setup Backend & Database

```bash
cd server
npm install
```

Copy the environment file if it doesn't exist yet:

```bash
# macOS / Linux
cp .env.example .env

# Windows PowerShell
Copy-Item .env.example .env
```

Generate Prisma Client, push the schema (creates `prisma/dev.db`), and seed realistic data:

```bash
npx prisma generate
npx prisma db push
node prisma/seed.js
```

> Or run the combined shortcut: `npm run setup`

Start the API server:

```bash
npm run dev
```

The backend runs on **http://localhost:5000** (`GET /api/health`).

### 2. Setup Frontend

Open a second terminal:

```bash
cd client
npm install
npm run dev
```

The frontend runs on **http://localhost:5173** and proxies `/api` requests to the backend.

---

## Demo Credentials

Both accounts are pre-seeded with realistic Coimbatore commutes (RS Puram, Gandhipuram, Kuniamuthur, Tidel Park Coimbatore, PSG Tech Campus, Race Course, etc.):

| Role | Email | Password |
| :--- | :--- | :--- |
| **Commuter (User)** | `demo@ecomile.in` | `EcoMile@123` |
| **Sustainability Admin** | `admin@ecomile.in` | `Admin@123` |

You can also click **Fill Demo User** or **Fill Demo Admin** on `/login`.

---

## Server-Side Emissions & EcoPoints Formula

All calculations run strictly on the backend using live `EmissionFactor` records stored in the database (clients cannot spoof CO2 or points):

- **Default Emission Factors (`kg CO2 / km`):**
  - `car`: `0.17` (Petrol baseline)
  - `bike`: `0.08`
  - `bus`: `0.05`
  - `metro`: `0.03`
  - `ev`: `0.02`
  - `cycle`: `0.00`
  - `walk`: `0.00`
- **CO2 Emitted:** `distanceKm × modeFactor.kgPerKm`
- **CO2 Saved vs. Petrol Car:** `max(0, (distanceKm × carFactor.kgPerKm) − co2EmittedKg)`
- **Trees Equivalent:** `co2SavedKg ÷ 21` (1 mature tree absorbs ~21 kg CO2/year)
- **EcoPoints Earned:** `0` for petrol car; otherwise `round(co2SavedKg × 50 + activeBonus)` where `cycle`/`walk` grant `+2 pts/km`.

---

## REST API Overview

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new commuter account |
| `POST` | `/api/auth/login` | Public | Authenticate and receive JWT |
| `POST` | `/api/auth/logout` | Public | Sign out |
| `GET` | `/api/auth/me` | Auth | Current authenticated user |
| `GET` | `/api/emission-factors` | Public | List active emission factors |
| `POST` | `/api/emission-factors/compare` | Public | Compare all modes for a given `distanceKm` |
| `GET` | `/api/dashboard/summary` | Auth | KPIs, monthly budget, mode breakdown, recent trips |
| `GET` | `/api/dashboard/analytics?range=weekly\|monthly` | Auth | Time-series CO2 emitted vs. saved |
| `GET` | `/api/trips` | Auth | Paginated list with search, mode & date filters |
| `POST` | `/api/trips` | Auth | Create trip (server calculates CO2 & EcoPoints) |
| `PUT` | `/api/trips/:id` | Auth | Update trip & adjust EcoPoints delta atomically |
| `DELETE` | `/api/trips/:id` | Auth | Delete trip & adjust EcoPoints atomically |
| `GET` | `/api/trips/export` | Auth | Download filtered CSV sustainability report |
| `GET` | `/api/rewards` | Auth | Balance, badges, available perks & redemptions |
| `POST` | `/api/rewards/:id/redeem` | Auth | Redeem perk atomically & issue voucher code |
| `GET` | `/api/rewards/leaderboard` | Auth | Top Eco Commuters ranked by CO2 saved |
| `GET` | `/api/users/profile` | Auth | Read profile |
| `PUT` | `/api/users/profile` | Auth | Update name, default mode, monthly goal, team |
| `PUT` | `/api/users/password` | Auth | Change password |
| `DELETE` | `/api/users/trips` | Auth | Clear user trips & reset EcoPoints |
| `GET` | `/api/admin/stats` | Admin | Platform-wide CO2 stats & monthly trend |
| `GET` | `/api/admin/users` | Admin | Registered member directory & metrics |
| `PUT` | `/api/admin/emission-factors/:id` | Admin | Update emission factor `kgPerKm`, cost & label |

---

## Switching to PostgreSQL (Production)

1. Open `server/prisma/schema.prisma` and change:
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```
2. Set `DATABASE_URL` in `server/.env` to your PostgreSQL connection string.
3. Run:
   ```bash
   npx prisma migrate dev --name init
   node prisma/seed.js
   ```
