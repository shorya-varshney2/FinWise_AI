# FinWise AI Backend

This is the separate Express backend. It connects to MongoDB before
starting the HTTP server and exposes health, authentication, transaction,
budget, financial-goal, plan, and Gemini chat endpoints.

## Requirements

- Node.js 20 or newer
- npm

## Setup

Set `MONGODB_URI` and a private, randomly generated `JWT_SECRET` (at least 32
characters) in `backend/.env`. `JWT_EXPIRES_IN` defaults to `7d`. The values in
`.env.example` are placeholders only. Do not commit `backend/.env`. From the
project root, start the backend with:

```powershell
cd backend
npm install
npm run dev
```

The API listens on `http://localhost:5000` by default. Override `PORT` in
`.env` to change the port. `FRONTEND_ORIGIN` is a comma-separated allowlist;
the example permits the Vite origins `http://localhost:5173` and
`http://127.0.0.1:5173`.

Check `GET /api/health` at `http://localhost:5000/api/health` and the database
connection at `GET /api/health/db` at `http://localhost:5000/api/health/db`.
The server does not listen until its MongoDB connection succeeds.

Authentication endpoints:

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me` (requires `Authorization: Bearer <token>`)

Transaction endpoints all require `Authorization: Bearer <token>`:

- `POST /api/transactions`
- `GET /api/transactions` (supports `page`, `limit`, `type`, `category`,
  `startDate`, and `endDate` query parameters)
- `GET /api/transactions/:id`
- `PUT /api/transactions/:id`
- `DELETE /api/transactions/:id`

Transaction records are scoped to the authenticated user. List responses
include `transactions` and pagination metadata; date-only `endDate` filters
include that full calendar day.

Budget endpoints also require `Authorization: Bearer <token>`:

- `POST /api/budgets`
- `GET /api/budgets` (optionally filtered by `month` and `year`)
- `GET /api/budgets/:id`
- `PUT /api/budgets/:id`
- `DELETE /api/budgets/:id`

Budgets are scoped to the authenticated user, with one budget per category,
month, and year. The API calculates `spent`, `remaining`, utilization
`percentage`, and overspending status from that user's expense transactions;
client-supplied `spent` values are rejected.

Financial-goal endpoints also require `Authorization: Bearer <token>`:

- `POST /api/goals`
- `GET /api/goals`
- `GET /api/goals/:id`
- `PUT /api/goals/:id`
- `DELETE /api/goals/:id`
- `POST /api/goals/:id/contribute`

Goals are scoped to the authenticated user. Contributions update only the goal
balance, cannot exceed its remaining target, and automatically complete a goal
when its target is reached. Contributions do not create transactions or change
budget totals.

## Run the frontend separately

In another terminal from the project root:

```powershell
npm install
npm run dev
```

The backend and frontend have independent package manifests and start scripts.
