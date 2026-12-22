# FinWise AI

FinWise AI is a financial management platform. Its frontend uses React, Vite,
Tailwind CSS, React Router, Axios, Lucide React, and Recharts to provide a
responsive dashboard, authentication, and interactive financial workflows.

## Run locally

```sh
npm install
npm run dev
```

## Validation

```sh
npm run build
npm test
npm run lint
```

## Phase 1 modules

- Dashboard with financial summaries, charts, recent transactions, and insights.
- Transactions, income, expenses, budgets, and financial goals.
- Multiple hypothetical financial plans with independent saved baselines,
  reset, duplicate, delete, active-plan selection, and comparison.
- Plan-aware AI assistant with MongoDB-backed conversation history and Gemini
  integration. Unrelated questions are rejected by the backend.
- Reports, profile, and configurable currency/date/theme settings.

Actual transactions, budgets, and financial goals are stored in MongoDB through
the authenticated backend. Preferences and hypothetical financial plans remain
local to the browser; goal contributions and plans do not alter actual
transaction records. INR (`en-IN`) and `DD/MM/YYYY` are the defaults.

## Backend

The separate Express backend is in [`backend/`](./backend/). Setup and run
instructions are in its [README](./backend/README.md). It provides MongoDB
health, JWT authentication, transaction, budget, and financial-goal APIs.
Backend APIs now include financial plans and Gemini-assisted chat; Gemini
mutations require explicit confirmation.

## Frontend authentication storage

The frontend persists the JWT in browser `localStorage` so sessions survive
page refreshes. Passwords are never stored there. A token in `localStorage` is
accessible to JavaScript running on the page, so an XSS vulnerability could
expose it; this is a simple college-project strategy, not an ideal production
session design. Production deployments should prefer secure, `HttpOnly`,
`SameSite` cookies and appropriate CSRF protections.

Set `VITE_API_BASE_URL` to configure the backend API URL. It defaults to
`http://localhost:5000/api`.
