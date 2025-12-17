# HOSTFLOW Inspector (MVP)

Mobile-first web app (PWA-style):
- Turnover checklist per job
- Notes + photos per item
- Finalize → score + branded PDF report
- Auto-email PDF link to host (Resend)

## 1) Setup (local)

```bash
npm i
cp .env.example .env.local
npm run dev
```

Open: http://localhost:3000

## 2) Supabase setup

1) Create a Supabase project
2) Run `supabase_schema.sql` in SQL Editor
3) Create Storage buckets:
   - `job-photos`  (public)
   - `job-reports` (public)

4) Create Auth users (Email/Password) for you + cleaners:
   Supabase Dashboard → Authentication → Users → Add user

5) Add env vars in `.env.local`:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

## 3) Email (optional)

Create a Resend account + API key.
Set:
- `RESEND_API_KEY`
- `REPORT_FROM_EMAIL` (must be verified domain/sender in Resend)
- `REPORT_CC_EMAIL` (optional)

If you don't set Resend, the app will still generate + upload the PDF and save the link on the job.

## 4) Try it fast

- Login
- Click **Create demo job**
- Open checklist → mark Pass/Fail, add notes/photos → Save
- Click **Finalize & Send PDF**

## Notes / next upgrades
- Add manager approval step before sending
- Add customer portal link (view report without login)
- Add scheduling/assignment + push notifications
- Add cleaner performance tracking (avg score, time-on-site)
