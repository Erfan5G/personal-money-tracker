-- Personal Money Tracker database schema.
-- Run this once in Supabase: Dashboard > SQL Editor > New query > paste > Run.
--
-- Every table has a user_id column and Row Level Security (RLS),
-- so each signed-in user can only read and change their own rows.

-- Categories: "Groceries", "Rent", "Salary", ...
create table categories (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  name       text not null,
  kind       text not null check (kind in ('income', 'expense')),
  icon       text,
  created_at timestamptz not null default now(),
  unique (user_id, name, kind)
);

-- Transactions: every income or expense you record.
-- Amounts are always positive; the category's kind says if it is in or out.
create table transactions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  category_id uuid references categories on delete set null,
  amount      numeric(12, 2) not null check (amount > 0),
  kind        text not null check (kind in ('income', 'expense')),
  occurred_on date not null default current_date,
  note        text,
  source      text not null default 'manual', -- 'manual', 'apple_pay', 'statement', 'email'
  created_at  timestamptz not null default now()
);
create index on transactions (user_id, occurred_on desc);

-- Budgets: how much you plan to spend per expense category each month.
create table budgets (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users on delete cascade,
  category_id   uuid not null references categories on delete cascade,
  monthly_limit numeric(12, 2) not null check (monthly_limit >= 0),
  unique (user_id, category_id)
);

-- Savings goals: e.g. "Emergency fund, $5,000 by 2027-06-01".
create table savings_goals (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users on delete cascade,
  name          text not null,
  target_amount numeric(12, 2) not null check (target_amount > 0),
  saved_amount  numeric(12, 2) not null default 0,
  target_date   date,
  created_at    timestamptz not null default now()
);

-- Let signed-in users reach these tables through the API.
-- (New Supabase projects don't grant this automatically.)
-- RLS below still limits them to their own rows.
grant select, insert, update, delete on categories, transactions, budgets, savings_goals to authenticated;

-- Row Level Security: one policy per table, "you can only touch your own rows".
alter table categories    enable row level security;
alter table transactions  enable row level security;
alter table budgets       enable row level security;
alter table savings_goals enable row level security;

create policy "own rows" on categories    for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own rows" on transactions  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own rows" on budgets       for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own rows" on savings_goals for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Give every new user a starter set of categories, so the app is useful right away.
create function public.create_default_categories()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into categories (user_id, name, kind, icon) values
    (new.id, 'Salary',        'income',  '💼'),
    (new.id, 'Other income',  'income',  '➕'),
    (new.id, 'Rent',          'expense', '🏠'),
    (new.id, 'Groceries',     'expense', '🛒'),
    (new.id, 'Eating out',    'expense', '🍔'),
    (new.id, 'Transport',     'expense', '🚗'),
    (new.id, 'Bills',         'expense', '💡'),
    (new.id, 'Shopping',      'expense', '🛍️'),
    (new.id, 'Entertainment', 'expense', '🎬'),
    (new.id, 'Other',         'expense', '📦');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.create_default_categories();

-- ---------------------------------------------------------------
-- Tap-to-pay capture (same as migrations/002_tap_payments.sql)
-- ---------------------------------------------------------------

-- A secret key per user. The Shortcut sends it instead of a password,
-- and you can make a new one in Settings if it ever leaks.
create table capture_keys (
  user_id    uuid primary key default auth.uid() references auth.users on delete cascade,
  key        text not null unique default replace(gen_random_uuid()::text, '-', ''),
  created_at timestamptz not null default now()
);

-- Purchases logged by the Shortcut that you haven't turned into
-- transactions yet. 'new' shows up in the app, then becomes 'added' or 'dismissed'.
create table pending_payments (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users on delete cascade,
  amount         numeric(12, 2) not null check (amount > 0),
  merchant       text,
  card           text,
  paid_at        timestamptz not null default now(),
  status         text not null default 'new' check (status in ('new', 'added', 'dismissed')),
  transaction_id uuid references transactions on delete set null
);
create index on pending_payments (user_id, status, paid_at desc);

grant select, insert, update, delete on capture_keys, pending_payments to authenticated;
-- The tap Edge Function (service_role) reads purchases to build the notification.
grant select on pending_payments to service_role;

alter table capture_keys     enable row level security;
alter table pending_payments enable row level security;
create policy "own rows" on capture_keys     for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own rows" on pending_payments for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Called by the Shortcut (not signed in, so it runs as 'anon').
-- It finds the user by their capture key and saves the purchase for them.
-- The amount comes in as text because Wallet sends things like "CA$12.34".
create function public.log_tap_payment(
  capture_key text,
  amount      text,
  merchant    text default null,
  card        text default null
)
returns uuid
language plpgsql
security definer set search_path = public
as $$
declare
  owner   uuid;
  cleaned text;
  new_id  uuid;
begin
  select user_id into owner from capture_keys where key = capture_key;
  if owner is null then
    raise exception 'Unknown capture key';
  end if;

  -- Keep digits, dots and commas, then treat a lone comma as the decimal point
  -- ("12,34") and any other commas as thousands separators ("1,234.50").
  cleaned := regexp_replace(amount, '[^0-9.,]', '', 'g');
  if cleaned like '%,%' and cleaned not like '%.%' and cleaned ~ ',\d{1,2}$' then
    cleaned := replace(cleaned, ',', '.');
  else
    cleaned := replace(cleaned, ',', '');
  end if;

  insert into pending_payments (user_id, amount, merchant, card)
  values (owner, cleaned::numeric, nullif(trim(merchant), ''), nullif(trim(card), ''))
  returning id into new_id;

  return new_id;
end;
$$;

revoke all on function public.log_tap_payment from public;
-- service_role is what the tap Edge Function runs as.
grant execute on function public.log_tap_payment to anon, authenticated, service_role;

-- ---------------------------------------------------------------
-- Push notifications (same as migrations/003_push_subscriptions.sql)
-- ---------------------------------------------------------------

create table push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  endpoint   text not null unique, -- the push service URL for this device
  p256dh     text not null,        -- device public key, used to encrypt messages
  auth       text not null,        -- device auth secret
  created_at timestamptz not null default now()
);

grant select, insert, update, delete on push_subscriptions to authenticated;
-- The tap Edge Function (service_role) reads these to send notifications
-- and deletes the ones the push service says are gone.
grant select, delete on push_subscriptions to service_role;

alter table push_subscriptions enable row level security;
create policy "own rows" on push_subscriptions for all using (user_id = auth.uid()) with check (user_id = auth.uid());
