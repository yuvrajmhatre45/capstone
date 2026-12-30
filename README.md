# MediAssist AI

    app/(site)              public pages (home, about, services, help, contact) and sign-in, registration, password reset
    components              menus and the staff and patient page frames
    app/dashboard           staff screens
    app/portal              patient pages: overview, appointments, records, bills (online payment)
    app/invoice, app/receipt  printable pages
    app/api/razorpay        payment webhook
    lib/                    Supabase client, roles, validation, Razorpay (server only)
    middleware.ts           requires sign-in
    supabase/*.sql          tables, RLS, audit logs, storage
    supabase/tests          per-role RLS tests
    scripts/backup.sh       database backup (see DEPLOY.md)

## Setup
1. Create a Supabase project. In the SQL editor run `schema.sql`, `002.sql`, `003.sql`, `004.sql`, `005.sql`, `006.sql`, `007.sql`, `008.sql`, `009.sql`, `010.sql`, once each, in that order.
2. Copy `.env.example` to `.env.local`; add the project URL and anon key. For receipt scanning add `GROQ_API_KEY` and `GROQ_MODEL`.
3. Add a user under Authentication, then run:
   `update profiles set role='super_admin' where id='<user id>';`
4. `npm install`, then `npm run dev`.

## Assistant
`/assistant` needs `GROQ_API_KEY` and a model. It answers from appointments, doctor hours, bills, beds and stock that the user's role can already read. It cannot change anything. Its medical-advice filter is English keywords plus model instructions, so it is not a guarantee. Each user gets 20 questions (and staff 60 receipt scans) per 10 minutes (`009.sql`). The model behaviour has not been tested against the real service.

## Online payments (optional)
Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` (test keys first) and `SUPABASE_SERVICE_ROLE_KEY`. The service key bypasses RLS: keep it server-side and never prefix it with `NEXT_PUBLIC_`. Without all three, patients see "pay at the billing desk".
- In Razorpay, turn on automatic capture.
- Add a webhook for `payment.captured` and `refund.processed` to `https://<your site>/api/razorpay/webhook` and set the same secret as `RAZORPAY_WEBHOOK_SECRET`. It records payments when the patient closes the page early.

## Checks
`npm run typecheck`, `npm run build`, `npm test`, `supabase/tests/run.sh` (needs a throwaway local Postgres; never point it at your real project).

## Known limits
- Never run against a real Supabase, Razorpay or Groq account.
- Refunds: admins can refund what is left of an online payment (Payments screen). Partial refunds made in the Razorpay dashboard are recorded by the webhook. Cash and desk refunds are not handled. A refund reopens the bill if it is no longer covered, so correct the invoice total too when a charge is cancelled. A bill paid twice shows "Overpaid".
- Invoices are not GST tax invoices.
- Scanned (image-only) PDF receipts must be typed in or re-scanned as a photo. Receipt details are sent to Groq.

Deployment and backups: `DEPLOY.md`.

Use only sample data until security testing and a privacy (DPDP Act) review are done.
