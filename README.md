# Mamicar Cyber & Accessories — POS System

A full-stack Point of Sale system for **Mamicar Cyber & Accessories**, a cyber café and accessories shop based in Kenya. Handles accessories sales and cyber services with PIN-based staff authentication, an admin control panel, and M-Pesa STK Push payments via the Safaricom Daraja API.

---

## Features

### Login
- Staff select their user card, then enter a 4-digit PIN
- Role-based redirect: Admin → dashboard, Attendant → POS till
- Shake animation on wrong PIN

### Admin Panel
| Section | What you can do |
|---|---|
| **Dashboard** | Live revenue, profit, transaction count, low-stock alerts, recent sales |
| **Catalog → Accessories** | Add / edit / delete products — name, category, buying price, selling price, stock quantity, low-stock threshold, live margin calculator |
| **Catalog → Cyber Services** | Add / edit / delete services — name, category, price (KSh), billing unit (hour, page, session, print, etc.) |
| **Reports** | Daily and monthly revenue/profit summaries, full transaction log |
| **Staff** | Add / remove attendant accounts, update PINs |

### Attendant POS Till
- Split-screen: product/service grid on the left, shopping cart on the right
- Tabbed grid: Accessories | Cyber Services
- Add/remove items, adjust quantities
- **Cash checkout** — records sale immediately
- **M-Pesa STK Push** — sends payment prompt to customer's phone, polls for confirmation every 3 s (30 s timeout)
- Printable receipt on completion

---

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js 24 |
| Language | TypeScript 5.9 |
| Package manager | pnpm workspaces |
| **Backend** | Express 5 + express-session |
| **Database** | PostgreSQL (Drizzle ORM) |
| **Validation** | Zod v4, drizzle-zod, Orval-generated schemas |
| **API contract** | OpenAPI 3.1 (source of truth) |
| **Frontend** | React 19 + Vite 7 |
| **UI components** | shadcn/ui + TailwindCSS v4 |
| **Routing** | Wouter |
| **Data fetching** | TanStack Query v5 (Orval-generated hooks) |
| **Payments** | Safaricom Daraja API (M-Pesa STK Push) |
| **Auth** | PIN-based, bcryptjs hashing, express-session |
| **Fonts** | Syne (headings) + DM Mono (prices/codes) |

---

## Project Structure

```
mamicar-pos/
├── artifacts/
│   ├── api-server/          # Express 5 API (port 8080)
│   │   └── src/routes/      # auth, products, services, transactions,
│   │                        # staff, dashboard, reports, mpesa
│   └── mamicar-pos/         # React + Vite frontend (port auto-assigned)
│       └── src/
│           ├── pages/       # login, admin/*, pos
│           ├── components/  # UI + layout
│           └── contexts/    # AuthContext
├── lib/
│   ├── api-spec/            # openapi.yaml — API contract (source of truth)
│   ├── api-client-react/    # Orval-generated React Query hooks
│   ├── api-zod/             # Orval-generated Zod validators (used by API server)
│   └── db/                  # Drizzle ORM schema + migrations
└── scripts/                 # Utility scripts
```

---

## Setup & Running

### Prerequisites
- Node.js 24+
- pnpm 9+
- PostgreSQL database

### 1. Install dependencies
```bash
pnpm install
```

### 2. Set environment variables
Create a `.env` file or set these in your environment:

```env
# Required
DATABASE_URL=postgresql://user:password@host:5432/dbname
SESSION_SECRET=your-random-secret-string

# Optional — M-Pesa (leave blank to use mock mode)
MPESA_CONSUMER_KEY=
MPESA_CONSUMER_SECRET=
MPESA_SHORTCODE=
MPESA_PASSKEY=
MPESA_CALLBACK_URL=https://yourdomain.com/api/mpesa/callback
MPESA_ENV=sandbox   # or: production
```

### 3. Push the database schema
```bash
pnpm --filter @workspace/db run push
```

### 4. Seed default users and sample data
```bash
pnpm --filter @workspace/db run seed
```

### 5. Start the API server
```bash
pnpm --filter @workspace/api-server run dev
```

### 6. Start the frontend (separate terminal)
```bash
pnpm --filter @workspace/mamicar-pos run dev
```

The app will be available at the URL shown in the Vite output.

---

## Default Credentials

| User | Role | PIN |
|---|---|---|
| Admin | Administrator | `1234` |
| Jane Wanjiku | Attendant | `0000` |

> Change PINs via **Admin → Staff** after first login.

---

## M-Pesa Configuration

By default the system runs in **mock mode** — M-Pesa payments auto-complete after 10 seconds without calling Safaricom. This is useful for development and testing.

To enable real M-Pesa payments:
1. Register for a Safaricom Daraja account at [developer.safaricom.co.ke](https://developer.safaricom.co.ke)
2. Create an app and get your Consumer Key, Consumer Secret, Shortcode, and Passkey
3. Set all `MPESA_*` environment variables listed above
4. Set `MPESA_ENV=sandbox` for testing, `MPESA_ENV=production` for live
5. The callback URL (`MPESA_CALLBACK_URL`) must be publicly accessible — use [ngrok](https://ngrok.com) in development

---

## Development Commands

| Command | Purpose |
|---|---|
| `pnpm run typecheck` | Full TypeScript check across all packages |
| `pnpm run build` | Build all packages |
| `pnpm --filter @workspace/api-spec run codegen` | Regenerate API hooks & Zod schemas from OpenAPI spec |
| `pnpm --filter @workspace/db run push` | Push schema changes to database (dev only) |
| `pnpm --filter @workspace/db run seed` | Seed default users and sample data |

> **Always run codegen after editing `lib/api-spec/openapi.yaml`.**  
> **Always run `db push` after editing `lib/db/src/schema/`.**

---

## Architecture Notes

- **Contract-first API**: `lib/api-spec/openapi.yaml` is the single source of truth. Hooks, validators, and types are generated from it — never edit generated files manually.
- **PIN auth**: Sessions managed by `express-session` + bcryptjs hashing. No email/password.
- **Soft deletes**: Products and services are deactivated (`isActive = false`) rather than hard-deleted, preserving transaction history.
- **M-Pesa polling**: Frontend polls `/api/mpesa/status/:id` every 3 seconds. The API server stores pending M-Pesa transactions in the `pending_mpesa` table until the Daraja callback arrives.
- **All amounts**: Kenyan Shillings (KSh). No currency conversion.
