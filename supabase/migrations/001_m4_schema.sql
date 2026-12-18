-- Midgard Floor — Milestone 4 Schema (Supabase)
-- ตาราง: player_saves, user_subscriptions, user_roles

-- 1. เซฟเกมบน Cloud (รองรับ Save v5+)
create table if not exists public.player_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  save_version integer not null default 5,
  save_data jsonb not null,
  last_server_seen_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.player_saves enable row level security;

create policy "Users can read own save"
  on public.player_saves for select
  using (auth.uid() = user_id);

create policy "Users can insert own save"
  on public.player_saves for insert
  with check (auth.uid() = user_id);

create policy "Users can update own save"
  on public.player_saves for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 2. สิทธิ์แพ็ครายเดือน (Monthly Pass 8 ชม.) — ฝั่ง Client อ่านได้อย่างเดียว ห้ามแก้ไขเอง
create table if not exists public.user_subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'monthly_pass')),
  expires_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.user_subscriptions enable row level security;

create policy "Users can read own subscription"
  on public.user_subscriptions for select
  using (auth.uid() = user_id);

-- 3. สิทธิ์ผู้ใช้งาน (player / admin) — ฝั่ง Client อ่านได้อย่างเดียว
create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'player' check (role in ('player', 'admin')),
  updated_at timestamptz not null default now()
);

alter table public.user_roles enable row level security;

create policy "Users can read own role"
  on public.user_roles for select
  using (auth.uid() = user_id);

-- สิทธิ์ระดับตารางสำหรับ role authenticated (ทำงานคู่กับ RLS)
grant usage on schema public to authenticated;
grant select, insert, update on public.player_saves to authenticated;
grant select on public.user_subscriptions to authenticated;
grant select on public.user_roles to authenticated;

-- Helper ฝั่ง Server/RPC
create or replace function public.has_active_monthly_pass(p_user_id uuid)
returns boolean
language sql
stable
security definer
as $$
  select exists (
    select 1
    from public.user_subscriptions s
    where s.user_id = p_user_id
      and s.plan = 'monthly_pass'
      and (s.expires_at is null or s.expires_at > now())
  );
$$;
