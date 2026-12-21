<<<<<<< HEAD
# FinSight AI

**FinSight AI** is a full-stack personal finance platform that helps users track income and expenses, set budgets, monitor savings goals, and understand their money through AI-powered insights.

> "Take Control of Your Money. Understand Every Decision."

## What it does

- **Landing page** with a premium fintech marketing experience
- **Authentication** (register/login/logout, JWT, protected routes, per-user data isolation)
- **Dashboard** with real-time financial summaries and charts
- **Transaction management** (add/edit/delete/search/filter/sort)
- **AI spending insights** (pattern analysis, anomaly detection, month-end prediction, smart suggestions, health indicators)
- **Budget planner** with category limits and utilization warnings
- **Savings goals** with progress tracking and estimated completion dates
- **Monthly reports** with PDF and CSV export

## Tech stack

### Frontend
- React + TypeScript + Vite
- Tailwind CSS
- Framer Motion
- Recharts
- Lucide React
- React Router
- Axios

### Backend
- Python + FastAPI
- SQLAlchemy + Pydantic
- JWT authentication (`python-jose`)
- Password hashing (`passlib` + bcrypt)
- SQLite (default, easy local dev) with flexible DB config for PostgreSQL

### AI / Analytics
- Rule-based financial insight engine grounded in real user data
- Statistical anomaly detection (mean + standard deviation threshold)
- Hybrid month-end spending prediction (daily pace + historical trend / linear regression when available)
- Scikit-learn used for regression-based prediction when enough history exists

## Project structure

```text
FinSightAI/
  backend/
    app/
      routers/        # auth, transactions, budgets, goals, dashboard, insights, reports
      services/       # analytics + insights engine
      models.py       # SQLAlchemy models
      schemas.py      # Pydantic schemas
      auth.py         # JWT + password hashing
      config.py       # environment settings
      database.py     # DB engine/session
      main.py         # FastAPI app
      seed.py         # demo data seeder
    requirements.txt
    .env.example
  frontend/
    src/
      components/     # layout + UI primitives
      context/        # auth context
      lib/            # API client, types, formatting helpers
      pages/          # app pages
    package.json
  README.md
```

## Setup (local development)

### 1) Backend

```bash
cd backend
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS/Linux
# source .venv/bin/activate

pip install -r requirements.txt
copy .env.example .env   # Windows (or: cp .env.example .env)
```

Run the API:

```bash
uvicorn app.main:app --reload --port 8000
```

API will be available at `http://localhost:8000` (health check: `/api/health`).

### 2) Seed demo data (optional but recommended)

In a second terminal (with the backend venv activated):

```bash
cd backend
python -m app.seed
```

Demo account:
- **Email:** `demo@finsight.ai`
- **Password:** `demo123`

### 3) Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend will run at `http://localhost:5173`.

The Vite dev server proxies `/api` requests to `http://localhost:8000`, so the frontend and backend work together locally without extra CORS setup.

## Key API endpoints

- `POST /api/auth/register` — create account
- `POST /api/auth/login` — login
- `GET /api/auth/me` — current user
- `GET/POST/PUT/DELETE /api/transactions` — transaction CRUD
- `GET/POST/PUT/DELETE /api/budgets` — budget CRUD
- `GET/POST/PUT/DELETE /api/goals` — savings goals CRUD
- `GET /api/dashboard` — dashboard aggregate
- `GET /api/insights` — AI insights + prediction
- `GET /api/reports/monthly` — monthly report (JSON)
- `GET /api/reports/monthly.csv` — CSV export
- `GET /api/reports/monthly.pdf` — PDF export

## Notes on AI insights

FinSight AI insights are generated from the signed-in user's actual transaction, budget, and goal records. The system:
- computes spending patterns and category trends from real data
- flags unusually large expenses using historical spending statistics
- predicts month-end spending using a transparent hybrid approach (current pace + historical patterns)
- labels predictions as estimates and handles low-history cases gracefully

No financial figures are invented for insights.

## Database

The default configuration uses SQLite (`backend/finsight.db`) for simple local setup.  
To use PostgreSQL, set `DATABASE_URL` in `backend/.env`, for example:

```env
DATABASE_URL=postgresql+psycopg2://user:password@localhost:5432/finsight
```

(Install the appropriate PostgreSQL driver such as `psycopg2-binary` if you switch.)

## Screens / Pages

- `/` — Landing page
- `/login` — Sign in
- `/register` — Create account
- `/app/dashboard` — Financial dashboard
- `/app/transactions` — Transaction management
- `/app/insights` — AI spending insights
- `/app/budgets` — Budget planner
- `/app/goals` — Savings goals
- `/app/reports` — Reports and exports

## License

This project was built as a portfolio application. You may adapt it for personal or educational use.
=======
# FinSightAI
AI-powered financial insights and analytics platform
>>>>>>> ea66f7b1a875d6cd0d9e7acd7911154d2dbea74b
