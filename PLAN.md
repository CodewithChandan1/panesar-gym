# Panesar Gym — Complete Product Plan

One Next.js (App Router) project: landing page + member/owner dashboards + API routes.
Stack: Next.js 16 · React 19 · Tailwind CSS v4 · MongoDB (Mongoose) · JWT (`jose`, httpOnly cookie) + Google OAuth · `@finegym/fitness-calc` · Meta WhatsApp Cloud API.

## Design system
| Token | Value | Use |
|---|---|---|
| Charcoal Black | `#0E0E11` | Page background |
| Card surface | `#16161B` / `#1D1D24` | Cards, inputs (charcoal shades) |
| Volt Green | `#B4F224` | Only accent: buttons, prices, icons, active states (black text on volt) |
| White | `#FFFFFF` | Headings, body text |
| Grey | `#9B9BA4` | Secondary text, borders |

Display font for headings + clean sans for body; rounded-2xl/3xl cards; scroll-reveal (framer-motion + IntersectionObserver), staggered cards, count-up counters, hero parallax, ease-out 500–800 ms, `prefers-reduced-motion` respected.

## Pages & routes
| Route | Who | Purpose |
|---|---|---|
| `/` | Public | Landing page (sections below) |
| `/login`, `/signup` | Public | Email+password (JWT) and "Continue with Google" |
| `/complete-profile` | New Google users | One-time: name, age, weight (optional), WhatsApp (required) |
| `/dashboard` | Member | Member dashboard |
| `/owner` | Owner only | Admin panel |
| `/attendance?t=<gateToken>` | Logged-in member | Gate QR page: PUNCH IN / PUNCH OUT |
| `/privacy`, `/terms`, `/events-reel` | Public | Legal + photo reel |

### Landing page sections (in order)
Sticky navbar (blur on scroll; Login, Book Free Trial, Join Now) → Hero (looping video bg, parallax, 3 CTAs, 4.8★ / members / 1-coach stats) → Marquee (NO PAIN NO GAIN • TRAIN • SWEAT • REPEAT) → About (photo line + counters) → Why Choose Us (6 hover-glow cards) → Plans (₹1,200 / ₹3,000 Most Popular / ₹11,000, free-trial link, personal-training note) → Free Trial form → Meet Your Trainer (Avtar Singh only) → Gallery (auto-scrolling photo columns, hover zoom, lightbox) → Reviews (4.8★; real reviews from `src/config/site-content.ts`) → Fitness Calculators (BMI/Body fat, Calories & Macros, 1RM & HR zones) → Timings → FAQ accordion → Contact (enquiry form, call/WhatsApp, Google Map) → Footer + floating WhatsApp button.

### Member dashboard
My Membership (plan, start, expiry, days left) · Renew / Pay Fees (UPI QR or cash → owner verifies; payment history) · My Attendance (read-only monthly in/out log + hours; QR is the only way to punch) · My Workout Plan (day-wise, openGym exercise model) · Exercise Library · Progress & PRs · My Diet Plan · My Profile · Book Free Trial for a friend.

### Owner dashboard
Daily Report · All Members (search, active/expired) · Gate QR (print / regenerate) · Manual Attendance (admin-only, saved as `source: "Manual"` → "Manual — by Admin") · Fees Entry (offline payments, pending list) · Renewal List (≤7 days, WhatsApp buttons) · Missing Members (7+ days absent) · Plans Manager (workout + diet) · Enquiries/Leads (new/called/joined) · Free Trial Bookings (booked/came/joined/no-show) · WhatsApp Automation (editable templates, Run now, Follow-up Log).

## Attendance rules
One gate QR (token stored in DB, regenerable). Scan → login → Punch In/Out. Only one open session; Punch Out disabled until Punch In. Missed Punch Out auto-closed at 10:00 PM IST. No member-side manual entry anywhere.

## WhatsApp follow-ups
- **Layer 1 (always on):** `wa.me` buttons with pre-filled Hinglish messages on Renewals, Missing, Fees Pending, Enquiries, Trials.
- **Layer 2 (when `WHATSAPP_CLOUD_API_TOKEN` + `WHATSAPP_PHONE_NUMBER_ID` set):** daily cron `/api/cron/whatsapp-followups` (Vercel cron 02:30 UTC = 8:00 AM IST) sends approved UTILITY templates: renewal 7d / 2d / 0d, missing 7d, fees pending, trial-morning reminder; instant enquiry auto-reply and trial confirmation. Templates in `src/config/whatsapp-templates.json` (and editable in the dashboard). Every send logged in `WhatsAppFollowupLog`. Separate API number; +91 98554 71618 stays on the Business app.

## Database (MongoDB collections)
| Collection | Key fields |
|---|---|
| `users` | role (owner/member), name, email, passwordHash, googleId, age, weightKg, goalWeightKg, whatsappNumber, profileCompleted, qrToken |
| `plans` | slug (monthly/quarterly/yearly), name, priceInr, durationDays, features, isPopular |
| `memberships` | userId, planId, planSlug, startDate, expiryDate, status, feeStatus, amountDue |
| `payments` | userId, membershipId, amountInr, method (cash/upi/online), status (pending/paid), utr, recordedBy, paidAt |
| `attendances` | userId, dateKey, batch, punchIn, punchOut, durationMinutes, source (QR/Manual), manualNote, autoClosedAt10PM |
| `exercises` | code, name, bodyPart, target, secondaryMuscles[], equipment, category, instructions[] (openGym-style structure, original code) |
| `workoutplans` | memberId, title, goal, days[{ day, focus, isRest, exercises[{ exerciseCode, sets, reps, restSec }] }], assignedBy |
| `workoutlogs` | memberId, date, sets performed (for progress/PRs, 1RM via fitness-calc) |
| `dietplans` | memberId, title, calories, macros, waterL, meals[], pdf, assignedBy |
| `enquiries` | name, phone, goal, message, status (new/called/joined) |
| `trialbookings` | name, whatsappNumber, preferredDate, batch, goal, status (booked/came/joined/no-show), bookedBy |
| `whatsappfollowuplogs` | userId/phone, triggerType, template, sentAt, deliveryStatus, layer |
| settings / template config | Gate QR token, payment UPI QR, editable WhatsApp templates |

## The 3 problems, solved
1. **No paper register** — Fees Entry + online/UPI renewals + ledger.
2. **No forgotten renewals** — Renewal List (7 days) + auto reminders 7d/2d/0d.
3. **No disappearing members** — Missing Members (7+ days) + auto check-in message.

## Go-live checklist
- `.env` in production: `MONGODB_URI`, `JWT_SECRET` (32+ chars, required), `OWNER_EMAIL`, `OWNER_PASSWORD`, `CRON_SECRET`, `NEXT_PUBLIC_APP_URL`, Google OAuth keys (redirect URI `<APP_URL>/api/auth/google/callback`), optional WhatsApp Cloud API keys.
- `npm run owner:password -- <new-password>` to set a private owner password.
- Fill real numbers/reviews in `src/config/site-content.ts`.
- Print the Gate QR from the owner dashboard and stick it at the gate.
- Submit the UTILITY templates to Meta for approval before enabling Layer 2.
