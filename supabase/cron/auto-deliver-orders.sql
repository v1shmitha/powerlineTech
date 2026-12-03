-- Auto-confirm delivery, scheduled inside Postgres with pg_cron.
--
-- Customers can press "I've received my order" on a SHIPPED order. Orders they
-- never confirm are marked DELIVERED automatically 7 days after shipping.
--
-- Setup (once per project, with pg_cron already enabled for cancel-stale-orders.sql):
--   Run this whole file in the Supabase SQL Editor. Re-running it is safe: the
--   function is replaced and the job is upserted by name.
--
-- Rules mirror app/api/cron/auto-deliver-orders/route.ts:
--   * only orders with status SHIPPED;
--   * "shipped" = "shippedAt" (older orders without it fall back to "updatedAt");
--   * "deliveredAt" is set so the refund window starts from the delivery date;
--   * payment status is not changed (COD cash is recorded by the store in the admin).

-- pg_cron must be enabled before cron.schedule() exists. Safe to re-run.
create extension if not exists pg_cron;

create or replace function public.auto_deliver_orders(
  deliver_after interval default interval '7 days'
)
returns integer
language plpgsql
set search_path = public
as $$
declare
  delivered_count integer;
begin
  with delivered as (
    update orders
       set status = 'DELIVERED',
           "deliveredAt" = now() at time zone 'utc',
           "updatedAt" = now() at time zone 'utc'
     where status = 'SHIPPED'
       and coalesce("shippedAt", "updatedAt") < (now() at time zone 'utc') - deliver_after
    returning id
  )
  select count(*) into delivered_count from delivered;

  return delivered_count;
end;
$$;

-- Lock it down so only the database owner / pg_cron can run it (not the REST API).
revoke execute on function public.auto_deliver_orders(interval) from public, anon, authenticated;

-- Once a day at 02:15 UTC (07:45 Sri Lanka time). cron.schedule upserts by job name.
select cron.schedule(
  'auto-deliver-orders',
  '15 2 * * *',
  $$select public.auto_deliver_orders()$$
);

-- Useful afterwards:
--   select * from cron.job;                                                   -- job registered?
--   select * from cron.job_run_details order by start_time desc limit 10;     -- recent runs
--   select public.auto_deliver_orders();                                      -- run once by hand
--   select cron.unschedule('auto-deliver-orders');                            -- remove the job
