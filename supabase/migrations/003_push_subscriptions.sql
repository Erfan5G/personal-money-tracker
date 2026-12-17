-- Push notifications: each phone or browser that turned on notifications
-- in Settings gets a row here. The "tap" Edge Function reads them to send
-- "Add $6.45 at Starbucks?" right after you pay.
-- Run once in Supabase: Dashboard > SQL Editor > New query > paste > Run.
-- (Already included in schema.sql for brand new projects.)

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
