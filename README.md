# Panesar Gym (Unisex Gym) — Full-Stack Management Platform

Complete gym landing page, digital member portal, and owner operations dashboard for **Panesar Gym (Unisex Gym)** near GNDU RC, Ladhewali Road, Chohak Kallan Village, Jalandhar, Punjab 144005.

## Tech Stack
- **Next.js (App Router) + React + TypeScript**
- **Tailwind CSS v4** with strict 4-colour palette (`#0E0E11` Charcoal, `#B4F224` Volt Green, `#FFFFFF` White, `#9B9BA4` Grey)
- **MongoDB + Mongoose** (12 collections)
- **JWT (`jose` + `bcryptjs`) + Google OAuth 2.0**
- **`@finegym/fitness-calc`** for live BMI, BMR, TDEE, Macros, Body Fat, Water Intake, Ideal Weight, 1RM, and Karvonen Heart Rate Zones
- **openGym-inspired exercise catalogue & routine schema** (`code`, `name`, `bodyPart`, `target`, `secondaryMuscles`, `equipment`, `category`, `instructions`)
- **Two-Layer WhatsApp Follow-Up System** (Layer 1: one-tap `wa.me` links; Layer 2: official Meta WhatsApp Cloud API + daily cron)

## Local Setup
1. Ensure MongoDB is running locally (default: `mongodb://127.0.0.1:27017/panesar_gym`) or set `MONGODB_URI` in `.env.local`.
2. Install dependencies & run dev server:
   ```bash
   npm install
   npm run dev
   ```
3. Open `http://localhost:3000`. The database auto-seeds on first load with plans, 25 exercises, demo members, workout/diet plans, and demo accounts:
   - **Owner:** `panesargym@admin.com` / `PanesarOwner@2026` (development default — set `OWNER_EMAIL` / `OWNER_PASSWORD`, or run `npm run owner:password -- <new-password>`)
   - **Member:** `manpreet@panesargym.in` / `Member@2026`

## Adding Real Instagram Photos
Place photos from `@panesar_gym_unisex` into `/public/images/instagram/` (`hero.jpg`, `about.jpg`, `trainer.jpg`, `gallery-1.jpg` … `gallery-5`). The site automatically loads them ahead of generated visuals.

## Google OAuth & Meta WhatsApp Cloud API
Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `WHATSAPP_CLOUD_API_TOKEN`, and `WHATSAPP_PHONE_NUMBER_ID` in `.env.local` (see `.env.example`). Use a dedicated phone number for Meta Cloud API so `+91 98554 71618` stays on the WhatsApp Business app.

## Owner-Editable Content
- `src/config/site-content.ts` — member count, years of experience, rating, and **real** Google/Justdial reviews (empty list = rating + "Read reviews on Google" links).
- `src/config/whatsapp-templates.json` — WhatsApp message wording (also editable from the Owner dashboard).

## Production Notes
- `JWT_SECRET` (32+ random chars) is **required** in production — the app refuses to issue logins without it.
- Demo members/enquiries are only seeded in development (or with `SEED_DEMO_DATA=true`).
- Set `CRON_SECRET`; Vercel Cron sends it automatically to `/api/cron/whatsapp-followups` (daily 8:00 AM IST).
- Full plan: see `PLAN.md`.
## Diet Library (Owner → Plans Manager → Diet)
- 6 printable PDF charts (Fat Loss / Weight Gain × Low / Medium / High budget) + 4 manual meal plans (pure veg fat loss, women's fat loss, pure veg weight gain, maintenance).
- One click assigns macros + meal cards (+ the PDF) to a member; "Edit" loads a plan into the manual editor to adjust portions first.
- Source data: `scripts/diet/templates.py` + `scripts/diet/foods.py`. Rebuild PDFs and `src/data/diet-templates.json` with `python3 scripts/diet/build.py` (needs `pip install reportlab pillow`).
