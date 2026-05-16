# TerraLedger — Handoff for antigravity

## Project Overview

TerraLedger is a land governance platform with **3 portals** (Citizen, Officer, Admin) and **8 screens**. Currently exists as a **design canvas mockup** — all UI is built as static React components rendered inside a Figma-like viewer (`design-canvas.jsx`). The goal is to turn this into a **real application** using React (frontend) + Laravel (backend) + PostgreSQL (database).

## What Exists (Design → Code Ready)

| File | What it contains |
|------|-----------------|
| `index.html` | Entry point. Tailwind CDN, design tokens (CSS vars), font imports, React/Babel/Lucide CDN. Loads all JSX files. |
| `src/icon.jsx` | `<Icon name="..." size stroke/>` wrapper around Lucide icons. Mounts on `window.Icon`. |
| `src/shared.jsx` | **Core components**: `Sidebar`, `TopBar`, `Screen`, `PortalFrame`, `PageHeader`, `StatusBadge`, `Tag`, `BarChart`, `Donut`, `Sparkline`, `Aerial` (procedural CSS landscape). All mounted on `window`. |
| `src/screens/Login.jsx` | Login screen. Hero left + aerial card with sign-in form overlay right. |
| `src/screens/CitizenDashboard.jsx` | Citizen dashboard. Stats cards, activity feed, tax due card, quick actions grid. |
| `src/screens/PropertyList.jsx` | Property cards grid (aerial hero, badges, details). |
| `src/screens/PropertyDetail.jsx` | Property detail. Parcel boundary map, owner history, documents table, timeline. |
| `src/screens/MutationForm.jsx` | 3-step wizard: select property → upload docs → review & submit. |
| `src/screens/OfficerMutationQueue.jsx` | Table with stage filters, slide-over detail panel, priority badges. |
| `src/screens/AdminAnalytics.jsx` | KPIs, revenue-by-zone bar chart, fraud alerts table, donut charts. |
| `src/screens/AdminAuction.jsx` | Auction management. Live auction feature card, schedule modal, bids table. |
| `src/app.jsx` | Mounts all screens as `<DCArtboard>` inside `<DesignCanvas>`. This is the **design canvas layout** — NOT the real app shell. |
| `design-canvas.jsx` | Figma-like canvas with pan/zoom, sections, artboards, focus overlay. **Remove or repurpose.** |

## Design System (CSS Tokens in `index.html`)

- Colors: `cream-50..500`, `ink-900..100`, `forest`, `leaf`, `amber`, `rose`, `sky` (as CSS vars too)
- Surfaces: `.panel` (soft gradient + border-radius), `.card` (hover bounce + radial glow)
- Buttons: `.btn`, `.btn-primary`, `.btn-accent`, `.btn-ghost`, `.btn-danger`, `.btn-success`
- Inputs: `.input-field`
- Badges: `.badge`, custom `StatusBadge` component
- Nav: `.nav-item`, `.nav-item.active`, `.nav-section`
- Tables: `.tl-table`
- Typography: `.display` (Instrument Serif), `.display-italic`, Inter body, JetBrains Mono for code
- Motion: `--bounce` cubic-bezier, springy hover effects
- Glass panels use CSS `background: radial-gradient(...) linear-gradient(...)`

## CRITICAL — Laravel is the backend. Do NOT skip it.

## Migration Plan

### Phase 1: Project Scaffold
1. **Create Laravel backend** (`composer create-project laravel/laravel terraledger-backend`)
   - Configure `.env` for PostgreSQL
   - Install Sanctum: `composer require laravel/sanctum`
   - Set up SPA auth config in `config/sanctum.php`
2. **Create React frontend** with Vite inside the Laravel project or alongside it
   - `composer require laravel/breeze --dev` then `php artisan breeze:install react`
   - Or use Inertia + React (Breeze does this automatically)
3. **Create database migrations** for: `users`, `properties`, `mutations`, `tax_payments`, `disputes`, `documents`, `auctions`, `audit_logs`
4. **Run seeders** with Faker data for all 8 tables — do this BEFORE writing API endpoints so screens can be visually verified immediately
5. Port all CSS tokens from `index.html` lines 13-395 into `tailwind.config.js` and a custom CSS file

