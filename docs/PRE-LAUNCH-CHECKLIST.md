# Pre-Launch Checklist

Work top to bottom. Everything in **0. Blockers** must be done before the site is public.
Store-specific values (name, currency, shipping rates, categories) live in
`config/stores/clothing.config.ts`. Check them there; don't hardcode them anywhere else.

---

## 0. Blockers

- [ ] **Rotate leaked credentials.** `URLs.txt` was committed in the initial commit and pushed to
      GitHub. It contains the Supabase database password and the **service-role key** (full
      bypass of Row Level Security). Removing the file does not remove it from git history.
  - [ ] Supabase → Project Settings → Database → **reset the database password**; update
        `DATABASE_URL` / `DIRECT_URL` everywhere.
  - [ ] Supabase → Project Settings → API → **rotate the JWT secret / API keys** (invalidates the
        leaked service-role and anon keys); update `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
  - [ ] Confirm the GitHub repo is **private**. If it was ever public, assume the keys were harvested.
  - [ ] Optional: purge the file from history (`git filter-repo --path URLs.txt --invert-paths`,
        then force-push). This only matters after rotation, because rotation is the actual fix.
- [ ] **Schedule stale-order cleanup.** The Vercel cron is gone, so cleanup runs in Postgres instead.
      Enable the `pg_cron` extension (Database → Extensions), then run
      `supabase/cron/cancel-stale-orders.sql` in the SQL Editor. It cancels unpaid orders older
      than 60 min every 15 min and releases their coupon uses. Confirm with `select * from cron.job;`.

## 1. Environment variables (Vercel → Settings → Environment Variables, Production)

| Variable | Notes |
|---|---|
| `DATABASE_URL` | Supabase **pooler** URL (port 6543). Runtime queries. |
| `DIRECT_URL` | Supabase **direct** URL (port 5432). **Required at build time**, because `prisma.config.ts` reads it during `prisma generate` (postinstall). If it's missing, the build fails. |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | The **new** anon key after rotation. |
| `NEXT_PUBLIC_APP_URL` | `https://<live-domain>`, no trailing slash. Drives canonicals, sitemap, robots, JSON-LD and PayHere return/notify URLs. |
| `PAYHERE_MERCHANT_ID` | Live merchant ID. |
| `PAYHERE_MERCHANT_SECRET` | Live secret for the live domain. |
| `PAYHERE_SANDBOX` | `false` in production. |
| `RESEND_API_KEY` | |
| `RESEND_FROM_EMAIL` | Address on a Resend-verified domain. |
| `RESEND_FROM_NAME` | Display name on emails. |
| `ADMIN_NOTIFICATION_EMAIL` | Receives new-order alerts. |
| `CRON_SECRET` | Long random string. Protects the manual cleanup endpoint. pg_cron doesn't need it, but without it the endpoint is open to anyone. |

- [ ] All of the above set for **Production**. Set them for Preview only if previews should work.
- [ ] `SUPABASE_SERVICE_ROLE_KEY` is **not** set. The app doesn't use it, so leave it out.
- [ ] Nothing secret is prefixed `NEXT_PUBLIC_`.

## 2. Database

- [ ] Run migrations against production: `pnpm prisma migrate deploy` (uses `DIRECT_URL`).
- [ ] Do **not** run `pnpm seed` against production unless you want the demo catalogue.
- [ ] Real products, prices, variant stock and images are loaded; demo/test orders removed.
- [ ] Every active product has at least one active variant with a price. Checkout and JSON-LD
      both use variant prices.
- [ ] Supabase automated backups are enabled (Pro plan) or a manual `pg_dump` has been taken.

## 3. Build & deploy

- [ ] `pnpm lint` and `pnpm build` pass locally.
- [ ] Vercel picks up `vercel.json`: Next.js, pnpm frozen-lockfile install, region `sin1`
      (next to the Supabase `ap-southeast-1` pooler).
- [ ] Production deployment is green and the function logs show no errors on first load.
- [ ] `next.config.ts` `images.remotePatterns` includes the production Supabase storage hostname.

## 4. Domain & security

- [ ] Custom domain added in Vercel and shows **Valid**. HTTPS certificate issued.
- [ ] `www` → apex (or the reverse) redirect configured. Only one canonical host.
- [ ] `NEXT_PUBLIC_APP_URL` matches that canonical host, and you redeployed after changing it.
- [ ] Response headers present (`curl -I https://<domain>`): `X-Content-Type-Options`,
      `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`.
- [ ] `/admin`, `/account`, `/checkout`, `/cart`, `/api`, `/auth` respond with `X-Robots-Tag: noindex`.
- [ ] `/admin` is unreachable for non-admin users (log in as a normal customer and try).
- [ ] `GET /api/cron/cancel-stale-orders` without the bearer token → **401**.

## 5. Payments (PayHere, LKR)

- [ ] PayHere account approved for **live** payments.
- [ ] Live domain added under PayHere → Settings → Domains & Credentials.
- [ ] `https://<domain>/api/payhere/notify` is publicly reachable (not behind auth).
- [ ] Real end-to-end test: place a small LKR order → PayHere success → order marked **PAID** →
      stock decremented → confirmation email received → refund it from PayHere.
- [ ] Cancel flow: abandon a payment → lands on `/checkout/cancel`, and the order stays unpaid.
- [ ] COD order (if enabled) creates the order and sends the admin notification.
- [ ] Coupon codes behave as expected, and an expired or over-limit code is rejected.

## 6. Email (Resend)

- [ ] Sending domain **Verified** in Resend (SPF + DKIM records at the registrar).
- [ ] Order confirmation, admin new-order and shipping-update emails all received, and not in spam.

## 7. Auth (Supabase)

- [ ] Authentication → URL Configuration: **Site URL** = live domain; **Redirect URLs** include
      `https://<domain>/**`.
- [ ] Sign up → confirmation email → log in → log out works on the live site.
- [ ] Forgot password → reset link → new password works.
- [ ] Supabase email templates / SMTP use the store's sender (not the default Supabase sender).

## 8. SEO

- [ ] `https://<domain>/robots.txt` lists the live sitemap URL and disallows private paths.
- [ ] `https://<domain>/sitemap.xml` lists live product, collection and category URLs with the live host.
- [ ] Product pages pass Google's Rich Results Test (Product + BreadcrumbList, LKR price/range).
- [ ] View source on a product, collection and category page: correct `<title>`, description,
      canonical and `og:image`.
- [ ] `/search?q=...` carries `noindex`.
- [ ] Domain verified in **Google Search Console** and sitemap submitted.
- [ ] PageSpeed Insights (mobile) on home, a listing and a product page: LCP image is the
      `priority` hero/product image, with no oversized image warnings.

## 9. Content & config

- [ ] `config/stores/clothing.config.ts`: store name, currency (`LKR`), locale, shipping
      `freeThreshold` / `flatRate` and categories are final.
- [ ] Legal pages reviewed: terms, privacy policy, returns policy, shipping info.
- [ ] Contact details / support email on the site are real and monitored.
- [ ] Favicon and social share image replaced with store branding.

## 10. Launch day

- [ ] Final production deploy from `main`; note the deployment ID so you can roll back
      (Vercel → Deployments → *Promote* a previous one).
- [ ] Place one real order right after launch and watch Vercel logs for the PayHere notify call.
- [ ] Check the stale-order cleanup job ran:
      `select * from cron.job_run_details order by start_time desc limit 5;`
