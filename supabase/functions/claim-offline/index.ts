// Supabase Edge Function: คำนวณและรับรางวัลฟาร์มออฟไลน์โดยอ้างอิง Server Clock
// Deploy: supabase functions deploy claim-offline
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const FREE_CAP_SECONDS = 3600;
const PASS_CAP_SECONDS = 28800;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }

  const url = Deno.env.get('SUPABASE_URL')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(url, serviceKey);

  const token = authHeader.replace('Bearer ', '');
  const { data: userRes, error: userErr } = await supabase.auth.getUser(token);
  if (userErr || !userRes.user) {
    return new Response(JSON.stringify({ error: 'Invalid token' }), { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }

  const userId = userRes.user.id;
  const [{ data: saveRow, error: saveErr }, { data: hasPass }] = await Promise.all([
    supabase.from('player_saves').select('save_data, last_server_seen_at').eq('user_id', userId).single(),
    supabase.rpc('has_active_monthly_pass', { p_user_id: userId }),
  ]);

  if (saveErr || !saveRow) {
    return new Response(JSON.stringify({ error: 'Save not found' }), { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }

  const now = Date.now();
  const lastSeenMs = new Date(saveRow.last_server_seen_at).getTime();
  const rawElapsed = Math.max(0, (now - lastSeenMs) / 1000);
  const capSeconds = hasPass ? PASS_CAP_SECONDS : FREE_CAP_SECONDS;
  const seconds = Math.min(rawElapsed, capSeconds);

  const sd = saveRow.save_data as Record<string, any> | null;
  const highestClearedFloor = Math.max(0, Math.floor(Number(sd?.highestClearedFloor ?? 0)));
  const heroLevel = Math.max(1, Math.floor(Number(sd?.hero?.level ?? 1)));
  const zeny = Math.max(0, Math.floor(Number(sd?.hero?.zeny ?? 0)));
  const nowIso = new Date(now).toISOString();

  // อัปเดต last_server_seen_at ทันทีเพื่อป้องกันการกดรับซ้ำ (Double Claim) พร้อมซิงค์คอลัมน์ Leaderboard
  await Promise.all([
    supabase
      .from('player_saves')
      .update({
        highest_cleared_floor: highestClearedFloor,
        hero_level: heroLevel,
        zeny,
        last_server_seen_at: nowIso,
        updated_at: nowIso,
      })
      .eq('user_id', userId),
    supabase.from('action_logs').insert({
      user_id: userId,
      action_type: 'claim_offline',
      payload: {
        elapsedSeconds: seconds,
        capSeconds,
        capped: rawElapsed >= capSeconds,
        isMonthlyPass: Boolean(hasPass),
      },
    }),
  ]);

  return new Response(
    JSON.stringify({
      ok: true,
      serverNow: now,
      elapsedSeconds: seconds,
      capSeconds,
      capped: rawElapsed >= capSeconds,
      isMonthlyPass: Boolean(hasPass),
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
  );
});