### Phase 2: Extract Screens from Canvas
1. Remove `design-canvas.jsx` and `index.html` canvas wrapper
2. Create proper React Router routes:
   - `/login` → Login
   - `/citizen/dashboard` → CitizenDashboard
   - `/citizen/properties` → PropertyList
   - `/citizen/properties/:id` → PropertyDetail
   - `/citizen/mutations/new` → MutationForm
   - `/officer/mutations` → OfficerMutationQueue
   - `/admin/analytics` → AdminAnalytics
   - `/admin/auctions` → AdminAuction
3. `PortalFrame` already has role-based nav built in (`NAV.citizen`, `NAV.officer`, `NAV.admin`) — just wire it to router

### Phase 3: Replace Mock Data with API
Every screen has hardcoded mock data (arrays of objects). Replace:
- `CitizenDashboard`: stats, activity, quick actions, tax due → API calls
- `PropertyList`: property cards → `/api/properties`
- `PropertyDetail`: owners, docs, timeline → `/api/properties/{id}`
- `MutationForm`: step wizard → submit to `/api/mutations`
- `OfficerMutationQueue`: table + slide-over → `/api/mutations?stage=`
- `AdminAnalytics`: KPIs, charts, fraud flags → `/api/admin/analytics`
- `AdminAuction`: auctions table, schedule modal → `/api/admin/auctions`

### Phase 4: Auth
- Laravel Sanctum SPA auth
- Login screen already has email/password + Aadhaar/DigiLocker buttons
- Role-based redirect: citizen → /citizen/dashboard, officer → /officer/mutations, admin → /admin/analytics

### Phase 5: Real Features
- File upload (documents on MutationForm)
- Slide-over panel on OfficerMutationQueue (already built in JSX)
- Calendar/schedule for auctions
- Export buttons (CSV/PDF generation on backend)
- Real-time notifications via Laravel Echo

## Key Implementation Notes

### Component Architecture (React)
- Every screen is wrapped in `<PortalFrame portal="..." activeKey="...">` which renders Sidebar + TopBar
- `Sidebar` accepts `portal` (citizen/officer/admin) and `activeKey` for active nav highlight
- `PageHeader` has `eyebrow`, `title`, `subtitle`, `action` (ReactNode for buttons)
- Charts are pure CSS/SVG — no chart library dependency

### CSS to Port
All styles are in `index.html`:
- Lines 13-49: Tailwind config (colors, fonts)
- Lines 51-395: Custom CSS (variables, .panel, .card, .btn, .input-field, .nav-item, .tl-table, .aerial, shimmer, etc.)
- Move to proper CSS/SASS file or tailwind components

### Lucide Icons
`<Icon name="IconName" size={n} stroke={n}/>` — uses Lucide UMD. In a build setup, switch to `lucide-react` imports.

## File Tree
```
lgnh/
├── index.html              # Entry (design canvas mode — replace with real app entry)
├── design-canvas.jsx       # Canvas viewer — remove in real app
├── src/
│   ├── app.jsx             # Canvas layout — replace with real app shell + router
│   ├── icon.jsx            # Icon component → convert to lucide-react
│   ├── shared.jsx          # Sidebar, TopBar, Screen, PortalFrame, PageHeader, etc.
│   └── screens/
│       ├── Login.jsx
│       ├── CitizenDashboard.jsx
│       ├── PropertyList.jsx
│       ├── PropertyDetail.jsx
│       ├── MutationForm.jsx
│       ├── OfficerMutationQueue.jsx
│       ├── AdminAnalytics.jsx
│       └── AdminAuction.jsx
└── AGENTS.md               # This file
```

## Database Schema (Suggested)

```
users: id, name, email, password, role (citizen/officer/admin), aadhaar, phone, zone, avatar
properties: id, uid, user_id, address, city, zone, area_sqft, land_use, estimated_value, status, survey_number, latitude, longitude, aerial_variant
mutations: id, property_id, from_user_id, to_user_id, stage, priority, filed_at, completed_at
tax_payments: id, property_id, user_id, amount, fiscal_year, paid_at, receipt_number
disputes: id, property_id, user_id, type, description, status, filed_at, resolved_at
documents: id, property_id, mutation_id, name, file_path, size, type, status
auctions: id, property_id, due_amount, reserve_price, status, scheduled_date, bids_count
audit_logs: id, user_id, action, details, ip_address, created_at
```
