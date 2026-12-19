import { supabase } from '../lib/supabase';
import { migrateSave, validate, type SaveData } from '../utils/saveManager';

export interface UserEntitlements {
  isMonthlyPass: boolean;
  isAdmin: boolean;
}

export async function fetchCloudSave(userId: string): Promise<{ data: SaveData | null; error: string | null }> {
  if (!supabase) return { data: null, error: null };
  const { data, error } = await supabase
    .from('player_saves')
    .select('save_data')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) return { data: null, error: error.message };
  if (!data?.save_data) return { data: null, error: null };

  const migrated = migrateSave(data.save_data);
  const err = validate(migrated);
  if (err) return { data: null, error: err };
  return { data: migrated as SaveData, error: null };
}

export async function upsertCloudSave(userId: string, saveData: SaveData): Promise<{ ok: boolean; error: string | null }> {
  if (!supabase) return { ok: false, error: null };
  const { error } = await supabase
    .from('player_saves')
    .upsert(
      {
        user_id: userId,
        save_version: saveData.saveVersion,
        save_data: saveData,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' },
    );

  if (error) {
    let detail = error.message;
    try {
      const ctx = (error as { context?: Response }).context;
      if (ctx && typeof ctx.json === 'function') {
        const j = await ctx.json();
        if (j?.error) detail = `${ctx.status}: ${j.error}`;
      }
    } catch { /* ignore */ }
    return { ok: false, error: detail };
  }
  return { ok: true, error: null };
}

export async function fetchUserEntitlements(userId: string): Promise<UserEntitlements> {
  if (!supabase) return { isMonthlyPass: false, isAdmin: false };

  const [subRes, roleRes] = await Promise.all([
    supabase
      .from('user_subscriptions')
      .select('plan, expires_at')
      .eq('user_id', userId)
      .maybeSingle(),
    supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId)
      .maybeSingle(),
  ]);

  const sub = subRes.data;
  const isMonthlyPass = Boolean(
    sub &&
      sub.plan === 'monthly_pass' &&
      (!sub.expires_at || new Date(sub.expires_at).getTime() > Date.now()),
  );
  const isAdmin = roleRes.data?.role === 'admin';
  return { isMonthlyPass, isAdmin };
}

export interface ServerOfflineClaim {
  ok: boolean;
  serverNow: number;
  elapsedSeconds: number;
  capSeconds: number;
  capped: boolean;
  isMonthlyPass: boolean;
}

export async function invokeServerOfflineClaim(): Promise<ServerOfflineClaim | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.functions.invoke('claim-offline', { body: {} });
  if (error || !data?.ok) return null;
  return data as ServerOfflineClaim;
}

export async function invokeServerUpgradeRoll(
  mode: 'enhance' | 'refine',
  slotOrUid: string,
  useProtection: boolean,
): Promise<number | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.functions.invoke('upgrade-gear', {
    body: { mode, slotOrUid, useProtection },
  });
  if (error || !data?.ok || typeof data.serverRoll !== 'number') return null;
  return data.serverRoll;
}

export async function invokeGameAction(
  action: 'init' | 'save_progress' | 'reset_game' | 'log_salvage',
  payload?: { saveData?: SaveData; details?: Record<string, unknown> },
): Promise<{ ok: boolean; saveData?: SaveData; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const { data, error } = await supabase.functions.invoke('game-action', {
    body: { action, ...(payload ?? {}) },
  });
  if (error) {
    let detail = error.message;
    try {
      const ctx = (error as { context?: Response }).context;
      if (ctx && typeof ctx.json === 'function') {
        const j = await ctx.json();
        if (j?.error) detail = `${ctx.status}: ${j.error}`;
      }
    } catch { /* ignore */ }
    return { ok: false, error: detail };
  }
  if (!data?.ok) return { ok: false, error: data?.error ?? 'Action failed' };
  if (data.saveData) {
    const migrated = migrateSave(data.saveData);
    const err = validate(migrated);
    if (err) return { ok: false, error: err };
    return { ok: true, saveData: migrated as SaveData };
  }
  return { ok: true };
}
