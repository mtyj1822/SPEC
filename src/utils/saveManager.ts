import { BALANCE } from '../data/balance';
import { createEquipInstance, createEquippedGear, createSlotEnhanceLevels, EQUIP_SLOTS, EQUIPMENT, isEquipInstance, isEquipmentId } from '../data/equipment';
import { createMaterials, isMaterialId } from '../data/materials';
import { ALL_SKILL_IDS, createDefaultSkillLevels, DEFAULT_EQUIPPED_SKILLS, getUnlockedSkillsForLevel, isAnySkillId, isSkillId, SKILL_ORDER } from '../data/skills';
import { STAT_KEYS } from '../data/stats';
import type { MonsterKind } from '../data/monsters';
import type { FloorRecord, Hero, Settings } from '../game/battleEngine';

export const SAVE_KEY = 'midgard-floor-save';
export const SAVE_OWNER_KEY = 'midgard-floor-save-owner';

export function getSaveOwner(): string | null {
  try {
    return localStorage.getItem(SAVE_OWNER_KEY);
  } catch {
    return null;
  }
}

export function setSaveOwner(userId: string | null): void {
  try {
    if (userId) localStorage.setItem(SAVE_OWNER_KEY, userId);
    else localStorage.removeItem(SAVE_OWNER_KEY);
  } catch { /* ignore */ }
}

export interface OfflineSession {
  floor: number;
  startedAt: number;
}

export interface SaveData {
  saveVersion: number;
  lastSeenAt: number;
  hero: Hero;
  currentFloor: number;
  floorKills?: number;
  highestClearedFloor: number;
  floorRecords: Record<number, FloorRecord>;
  monsterKills?: Partial<Record<MonsterKind, number>>;
  offlineSession?: OfflineSession | null;
  settings: Settings;
}

export type LoadResult =
  | { status: 'none' }
  | { status: 'ok'; data: SaveData }
  | { status: 'error'; reason: string; raw: string };

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isBool = (v: unknown): v is boolean => typeof v === 'boolean';

