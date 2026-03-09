# viandas-corp

B2B SaaS platform for corporate meal ordering in Argentina. Companies subscribe to the service; their employees browse a daily menu, place orders before a configurable cutoff time, and the kitchen produces and distributes viandas accordingly.

---

## Tech stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript 5 |
| Styling | Tailwind CSS v4 (always-dark, custom palette) |
| Database & Auth | Supabase (PostgreSQL + Supabase Auth) |
| Storage | Supabase Storage (`dish-photos` bucket) |

---

## Project structure

```
src/
├── app/
│   ├── app/               # Employee-facing frontend (/app/*)
│   │   ├── login/
│   │   ├── register/
│   │   ├── menu/
│   │   └── my-week/
│   ├── backoffice/        # Admin backoffice (/backoffice/*)
│   │   ├── login/
│   │   └── (admin)/       # Route group — adds sidebar layout
│   │       ├── dashboard/
│   │       ├── dishes/
│   │       ├── menu-planner/
│   │       ├── companies/
│   │       ├── logistics/
│   │       ├── production/
│   │       ├── distribution/
│   │       └── notifications/
│   └── api/auth/signout/
├── components/
│   ├── app/               # Employee UI components
│   └── backoffice/        # Admin UI components
├── lib/supabase/
│   ├── client.ts          # Browser client
│   ├── server.ts          # Server-side client (cookies)
│   ├── admin.ts           # Service role client (bypasses RLS)
│   └── middleware.ts      # Session refresh + auth guards
├── proxy.ts               # Next.js 16 middleware (named proxy)
└── types/index.ts         # Shared TypeScript interfaces
```

---

## Local setup

### 1. Clone and install

```bash
git clone <repo-url>
cd viandas-corp
npm install
```

