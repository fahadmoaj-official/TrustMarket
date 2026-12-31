# TrustMarket Documentation (`/docs`)

**Team:** Team ZeroLoss (SEU Hackathon 26)  
**Core Value:** *Trust Before Transaction.*  
**Alignment:** **UN SDG 8 — Target 8.3** (Decent Work and Economic Growth)

---

## Problem Statement
In Bangladesh, thousands of peer-to-peer deals for non-returnable digital goods—event/transport tickets, hotel bookings, software licenses, and SaaS seats—fail every day because buyers and sellers cannot verify each other's identity or trust advance payments. Traditional marketplaces lack pre-transaction identity accountability, sealed verification windows, and structured evidence trails, causing fraud losses and discouraging small digital entrepreneurs. **TrustMarket** establishes a verified transaction layer aligning with **UN SDG 8 — Target 8.3** to promote safe digital trade and entrepreneurship.

TrustMarket is a **100% database-backed verified transaction layer** (not an e-commerce store or bank) focused on:
1. **Tickets & Reservations**
2. **Digital Subscriptions & Licenses**

---

## Live URLs
- **Frontend (Netlify):** `https://trustmarketbd.netlify.app`
- **Backend (Render):** `https://trustmarket-oppt.onrender.com`
- **API Base URL:** `https://trustmarket-oppt.onrender.com/api/v1`
- **Health Check:** `https://trustmarket-oppt.onrender.com/api/v1/health`
- **In-App Docs Route:** `https://trustmarketbd.netlify.app/docs`

---

## Tech Stack
- **Frontend:** React 19, Vite 8, TypeScript, Lucide Icons, Sonner Toasts
- **Backend:** Express 5, Node.js, TypeScript, Helmet, `express-rate-limit`, JWT Cookies
- **Database:** PostgreSQL via Prisma 7 ORM (12 tables)
- **Email Delivery:** Brevo / Resend HTTPS API (Port 443 for Render Free Tier) + Nodemailer SMTP (local dev)

---

## Security & Zero-`localStorage` Architecture
- No application data or tokens are stored in `localStorage` or `sessionStorage`.
- Legacy `trustmarket*` keys in `localStorage` are purged automatically on boot.
- Authentication uses backend-issued `HttpOnly`, `Secure`, `SameSite=None` JWT cookies with an in-memory Bearer token fallback and automatic refresh-token rotation.
- Private deal-time selfies and hidden BD Gov API status fields are stripped for non-Admin API responses.

---

## Team ZeroLoss Contributions vs AI Disclosure

### Team Work (3 Members)
1. **Member 1 — UI Design & Frontend UX**
   - Defined the emerald-green & white TrustMarket brand theme, typography, and `Tiro Bangla` bilingual (English/বাংলা) UI direction.
   - Designed the minimal Google Meet–style Deal Room layout, role-separated Buyer/Seller screens, and card hierarchy.
   - Shaped hero & explainer animations (How Verification Works, How Disputes Work, sealed delivery blur & 6-hour countdown).
   - Designed progressive 3-strike warning visuals (Yellow → Orange → Deep Red / Frozen) and TrustPay demo modal screens.
   - Owned Live Camera NID frame, 3-angle face capture UI, Admin/User left sidebars, and Quick Demo Auto-Fill cards.
2. **Member 2 — API Design & Backend Architecture**
   - Specified the 7 REST API v1 modules (`/auth`, `/users`, `/verifications`, `/rooms`, `/notifications`, `/disputes`, `/admin`).
   - Designed the 12-table PostgreSQL Prisma schema, foreign keys, permanent deal history, and audit trail rules.
   - Defined business logic: privacy lock after deal acceptance, buyer/seller action isolation, 6h auto-close, and duration expiry claim blocking.
   - Owned auth/security requirements: `HttpOnly` JWT cookies, refresh rotation, rate limiting, CORS allowlist, and Render/Netlify deployment setup.
