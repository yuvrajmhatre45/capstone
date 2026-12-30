I am building MediAssist AI, a hospital management system (Next.js, TypeScript, Tailwind, Supabase with RLS, Groq for receipt scanning, Razorpay-ready billing). I have attached the project zip. Read README.md and the code first and do not rebuild what works.

Built but never run: login, patient signup and portal, role-based navigation, admin dashboard, forms and lists for the main modules, receipt scanning with staff verification, schema, RLS, audit logs.

First, install it, run the type check and build, and fix all errors. Then add, one at a time:
1. Edit, delete and search on every module; validation; doctor availability slots; reschedule/cancel for patients.
2. Medical and lab report uploads with private access.
3. Printable invoices, patient receipt downloads, Razorpay with server-side verification, PDF receipt reading.
4. AI assistant that respects role permissions and never diagnoses or prescribes.
5. Staff role management, more charts, low-stock notices, UI polish.
6. Security tests of RLS per role, backups, deployment.


## Status (steps 1-6 written and tested locally)
`npm install`, `npm run typecheck`, `npm run build`, `npm test` pass; `npm audit` clean. SQL (schema, 002-010) and `supabase/tests/run.sh` pass on local Postgres 16. Browser tests for all roles passed against a local stand-in for Supabase (PostgREST with real RLS; auth and storage faked); Razorpay and Groq faked.
- 3: printable invoices and receipts, patient downloads, Razorpay checkout + server verification + webhook, text-PDF reading, sign out (`006.sql`).
- 4: `/assistant`, read-only, limited by the user's RLS session.
- 5: staff roles screen (`007.sql`), more charts, stock alerts, UI polish.
- Then: forgot/reset password (needs `APP_URL` and custom SMTP), paging past Supabase's row cap (`lib/all.ts`).
- After 6: AI usage limits (`009.sql`), Content-Security-Policy, admin refunds of online payments (`010.sql`, webhook also needs `refund.processed`).
- 6: RLS tests, `008.sql` (fixes staff being able to link a patient record to their own login), security headers, backup script, DEPLOY.md.
- Redesign: multipage public website (home, about, services, help, contact), patient portal split into four pages, grouped staff sidebar, phone menus. No SQL changes. Contact page reads optional `HOSPITAL_PHONE`, `HOSPITAL_EMAIL`, `HOSPITAL_ADDRESS`.
- Dashboard-style interface: icon sidebar, quick search (Ctrl+K), dashboard for every staff role, interactive charts and calendar, table filter and sort. Adds `lucide-react`; run `npm install`. No SQL changes.

Not done: nothing has run against real Supabase, Razorpay or Groq, and it is not deployed. No cash refunds. CSP (in next.config.mjs) not tried with the real Razorpay window. No independent security or DPDP review.
Next: follow DEPLOY.md with a test project and fix whatever differs from the stand-in.

Never expose secret keys, store card or UPI PIN data, or fake a feature. After each step give me an updated zip and an updated copy of this prompt.
