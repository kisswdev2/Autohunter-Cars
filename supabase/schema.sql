create table public.billing_customers (
 user_id uuid primary key references auth.users on delete cascade,
 customer_id text unique not null,
 created_at timestamptz default now() not null
);
alter table public.billing_customers enable row level security;
revoke all on public.billing_customers from public, anon, authenticated;
grant select,insert on public.billing_customers to service_role;
-- No client policies. Only the authenticated server route accesses billing records.

create table public.alert_attempts (
 user_id uuid references auth.users on delete cascade,
 hour_bucket bigint not null,
 channel text check(channel in ('Email','Telegram')),
 primary key(user_id,hour_bucket,channel)
);
alter table public.alert_attempts enable row level security;
revoke all on public.alert_attempts from public, anon, authenticated;
grant insert,select on public.alert_attempts to service_role;
