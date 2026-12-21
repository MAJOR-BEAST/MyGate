# CLAUDE.md — Society gate + grocery app (demo)

## CURRENT STATE (read first)
Phases 1–5 are **built** as a front-end demo. Supabase is **deferred**: data lives in a mock store.
- Stack actually used: **Vite + React + TypeScript + Tailwind 3 + lucide-react** (lighter than Next.js; no server needed for the demo).
- `src/store.ts`: types, seed data, and every business rule in `actions` (pre-approve, passcode validation, walk-in → live approval, exit, resident sign-up/approval, SOS, helpdesk, notices, daily-help attendance, shop orders, and **rule 5**: out_for_delivery → auto gate pass). Persistence is localStorage + BroadcastChannel, so two tabs stay in sync.
- `src/resident.tsx` (resident app), `src/shop.tsx` (Shop tab), `src/admin.tsx` (admin panel + gate desk), `src/ui.tsx` (shared components), `src/App.tsx` (routes: no hash = side-by-side demo on desktop, `#resident`, `#admin`).
- Design tokens: CSS variables in `src/index.css` (`--brand`, `--band`, `--warn`, `--cta`, …), mapped in `tailwind.config.js`. Change colours there.
- `npm run dev` for local work. `npm run build` → a single self-contained `dist/index.html`.
- Figma file (screens to edit): https://www.figma.com/design/zDPii0EC4PuwJzP5Yv4Frk

### Next steps (in order)
1. **Supabase:** create tables from the data model below; replace the bodies of `load`/`update`/`actions` in `src/store.ts` with Supabase queries, and use Realtime on `entries`, `alerts`, `orders`, `residents`. Keep the `actions` API identical so screens don't change.
2. Real auth: Supabase phone OTP in place of the fake OTP in `Login`.
3. PWA: manifest + icons + a minimal service worker; deploy to Vercel.
4. Figma → code: when the user pastes a Figma frame link, read it with the Figma MCP and update the matching component and tokens.

---

## What this is
A lightweight, MyGate-style society app built as a **demo for pitching a grocery-delivery service to gated societies**.
Two surfaces: **Resident app** (mobile-first PWA) and **Admin panel** (web; doubles as the gate desk).
The point of the demo: residents already open the gate app daily → a **Shop** tab inside it is the distribution channel, and grocery deliveries are **auto-pre-approved at the gate**.

Working name: `APP_NAME = "Dwaar"` (one constant in `lib/config.ts`; easy to rename).
**Do NOT use MyGate's name, logo, colours or assets.** Copy flows only, never branding.

## Stack (keep it light)
- Next.js (App Router) + TypeScript + Tailwind + shadcn/ui
- Supabase: Postgres + Realtime (free tier). No other backend.
- PWA: `app/manifest.ts` + a minimal service worker (installable, app icon, splash). No offline sync.
- Icons: lucide-react. No other UI libraries. No Redux; use server actions + small client hooks.
- Deploy target: Vercel.

## Auth + onboarding (demo mode)
No SMS OTP. The login screen shows a phone field and a fake 4-digit OTP (any code works).
- **Existing resident** (seeded phone numbers): goes straight in, already approved.
- **New user:** Add Flat flow → search society → pick tower → pick flat → choose Owner/Tenant → the resident row is created with `status = pending`.
- **Pending state** (this mirrors the real reference app): Home shows a full-width warm-orange card titled "Approval pending", with text saying the society admin must verify them and a "View details" expander. A thin orange banner sits on top of the other tabs. Gated tabs (Activity, Shop) show an empty state with an illustration, a "Sorry, X is available only for approved residents" line and an "Add Flat" CTA. Notices stay readable.
- The admin approves the user in **Resident approvals** → realtime → the resident's app unlocks without a reload.
Admin login: `/admin` with one seeded admin and a fixed demo password from `.env`.
Store the session in a cookie. Note in code where real OTP auth (Supabase phone auth) would plug in.

## Data model (Supabase)
- `societies` (id, name, address)
- `flats` (id, society_id, tower, number)
- `residents` (id, flat_id, name, phone, is_owner, status: pending|approved|rejected, created_at)
  (one phone number can hold several resident rows, i.e. multiple flats; the header switcher picks the active one)
- `entries` (id, flat_id, type: guest|delivery|cab|help|other, visitor_name, phone, company, vehicle_no,
  status: expected|pending|approved|denied|left_at_gate|inside|exited,
  passcode (6-digit, nullable), valid_from, valid_to, source: preapproval|gate|order,
  order_id (nullable), created_at, entered_at, exited_at)
- `daily_help` (id, society_id, name, role: maid|cook|driver|cleaner|other, phone, rating)
- `flat_help` (flat_id, help_id)
- `help_attendance` (id, help_id, date, in_at, out_at)
- `complaints` (id, flat_id, category, description, status: open|in_progress|resolved, created_at)
- `notices` (id, society_id, title, body, pinned, created_at)
- `alerts` (id, flat_id, kind: security|medical|fire|other, message, resolved, created_at)
- `products` (id, name, category, unit, price, image_url, in_stock)
- `orders` (id, flat_id, status: placed|packed|out_for_delivery|delivered|cancelled, total, slot, created_at)
- `order_items` (order_id, product_id, qty, price)

Seed data: 1 society, 2 towers × 10 flats, about 25 residents, 6 daily helps with 7 days of attendance, 20 past entries, 4 notices, 3 complaints, and about 40 grocery products across 6 categories (use placeholder images).

