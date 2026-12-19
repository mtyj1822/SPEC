-- Midgard Floor — Migration 004: T10 Equipment, Slot-bound Enhance & Affix Transfer RPC

-- 1. ตาราง character_slots (Enhance Slot-bound +0..+100)
create table if not exists public.character_slots (
  user_id uuid not null references auth.users(id) on delete cascade,
  slot text not null check (slot in ('weapon', 'armor', 'offhand', 'accessory', 'wing', 'hat', 'pants')),
  enhance_level integer not null default 0 check (enhance_level >= 0 and enhance_level <= 100),
  updated_at timestamptz not null default now(),
  primary key (user_id, slot)
);

alter table public.character_slots enable row level security;

drop policy if exists "Users can read own character_slots" on public.character_slots;
create policy "Users can read own character_slots"
  on public.character_slots for select
  to authenticated
  using (auth.uid() = user_id);

grant select on public.character_slots to authenticated;
grant all on public.character_slots to service_role;

-- 2. ตาราง item_instances (Item-bound Refine +0..+40 & 3 Affixes)
create table if not exists public.item_instances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null,
  slot text not null check (slot in ('weapon', 'armor', 'offhand', 'accessory', 'wing', 'hat', 'pants')),
  tier integer not null default 1 check (tier >= 1 and tier <= 10),
  refine_level integer not null default 0 check (refine_level >= 0 and refine_level <= 40),
  affixes jsonb not null default '[]'::jsonb,
  is_equipped boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_item_instances_user
  on public.item_instances (user_id, is_equipped);

alter table public.item_instances enable row level security;

drop policy if exists "Users can read own item_instances" on public.item_instances;
create policy "Users can read own item_instances"
  on public.item_instances for select
  to authenticated
  using (auth.uid() = user_id);

grant select on public.item_instances to authenticated;
grant all on public.item_instances to service_role;

-- 3. ขยาย action_logs ให้รองรับ 'craft' และ 'affix_transfer'
alter table public.action_logs
  drop constraint if exists action_logs_action_type_check;

alter table public.action_logs
  add constraint action_logs_action_type_check check (
    action_type in (
      'upgrade_gear',
      'claim_offline',
      'salvage',
      'reset_save',
      'suspicious_delta',
      'craft',
      'affix_transfer'
    )
  );

-- 4. RPC ย้ายออฟชัน (Affix Transfer — แบบ B) พร้อม SELECT ... FOR UPDATE ป้องกัน Race Condition
create or replace function public.transfer_affix(
  p_user_id uuid,
  p_target_id uuid,
  p_donor_id uuid,
  p_roll double precision
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target public.item_instances%rowtype;
  v_donor public.item_instances%rowtype;
  v_save public.player_saves%rowtype;
  v_mat_cost integer;
  v_zold_cost bigint;
  v_owned_mat integer;
  v_success boolean;
  v_new_save jsonb;
begin
  if p_target_id = p_donor_id then
    return jsonb_build_object('ok', false, 'error', 'Target and Donor must be different');
  end if;

  -- ล็อกแถว Target, Donor และ player_saves ตามลำดับเพื่อป้องกัน Race Condition
  select * into v_target from public.item_instances
    where id = p_target_id and user_id = p_user_id for update;
  select * into v_donor from public.item_instances
    where id = p_donor_id and user_id = p_user_id for update;
  select * into v_save from public.player_saves
    where user_id = p_user_id for update;

  if v_target.id is null or v_donor.id is null or v_save.user_id is null then
    return jsonb_build_object('ok', false, 'error', 'Item or save not found');
  end if;
  if v_target.is_equipped or v_donor.is_equipped then
    return jsonb_build_object('ok', false, 'error', 'Must unequip both Target and Donor first');
  end if;
  if v_target.tier <> v_donor.tier then
    return jsonb_build_object('ok', false, 'error', 'Tier mismatch');
  end if;

  v_mat_cost := v_target.tier;
  v_zold_cost := 5000::bigint * v_target.tier * v_target.tier;
  v_owned_mat := coalesce((v_save.save_data->'hero'->'materials'->>'mat_transfer_boss')::integer, 0);

  if v_owned_mat < v_mat_cost then
    return jsonb_build_object('ok', false, 'error', 'Not enough mat_transfer_boss');
  end if;
  if v_save.zeny < v_zold_cost then
    return jsonb_build_object('ok', false, 'error', 'Not enough Zold');
  end if;

  -- หักวัสดุ + Zold และลบ Donor ทุกกรณี
  v_new_save := jsonb_set(
    jsonb_set(
      v_save.save_data,
      '{hero,materials,mat_transfer_boss}',
      to_jsonb(v_owned_mat - v_mat_cost)
    ),
    '{hero,zeny}',
    to_jsonb(v_save.zeny - v_zold_cost)
  );

  update public.player_saves
  set save_data = v_new_save,
      zeny = v_save.zeny - v_zold_cost,
      updated_at = now()
  where user_id = p_user_id;

  delete from public.item_instances where id = p_donor_id;

  v_success := (p_roll * 100.0) < 50.0;
  if v_success then
    update public.item_instances
    set affixes = v_donor.affixes,
        updated_at = now()
    where id = p_target_id;
  end if;

  insert into public.action_logs (user_id, action_type, payload)
  values (
    p_user_id,
    'affix_transfer',
    jsonb_build_object(
      'targetId', p_target_id,
      'donorId', p_donor_id,
      'tier', v_target.tier,
      'success', v_success,
      'matCost', v_mat_cost,
      'zoldCost', v_zold_cost
    )
  );

  return jsonb_build_object('ok', true, 'success', v_success);
end;
$$;

revoke all on function public.transfer_affix(uuid, uuid, uuid, double precision) from public;
grant execute on function public.transfer_affix(uuid, uuid, uuid, double precision) to service_role;