3. **Member 3 — QA, Testing & Verification**
   - Defined end-to-end test scenarios across 9 seeded accounts, 10 deal rooms, strike states, and disputes.
   - Manually tested register/login/logout, email OTP behavior, demo auto-fill, camera/selfie capture, and Police PDF export.
   - Identified critical bugs: buyer selfie loop, Render SMTP port 587 timeout, logout cookie reset, missing loading spinners, and mobile layout overflows.
   - Verified fixes on live Render API & Netlify deployment across desktop (`1280px`) and mobile (`390×844`).

### AI Assistance (Google Antigravity Coding Agent)
- **Code Scaffolding & Refactoring:** Generated boilerplate React/TypeScript components, Express route handlers, Prisma schema/seed scripts, and CSS styling guided by Team ZeroLoss specifications.
- **Debugging & Integration:** Assisted diagnosing Render ESM startup, CORS/cookie headers, `localStorage` removal, `hasBuyerSelfie` privacy flag fix, and HTTPS Brevo/Resend email fallback.
- **Documentation & QA Tooling:** Drafted `/docs` API/schema tables, `docs/README.md`, and assisted with lint/build checks and browser viewport verification.

---

## Simulated Features & Known Limitations
- **TrustPay Escrow (`bKash` / `SSLCommerz`):** Payment modals and references (`BKS-*`, `SSL-*`) are *simulated demo states* (no real money handled).
- **BD Gov NID API Match (`98.4%`):** National ID verification and face match percentage are *simulated* (no live government API connected).
- **Live Camera & Deal Selfies:** Uses real `getUserMedia` when permitted; automatically falls back to a labeled demo canvas snapshot if no camera/permission is available.
- **Police / Cyber Crime PDF Report:** Printable unmasked demo dossier for workflow illustration (not linked to law enforcement systems).
- **Synthetic Seeded Data:** All 9 demo users, 10 rooms, 2 disputes, reviews, and strike logs are synthetic test data from `backend/prisma/seed.ts`.
- **Render Free-Tier Cold Start & SMTP:** Free-tier backend may sleep after idling (~30–50s wake-up), and outbound SMTP ports (`25/465/587`) are blocked on Render Free Tier (real email OTP requires an HTTPS provider like Brevo/Resend or local SMTP).

---

## Local Setup & Build Commands
```bash
git clone https://github.com/fahadmoaj-official/TrustMarket.git
cd TrustMarket

# 1. Backend setup (PostgreSQL + Prisma 7, port 5050 to avoid macOS AirTunes on 5000)
cd backend && npm install
npx prisma generate && npx prisma migrate deploy
npm run seed
npm run dev

# 2. Frontend setup (React 19 + Vite 8, new terminal)
cd frontend && npm install
npm run dev

# 3. Production builds & lint
npm --prefix frontend run lint
npm --prefix frontend run build
npm --prefix backend run build
```

---

## Database Schema (12 Prisma Tables)
1. `User` — unified Buyer/Seller/Admin profile, email OTP, unmasked/masked NID, strikes, `accountState`, reliability score.
2. `StrikeLog` — immutable Admin strike history (`1` = Yellow, `2` = Orange, `3` = Deep Red).
3. `VerificationSubmission` — live-camera NID front/back, 3 face angles, liveness checks, hidden BD Gov API match status.
4. `DealRoom` — room code (`TM-*`), category, price, duration, selfies, TrustPay ref, `deliveryRevealedAt`, `autoReleased`.
5. `ProposalField` — category terms (sensitive fields masked before lock).
6. `ChecklistItem` — buyer confirmation checklist.
7. `ChatMessage` — permanent room message & attachment log.
8. `DisputeRecord` — dual-party complaint record, status, resolution, admin note.
9. `EvidenceItem` — buyer/seller screenshots, receipts, documents.
10. `Notification` — room invites, strike warnings, KYC notifications.
11. `Review` — verified post-deal 1–5 star review.
12. `AuditLog` — chronological system/escrow/security audit trail.

