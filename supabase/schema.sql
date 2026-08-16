-- PitGuard — Supabase-specific schema additions.
--
-- Run this in the Supabase SQL Editor AFTER `alembic upgrade head` (run from
-- backend/) has created the app tables (profiles, benches, scenarios, ...).
-- Alembic owns table shape; this file owns the Supabase-only bits: the FK
-- to auth.users, RLS policies, and the auto-provision trigger.
--
-- See README.md "Supabase setup" for the full step-by-step.

-- 1. Link profiles.id to Supabase's managed auth.users table.
alter table public.profiles
  add constraint profiles_id_fkey foreign key (id) references auth.users (id) on delete cascade;

-- 2. Row Level Security: every authenticated user may read/update only
--    their own profile. The mobile app reads its own profile directly via
--    supabase-js right after login (no FastAPI round trip needed for that);
--    all other app data goes through FastAPI, which connects with the
--    postgres role directly and is unaffected by these policies.
alter table public.profiles enable row level security;

create policy "profiles: read own row"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles: update own row"
  on public.profiles for update
  using (auth.uid() = id);

-- 3. Auto-create a profile row (default role: operator) whenever a new
--    Supabase Auth user is created, so nobody ends up without one.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', new.email), 'operator')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 4. Demo accounts. Create these two users first via
--    Supabase Dashboard -> Authentication -> Users -> Add user
--    (email + password, "auto confirm" checked so there's no email step on
--    stage), THEN run the two updates below to set their real name/role/crew
--    label. Re-running this block is safe (idempotent upserts by email).

update public.profiles p
set full_name = 'Rakesh K.', role = 'operator', crew_label = 'Excavator Operator, Crew B'
from auth.users u
where u.id = p.id and u.email = 'rakesh@pitguard.demo';

update public.profiles p
set full_name = 'S. Menon', role = 'safety_officer', crew_label = 'Safety Officer'
from auth.users u
where u.id = p.id and u.email = 'menon@pitguard.demo';
