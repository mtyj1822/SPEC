import { BALANCE } from './balance';
import { EQUIPMENT, type EquipmentDef } from './equipment';
import { CUSTOM_FLOOR_BOSSES, CUSTOM_FLOOR_POOLS, CUSTOM_MAP_POOLS } from './floors';
import gameConfig from './gameConfig.json';
import { ALL_MONSTER_KINDS, BOSS_NAMES, BOSSES, FLOOR_SCALE, MONSTER_HABITAT, MONSTERS, type MonsterBase, type MonsterKind } from './monsters';

export const CUSTOM_DATA_KEY = 'midgard-floor-custom-data';

export interface CustomGameData {
  monsters?: Partial<Record<MonsterKind, Partial<MonsterBase> & { bossName?: string; habitat?: string }>>;
  bosses?: Partial<Record<MonsterKind, Partial<MonsterBase>>>;
  equipment?: Record<string, EquipmentDef>;
  deletedEquipmentIds?: string[];
  mapPools?: Record<number, MonsterKind[]>;
  floorPools?: Record<number, MonsterKind[]>;
  floorBosses?: Record<number, MonsterKind>;
  floorScale?: Partial<typeof FLOOR_SCALE>;
}

// เก็บค่าตั้งต้นไว้สำหรับ Reset
const DEFAULT_BALANCE = structuredClone(BALANCE);
const DEFAULT_FLOOR_SCALE = structuredClone(FLOOR_SCALE);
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
  if (Array.isArray(data.deletedEquipmentIds)) {
    for (const id of data.deletedEquipmentIds) {
      delete EQUIPMENT[id];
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
  if (data.floorPools) {
    for (const [flStr, pool] of Object.entries(data.floorPools)) {
      const fl = Number(flStr);
      if (Number.isInteger(fl) && fl >= 1 && Array.isArray(pool) && pool.length > 0) {
        CUSTOM_FLOOR_POOLS[fl] = [...pool];
      }
    }
  }
  if (data.floorBosses) {
    for (const [flStr, kind] of Object.entries(data.floorBosses)) {
      const fl = Number(flStr);
      if (Number.isInteger(fl) && fl >= 1 && typeof kind === 'string' && kind in BOSSES) {
        CUSTOM_FLOOR_BOSSES[fl] = kind as MonsterKind;
      }
    }
  }
  if (data.floorScale && typeof data.floorScale === 'object') {
    Object.assign(FLOOR_SCALE, data.floorScale);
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
  const deletedEquipmentIds = Object.keys(DEFAULT_EQUIPMENT).filter((id) => !(id in EQUIPMENT));
  const mapPools: Record<number, MonsterKind[]> = structuredClone(CUSTOM_MAP_POOLS);
  const floorPools: Record<number, MonsterKind[]> = structuredClone(CUSTOM_FLOOR_POOLS);
  const floorBosses: Record<number, MonsterKind> = structuredClone(CUSTOM_FLOOR_BOSSES);
  const floorScale = { ...FLOOR_SCALE };
  return { monsters, bosses, equipment, deletedEquipmentIds, mapPools, floorPools, floorBosses, floorScale };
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
  for (const k of Object.keys(CUSTOM_FLOOR_POOLS)) {
    delete CUSTOM_FLOOR_POOLS[Number(k)];
  }
  for (const k of Object.keys(CUSTOM_FLOOR_BOSSES)) {
    delete CUSTOM_FLOOR_BOSSES[Number(k)];
  }
  Object.assign(FLOOR_SCALE, structuredClone(DEFAULT_FLOOR_SCALE));
  Object.assign(BALANCE, structuredClone(DEFAULT_BALANCE));
  try {
    localStorage.removeItem(CUSTOM_DATA_KEY);
  } catch { /* ignore */ }
}

// โหลดค่าจากไฟล์โปรเจกต์ (src/data/gameConfig.json) ก่อน แล้วจึงซ้อนทับด้วย localStorage (ถ้ามี)
const fileCfg = gameConfig as { customData?: CustomGameData; balanceOverrides?: Partial<typeof BALANCE> };
if (fileCfg?.balanceOverrides && typeof fileCfg.balanceOverrides === 'object') {
  Object.assign(BALANCE, fileCfg.balanceOverrides);
}
if (fileCfg?.customData && typeof fileCfg.customData === 'object') {
  applyCustomData(fileCfg.customData);
}
loadCustomData();
