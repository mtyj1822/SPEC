-- Midgard Floor — Strict Online RLS (Server-Authoritative)
-- Client อ่าน (SELECT) เซฟตัวเองได้เท่านั้น ห้าม INSERT/UPDATE เอง (ต้องผ่าน Edge Functions เท่านั้น)

drop policy if exists "Users can insert own save" on public.player_saves;
drop policy if exists "Users can update own save" on public.player_saves;

revoke insert, update, delete on public.player_saves from authenticated;
grant select on public.player_saves to authenticated;
