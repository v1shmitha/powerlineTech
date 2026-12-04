-- Daily deletion of refund evidence photos 90 days after a refund closes.
--
-- Files in Supabase Storage must be deleted through the Storage API, so this
-- job calls the app's /api/cron/purge-refund-photos endpoint over HTTPS using
-- pg_net. Run AFTER the site is live on its real domain.
--
-- Before running, replace the two placeholders below:
--   YOUR_DOMAIN       → e.g. powerline.lk  (no https://, no trailing slash)
--   YOUR_CRON_SECRET  → the same value as CRON_SECRET in the hosting env vars
--
-- Re-running is safe: the job is upserted by name.

create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Daily at 03:00 UTC (08:30 Sri Lanka time).
select cron.schedule(
  'purge-refund-photos',
  '0 3 * * *',
  $$
  select net.http_get(
    url := 'https://YOUR_DOMAIN/api/cron/purge-refund-photos',
    headers := jsonb_build_object('Authorization', 'Bearer YOUR_CRON_SECRET'),
    timeout_milliseconds := 30000
  );
  $$
);

-- Useful afterwards:
--   select * from cron.job where jobname = 'purge-refund-photos';
--   select * from cron.job_run_details order by start_time desc limit 5;
--   select * from net._http_response order by created desc limit 5;   -- HTTP results
--   select cron.unschedule('purge-refund-photos');
