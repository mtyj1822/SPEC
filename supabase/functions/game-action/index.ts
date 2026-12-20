import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function extractLeaderboardFields(saveData: any) {
  return {
    highest_cleared_floor: Math.max(0, Math.floor(Number(saveData?.highestClearedFloor ?? 0))),
    hero_level: Math.max(1, Math.floor(Number(saveData?.hero?.level ?? 1))),
    zeny: Math.max(0, Math.floor(Number(saveData?.hero?.zeny ?? 0))),
  };
}

async function logAction(
  supabase: ReturnType<typeof createClient>,
  userId: string,
  actionType: 'upgrade_gear' | 'claim_offline' | 'salvage' | 'reset_save' | 'suspicious_delta' | 'craft' | 'affix_transfer',
  payload: Record<string, unknown>,
) {
  await supabase.from('action_logs').insert({
    user_id: userId,
    action_type: actionType,
    payload,
  });
}

function createFreshSave(now: number) {
  const stats = { str: 1, agi: 1, vit: 1, int: 1, dex: 1, luk: 1 };
  const allSkills = ['slash', 'cleave', 'berserk_aura', 'arrow', 'arrow_shower', 'fire_bolt', 'thunder_storm', 'heal', 'blessing'];
  const autoSkill = Object.fromEntries(allSkills.map((id) => [id, true]));
  const materials = {
    mat_enhance: 0, mat_transfer_boss: 0,
    mat_enhance_t1: 0, mat_enhance_t2: 0, mat_enhance_t3: 0,
    ore_ori_t1: 0, ore_ori_t2: 0, ore_ori_t3: 0, ore_ori_t4: 0,
    ore_eru_t1: 0, ore_eru_t2: 0, ore_eru_t3: 0, ore_eru_t4: 0,
    mat_protection: 0,
  };
  return {
    saveVersion: 7,
    lastSeenAt: now,
    hero: {
      level: 1, exp: 0, jobLevel: 1, jobExp: 0, statPoints: 0, skillPoints: 0,
      stats, hp: 130, mp: 45, zeny: 0, potions: 20, bluePotions: 0,
      equipped: { weapon: null, armor: null, offhand: null, accessory: null, wing: null, hat: null, pants: null },
      slotEnhanceLevels: { weapon: 0, armor: 0, offhand: 0, accessory: 0, wing: 0, hat: 0, pants: 0 },
      inventory: [], materials,
      unlockedSkills: ['slash', 'arrow', 'heal'],
      equippedSkills: ['slash', 'arrow', 'heal', null],
      skillLevels: { slash: 1, arrow: 1, heal: 1 },
    },
    currentFloor: 1,
    floorKills: 0,
    highestClearedFloor: 0,
    floorRecords: {},
    monsterKills: {},
    offlineSession: null,
    settings: {
      autoSkill,
      skillPriority: ['heal', 'blessing', 'berserk_aura', 'thunder_storm', 'arrow_shower', 'cleave', 'fire_bolt', 'slash', 'arrow'],
      autoPotion: true,
      autoRefill: true,
      autoBluePotion: false,
      autoBlueRefill: false,
      redPotionThresholdPct: 0.4,
      bluePotionThresholdPct: 0.3,
      farmLoop: false,
      autoChallenge: false,
      monthlyPass: false,
    },
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const url = Deno.env.get('SUPABASE_URL')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(url, serviceKey);

  const token = authHeader.replace('Bearer ', '');
  const { data: userRes, error: userErr } = await supabase.auth.getUser(token);
  if (userErr || !userRes.user) {
    return new Response(JSON.stringify({ error: 'Invalid token' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const userId = userRes.user.id;
  const body = await req.json().catch(() => ({}));
  const action = body?.action as string;
  const now = Date.now();
  const nowIso = new Date(now).toISOString();

  if (action === 'init') {
    const { data: existing } = await supabase
      .from('player_saves')
      .select('save_data')
      .eq('user_id', userId)
      .maybeSingle();

    if (existing?.save_data) {
      return new Response(JSON.stringify({ ok: true, saveData: existing.save_data, created: false }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const fresh = createFreshSave(now);
    const { error: insErr } = await supabase.from('player_saves').insert({
      user_id: userId,
      save_version: 7,
      save_data: fresh,
      ...extractLeaderboardFields(fresh),
      last_server_seen_at: nowIso,
      updated_at: nowIso,
    });
    if (insErr) {
      return new Response(JSON.stringify({ error: insErr.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    return new Response(JSON.stringify({ ok: true, saveData: fresh, created: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  if (action === 'reset_game') {
    const fresh = createFreshSave(now);
    const { error: updErr } = await supabase
      .from('player_saves')
      .upsert(
        {
          user_id: userId,
          save_version: 7,
          save_data: fresh,
          ...extractLeaderboardFields(fresh),
          last_server_seen_at: nowIso,
          updated_at: nowIso,
        },
        { onConflict: 'user_id' },
      );
    if (updErr) {
      return new Response(JSON.stringify({ error: updErr.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    await logAction(supabase, userId, 'reset_save', { at: nowIso });
    return new Response(JSON.stringify({ ok: true, saveData: fresh }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  if (action === 'log_salvage') {
    const details = body?.details && typeof body.details === 'object' ? body.details : {};
    await logAction(supabase, userId, 'salvage', details);
    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  if (action === 'save_progress') {
    const saveData = body?.saveData;
    if (!saveData || typeof saveData !== 'object' || !saveData.hero) {
      return new Response(JSON.stringify({ error: 'Invalid saveData' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const h = saveData.hero;
    if (
      typeof h.level !== 'number' || h.level < 1 || h.level > 999 ||
      typeof h.zeny !== 'number' || h.zeny < 0 ||
      typeof saveData.currentFloor !== 'number' || saveData.currentFloor < 1 || saveData.currentFloor > 1000
    ) {
      return new Response(JSON.stringify({ error: 'Out-of-bounds save values' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Anti-Cheat: ตรวจเทียบกับเซฟเดิมบน DB และเวลาจริงของ Server + เช็กสิทธิ์ admin/monthlyPass
    const [{ data: prevRow }, { data: roleRow }, { data: hasPass }] = await Promise.all([
      supabase.from('player_saves').select('save_data, last_server_seen_at').eq('user_id', userId).maybeSingle(),
      supabase.from('user_roles').select('role').eq('user_id', userId).maybeSingle(),
      supabase.rpc('has_active_monthly_pass', { p_user_id: userId }),
    ]);

    const isAdmin = roleRow?.role === 'admin';
    if (prevRow?.save_data) {
      const prev = prevRow.save_data;
      const prevLv = Number(prev.hero?.level ?? 1);
      const prevZeny = Number(prev.hero?.zeny ?? 0);
      const prevFloor = Number(prev.highestClearedFloor ?? 0);

      // ป้องกันการเขียนทับเซฟที่มีความคืบหน้าด้วยเซฟเริ่มต้น Lv.1 (กรณี Client ยังโหลดเซฟไม่เสร็จ)
      if ((prevLv > 1 || prevFloor > 0 || prevZeny > 0) && h.level === 1 && (saveData.highestClearedFloor ?? 0) === 0 && h.zeny === 0) {
        await logAction(supabase, userId, 'suspicious_delta', {
          reason: 'prevented_fresh_overwrite',
          prevLv,
          prevFloor,
          prevZeny,
        });
        return new Response(JSON.stringify({ error: 'Refusing to overwrite progressed save with fresh state' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      if (!isAdmin) {
        const elapsedSec = Math.max(10, (now - new Date(prevRow.last_server_seen_at).getTime()) / 1000);

        // ป้องกันการเสกเลเวล / เงิน / ข้ามชั้นผิดปกติ
        const maxLvGain = Math.max(15, Math.ceil(elapsedSec / 3));
        const maxZenyGain = Math.max(50000, elapsedSec * 5000 * Math.max(1, prevFloor));
        const maxFloorJump = Math.max(10, Math.ceil(elapsedSec / 5));

        if (h.level - prevLv > maxLvGain || h.zeny - prevZeny > maxZenyGain || (saveData.highestClearedFloor ?? 0) - prevFloor > maxFloorJump) {
          await logAction(supabase, userId, 'suspicious_delta', {
            elapsedSec,
            prevLv,
            nextLv: h.level,
            prevZeny,
            nextZeny: h.zeny,
            prevFloor,
            nextFloor: saveData.highestClearedFloor ?? 0,
          });
          return new Response(JSON.stringify({ error: 'Suspicious progress detected' }), {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }
      }
    }

    // บังคับสิทธิ์ Monthly Pass จาก Server (ยกเว้น admin ทดสอบ)
    const saveVersion = Number(saveData.saveVersion ?? 7);
    const sanitized = {
      ...saveData,
      saveVersion,
      lastSeenAt: now,
      settings: {
        ...(saveData.settings ?? {}),
        monthlyPass: isAdmin ? Boolean(saveData.settings?.monthlyPass) : Boolean(hasPass),
      },
    };
    const { error: updErr } = await supabase
      .from('player_saves')
      .upsert(
        {
          user_id: userId,
          save_version: saveVersion,
          save_data: sanitized,
          ...extractLeaderboardFields(sanitized),
          last_server_seen_at: nowIso,
          updated_at: nowIso,
        },
        { onConflict: 'user_id' },
      );
    if (updErr) {
      return new Response(JSON.stringify({ error: updErr.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    return new Response(JSON.stringify({ ok: true, serverNow: now }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  return new Response(JSON.stringify({ error: 'Unknown action' }), {
    status: 400,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
});