## Core logic (the heart of the app)
1. **Pre-approve:** the resident creates an `entry` with status `expected` and a passcode → shows a shareable pass card.
2. **Gate desk (admin):** either (a) type a passcode → match an `expected` entry → mark `inside`, or (b) log a walk-in → status `pending` → the resident gets a **realtime approval sheet**.
3. **Approval sheet (resident):** Approve → `approved` (the gate desk sees it live and marks `inside`) / Deny → `denied` / Leave at gate (deliveries) → `left_at_gate`.
4. **Exit:** the gate desk "Visitors inside" list → Mark exit → `exited`.
5. **Grocery tie-in:** when the admin moves an order to `out_for_delivery`, auto-create an `entry` (type delivery, source order, status `expected`, company = APP_NAME). The rider skips approval. This is the pitch moment, so make it visible in both UIs.
6. **Security alert:** the resident hits SOS → an `alerts` row → a red realtime banner on the admin panel until resolved.

Use Supabase Realtime on `entries`, `alerts` and `orders`.

## Resident app — screens (mobile-first, 390px)
**Shell (reference app pattern):**
- Top header: a **flat switcher** ("Tower N 0505 ▾", opens a bottom sheet listing the user's flats + "Add flat") on the left, and an **avatar with initials** on the right that opens Settings. The header has a warm off-white background.
- Bottom nav, 4 tabs with an icon + label and a bold active state: **Home · Activity · Community · Shop**. Shop carries a small red pill badge ("NEW"/"SALE") in the top-right corner of its icon.
- Shop's header has its own search, cart and "My orders" icons on the right, like a store front.
- Every empty or error state uses the same pattern: an illustration (simple inline SVG, no stock art), a one-line title, a one-line explainer and a single CTA. Also add a "We're working on it + Refresh" error state.

1. Login → OTP → (new user) Add Flat flow → pending state, or (existing) Home
2. Home: greeting + flat, 4 quick actions (Pre-approve, Invite guest, Daily help, SOS), "Expected today", latest notice
3. Pre-approve: tabs Guest / Delivery / Cab / Help → time window → pass card with passcode + share button
4. Approval bottom-sheet (global, realtime): visitor name, type, company, Approve / Deny / Leave at gate
5. Activity: filterable log (All / Guests / Deliveries / Help) with entry and exit times
6. Daily help: my helps, today's in/out, 7-day attendance strip, "add from directory"
7. Shop: categories → product grid → cart → choose slot → place order (cash/UPI on delivery, no payment gateway) → order tracking timeline
8. Community: notice board, helpdesk (raise and track a complaint), emergency contacts
9. Settings (opened from the avatar; a list of rows with a circular icon, a label and a chevron):
   - Profile card (initials avatar + name)
   - Security & Notifications: "Not getting notifications? **Test now**" row (fires a test browser notification), Security alert list (past SOS alerts)
   - Manage flats: each flat with a status chip ("Pending approval" in red, "Approved" in green) + "Add flat"
   - General: Support & feedback (opens helpdesk), Tell a friend (Web Share API), Account info, Logout
   - Footer: app logo, Terms | Privacy links, app version

## Admin panel — screens (desktop-first, works on a tablet)
Sidebar: **Gate desk · Resident approvals · Entry log · Flats & residents · Daily help · Helpdesk · Notices · Shop (Products, Orders) · Alerts**
0. Resident approvals: queue of `pending` residents (name, phone, flat, owner/tenant, requested at) → Approve / Reject. Show a count badge in the sidebar.
1. Gate desk: passcode input, "log walk-in" form, live "Awaiting approval" and "Visitors inside" lists
2. Entry log: table with filters, CSV export
3. Flats & residents: CRUD
4. Daily help: directory CRUD + attendance marking
5. Helpdesk: complaint list → change status
6. Notices: create, pin, delete
7. Shop → Products: CRUD + in-stock toggle; Orders: kanban by status (moving to out_for_delivery triggers rule 5)
8. Alerts: live list, resolve

## Out of scope (do not build)
Payments/dues, amenity booking, social feed, marketplace beyond groceries, smart locks, premium tier, multi-society, real SMS/push. (A browser notification on the approval sheet is fine.)

## Design rules
- Layout cues taken from the reference app (layout only, not branding): a warm off-white header band, a light grey page background, white rounded cards with soft shadows, outline icons in one dark accent colour, a warm-orange status banner, one bright CTA colour for "add" actions, and a clean geometric sans font (e.g. Inter or Manrope).
- Own brand: one primary colour (pick a deep indigo or forest green, **not** MyGate's dark teal), neutral greys, rounded-2xl cards, generous spacing.
- Everything themeable from `tailwind.config` + CSS variables, so Figma tweaks map 1:1 to tokens.
- Every screen works on seeded data with zero setup beyond `.env`.

## Build order (stop and show me after each phase)
1. Scaffold + Supabase schema + seed script + demo auth
2. Resident shell (header switcher, bottom nav, Settings) + onboarding/pending state + admin Resident approvals; then Home, Pre-approve, Activity
3. Admin: Gate desk + realtime approval loop (test on two browser windows)
4. Shop (resident) + Products/Orders (admin) + rule 5 auto-entry
5. Daily help, Helpdesk, Notices, SOS/Alerts
6. PWA manifest/icons, polish, deploy to Vercel, write a README with a 2-minute demo script

## Demo script (for the README)
A new user signs up → sees "Approval pending" → the admin approves → the app unlocks live.
Resident pre-approves a guest → gate desk enters the passcode → guest inside.
Walk-in delivery → resident approves on phone live.
Resident orders groceries → admin marks out_for_delivery → the rider appears as pre-approved at the gate.
