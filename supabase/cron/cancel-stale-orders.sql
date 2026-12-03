-- Stale-order cleanup, scheduled inside Postgres with pg_cron.
--
-- Replaces the old Vercel cron. Runs on any Supabase plan, needs no HTTP call
-- and no CRON_SECRET.
--
-- Setup (once per project):
--   1. Supabase Dashboard → Database → Extensions → enable "pg_cron".
--   2. Run this whole file in the SQL Editor. Re-running it is safe: the function is
--      replaced and the job is upserted by name.
--
-- Rules mirror app/api/cron/cancel-stale-orders/route.ts:
--   * only orders still PENDING / payment PENDING older than 60 minutes;
--   * COD orders are created as PROCESSING, so they are never touched;
--   * stock is only taken on successful payment, so no stock is restored;
--   * coupon uses taken when the unpaid order was created are released.

-- pg_cron must be enabled before cron.schedule() exists. Safe to re-run.
create extension if not exists pg_cron;

create or replace function public.cancel_stale_orders(
  stale_after interval default interval '60 minutes'
)
returns integer
language plpgsql
set search_path = public
as $$
declare
  cancelled_count integer;
begin
  with cancelled as (
    update orders
       set status = 'CANCELLED',
           "updatedAt" = now() at time zone 'utc'
     where status = 'PENDING'
       and "paymentStatus" = 'PENDING'
       and "createdAt" < (now() at time zone 'utc') - stale_after
    returning "couponCode"
  ),
  released as (
    -- Data-modifying CTEs always run, even though nothing selects from this one.
    update coupons c
       set "usedCount" = greatest(c."usedCount" - r.uses, 0),
           "updatedAt" = now() at time zone 'utc'
      from (
        select "couponCode" as code, count(*)::int as uses
          from cancelled
         where "couponCode" is not null
         group by "couponCode"
      ) r
     where c.code = r.code
  )
  select count(*) into cancelled_count from cancelled;

  return cancelled_count;
end;
$$;

-- Functions in `public` are callable through the Supabase REST API (rpc).
-- Lock this one down so only the database owner / pg_cron can run it.
revoke execute on function public.cancel_stale_orders(interval) from public, anon, authenticated;

-- Every 15 minutes. cron.schedule upserts by job name.
select cron.schedule(
  'cancel-stale-orders',
  '*/15 * * * *',
  $$select public.cancel_stale_orders()$$
);

-- Useful afterwards:
--   select * from cron.job;                                                   -- job registered?
--   select * from cron.job_run_details order by start_time desc limit 10;     -- recent runs
--   select public.cancel_stale_orders();                                      -- run once by hand
--   select cron.unschedule('cancel-stale-orders');                            -- remove the job
