import { EQUIPMENT, type EquipmentDef } from './equipment';
import { CUSTOM_MAP_POOLS } from './floors';
import { ALL_MONSTER_KINDS, BOSS_NAMES, BOSSES, MONSTER_HABITAT, MONSTERS, type MonsterBase, type MonsterKind } from './monsters';

export const CUSTOM_DATA_KEY = 'midgard-floor-custom-data';

export interface CustomGameData {
  monsters?: Partial<Record<MonsterKind, Partial<MonsterBase> & { bossName?: string; habitat?: string }>>;
  bosses?: Partial<Record<MonsterKind, Partial<MonsterBase>>>;
  equipment?: Record<string, EquipmentDef>;
  mapPools?: Record<number, MonsterKind[]>;
}

// เก็บค่าตั้งต้นไว้สำหรับ Reset
const DEFAULT_MONSTERS: Record<MonsterKind, MonsterBase> = structuredClone(MONSTERS);
const DEFAULT_BOSSES: Record<MonsterKind, MonsterBase> = structuredClone(BOSSES);
const DEFAULT_BOSS_NAMES: Record<MonsterKind, string> = { ...BOSS_NAMES };
const DEFAULT_HABITATS: Record<MonsterKind, string> = { ...MONSTER_HABITAT };
const DEFAULT_EQUIPMENT: Record<string, EquipmentDef> = structuredClone(EQUIPMENT);

export function applyCustomData(data: CustomGameData): void {
  if (data.monsters) {
    for (const kind of ALL_MONSTER_KINDS) {
      const patch = data.monsters[kind];
      if (!patch) continue;
      const { bossName, habitat, ...basePatch } = patch;
      MONSTERS[kind] = { ...MONSTERS[kind], ...basePatch, kind };
      if (typeof bossName === 'string' && bossName.trim()) {
        BOSS_NAMES[kind] = bossName;
        BOSSES[kind].name = bossName;
      }
      if (typeof habitat === 'string' && habitat.trim()) MONSTER_HABITAT[kind] = habitat;
    }
  }
  if (data.bosses) {
    for (const kind of ALL_MONSTER_KINDS) {
      const patch = data.bosses[kind];
      if (!patch) continue;
      BOSSES[kind] = { ...BOSSES[kind], ...patch, kind };
      if (typeof patch.name === 'string' && patch.name.trim()) BOSS_NAMES[kind] = patch.name;
    }
  }
  if (data.equipment) {
    for (const [id, def] of Object.entries(data.equipment)) {
      if (def && typeof def === 'object' && def.id) {
        EQUIPMENT[id] = { ...def, bonuses: { ...(def.bonuses ?? {}) } };
      }
    }
  }
  if (data.mapPools) {
    for (const [chStr, pool] of Object.entries(data.mapPools)) {
      const ch = Number(chStr);
      if (Number.isInteger(ch) && ch >= 1 && Array.isArray(pool) && pool.length > 0) {
        CUSTOM_MAP_POOLS[ch] = [...pool];
      }
    }
  }
}

export function exportCustomData(): CustomGameData {
  const monsters: CustomGameData['monsters'] = {};
  const bosses: CustomGameData['bosses'] = {};
  for (const k of ALL_MONSTER_KINDS) {
    monsters[k] = {
      ...MONSTERS[k],
      bossName: BOSS_NAMES[k],
      habitat: MONSTER_HABITAT[k],
    };
    bosses[k] = { ...BOSSES[k] };
  }
  const equipment: Record<string, EquipmentDef> = structuredClone(EQUIPMENT);
  const mapPools: Record<number, MonsterKind[]> = structuredClone(CUSTOM_MAP_POOLS);
  return { monsters, bosses, equipment, mapPools };
}

export function saveCustomData(): boolean {
  try {
    localStorage.setItem(CUSTOM_DATA_KEY, JSON.stringify(exportCustomData()));
    return true;
  } catch {
    return false;
  }
}

export function loadCustomData(): boolean {
  try {
    const raw = localStorage.getItem(CUSTOM_DATA_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as CustomGameData;
    applyCustomData(parsed);
    return true;
  } catch {
    return false;
  }
}

export function resetCustomData(): void {
  for (const k of ALL_MONSTER_KINDS) {
    MONSTERS[k] = structuredClone(DEFAULT_MONSTERS[k]);
    BOSSES[k] = structuredClone(DEFAULT_BOSSES[k]);
    BOSS_NAMES[k] = DEFAULT_BOSS_NAMES[k];
    MONSTER_HABITAT[k] = DEFAULT_HABITATS[k];
  }
  for (const id of Object.keys(EQUIPMENT)) {
    delete EQUIPMENT[id];
  }
  for (const [id, def] of Object.entries(DEFAULT_EQUIPMENT)) {
    EQUIPMENT[id] = structuredClone(def);
  }
  for (const k of Object.keys(CUSTOM_MAP_POOLS)) {
    delete CUSTOM_MAP_POOLS[Number(k)];
  }
  try {
    localStorage.removeItem(CUSTOM_DATA_KEY);
  } catch { /* ignore */ }
}

// โหลดค่าที่ผู้ใช้ปรับแต่งไว้ทันทีเมื่อเปิดเกม
loadCustomData();