export function migrateSave(d: any): any {
  if (!d || typeof d !== 'object') return d;
  let cur = d;
  if (cur.saveVersion === 1) {
    const hero = cur.hero && typeof cur.hero === 'object'
      ? {
          ...cur.hero,
          equipped: cur.hero.equipped ?? createEquippedGear(),
          inventory: Array.isArray(cur.hero.inventory) ? cur.hero.inventory : [],
        }
      : cur.hero;
    cur = { ...cur, saveVersion: 2, hero };
  }
  if (cur.saveVersion === 2) {
    const h = cur.hero && typeof cur.hero === 'object' ? cur.hero : {};
    const equippedV3 = createEquippedGear();
    if (h.equipped && typeof h.equipped === 'object') {
      for (const slot of EQUIP_SLOTS) {
        const val = h.equipped[slot];
        if (isEquipInstance(val)) equippedV3[slot] = val;
        else if (isEquipmentId(val)) equippedV3[slot] = createEquipInstance(val);
      }
    }
    const inventoryV3 = Array.isArray(h.inventory)
      ? h.inventory
          .map((item: unknown) => (isEquipInstance(item) ? item : isEquipmentId(item) ? createEquipInstance(item) : null))
          .filter((x: unknown) => x !== null)
      : [];
    const lv = typeof h.level === 'number' && Number.isFinite(h.level) ? h.level : 1;
    const s = cur.settings && typeof cur.settings === 'object' ? cur.settings : {};
    const autoSkill: Record<string, boolean> = {};
    for (const id of ALL_SKILL_IDS) {
      autoSkill[id] = typeof s.autoSkill?.[id] === 'boolean' ? s.autoSkill[id] : true;
    }
    cur = {
      ...cur,
      saveVersion: 3,
      hero: {
        ...h,
        bluePotions: typeof h.bluePotions === 'number' ? h.bluePotions : 0,
        equipped: equippedV3,
        inventory: inventoryV3,
        materials: { ...createMaterials(), ...(h.materials && typeof h.materials === 'object' ? h.materials : {}) },
        unlockedSkills: Array.isArray(h.unlockedSkills) ? h.unlockedSkills : getUnlockedSkillsForLevel(lv),
        equippedSkills: Array.isArray(h.equippedSkills) && h.equippedSkills.length === 3 ? h.equippedSkills : [...DEFAULT_EQUIPPED_SKILLS],
      },
      settings: {
        ...s,
        autoSkill,
        autoBluePotion: typeof s.autoBluePotion === 'boolean' ? s.autoBluePotion : false,
        autoBlueRefill: typeof s.autoBlueRefill === 'boolean' ? s.autoBlueRefill : false,
        redPotionThresholdPct: typeof s.redPotionThresholdPct === 'number' ? s.redPotionThresholdPct : BALANCE.potionAutoHpPct,
        bluePotionThresholdPct: typeof s.bluePotionThresholdPct === 'number' ? s.bluePotionThresholdPct : BALANCE.bluePotionAutoMpPct,
      },
    };
  }
  if (cur.saveVersion === 3) {
    const h = cur.hero && typeof cur.hero === 'object' ? cur.hero : {};
    const lv = typeof h.level === 'number' && Number.isFinite(h.level) ? h.level : 1;
    const jobLv = typeof h.jobLevel === 'number' && Number.isFinite(h.jobLevel)
      ? Math.max(1, h.jobLevel)
      : Math.max(1, Math.floor(lv / 2) + 1);
    const skillPts = typeof h.skillPoints === 'number' && Number.isFinite(h.skillPoints)
      ? Math.max(0, h.skillPoints)
      : Math.max(0, jobLv - 1);
    const nodes = Array.isArray(h.unlockedSkillNodes) && h.unlockedSkillNodes.length > 0
      ? h.unlockedSkillNodes
      : ['root'];
    cur = {
      ...cur,
      saveVersion: 4,
      hero: {
        ...h,
        jobLevel: jobLv,
        jobExp: typeof h.jobExp === 'number' && Number.isFinite(h.jobExp) ? h.jobExp : 0,
        skillPoints: skillPts,
        unlockedSkillNodes: nodes,
      },
    };
  }
  if (cur.saveVersion === 4) {
    const h = cur.hero && typeof cur.hero === 'object' ? cur.hero : {};
    const jobLv = typeof h.jobLevel === 'number' && Number.isFinite(h.jobLevel) ? Math.max(1, h.jobLevel) : 1;
    const skillLevels = h.skillLevels && typeof h.skillLevels === 'object' ? h.skillLevels : createDefaultSkillLevels();
    const eq = Array.isArray(h.equippedSkills) ? h.equippedSkills.slice(0, 4) : [...DEFAULT_EQUIPPED_SKILLS];
    while (eq.length < 4) eq.push(null);
    const s = cur.settings && typeof cur.settings === 'object' ? cur.settings : {};
    const autoSkill: Record<string, boolean> = {};
    for (const id of ALL_SKILL_IDS) {
      autoSkill[id] = typeof s.autoSkill?.[id] === 'boolean' ? s.autoSkill[id] : true;
    }
    cur = {
      ...cur,
      saveVersion: 5,
      hero: {
        ...h,
        skillLevels,
        skillPoints: Math.max(0, jobLv - 1),
        unlockedSkills: getUnlockedSkillsForLevel(h.level ?? 1, skillLevels),
        equippedSkills: eq,
      },
      settings: { ...s, autoSkill, skillPriority: Array.isArray(s.skillPriority) ? s.skillPriority : [...SKILL_ORDER] },
    };
  }
  if (cur.saveVersion === 5) {
    const h = cur.hero && typeof cur.hero === 'object' ? cur.hero : {};
    const equippedV6 = createEquippedGear();
    if (h.equipped && typeof h.equipped === 'object') {
      for (const slot of EQUIP_SLOTS) {
        const val = h.equipped[slot];
        if (isEquipInstance(val)) equippedV6[slot] = val;
        else if (isEquipmentId(val)) equippedV6[slot] = createEquipInstance(val);
      }
    }
    cur = {
      ...cur,
      saveVersion: 6,
      hero: {
        ...h,
        equipped: equippedV6,
      },
    };
  }
  if (cur.saveVersion === 6) {
    const h = cur.hero && typeof cur.hero === 'object' ? cur.hero : {};
    const slotEnhanceLevels = createSlotEnhanceLevels();
    if (h.slotEnhanceLevels && typeof h.slotEnhanceLevels === 'object') {
      for (const slot of EQUIP_SLOTS) {
        const v = h.slotEnhanceLevels[slot];
        if (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 100) {
          slotEnhanceLevels[slot] = v;
        }
      }
    }
    if (h.equipped && typeof h.equipped === 'object') {
      for (const slot of EQUIP_SLOTS) {
        const inst = h.equipped[slot];
        if (inst && typeof inst === 'object' && typeof inst.enhanceLevel === 'number' && inst.enhanceLevel > slotEnhanceLevels[slot]) {
          slotEnhanceLevels[slot] = Math.min(100, Math.max(0, Math.floor(inst.enhanceLevel)));
        }
      }
    }
    cur = {
      ...cur,
      saveVersion: 7,
      hero: {
        ...h,
        slotEnhanceLevels,
      },
    };
  }
  if (cur && typeof cur === 'object' && cur.settings && typeof cur.settings === 'object' && !Array.isArray(cur.settings.skillPriority)) {
    cur = { ...cur, settings: { ...cur.settings, skillPriority: [...SKILL_ORDER] } };
  }
  return cur;
}

