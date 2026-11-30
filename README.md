# 🏥 MediCare Hospital Dashboard — v4 (login, roles & more)

Full-stack hospital admin dashboard: **React + Vite + Tailwind + Recharts** frontend, **Node + Express** REST API, **MySQL** database, and **Razorpay** payments.

## Modules

| Module | Status | Highlights |
|---|---|---|
| Dashboard | ✅ | Live stats, 7-day trend, gender/status donuts, department chart |
| Patients / Doctors / Departments / Appointments | ✅ | Full CRUD, search, filters |
| **Pharmacy** | ✅ NEW | Medicine inventory, low-stock alerts, expiry warnings, one-click dispense/restock |
| **Diagnostics** | ✅ NEW | Lab tests linked to patients & referring doctors, status workflow, results entry |
| **Billing & Payments** | ✅ | Invoices + Razorpay checkout (live) or simulated payments (demo mode) |
| **Prescriptions** | ✅ NEW | Linked to patients, doctors & pharmacy — dispensing reduces medicine stock (transactional) |
| **Reports** | ✅ NEW | Revenue by month, invoice/diagnostic/prescription breakdowns, top medicines by stock value |
| **Users** | ✅ NEW | Staff directory with roles (Admin/Doctor/Receptionist/Pharmacist/Lab Technician) & active toggle |
| **Settings** | ✅ NEW | Hospital profile stored in DB (name, contact, currency, low-stock threshold) |

## Quick start (fresh install)

**1. Database**
```bash
mysql -u root -p < backend/database/schema.sql
```

**2. Backend** (terminal 1)
```bash
cd backend
npm install
cp .env.example .env        # then edit .env with your MySQL password
npm run dev                  # → http://localhost:5000
```

**3. Frontend** (terminal 2)
```bash
cd frontend
npm install
cp .env.example .env
npm run dev                  # → http://localhost:5173
```

## ⚠️ Already running v1 with your own data?

**Do NOT run `schema.sql`** — it drops and recreates everything.
Instead run the safe upgrade script, which only ADDS the three new tables + sample rows:

```bash
mysql -u root -p hospital_db < backend/database/upgrade_modules.sql   # v2 tables (pharmacy/diagnostics/billing)
mysql -u root -p hospital_db < backend/database/upgrade_v3.sql        # v3 tables (prescriptions/users/settings)
```
Run only the ones you're missing — both scripts are safe and only ADD tables.

