-- Midgard Floor — Migration 003: Leaderboard, Profiles & Action Audit Logs
-- รองรับ: 1) อันดับด่าน 2) อันดับเลเวล 3) อันดับจำนวนเงิน (Zeny)

-- 1. เพิ่มคอลัมน์ดัชนีบน player_saves เพื่อคิวรี Leaderboard ได้เร็วโดยไม่ต้องแกะ JSONB
alter table public.player_saves
  add column if not exists highest_cleared_floor integer not null default 0,
  add column if not exists hero_level integer not null default 1,
  add column if not exists zeny bigint not null default 0;

create index if not exists idx_player_saves_floor
  on public.player_saves (highest_cleared_floor desc, hero_level desc);

create index if not exists idx_player_saves_level
  on public.player_saves (hero_level desc, highest_cleared_floor desc);

create index if not exists idx_player_saves_zeny
  on public.player_saves (zeny desc);

-- ซิงค์ข้อมูลเก่าที่มีอยู่แล้วใน save_data (JSONB) ขึ้นคอลัมน์ดัชนี
update public.player_saves
set
  highest_cleared_floor = coalesce((save_data->>'highestClearedFloor')::integer, 0),
  hero_level = coalesce((save_data->'hero'->>'level')::integer, 1),
  zeny = coalesce((save_data->'hero'->>'zeny')::bigint, 0)
where true;

-- 2. ตาราง profiles (ชื่อแสดงผลสาธารณะบน Leaderboard)
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'นักผจญภัย',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Anyone authenticated can read profiles" on public.profiles;
create policy "Anyone authenticated can read profiles"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = user_id);

grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;

-- 3. View สำหรับ Leaderboard (เปิดเฉพาะข้อมูลสาธารณะ ไม่เปิด save_data ของคนอื่น)
create or replace view public.leaderboard_view as
select
  ps.user_id,
  coalesce(p.display_name, 'นักผจญภัย') as display_name,
  ps.highest_cleared_floor,
  ps.hero_level,
  ps.zeny,
  ps.updated_at
from public.player_saves ps
left join public.profiles p on p.user_id = ps.user_id;

grant select on public.leaderboard_view to authenticated;

-- 4. ตาราง action_logs (Audit / Anti-Cheat Log — service_role และ admin เท่านั้น)
create table if not exists public.action_logs (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  action_type text not null check (
    action_type in (
      'upgrade_gear',
      'claim_offline',
      'salvage',
      'reset_save',
      'suspicious_delta'
    )
  ),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_action_logs_user_created
  on public.action_logs (user_id, created_at desc);

alter table public.action_logs enable row level security;

-- ผู้เล่นทั่วไปอ่าน/เขียนไม่ได้ เปิดเฉพาะ admin อ่านได้
drop policy if exists "Admins can read action logs" on public.action_logs;
create policy "Admins can read action logs"
  on public.action_logs for select
  to authenticated
  using (
    exists (
      select 1 from public.user_roles r
      where r.user_id = auth.uid() and r.role = 'admin'
    )
  );

grant select on public.action_logs to authenticated;
grant all on public.action_logs to service_role;