export function validate(d: any): string | null {
  if (!d || typeof d !== 'object') return 'ข้อมูลเซฟไม่ถูกต้อง';
  if (d.saveVersion !== BALANCE.saveVersion) return `เวอร์ชันเซฟไม่ตรง (เซฟ v${d.saveVersion}, เกม v${BALANCE.saveVersion})`;
  const h = d.hero;
  if (!h || !isNum(h.level) || !isNum(h.exp) || !isNum(h.jobLevel) || !isNum(h.jobExp) || !isNum(h.statPoints) || !isNum(h.skillPoints) || !isNum(h.hp) || !isNum(h.mp) || !isNum(h.zeny) || !isNum(h.potions) || !isNum(h.bluePotions)) return 'ข้อมูลตัวละครเสียหาย';
  if (!h.stats || STAT_KEYS.some((k) => !isNum(h.stats[k]))) return 'ข้อมูลสเตตัสเสียหาย';
  if (h.level < 1 || h.jobLevel < 1 || h.jobExp < 0 || h.statPoints < 0 || h.skillPoints < 0 || h.potions < 0 || h.bluePotions < 0 || h.zeny < 0) return 'ค่าตัวละครผิดปกติ';
  if (!h.equipped || typeof h.equipped !== 'object') return 'ข้อมูลอุปกรณ์สวมใส่เสียหาย';
  for (const slot of EQUIP_SLOTS) {
    const inst = h.equipped[slot];
    if (inst !== null && (!isEquipInstance(inst) || EQUIPMENT[inst.itemId].slot !== slot)) return 'อุปกรณ์สวมใส่ไม่ถูกต้อง';
  }
  if (!h.slotEnhanceLevels || typeof h.slotEnhanceLevels !== 'object') return 'ข้อมูล Enhance ประจำช่องเสียหาย';
  for (const slot of EQUIP_SLOTS) {
    const lv = h.slotEnhanceLevels[slot];
    if (!isNum(lv) || !Number.isInteger(lv) || lv < 0 || lv > 100) return 'ระดับ Enhance ประจำช่องไม่ถูกต้อง';
  }
  if (!Array.isArray(h.inventory) || h.inventory.length > BALANCE.maxBagSlots || h.inventory.some((inst: unknown) => !isEquipInstance(inst))) {
    return 'ข้อมูลกระเป๋าอุปกรณ์เสียหาย';
  }
  if (!h.materials || typeof h.materials !== 'object') return 'ข้อมูลวัตถุดิบเสียหาย';
  for (const [k, v] of Object.entries(h.materials)) {
    if (!isMaterialId(k) || !isNum(v) || v < 0) return 'ข้อมูลวัตถุดิบไม่ถูกต้อง';
  }
  if (!Array.isArray(h.unlockedSkills) || h.unlockedSkills.some((id: unknown) => !isSkillId(id))) return 'ข้อมูลสกิลเสียหาย';
  if (!Array.isArray(h.equippedSkills) || h.equippedSkills.length !== 4 || h.equippedSkills.some((id: unknown) => id !== null && !isSkillId(id))) return 'ช่องสกิลเสียหาย';
  if (!h.skillLevels || typeof h.skillLevels !== 'object' || Object.entries(h.skillLevels).some(([k, v]) => !isAnySkillId(k) || !isNum(v) || v < 0)) {
    return 'ข้อมูลระดับสกิลเสียหาย';
  }
  if (!isNum(d.currentFloor) || !isNum(d.highestClearedFloor)) return 'ข้อมูลชั้นเสียหาย';
  if (!d.floorRecords || typeof d.floorRecords !== 'object') return 'floorRecords เสียหาย';
  const s = d.settings;
  if (!s || !isBool(s.autoPotion) || !isBool(s.autoRefill) || !isBool(s.autoBluePotion) || !isBool(s.autoBlueRefill) || !isBool(s.farmLoop) || !s.autoSkill) return 'การตั้งค่าเสียหาย';
  return null;
}

export function loadGame(): LoadResult {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(SAVE_KEY);
  } catch {
    return { status: 'error', reason: 'ไม่สามารถอ่านพื้นที่เก็บข้อมูลของเบราว์เซอร์ได้', raw: '' };
  }
  if (raw === null) return { status: 'none' };
  try {
    const parsed = JSON.parse(raw);
    const data = migrateSave(parsed);
    const err = validate(data);
    if (err) return { status: 'error', reason: err, raw };
    return { status: 'ok', data: data as SaveData };
  } catch {
    return { status: 'error', reason: 'ไฟล์เซฟอ่านไม่ได้ (JSON เสียหาย)', raw };
  }
}

export function saveGame(data: SaveData): boolean {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

/** สำรองเซฟเดิมก่อนเริ่มใหม่ (ไม่ลบทับเงียบ ๆ) */
export function backupRaw(raw: string): string | null {
  if (!raw) return null;
  const key = `${SAVE_KEY}.backup.${Date.now()}`;
  try {
    localStorage.setItem(key, raw);
    return key;
  } catch {
    return null;
  }
}