Then replace your backend/frontend code with this version (or, if you've customized files, copy just the NEW files and apply the small edits listed in the "Upgrading a customized copy" section below).

## 💳 Razorpay setup

The Billing module runs in one of two modes — decided automatically at backend startup:

| Mode | When | Behavior |
|---|---|---|
| **MOCK** (default) | No keys in `backend/.env` | "Pay now" offers a simulated payment — perfect for demos. |
| **LIVE** | Keys present in `backend/.env` | Real Razorpay checkout popup, server-side signature verification. |

To go live:
1. Create a free account at https://dashboard.razorpay.com
2. **Settings → API Keys → Generate Test Keys** (test keys let you use fake cards — no real money moves)
3. Put them in `backend/.env`:
   ```
   RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxx
   RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxx
   ```
4. Restart the backend. The amber "Demo mode" banner on the Billing page disappears and "Pay now" opens real Razorpay checkout.
5. Test card for Razorpay test mode: `4111 1111 1111 1111`, any future expiry, any CVV.

**How the payment flow works (and why it's secure):**
1. Frontend asks backend to `create-order` → backend creates an order on Razorpay's servers and stores the order id on the invoice.
2. Frontend opens the Razorpay popup with that order id. The user pays there — card details never touch your code.
3. Razorpay returns `order_id`, `payment_id`, and a `signature` to the frontend, which forwards them to the backend `/verify` endpoint.
4. The backend recomputes the signature with your **secret key** (HMAC-SHA256) and only marks the invoice Paid if it matches. The browser is never trusted on its own.

## New API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/medicines?search=&low_stock=true` | List/filter medicines |
| POST/PUT/DELETE | `/api/medicines[/:id]` | Medicine CRUD |
| PATCH | `/api/medicines/:id/stock` `{change:-5}` | Dispense / restock |
| GET | `/api/diagnostics?status=Pending` | List/filter tests |
| POST/PUT/DELETE | `/api/diagnostics[/:id]` | Diagnostic test CRUD |
| GET | `/api/invoices?status=Unpaid` | List/filter invoices |
| POST/PUT/DELETE | `/api/invoices[/:id]` | Invoice CRUD (Paid invoices are locked) |
| GET | `/api/payments/config` | Payment mode + public key |
| POST | `/api/payments/create-order` | Create Razorpay order for an invoice |
| POST | `/api/payments/verify` | Verify signature, mark invoice Paid |
| POST | `/api/payments/mock-pay` | Simulate payment (disabled when live keys exist) |

## Upgrading a customized copy

If you've edited files (renamed departments, changed the sidebar, etc.), don't overwrite everything. Instead:

**Copy these NEW files as-is:**
- `backend/controllers/`: `medicineController.js`, `diagnosticController.js`, `invoiceController.js`, `paymentController.js`
- `backend/routes/`: `medicineRoutes.js`, `diagnosticRoutes.js`, `invoiceRoutes.js`, `paymentRoutes.js`
- `frontend/src/api/`: `medicines.js`, `diagnostics.js`, `billing.js`
- `frontend/src/pages/`: `Pharmacy.jsx`, `Diagnostics.jsx`, `Billing.jsx`

**Then make these small edits to your existing files:**
1. `backend/server.js` — add the four `require(...)` lines and four `app.use("/api/...", ...)` lines for medicines, diagnostics, invoices, payments.
2. `backend/package.json` — add `"razorpay": "^2.9.4"` to dependencies, then `npm install`.
3. `backend/.env` — add the two `RAZORPAY_*` lines (can stay blank for mock mode).
4. `frontend/src/App.jsx` — import the three new pages and add `<Route>` entries for `/pharmacy`, `/diagnostics`, `/billing`.
5. Your sidebar — add links to `/pharmacy`, `/diagnostics`, `/billing`.
6. Database — run `upgrade_modules.sql` (NOT schema.sql).

## Troubleshooting

- **ECONNREFUSED 3306** → MySQL isn't running, or wrong credentials in `backend/.env`.
- **"Could not reach the backend"** in the UI → backend isn't running on port 5000.
- **Payments stuck in demo mode after adding keys** → restart the backend; keys are read once at startup.
- **Razorpay popup doesn't open** → check browser console; the checkout script loads from razorpay.com so you need internet access.
- **Port already in use** → change `PORT` in backend `.env` and `VITE_API_URL` in frontend `.env`.

## v3 API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/prescriptions?status=Active` | List/filter prescriptions |
| POST/PUT/DELETE | `/api/prescriptions[/:id]` | Prescription CRUD |
| PATCH | `/api/prescriptions/:id/dispense` | Mark dispensed + reduce pharmacy stock (transaction) |
| GET | `/api/users?search=&role=` | List/filter staff users |
| POST/PUT/DELETE | `/api/users[/:id]` | User CRUD |
| GET / PUT | `/api/settings` | Read / save hospital settings (key-value) |
| GET | `/api/reports/summary` | Aggregated analytics for the Reports page |

---

# 🆕 v4 additions

| Feature | Where | Notes |
|---|---|---|
| **Login (JWT + bcrypt)** | `/login` | All API routes now require sign-in. Default: `admin@medicare.com` / `medicare123` |
| **Role-based access** | Sidebar + routes | Admin sees all; Doctor, Receptionist, Pharmacist, Lab Technician each see only their modules |
| **PDF receipts** | Billing → ⇩ Receipt on paid invoices | Uses your hospital details from Settings |
| **Calendar view** | Appointments → ▦ Calendar toggle | Month grid with status dots + day panel |
| **Patient history page** | Click any patient name | Profile + all appointments, prescriptions, tests, invoices |
| **Global search** | Topbar search box | Patients, doctors, medicines in one box |
| **CSV export** | Patients & Billing → ⇩ Export CSV | Opens in Excel |
| **User passwords** | Users module | Set a password when creating/editing; new users default to `medicare123` |

## v4 upgrade (existing database)

```bash
mysql -u root -p hospital_db < backend/database/upgrade_v4.sql
```

This adds `users.password_hash` and gives every existing user the default password **medicare123** — have everyone change it after first login (Users → Edit → New password).

Then in `backend/.env` add:
```
JWT_SECRET=any-long-random-string-you-like
```

`cd backend && npm install` (new deps: bcryptjs, jsonwebtoken, pdfkit) and restart. The app now opens with a login screen.

## Who can access what

| Role | Modules |
|---|---|
| Admin | Everything (only role that can manage Users & save Settings) |
| Doctor | Dashboard, Patients, Appointments, Diagnostics, Prescriptions, Reports |
| Receptionist | Dashboard, Patients, Doctors, Departments, Appointments, Billing |
| Pharmacist | Dashboard, Pharmacy, Prescriptions, Reports |
| Lab Technician | Dashboard, Diagnostics, Reports |

Enforced in **two layers**: the sidebar/routes hide pages in the browser, and the backend independently rejects requests (401 without a token, 403 for admin-only areas) — so it holds even if someone calls the API directly.

## v4 API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/login` | Sign in, returns JWT + user |
| GET | `/api/auth/me` | Current session info |
| GET | `/api/search?q=` | Global search (patients/doctors/medicines) |
| GET | `/api/patients/:id/summary` | Full patient history |
| GET | `/api/invoices/:id/receipt` | PDF receipt (paid invoices only) |

---

# 🆕 v5 addition: Product landing page

The app now opens with a marketing-style landing page at `/` — hero section, stats band,
12 module cards, a 6-step workflow strip, security highlights, FAQ accordion, and footer —
all in the MediCare teal theme. "Sign in" buttons lead to `/login` and then the dashboard.

- Page file: `frontend/src/pages/Landing.jsx` (pure Tailwind, no images or extra libraries)
- Routing: `/` = landing (public) → `/login` → dashboard (protected)
- To customize: all text lives in small arrays (STATS, MODULES, STEPS, FAQS) at the top of Landing.jsx

---

# 🆕 v6 addition: Bed Management

A full inpatient bed module at `/beds` (sidebar → Care → Bed Management), visible to Admin, Doctor and Receptionist roles.

**Three tabs:**
- **Occupancy grid** — every ward with color-coded bed chips: green = Available (click to admit), red = Occupied (shows patient name, click to discharge), amber = Cleaning (click when cleaned), gray = Blocked. Legend included.
- **Admissions** — filterable table (Currently admitted / Discharged / All) with admit, edit, discharge and delete actions, plus CSV export.
- **Wards & beds** — create/edit/delete wards, add or remove beds, block/unblock beds.

**Workflow rules (enforced in DB transactions):**
- Admitting requires an Available bed; the bed becomes Occupied atomically (double-booking is impossible).
- A patient can have only one active admission at a time.
- Discharging frees the bed into **Cleaning**; housekeeping marks it Available from the grid.
- Occupied beds and wards containing them cannot be deleted; bed status can never be set to Occupied manually.

**Upgrade an existing database:** run `backend/database/upgrade_v6.sql` (adds `wards`, `beds`, `admissions` + 4 wards / 22 beds / 1 sample admission — the seed adapts to whichever patients and doctors exist in YOUR data).

**New API endpoints:** `GET /api/beds/summary`, ward CRUD under `/api/beds/wards`, `POST /api/beds`, `PATCH /api/beds/:id/status`, `DELETE /api/beds/:id`, and `/api/admissions` with `POST` (admit), `PUT` (edit), `PATCH /:id/discharge`, `DELETE`.

---

# 🆕 v7 addition: Doctor availability & slot booking

**Working hours per doctor** — On the Doctors page, each row now has a blue clock button that opens a
"Working hours" modal: add or remove weekly shifts (day, from/to time, slot length of 15/20/30/45/60 min).
Multiple shifts per day are supported (e.g. morning + evening). Seed data gives every doctor Mon–Sat, 09:00–13:00, 30-minute slots.

**Slot picker in Appointments** — Once a doctor and date are chosen in the appointment form, the free-text
time input becomes a dropdown of that day's slots. Booked slots appear disabled ("— booked"). If every slot
is taken, an amber notice suggests another day. If the doctor has no hours defined for that weekday, the
form falls back to the normal time input (backward compatible).

**Double-booking prevention (server-side)** — Creating or updating an appointment is rejected with a clear
message if the same doctor already has a non-cancelled appointment at that date and time. Editing an
appointment excludes itself from the check, and cancelled appointments free their slot automatically.

**Upgrade an existing database:** run `backend/database/upgrade_v7.sql`
(adds `doctor_schedules` + Mon–Sat 09:00–13:00 seeds for all existing doctors).

**New API endpoints:**
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/schedules?doctor_id=` | List working hours |
| POST / DELETE | `/api/schedules[/:id]` | Add / remove a shift |
| GET | `/api/schedules/slots?doctor_id=&date=&exclude=` | Free/booked slots for a day |

---

# 🆕 v8 addition: MediCare AI Assistant

A floating chat assistant in two places, with two security levels:

- **Landing page (before sign-in)** — answers **product questions only** (modules, roles, payments, how to sign in). It has zero access to hospital data because visitors are not authenticated.
- **Inside the dashboard** — answers **from your live records** through read-only, role-gated lookups: unpaid invoices & revenue (Admin/Receptionist), medicine stock & expiry (Admin/Pharmacist), beds & admissions (Admin/Doctor/Receptionist), pending tests (…/Lab Technician), prescriptions, patients, doctors, today's appointments. A Pharmacist asking about invoices gets "not available to your role".

**Two modes, chosen automatically at startup:**
| Mode | When | Behavior |
|---|---|---|
| BUILT-IN (default) | No `GROQ_API_KEY` in `.env` | Keyword matching picks the lookup; answers are templated from live data. Works fully offline. |
| SMART | `GROQ_API_KEY` set | Groq (llama-3.3-70b) routes the question to the right lookup and phrases the answer naturally — but only ever states facts returned by your database. |

To enable SMART mode: get a free key at https://console.groq.com → add `GROQ_API_KEY=...` to `backend/.env` → restart.

**Audit trail:** every question and answer (public and private) is logged to the `ai_chat_logs` table with user, scope and data source.

**Upgrade an existing database:** run `backend/database/upgrade_v8.sql` (adds only `ai_chat_logs`).

**New API endpoints:** `POST /api/assistant/public` (no auth, product info only) · `POST /api/assistant/chat` (JWT required, role-gated data lookups).