---

## REST API v1 Reference

### Auth (`/api/v1/auth`)
- `POST /register` — Register in PostgreSQL (sends 6-digit OTP when HTTPS mail/SMTP succeeds).
- `POST /verify-email` — Verify 6-digit OTP and issue cookies/tokens.
- `POST /resend-otp` — Resend fresh 6-digit OTP.
- `POST /login` — Login with email + password.
- `POST /logout` — Clear cookies and mark user offline.
- `GET /me` — Restore active user profile.
- `POST /refresh-token` — Rotate access/refresh tokens.

### Users (`/api/v1/users`)
- `GET /search?q=` — Search public profiles by ID, `@username`, or name.
- `GET /:idOrUsername` — Single public profile + reliability + reviews.
- `GET /` *(Admin)* — Full directory with unmasked NID & strike logs.

### Verifications / e-KYC (`/api/v1/verifications`)
- `POST /submit` — Submit NID front/back + 3 live face shots.
- `GET /me` — Logged-in user's status (Gov API hidden).
- `GET /` *(Admin)* — Full KYC queue with Gov API status.
- `POST /:id/gov-check` *(Admin)* — Run simulated BD Gov API check.
- `PATCH /:id/decision` *(Admin)* — Approve or reject KYC submission.

### Deal Rooms (`/api/v1/rooms`)
- `POST /` — Create private Deal Room with seller selfie.
- `GET /open` — List open `PROPOSAL_DRAFT` rooms.
- `GET /mine` — User's permanent deal history (Admin sees all).
- `GET /:codeOrId` — Fetch single room (strict privacy lock + 6h auto-close + delivery sealing + `hasSellerSelfie`/`hasBuyerSelfie`).
- `POST /:id/entry-selfie` — Buyer private entry selfie.
- `PATCH /:id/lock` — Buyer locks deal permanently.
- `POST /:id/pay` — TrustPay payment (`bKash` / `SSLCommerz`).
- `POST /:id/deliver` — Seller submits sealed delivery proof.
- `POST /:id/reveal` — Buyer unseals delivery & starts 6h timer.
- `POST /:id/expire` — Trigger 6h auto-release & permanent closure.
- `PATCH /:id/checklist/:itemId` — Toggle buyer verification checklist item.
- `POST /:id/confirm` — Release payment & save verified review.
- `GET /:id/messages` / `POST /:id/messages` — Private room chat.
- `DELETE /:id` *(Admin)* — Delete draft room only.

### Notifications (`/api/v1/notifications`)
- `POST /invite` — Invite user to open room by ID or `@username`.
- `GET /mine` — Fetch user's invites & warnings.
- `PATCH /:id/read` — Mark notification read.

### Disputes (`/api/v1/disputes`)
- `POST /` — File complaint (blocked if 6h auto-released or duration expired).
- `GET /mine` — User's own disputes only.
- `GET /` *(Admin)* — All disputes with evidence & selfies.
- `POST /:id/evidence` — Attach buyer/seller evidence.
- `PATCH /:id/resolve` *(Admin)* — Resolve dispute, update room, issue strikes/freeze, log audit.

### Admin (`/api/v1/admin`)
- `GET /overview` — Dashboard KPIs.
- `POST /users/:id/strike` — Issue strike (`1` Yellow → `2` Orange → `3` Deep Red).
- `POST /users/:id/freeze` — Freeze account & hold active deals.
- `POST /users/:id/unfreeze` — Lift suspension (optional strike reset).
- `GET /disputes/:id/legal-report` — Unmasked Police / Cyber Crime PDF dossier.
- `GET /audit-logs` — Latest 100 audit records.

### Health
- `GET /api/v1/health` — Database, CORS allowlist & `emailProvider` status.
