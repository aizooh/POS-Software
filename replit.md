# Mamicar Cyber & Accessories POS

A full-stack Point of Sale system for Mamicar Cyber & Accessories — a cyber café and accessories shop in Kenya. Handles accessories sales and cyber services with PIN-based auth, admin panel, and M-Pesa STK Push payments.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/mamicar-pos run dev` — run the POS frontend
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 + express-session
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Frontend: React + Vite + TailwindCSS + shadcn/ui + wouter

## Where things live

- `lib/api-spec/openapi.yaml` — API contract (source of truth)
- `lib/db/src/schema/` — DB schema (users, products, services, transactions)
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/mamicar-pos/src/` — React frontend (POS + Admin)
- `artifacts/mamicar-pos/src/contexts/AuthContext.tsx` — Auth state
- `artifacts/mamicar-pos/src/pages/` — App pages

## Architecture decisions

- PIN-based auth (no email/password) using express-session + bcryptjs
- Single API server handles all routes; frontend is a separate Vite artifact
- M-Pesa STK push with polling (frontend polls /api/mpesa/status/:id every 3s)
- Mock M-Pesa mode: if env vars not set, auto-completes after 10s for testing
- Soft deletes for products (set isActive=false, quantity=0)
- Pending M-Pesa transactions stored in `pending_mpesa` table until callback arrives

## Product

- **PIN Login**: Select user card → enter 4-digit PIN → role-based redirect
- **Admin Panel**: Dashboard (stats, recent txns, low stock), Stock management, Reports (daily/monthly, PDF), Staff management
- **POS Till**: Product/service grid → cart → cash or M-Pesa checkout
- **Payments**: Cash (immediate) or M-Pesa STK Push (Safaricom Daraja API)
- All amounts in Kenyan Shillings (KSh)

## Default Users (seeded)
- Admin: PIN 1234
- Jane Wanjiku (Attendant): PIN 0000

## M-Pesa Configuration (optional)
Set these secrets to enable real M-Pesa:
- MPESA_CONSUMER_KEY
- MPESA_CONSUMER_SECRET
- MPESA_SHORTCODE
- MPESA_PASSKEY
- MPESA_CALLBACK_URL
- MPESA_ENV (sandbox or production)

Without these, M-Pesa uses mock mode (auto-completes after 10 seconds).

## User preferences

- Dark theme only, no light mode
- All prices in KSh
- No emojis in UI — use lucide-react icons
- Syne font for headings, DM Mono for prices/codes

## Gotchas

- Run `pnpm --filter @workspace/db run push` after schema changes
- Run codegen after every OpenAPI spec change
- bcrypt replaced with bcryptjs (pure JS, no native build required)
- M-Pesa callback URL must be publicly accessible (use ngrok or similar in dev)

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
