# SHRTN — URL Shortener with Full Analytics

A production-grade URL shortener with click analytics, JWT authentication, Redis rate limiting, and a React + TypeScript frontend.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | FastAPI (Python) |
| Database | PostgreSQL + SQLAlchemy (async) |
| Cache / Rate Limiting | Redis |
| Auth | JWT (python-jose + bcrypt) |
| Frontend | React + TypeScript + Vite |
| Styling | Tailwind CSS |
| Charts | Recharts |
| Geolocation | ip-api.com (free, no key needed) |
| Dev infra | Docker Compose |

## Features

- **URL shortening** — anonymous or authenticated, with optional custom alias
- **Click analytics** — device type, browser, OS, country, city, referrer
- **JWT auth** — register/login, protected routes, token stored in localStorage
- **Rate limiting** — 100 requests/hour per IP via Redis (configurable)
- **Dashboard** — manage all your links, toggle active/inactive, delete
- **Analytics page** — area chart over time, top countries, referrers, browsers, device pie chart
- **OpenAPI docs** — auto-generated at `/docs` and `/redoc`

---

## Prerequisites

Install these before starting:

| Tool | Version | Install |
|------|---------|---------|
| Python | 3.11+ | https://python.org |
| Node.js | 18+ | https://nodejs.org |
| Docker Desktop | Latest | https://docker.com |
| Git | Any | https://git-scm.com |

Verify they are installed:
```bash
python3 --version   # Python 3.11+
node --version      # v18+
docker --version    # Docker 24+
```

---

## Step-by-Step Local Setup

### Step 1 — Clone / download the project

If you downloaded as a zip, extract it. Then open a terminal in the `url-shortener` folder:

```bash
cd url-shortener
```

### Step 2 — Start PostgreSQL and Redis with Docker

This single command starts both database services in the background:

```bash
docker compose up -d
```

Verify they are running:
```bash
docker compose ps
```
You should see both `urlshortener_db` and `urlshortener_redis` with status **Up**.

---

### Step 3 — Set up the Backend

**3a. Open a new terminal and go into the backend folder:**
```bash
cd url-shortener/backend
```

**3b. Create a Python virtual environment:**
```bash
# macOS / Linux
python3 -m venv venv
source venv/bin/activate

# Windows (Command Prompt)
python -m venv venv
venv\Scripts\activate.bat

# Windows (PowerShell)
python -m venv venv
venv\Scripts\Activate.ps1
```

Your terminal prompt should now show `(venv)`.

**3c. Install Python dependencies:**
```bash
pip install --upgrade pip
pip install -r requirements.txt
```

**3d. Create the environment file:**
```bash
# macOS / Linux
cp .env.example .env

# Windows
copy .env.example .env
```

Open `.env` and confirm the values (defaults work for local development):
```
DATABASE_URL=postgresql+asyncpg://urluser:urlpassword@localhost:5432/urlshortener
REDIS_URL=redis://localhost:6379
SECRET_KEY=change-this-to-a-random-secret-key-in-production
BASE_URL=http://localhost:8000
```

**3e. Start the backend server:**
```bash
python main.py
```

You should see:
```
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
INFO:     Started reloader process
```

The database tables are created automatically on first startup.

✅ **Test it:** Open http://localhost:8000/docs — you should see the Swagger UI.

---

### Step 4 — Set up the Frontend

**4a. Open a second terminal and go into the frontend folder:**
```bash
cd url-shortener/frontend
```

**4b. Install Node dependencies:**
```bash
npm install
```

**4c. Start the dev server:**
```bash
npm run dev
```

You should see:
```
  VITE v5.x  ready in 500ms
  ➜  Local:   http://localhost:3000/
```

✅ **Test it:** Open http://localhost:3000 — you should see the SHRTN homepage.

---

### Step 5 — Try It Out

1. **Shorten a URL anonymously** — paste any URL on the homepage and click Shorten
2. **Register an account** — click Sign Up, create an account
3. **Create a link with a custom alias** — expand Advanced options
4. **View your dashboard** — see all your links at `/dashboard`
5. **Click your short link** — visit `http://localhost:8000/YOUR_CODE`
6. **View analytics** — click the bar chart icon on any link in the dashboard

---

## Project Structure

