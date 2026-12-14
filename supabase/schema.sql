-- Tanjung Pura Heritage Eco-Trail
-- Jalankan seluruh skrip ini melalui Supabase Dashboard > SQL Editor.
-- Anonymous Sign-Ins juga harus diaktifkan pada Authentication > Sign In / Providers.

create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 1 and 100),
  email text not null check (char_length(trim(email)) between 3 and 254),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tour_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  stop_id text not null check (char_length(trim(stop_id)) between 1 and 80),
  stop_name text not null check (char_length(trim(stop_name)) between 1 and 200),
  rating text check (rating is null or rating in ('Sangat suka', 'Suka', 'Biasa', 'Kurang')),
  message text check (message is null or char_length(message) <= 500),
  created_at timestamptz not null default now(),
  constraint tour_feedback_rating_or_message check (
    rating is not null or nullif(trim(message), '') is not null
  ),
  constraint tour_feedback_one_per_user_stop unique (user_id, stop_id)
);

create index if not exists idx_tour_feedback_stop_id
  on public.tour_feedback (stop_id);

create index if not exists idx_tour_feedback_user_id
  on public.tour_feedback (user_id);

alter table public.profiles enable row level security;
alter table public.tour_feedback enable row level security;

grant usage on schema public to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert on public.tour_feedback to authenticated;

drop policy if exists "Pengguna membaca profil sendiri" on public.profiles;
create policy "Pengguna membaca profil sendiri"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Pengguna membuat profil sendiri" on public.profiles;
create policy "Pengguna membuat profil sendiri"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Pengguna memperbarui profil sendiri" on public.profiles;
create policy "Pengguna memperbarui profil sendiri"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Pengguna mengirim masukan atas nama sendiri" on public.tour_feedback;
create policy "Pengguna mengirim masukan atas nama sendiri"
  on public.tour_feedback for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Pengguna membaca masukan sendiri" on public.tour_feedback;
create policy "Pengguna membaca masukan sendiri"
  on public.tour_feedback for select to authenticated
  using ((select auth.uid()) = user_id);
