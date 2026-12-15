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