```
url-shortener/
├── docker-compose.yml          # PostgreSQL + Redis
├── setup.sh                    # Automated setup script (macOS/Linux)
│
├── backend/
│   ├── main.py                 # FastAPI app entry point + redirect handler
│   ├── config.py               # Settings from .env
│   ├── database.py             # Async SQLAlchemy engine + session
│   ├── models.py               # User, URL, Click ORM models
│   ├── schemas.py              # Pydantic request/response schemas
│   ├── auth.py                 # JWT helpers, password hashing
│   ├── redis_client.py         # Redis connection + rate limiting
│   ├── requirements.txt
│   ├── .env.example
│   ├── routers/
│   │   ├── auth.py             # POST /api/auth/register, /login
│   │   ├── urls.py             # POST /api/urls/shorten, GET/PATCH/DELETE
│   │   └── analytics.py       # GET /api/analytics/{id}, /dashboard/summary
│   └── services/
│       └── url_service.py      # Business logic: create, track, geo, UA parsing
│
└── frontend/
    ├── index.html
    ├── vite.config.ts           # Vite + proxy to backend
    ├── tailwind.config.js
    └── src/
        ├── App.tsx              # Router setup
        ├── main.tsx
        ├── index.css            # Global styles + Tailwind
        ├── lib/
        │   └── api.ts           # Axios client + all API calls
        ├── hooks/
        │   └── useAuth.tsx      # Auth context (login, register, logout)
        ├── types/
        │   └── index.ts         # TypeScript interfaces
        ├── components/
        │   └── Layout.tsx       # Navbar + footer wrapper
        └── pages/
            ├── HomePage.tsx     # URL shortener form
            ├── LoginPage.tsx
            ├── RegisterPage.tsx
            ├── DashboardPage.tsx   # URL management table
            └── AnalyticsPage.tsx   # Charts + click breakdown
```

---

## API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/register` | No | Create account |
| POST | `/api/auth/login` | No | Get JWT token |
| POST | `/api/urls/shorten` | Optional | Shorten a URL |
| GET | `/api/urls/my-urls` | Required | List your URLs |
| PATCH | `/api/urls/{id}` | Required | Update a URL |
| DELETE | `/api/urls/{id}` | Required | Delete a URL |
| GET | `/api/analytics/{id}` | Required | Full analytics |
| GET | `/api/analytics/{id}/clicks` | Required | Raw click log |
| GET | `/api/analytics/dashboard/summary` | Required | Dashboard stats |
| GET | `/{short_code}` | No | Redirect + track |

Full interactive docs: http://localhost:8000/docs

---

## Configuration Reference

Edit `backend/.env` to change these:

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `postgresql+asyncpg://...` | Async Postgres URL |
| `REDIS_URL` | `redis://localhost:6379` | Redis connection |
| `SECRET_KEY` | `change-me` | JWT signing secret |
| `BASE_URL` | `http://localhost:8000` | Used to build short URLs |
| `RATE_LIMIT_REQUESTS` | `100` | Max requests per window |
| `RATE_LIMIT_WINDOW` | `3600` | Window in seconds (1 hour) |
| `SHORT_CODE_LENGTH` | `6` | Default short code length |

---

## Deployment (Render.com)

### Backend

1. Create a new **Web Service** on Render
2. Connect your GitHub repo, set root to `backend/`
3. Build command: `pip install -r requirements.txt`
4. Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
5. Add environment variables from `.env.example`
6. Add a **PostgreSQL** database and a **Redis** instance on Render
7. Update `DATABASE_URL`, `REDIS_URL`, `BASE_URL` with Render-provided values

### Frontend

1. Create a new **Static Site** on Render
2. Root: `frontend/`
3. Build command: `npm install && npm run build`
4. Publish directory: `dist`
5. Set env var: `VITE_API_URL=https://your-backend.onrender.com`

Update `frontend/src/lib/api.ts` baseURL to use `import.meta.env.VITE_API_URL` for production.

---

## Troubleshooting

**`connection refused` on port 5432 or 6379**
```bash
docker compose ps          # Check containers are running
docker compose up -d       # Start if stopped
docker compose logs db     # Check Postgres logs
```

**`ModuleNotFoundError` in Python**
```bash
source venv/bin/activate   # Make sure venv is active
pip install -r requirements.txt
```

**`npm: command not found`**
Install Node.js from https://nodejs.org (LTS version recommended)

**Frontend shows blank page**
Make sure the backend is running on port 8000. The Vite proxy forwards `/api` requests to it.

**Rate limit errors (429)**
You've hit 100 requests/hour from your IP. Wait, or increase `RATE_LIMIT_REQUESTS` in `.env`.

---

## ATS Keywords This Project Demonstrates

`full-stack` `REST API` `FastAPI` `async Python` `SQLAlchemy` `PostgreSQL` `Redis` `rate limiting` `JWT authentication` `React` `TypeScript` `Vite` `Tailwind CSS` `Docker` `Docker Compose` `data analytics` `IP geolocation` `OpenAPI` `CI/CD` `live deployment`
