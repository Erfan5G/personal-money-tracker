-- Tap-to-pay capture: lets an iPhone Shortcut log Apple Pay purchases
-- the moment you tap, so the app can ask you to categorize them.
-- Run once in Supabase: Dashboard > SQL Editor > New query > paste > Run.
-- (Already included in schema.sql for brand new projects.)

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
