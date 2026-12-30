# Deploying MediAssist AI

This has been tested only on a local stand-in. Deploy a test copy with sample data first.

## 1. Supabase
1. Create a project (choose a region in India, e.g. Mumbai).
2. SQL editor: run `supabase/schema.sql`, then `002.sql` to `010.sql` in order, once each. If you ran some before, run only the new ones. Do not skip `008.sql`: it is a security fix.
3. Authentication settings: set Site URL to your web address, keep email confirmation on, set a minimum password length of 8 or more.
- **Email (required for real users):** set up your own SMTP server under Authentication. The built-in one only sends to your project team, so patients would get no confirmation or reset emails.
- **Password reset:** set `APP_URL` in the web app, and add `<APP_URL>/auth/confirm` to the allowed redirect URLs. With the default email template the link works only in the browser that asked for it. To work on any device, change the "Reset password" template link to `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`.
4. Add your own user under Authentication, then: `update profiles set role='super_admin' where id='<user id>';`
5. Turn on multi-factor login for your Supabase, hosting and Razorpay accounts.

## 2. Web app (Vercel or any Node 22 host)
- Import the repository; build command `npm run build`.
- Add the variables from `.env.example` in the host's settings. Only the two `NEXT_PUBLIC_` ones are sent to browsers. Never commit `.env.local`.
- Without a host like Vercel: `npm ci && npm run build && npm start` behind HTTPS.

## 3. Razorpay (optional)
Use test keys until a test payment marks a bill paid and appears once. Turn on automatic capture and add the `payment.captured` and `refund.processed` webhook (see README). Make one test refund too.

## 4. Backups
- Check what your Supabase plan includes for automatic backups; do not assume it covers you.
- Database: `DATABASE_URL='...' ./scripts/backup.sh` (needs `pg_dump` at least as new as the server). Store copies encrypted, off this machine.
- Files in the `documents` bucket (receipts, reports) are not in the dump. Download them separately, for example with the Supabase CLI or the S3-compatible storage endpoint.
- Restore: the script was checked only against local Postgres. A new Supabase project already has `auth` and `storage` schemas, so practise a restore on a spare project before you rely on it.

## 5. Before real patient data
- [ ] Sign in as each role on the deployed site and try to open another role's pages.
- [ ] Upload and open a report as doctor and patient; confirm a second patient cannot.
- [ ] One Razorpay test payment; one Groq receipt scan and assistant question.
- [ ] Restore a backup once.
- [ ] Register and reset a password with an email address outside your team.
- [ ] Check Supabase sign-in rate limits; add a CAPTCHA if the site is public.
- [ ] Open a Razorpay test checkout with the browser console open: no Content-Security-Policy errors.
- [ ] Privacy review (DPDP Act): consent, retention, deletion, and sending receipt and assistant data to Groq.
- [ ] An independent security review.
