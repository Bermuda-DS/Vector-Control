# Bermuda Vector Control Platform

Live, data-driven platform for the **Environmental Health Unit, Department of
Health, Government of Bermuda**. Replaces the existing phone- and paper-based
pest management workflow with a public reporting front door, internal
operations console, live map, and analytics.

- **Department:** Environmental Health Unit, Department of Health, Government of Bermuda
- **Address:** 6 Hermitage Road, Devonshire FL 01, Bermuda
- **Contact:** vectorcontrol@gov.bm · (441) 246-7745

---

## Tech Stack

| Layer        | Choice                                                         |
| ------------ | -------------------------------------------------------------- |
| Frontend     | React + Vite + TypeScript, Tailwind CSS                        |
| State        | React hooks + Supabase Realtime                                |
| Maps         | react-leaflet on OpenStreetMap tiles                           |
| Charts       | Recharts                                                       |
| Database     | Supabase Postgres + Row Level Security + Realtime              |
| Auth         | Supabase Auth (roles: `admin`, `inspector`, `public`)          |
| Email        | SendGrid (server-side only)                                    |
| Serverless   | Netlify Functions (TypeScript, esbuild bundler)                |
| Hosting      | Netlify (auto-deploy from `main`)                              |

---

## Styling

The shared GOV.BM stylesheet, Inter fonts, logo, and their licenses are in
`public/design-system/`, from the GOV.BM styling handoff. Existing Tailwind
components use matching GOV.BM colours and controls; pest and status colours
remain distinct.

---

## Project Layout

```
bermuda-vector-control/
├── src/
│   ├── components/   # layout, dashboard, map, cases, report, track, analytics, inspectors
│   ├── pages/        # Dashboard, LiveMap, CaseManagement, PublicReport, TrackCase,
│   │                 # Analytics, Reports, Inspectors, Prevention
│   ├── hooks/        # useCases, useRealtime, useAuth (+ useMediaQuery)
│   ├── lib/          # supabase client + helpers, sendgrid stub
│   ├── types/        # shared TS types & constants (parishes, property types)
│   ├── App.tsx
│   └── main.tsx
├── netlify/functions/
│   ├── submit-report.ts         # public POST → insert case + emails
│   ├── generate-case-ref.ts     # next VC-#### reference
│   └── send-status-update.ts    # resident status email
├── supabase/migrations/
│   └── 001_initial_schema.sql   # tables, indexes, RLS, grants, realtime
├── netlify.toml
└── .env.example
```

---

## Getting Started

### 1. Install

```powershell
npm install
```

### 2. Configure environment

Copy `.env.example` → `.env` and fill in:

| Variable                      | Where used                | Notes                          |
| ----------------------------- | ------------------------- | ------------------------------ |
| `VITE_SUPABASE_URL`           | client (Vite)             | Public                         |
| `VITE_SUPABASE_ANON_KEY`      | client (Vite)             | Public                         |
| `SUPABASE_URL`                | Netlify functions         | **Server only**                |
| `SUPABASE_SERVICE_ROLE_KEY`   | Netlify functions         | **Server only — never client** |
| `SENDGRID_API_KEY`            | Netlify functions         | Server only                    |
| `SENDGRID_FROM_EMAIL`         | Netlify functions         | Verified sender in SendGrid    |
| `SENDGRID_FROM_NAME`          | Netlify functions         | Display name (optional)        |
| `VITE_APP_URL` / `APP_URL`    | client + functions        | Public site URL                |

When setting env vars on Netlify via CLI, include all needed scopes
explicitly (Vite vars must be in the **builds** scope):

```powershell
netlify env:set VITE_SUPABASE_URL <url> `
  --scope builds --scope functions --scope runtime --scope post-processing --force
```

### 3. Run the database migration

In the Supabase SQL editor, run [supabase/migrations/001_initial_schema.sql](supabase/migrations/001_initial_schema.sql).
It creates all tables, indexes, RLS policies, grants (required for the
2026-10-30 Data API rules), and enables Realtime on `cases`.
Then run [002_fix_rls_app_metadata_role.sql](supabase/migrations/002_fix_rls_app_metadata_role.sql)
and [003_trap_installations.sql](supabase/migrations/003_trap_installations.sql), in order.
The third migration adds dated trap installation records and maintains case totals;
existing totals are preserved, but cannot be reconstructed as historical entries.
Run [004_rebate_installations.sql](supabase/migrations/004_rebate_installations.sql)
afterward to record rebates separately without increasing installed totals.

### 4. Local dev

```powershell
# Vite only
npm run dev

# Full Netlify dev (functions + redirects)
netlify dev
```

`netlify dev` serves on **http://localhost:8888**, proxying Vite from 5173.

### 5. Deploy

Push to `main` on GitHub — Netlify will build and deploy automatically.

---

## Roles

| Role         | Capability                                                    |
| ------------ | ------------------------------------------------------------- |
| `public`     | Submit a report (anon insert), track own case via ref + phone |
| `inspector`  | Read/update all cases, log case_updates, ovitrap_readings     |
| `admin`      | Everything, including managing inspectors and inventory       |

Role is read from the user's Supabase `app_metadata.role` (set via the
admin API or dashboard). All RLS policies key off
`auth.jwt() ->> 'role'`.

---

## Public Routes

These routes do **not** show the internal sidebar/topbar:

- `/report` — public pest reporting form
- `/track`  — resident case lookup (ref + phone)
- `/prevention` — rodent + mosquito prevention tips

## Internal Routes (require auth)

- `/dashboard`   — KPI cards, recent cases, parish chart, live activity
- `/map`         — Leaflet realtime pest map with filters
- `/cases`       — searchable case table + detail modal (status, notes, assign)
- `/analytics`   — trends, hotspots, response times, inventory, CSV export
- `/reports`     — printable case and analytics reports
- `/inspectors`  — workload + weekly schedule

In **Reporting**, choose all cases, rodent cases, mosquito cases, or analytics.
Filter by parish and pest type, then select **Print / Save as PDF**. Case details
are grouped by parish and ordered by submission date, newest first. Analytics
case metrics and visits follow the filters; inventory remains island-wide. The
analytics report includes the dashboard and case details from the CSV export.
Reports contain personal information and should be handled securely.

---

## End-to-end Test Flow

1. Open `/report`, submit a test case (use a real email you can read).
2. Confirm a row appears in Supabase `cases` with a fresh `VC-####` ref.
3. Confirm SendGrid sent the resident confirmation + internal alert.
4. Open `/track?ref=VC-XXXX`, enter the same phone — case appears.
5. Sign in as inspector, open the case from `/cases`, update status to
   `active`, then `closed`.
6. Confirm `/dashboard` activity feed shows the new events live (no reload).
7. Confirm a marker appears on `/map` with the correct colour.

---

## Notes / Gotchas

- **SendGrid is server-only.** Never import the SDK from `src/`. The browser stub
  at [src/lib/sendgrid.ts](src/lib/sendgrid.ts) exists to make that explicit.
- **Service role key is server-only.** It is only consumed inside
  [netlify/functions/](netlify/functions/).
- **Realtime** is enabled in the migration via
  `alter publication supabase_realtime add table cases;`.
- **Defensive data hooks**: every Supabase fetch in [src/hooks/](src/hooks/) wraps the
  `await` in `try/finally` so a transient error never leaves the UI stuck on
  "Loading…".
- **Grants**: the migration explicitly grants on each table so the project
  works under Supabase's post-2026-10-30 Data API auto-grant deprecation.
