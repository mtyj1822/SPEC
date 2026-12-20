import { BALANCE } from '../data/balance';
import { exportCustomData, saveCustomData } from '../data/dataRegistry';

export interface SaveToDiskResult {
  ok: boolean;
  savedToDisk: boolean;
  error?: string;
}

/** บันทึกทั้งลง localStorage (สำหรับพรีวิว) และเขียนไฟล์ src/data/gameConfig.json บนเครื่องผ่าน Vite Dev Server */
export async function saveProjectConfig(balanceOverrides?: Partial<typeof BALANCE>): Promise<SaveToDiskResult> {
  saveCustomData();
  if (balanceOverrides) {
    Object.assign(BALANCE, balanceOverrides);
  }
  const payload = {
    customData: exportCustomData(),
    balanceOverrides: { ...BALANCE },
  };
  try {
    const res = await fetch('/__admin/save-config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      return { ok: false, savedToDisk: false, error: `HTTP ${res.status}` };
    }
    const json = (await res.json()) as { ok?: boolean; error?: string };
    if (!json?.ok) {
      return { ok: false, savedToDisk: false, error: json?.error ?? 'Save failed' };
    }
    return { ok: true, savedToDisk: true };
  } catch (err) {
    return {
      ok: false,
      savedToDisk: false,
      error: err instanceof Error ? err.message : 'ไม่พบ Vite Dev Server',
    };
  }
}