### 2. Create `.env.local`

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-id>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
```

Get these values from **Supabase Dashboard → Project Settings → API**:
- `NEXT_PUBLIC_SUPABASE_URL` — Project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — `anon` / `public` key
- `SUPABASE_SERVICE_ROLE_KEY` — `service_role` key (never expose to the browser)

### 3. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Supabase setup

### Database tables

The following tables must exist in your Supabase project:

| Table | Purpose |
|---|---|
| `admin_users` | Backoffice administrator accounts |
| `companies` | Client companies with a unique `company_code` |
| `employees` | Employees linked to a company, identified by DNI |
| `dishes` | Dish catalog (name, price, category, nutrition, allergens) |
| `daily_menus` | Dishes planned for specific dates |
| `orders` | Employee orders with date, status, and dish snapshot |
| `logistics_config` | Cutoff times and operational days (one row per weekday) |
| `notification_settings` | WhatsApp toggle and message templates |
| `notification_logs` | History of sent notifications |

### Storage bucket

Create a public bucket named **`dish-photos`** in **Supabase Dashboard → Storage**. Dish photos are uploaded to this bucket from the backoffice dish modal and served publicly via the Supabase CDN URL.

### Row Level Security

RLS should be enabled on all tables. The employee frontend uses the `anon` key with cookie-based sessions — Supabase RLS policies control what each authenticated user can read and write. The `service_role` key (admin client) bypasses RLS entirely and is only used server-side for:

- Creating Supabase Auth users during employee self-registration and backoffice employee import
- Deleting Auth users on rollback if a corresponding DB row insert fails

### Auth configuration

Employees do **not** use real email addresses. Instead, a synthetic address is derived from their DNI:

```
<dni>@employee.viandascorp.internal
```

This address is never sent anywhere — it exists only as a unique identifier in Supabase Auth. To avoid Supabase trying to send a confirmation email, the admin client passes `email_confirm: true` when creating user accounts, which marks the email as already verified.

Admin accounts use real email addresses and are created manually in the Supabase dashboard or via a seed script.

---

## Authentication

### Admins (Backoffice)

- **Login URL:** `/backoffice/login`
- Credentials: email + password (real Supabase Auth account)
- On success, a cookie session is established and the middleware redirects all `/backoffice/*` requests to `/backoffice/login` unless authenticated
- **Logout:** `POST /api/auth/signout` (clears the session cookie)

### Employees

- **Login URL:** `/app/login`
- Credentials: DNI (numeric) + password
- The DNI is converted to `<dni>@employee.viandascorp.internal` internally before calling `signInWithPassword`
- All `/app/*` routes except `/app/login` and `/app/register` require a valid session

#### Self-registration flow (`/app/register`)

1. The employer shares the company's `company_code` with the new employee (visible in `/backoffice/companies`)
2. The employee visits `/app/register` and fills in: DNI, full name, company code, password + confirm
3. The server action validates:
   - Company code exists and the company is active
   - The DNI is not already registered at that company
4. A Supabase Auth user is created via the admin (service role) client — no email is sent
5. An `employees` row is inserted, linked to the company
6. If the DB insert fails, the Auth user is deleted (rollback)
7. On success, the user is signed in immediately and redirected to `/app/menu`

#### Employee import from Backoffice (`/backoffice/companies`)

Admins can also add employees directly without self-registration. The initial password is set to the employee's DNI — employees should update it after first login.

---

## The two applications

### Backoffice (`/backoffice/*`)

Desktop layout with a persistent sidebar. Accessed by kitchen staff, logistics coordinators, and admins.

| Route | Module | Description |
|---|---|---|
| `/backoffice/dashboard` | Dashboard | Today's order count, active companies and employees, quick-access links |
| `/backoffice/dishes` | Dish catalog | Create, edit, and soft-delete dishes. Each dish has: name, description, price, category (MAIN or DESSERT), photo (uploaded to Supabase Storage), allergen tags, and nutritional breakdown (protein / vegetables / carbs percentages shown as a SVG donut chart) |
| `/backoffice/menu-planner` | Daily menu planner | Month calendar view showing which dates have menus. Click a date to manage that day's menu: assign dishes from the catalog, set optional stock limits, remove entries |
| `/backoffice/companies` | Companies & users | Create companies (a unique `company_code` is auto-generated), activate or deactivate companies, view and manage employees per company (add, activate/deactivate). Company codes can be copied to clipboard |
| `/backoffice/logistics` | Logistics config | Configure per-day-of-week settings: whether the day is operational and the order cutoff time. Changes are enforced immediately for new order attempts |
| `/backoffice/production` | Production report | Filter by date and company. Shows how many orders exist per dish for that date, with stock limit indicators. Used by the kitchen for production planning |
| `/backoffice/distribution` | Distribution report | Filter by date. Lists all confirmed orders grouped by company, showing each employee's name and dish. Each order can be individually marked as "packed" — a progress bar tracks packing completion per group |
| `/backoffice/notifications` | Notifications | Toggle WhatsApp notifications on/off globally. Edit three message templates with variable placeholders (`{{nombre}}`, `{{plato}}`, `{{empresa}}`). Live preview shows rendered output. Log table shows delivery status (SENT / DELIVERED / READ / FAILED) |

### Employee app (`/app/*`)

Mobile-first, designed for phone use.

| Route | Description |
|---|---|
| `/app/login` | Sign in with DNI and password |
| `/app/register` | Self-registration form — requires company code |
| `/app/menu` | Main ordering screen. Horizontal scrollable week selector shows which days have orders (dot indicator). Dish cards are split into Principales (mains) and Postres (desserts). Tap a card to open a nutrition detail bottom sheet. Select up to 1 main + 1 dessert and confirm with the sticky footer button. Supports `?date=YYYY-MM-DD` query param to open a specific day directly |
| `/app/my-week` | Weekly summary. All 7 days of the current week are listed with ordered dishes, individual prices, and a weekly total. Days before the cutoff show an Edit or Pedir (order) link |

---

## Business rules

All rules are enforced server-side in Next.js Server Actions. Critical rules also have a database-level enforcement via trigger.

1. **Max 1 MAIN + 1 DESSERT per employee per day** — validated in the `confirmOrder` server action; also enforced by the `trg_order_category_limit` DB trigger as a second line of defense
2. **Price and name snapshot** — when an order is saved, `dish_name` and `dish_price` are copied from the dish into the `orders` row. Future catalog price changes do not retroactively affect historical orders
3. **Soft deletes only** — dishes are soft-deleted via `deleted_at`; employees are deactivated via `active = false`. Nothing is hard-deleted
4. **Menus on exact dates** — each `daily_menu` row belongs to one specific calendar date. There are no recurring or templated menus
5. **Cutoff enforcement** — orders for today cannot be placed or modified after the day's configured cutoff time. This is checked server-side in every write action (`assertBeforeCutoff`). Past dates are always locked
6. **Company-scoped employee identity** — a DNI can exist across multiple companies but cannot be duplicated within the same company. Registration validates uniqueness within the target company before creating the Auth user

---

## Development scripts

```bash
npm run dev       # Start development server (http://localhost:3000)
npm run build     # Production build + TypeScript check
npm run start     # Serve the production build
npm run lint      # Run ESLint
```

---

## Color palette

The UI uses a fixed dark palette — there is no light mode. Colors are defined in `src/app/globals.css` via Tailwind v4 `@theme inline`.

| Token | Hex | Role |
|---|---|---|
| `carbon` | `#2D2D2D` | Page background |
| `surface` | `#383838` | Cards, panels, modals, inputs |
| `teal` | `#00C6BD` | Primary action color, highlights, today indicator |
| `terracota` | `#A37F71` | Dessert category badge, secondary accent, error states |
| `cream` | `#F9F6F0` | Primary text |

---

## Implementation notes

- **Next.js 16 middleware** — the middleware file is `src/proxy.ts` and must export a function named `proxy` (not `middleware`). This is a Next.js 16 naming convention.
- **Three Supabase clients** — browser client (`client.ts`) for client components, server client (`server.ts`) for server components and actions, admin client (`admin.ts`) for service-role operations. Never use the admin client in client components.
- **Supabase SSR** — sessions are managed via `@supabase/ssr`. The server client reads and writes session cookies on every request via the middleware. Do not use the browser client in Server Components or Server Actions.
- **Image optimization** — dish photos use `<img>` tags pointing directly to the Supabase CDN. The `*.supabase.co` remote pattern is pre-configured in `next.config.ts` if you want to migrate to `next/image` later.
