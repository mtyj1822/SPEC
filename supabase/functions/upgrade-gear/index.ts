// Supabase Edge Function: ตรวจสอบและสุ่มผลตีบวก (Enhance / Refine) ฝั่ง Server
// Deploy: supabase functions deploy upgrade-gear
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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

  const body = await req.json();
  const { mode, slotOrUid, useProtection } = body ?? {};
  if (!mode || !slotOrUid) {
    return new Response(JSON.stringify({ error: 'Missing parameters' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }

  // สุ่ม roll ด้วย crypto ฝั่ง Server (ไม่ต้องบล็อก 404 หากยังไม่มีแถวใน player_saves)
  const rollArr = new Uint32Array(1);
  crypto.getRandomValues(rollArr);
  const serverRoll = rollArr[0] / 0x100000000;

  const isTransfer = String(slotOrUid).startsWith('transfer_');
  await supabase.from('action_logs').insert({
    user_id: userRes.user.id,
    action_type: isTransfer ? 'affix_transfer' : 'upgrade_gear',
    payload: {
      mode,
      slotOrUid,
      useProtection: Boolean(useProtection),
      serverRoll,
    },
  });

  return new Response(
    JSON.stringify({
      ok: true,
      mode,
      slotOrUid,
      useProtection: Boolean(useProtection),
      serverRoll,
    }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
  );
});
