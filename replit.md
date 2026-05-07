# ATHLO

A premium SaaS fitness coaching platform mobile app with "Performance Premium" design — deep black, vibrant orange accents, built for elite coaches and athletes.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Mobile: Expo / React Native (Expo Router)

## Where things live

- Mobile app: `artifacts/mobile/`
- Auth screens: `artifacts/mobile/app/(auth)/`
- Main tabs: `artifacts/mobile/app/(tabs)/`
- Chat: `artifacts/mobile/app/chat/[id].tsx`
- UI components: `artifacts/mobile/components/ui/`
- Auth context: `artifacts/mobile/context/AuthContext.tsx`
- Brand colors: `artifacts/mobile/constants/colors.ts`
- API server: `artifacts/api-server/src/`

## Architecture decisions

- Dark-mode-only ATHLO brand: #0B0B0F background, #FF6A00 orange accent, #1A1A22 cards
- AsyncStorage for local persistence (no DB needed for mobile MVP)
- Coach/Client role system via AuthContext — tip: use "coach@" in email to test Coach view
- Bottom tab navigation with 6 tabs: Home, Schedule, Programs, Clients/Marketplace, Chat, Profile
- Auth flow: Login → Signup → Onboarding (role selection) → Main app

## Product

**Coach View:**
- Revenue KPI dashboard with monthly stats
- Client progress tracking with progress bars
- Weekly schedule with session management
- CRM client list with search
- Program builder with exercise library

**Client View:**
- Next workout with one-tap start
- Training plan progress tracker
- Personal records & health stats
- Coach marketplace discovery
- Personalized session schedule

**Shared:**
- Real-time-style chat with conversation threads
- Profile & settings with notifications toggle

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Expo web bundle compilation is slow on first load — the QR code for Expo Go works immediately
- Scan QR code from Replit URL bar menu to test on a physical device via Expo Go
- Use "coach@" in email at login to see Coach dashboard, any other email shows Client view

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
