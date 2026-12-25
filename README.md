# DataForge Analytics: website & learning platform

From zero to job-ready. Next.js 16 (App Router, Cache Components) + Supabase.

## Run it

```bash
npm install
cp .env.local.example .env.local   # add your Supabase URL + publishable key
npm run dev
```

The public site works without Supabase. Forms, login and the portals need it.

## Set up Supabase

1. Create a project at supabase.com.
2. In the SQL editor, run these in order:
   1. `supabase/migrations/20261204000000_init.sql`
   2. `supabase/migrations/20261207000000_portals.sql` (dashboards, payments, mentorship, storage buckets…)
   3. `supabase/seed.sql` (programmes, Cohort 1, starter assessment questions)

   Or with the CLI: `supabase link` then `supabase db push`.
3. Auth → URL configuration: add `http://localhost:3000/auth/callback` (and your production URL) to Redirect URLs.
4. Existing administrators can sign in at `/admin-login` with their email. To create a new administrator, set server-only `ADMIN_USERNAME` and `ADMIN_EMAIL` in `.env.local`. Use a new email you control for password recovery. A generated address ending in `.invalid` cannot receive reset emails.
5. Run `node --env-file=.env.local scripts/create-admin.mjs` once in an interactive terminal with Node 22. Verify the displayed project before entering its Supabase secret key and the new password. Both prompts are hidden. The command only promotes a newly created user.
6. Set the same two alias variables on the deployment and restart the app. Keep the password and privileged key out of the app environment. Access still requires the Supabase admin role.

## What's here

| Area | Routes |
| --- | --- |
| Public site | `/`, `/about`, `/programmes`, `/programmes/[slug]`, `/learning-pathway`, `/projects`, `/career-centre`, `/resources`, `/contact`, `/verify` |
| Enrolment | `/enrol`: writes to `applications`; every status change queues an email in `email_outbox` |
| Auth | `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/auth/callback` |
| Public portfolio | `/portfolio/[username]` (live once an admin approves it; only verified projects) |
| Student portal | `/dashboard`: overview, programmes, learning materials + lesson player, live classes (join records attendance), assignments with file upload, skills assessment, projects, portfolio, mentorship, career readiness, certificates with QR, notifications, search, settings |
| Admin portal | `/admin`: overview, applications (status, notes, enrol into cohort), students, programmes and cohorts, courses/modules/lessons, live classes, instructors, mentors, assignments + grading, assessments question bank, project review, portfolios, certificates (eligibility, issue, revoke), payments, announcements, blog, reports + CSV export, platform settings |

`src/proxy.ts` refreshes the Supabase session and protects `/dashboard` and `/admin`.
Row Level Security is on for every table; roles live in `profiles.role`.

## Not built yet

- Sending emails from `email_outbox` (needs a Supabase Edge Function or worker with your email provider)
- Separate instructor, mentor and employer portals (admins do their jobs for now; the database rules for those roles are in place)
- Online card payments (payments are recorded by admins; no gateway)
- Per-cohort curriculum overrides (curriculum is per programme)
- Real testimonials (hidden until genuine, consented ones exist, per the brand guide)

## Design

Colours come from the DataForge brand guide (`src/app/globals.css`).
Type: Inter Tight (display), Instrument Serif italic (accent words), Inter (UI), JetBrains Mono (code).
