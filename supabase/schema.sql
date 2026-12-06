-- =========================================================================
--  Trailhead India — database schema for accounts, roles and bookings
-- -------------------------------------------------------------------------
--  Run this once in your Supabase project:
--    Supabase dashboard → SQL Editor → New query → paste → Run.
--
--  It creates:
--    public.profiles  — one row per account, with a role of customer or admin
--    public.bookings  — one row per online booking, owned by the account
--
--  Then it turns on Row Level Security so that:
--    * a customer can read and update only their own profile (and cannot
--      promote themselves, because the role column is not writable)
--    * a customer can see only their own bookings
--    * an admin can see every booking
--    * a signed-out visitor (anon) can reach nothing
--
--  This is the part that actually enforces "only admins", not the UI.
-- =========================================================================

-- ------------------------------------------------------------------ profiles
create table if not exists public.profiles (
  id          uuid primary key references auth.users on delete cascade,
  full_name   text,
  phone       text,
  role        text not null default 'customer' check (role in ('customer', 'admin')),
  created_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Create a profile automatically whenever someone signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'phone', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- A signed-in user may read their own profile.
drop policy if exists "read own profile" on public.profiles;
create policy "read own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

-- A signed-in user may update their own profile.
-- The UPDATE grant below is column-level, so `role` cannot be changed here.
drop policy if exists "update own profile" on public.profiles;
create policy "update own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

revoke all on public.profiles from anon;
revoke all on public.profiles from authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

-- ------------------------------------------------------------------ bookings
create table if not exists public.bookings (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references auth.users on delete set null,
  reference     text not null unique,
  trek_id       text not null,
  trek_name     text not null,
  departure     date,
  travellers    int  not null default 1 check (travellers > 0),
  total         int  not null default 0,
  advance       int  not null default 0,
  full_name     text not null,
  email         text not null,
  phone         text,
  city          text,
  experience    text,
  emergency     text,
  notes         text,
  status        text not null default 'requested'
                check (status in ('requested', 'confirmed', 'paid', 'cancelled')),
  created_at    timestamptz not null default now()
);

create index if not exists bookings_user_idx on public.bookings (user_id);
create index if not exists bookings_departure_idx on public.bookings (departure);

alter table public.bookings enable row level security;

-- A signed-in traveller may create a booking for themselves only.
drop policy if exists "create own booking" on public.bookings;
create policy "create own booking"
  on public.bookings for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

-- …and read back only their own.
drop policy if exists "read own bookings" on public.bookings;
create policy "read own bookings"
  on public.bookings for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- Admins see everything.
drop policy if exists "admins read all bookings" on public.bookings;
create policy "admins read all bookings"
  on public.bookings for select
  to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'admin'
    )
  );

revoke all on public.bookings from anon;
grant select, insert on public.bookings to authenticated;

-- =========================================================================
--  MAKE YOURSELF THE ADMIN
-- -------------------------------------------------------------------------
--  1. Sign up once on the site with the email you want to use.
--  2. Run this, with your email in place of the address below.
-- =========================================================================
-- update public.profiles
--    set role = 'admin'
--  where id = (select id from auth.users where email = 'you@example.com');

-- Verify it worked:
-- select u.email, p.role from public.profiles p join auth.users u on u.id = p.id order by p.created_at;
