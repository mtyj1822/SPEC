import type { Rng } from '../utils/combat';

export const EQUIP_SLOTS = ['weapon', 'armor', 'offhand', 'accessory', 'wing', 'hat', 'pants'] as const;
export type EquipSlot = (typeof EQUIP_SLOTS)[number];

export type AttackType = 'melee' | 'ranged' | 'magic';
export type Rarity = 'common' | 'uncommon' | 'rare';

export interface EquipBonuses {
  atk?: number;
  ratk?: number;
  matk?: number;
  def?: number;
  maxHp?: number;
  maxHpPct?: number;
  maxMp?: number;
  hit?: number;
  flee?: number;
  crit?: number;
  critDmg?: number;
  aspd?: number;
}

export interface EquipInstance {
  uid: string;
  itemId: EquipmentId;
  enhanceLevel: number;
  refineLevel: number;
}

export interface EquipmentDef {
  id: EquipmentId;
  name: string;
  slot: EquipSlot;
  attackType?: AttackType;
  rarity: Rarity;
  tier?: 1 | 2 | 3 | 4;
  bonuses: EquipBonuses;
  sellPrice: number;
  icon: string;
  disabled?: boolean;
}

export type EquipmentId = string;

export type EquippedGear = Record<EquipSlot, EquipInstance | null>;

export const SLOT_INFO: Record<EquipSlot, { label: string; icon: string }> = {
  weapon: { label: 'อาวุธ', icon: '⚔️' },
  armor: { label: 'ชุดเกราะ', icon: '👕' },
  offhand: { label: 'ของรอง', icon: '🛡️' },
  accessory: { label: 'เครื่องประดับ', icon: '💍' },
  wing: { label: 'ปีก', icon: '🪽' },
  hat: { label: 'หมวก', icon: '🎩' },
  pants: { label: 'กางเกง', icon: '👖' },
};

export const RARITY_INFO: Record<Rarity, { label: string; borderClass: string; textClass: string; badgeClass: string }> = {
  common: {
    label: 'ธรรมดา',
    borderClass: 'border-slate-300',
    textClass: 'text-slate-100',
    badgeClass: 'bg-slate-200 text-slate-800',
  },
  uncommon: {
    label: 'ดี',
    borderClass: 'border-sky-400',
    textClass: 'text-sky-300',
    badgeClass: 'bg-sky-100 text-sky-800',
  },
  rare: {
    label: 'หายาก',
    borderClass: 'border-amber-400',
    textClass: 'text-amber-300',
    badgeClass: 'bg-amber-100 text-amber-800',
  },
};

export const ATTACK_TYPE_LABEL: Record<AttackType, string> = {
  melee: 'ประชิด (ATK)',
  ranged: 'ระยะไกล (RATK)',
  magic: 'เวท (MATK)',
};

export const BONUS_LABELS: { key: keyof EquipBonuses; label: string; suffix?: string }[] = [
  { key: 'atk', label: 'ATK' },
  { key: 'ratk', label: 'RATK' },
  { key: 'matk', label: 'MATK' },
  { key: 'def', label: 'DEF' },
  { key: 'maxHp', label: 'Max HP' },
  { key: 'maxMp', label: 'Max MP' },
  { key: 'hit', label: 'HIT' },
  { key: 'flee', label: 'FLEE', suffix: '%' },
  { key: 'crit', label: 'CRIT', suffix: '%' },
  { key: 'critDmg', label: 'CRIT DMG' },
  { key: 'aspd', label: 'ASPD' },
];

export const EQUIPMENT: Record<EquipmentId, EquipmentDef> = {
  wpn_wood_sword: {
    id: 'wpn_wood_sword',
    name: 'ดาบไม้ฝึกหัด',
    slot: 'weapon',
    attackType: 'melee',
    rarity: 'common',
    bonuses: { atk: 6 },
    sellPrice: 15,
    icon: '🗡️',
  },
  wpn_short_bow: {
    id: 'wpn_short_bow',
    name: 'ธนูสั้นนักล่า',
    slot: 'weapon',
    attackType: 'ranged',
    rarity: 'common',
    bonuses: { ratk: 6, hit: 3 },
    sellPrice: 15,
    icon: '🏹',
  },
  wpn_novice_wand: {
    id: 'wpn_novice_wand',
    name: 'คทาไม้โอ๊ค',
    slot: 'weapon',
    attackType: 'magic',
    rarity: 'common',
    bonuses: { matk: 7, maxMp: 15 },
    sellPrice: 15,
    icon: '🪄',
  },
  wpn_iron_blade: {
    id: 'wpn_iron_blade',
    name: 'ดาบเหล็กกล้า',
    slot: 'weapon',
    attackType: 'melee',
    rarity: 'uncommon',
    bonuses: { atk: 18, crit: 3 },
    sellPrice: 60,
    icon: '⚔️',
  },
  arm_cotton_shirt: {
    id: 'arm_cotton_shirt',
    name: 'เสื้อผ้าฝ้าย',
    slot: 'armor',
    rarity: 'common',
    bonuses: { def: 3, maxHp: 30 },
    sellPrice: 15,
    icon: '👕',
  },
  arm_leather_mail: {
    id: 'arm_leather_mail',
    name: 'เกราะหนังสัตว์',
    slot: 'armor',
    rarity: 'uncommon',
    bonuses: { def: 8, maxHp: 80, flee: 3 },
    sellPrice: 60,
    icon: '🦺',
  },
  off_wood_buckler: {
    id: 'off_wood_buckler',
    name: 'โล่ไม้กลม',
    slot: 'offhand',
    rarity: 'common',
    bonuses: { def: 4, maxHp: 20 },
    sellPrice: 15,
    icon: '🛡️',
  },
  acc_lucky_ring: {
    id: 'acc_lucky_ring',
    name: 'แหวนนำโชค',
    slot: 'accessory',
    rarity: 'rare',
    bonuses: { crit: 5, hit: 5, flee: 4 },
    sellPrice: 120,
    icon: '💍',
  },
  wing_feather_cape: {
    id: 'wing_feather_cape',
    name: 'ปีกขนนกบาง',
    slot: 'wing',
    rarity: 'common',
    bonuses: { aspd: 4, atk: 2, ratk: 2, matk: 2 },
    sellPrice: 20,
    icon: '🪽',
  },
  wing_angel_wing: {
    id: 'wing_angel_wing',
    name: 'ปีกนางฟ้า',
    slot: 'wing',
    rarity: 'rare',
    bonuses: { aspd: 10, critDmg: 0.15, atk: 8, ratk: 8, matk: 8 },
    sellPrice: 130,
    icon: '🕊️',
  },
  hat_novice_cap: {
    id: 'hat_novice_cap',
    name: 'หมวกฝึกหัด',
    slot: 'hat',
    rarity: 'common',
    bonuses: { maxMp: 15, matk: 3, def: 2 },
    sellPrice: 15,
    icon: '🧢',
  },
  hat_wizard_hat: {
    id: 'hat_wizard_hat',
    name: 'หมวกจอมเวท',
    slot: 'hat',
    rarity: 'uncommon',
    bonuses: { maxMp: 35, matk: 10, def: 5 },
    sellPrice: 65,
    icon: '🎩',
  },
  pants_cloth_trousers: {
    id: 'pants_cloth_trousers',
    name: 'กางเกงผ้าดิบ',
    slot: 'pants',
    rarity: 'common',
    bonuses: { def: 3, flee: 2, maxHp: 25 },
    sellPrice: 15,
    icon: '👖',
  },
  pants_ranger_greaves: {
    id: 'pants_ranger_greaves',
    name: 'สนับขานักล่า',
    slot: 'pants',
    rarity: 'uncommon',
    bonuses: { def: 7, flee: 5, maxHp: 65 },
    sellPrice: 65,
    icon: '🥾',
  },
};

export const EQUIPMENT_IDS = Object.keys(EQUIPMENT) as EquipmentId[];

let uidSeq = 1;

export function createEquipInstance(itemId: EquipmentId, enhanceLevel = 0, refineLevel = 0, uid?: string): EquipInstance {
  return {
    uid: uid ?? `eq_${Date.now().toString(36)}_${uidSeq++}`,
    itemId,
    enhanceLevel,
    refineLevel,
  };
}

export function createEquippedGear(): EquippedGear {
  return { weapon: null, armor: null, offhand: null, accessory: null, wing: null, hat: null, pants: null };
}

export function isEquipmentId(v: unknown): v is EquipmentId {
  return typeof v === 'string' && v in EQUIPMENT;
}

export function isEquipInstance(v: unknown): v is EquipInstance {
  if (!v || typeof v !== 'object') return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o.uid === 'string' &&
    o.uid.length > 0 &&
    isEquipmentId(o.itemId) &&
    typeof o.enhanceLevel === 'number' &&
    Number.isInteger(o.enhanceLevel) &&
    o.enhanceLevel >= 0 &&
    o.enhanceLevel <= 30 &&
    typeof o.refineLevel === 'number' &&
    Number.isInteger(o.refineLevel) &&
    o.refineLevel >= 0 &&
    o.refineLevel <= 40
  );
}

/** คำนวณโบนัสสุทธิของอุปกรณ์ 1 ชิ้น (Base + Enhance + Refine + โบนัส Save Point) */
export function getInstanceBonuses(inst: EquipInstance): EquipBonuses {
  const def = EQUIPMENT[inst.itemId];
  if (!def) return {};
  const mult = 1 + inst.enhanceLevel * 0.05 + inst.refineLevel * 0.08;
  const out: EquipBonuses = {};
  for (const [k, v] of Object.entries(def.bonuses) as [keyof EquipBonuses, number | undefined][]) {
    if (typeof v === 'number' && v !== 0) {
      out[k] = Number((v * mult).toFixed(2));
    }
  }
  const spTiers = Math.floor(inst.refineLevel / 3);
  if (spTiers > 0) {
    if (def.slot === 'weapon' || def.slot === 'accessory' || def.slot === 'wing') {
      out.critDmg = Number(((out.critDmg ?? 0) + spTiers * 0.03).toFixed(4));
    } else {
      out.maxHpPct = Number(((out.maxHpPct ?? 0) + spTiers * 0.03).toFixed(4));
    }
  }
  return out;
}

export function sumEquipmentBonuses(equipped: EquippedGear): EquipBonuses {
  const total: EquipBonuses = {};
  for (const slot of EQUIP_SLOTS) {
    const inst = equipped[slot];
    if (!inst) continue;
    const bonuses = getInstanceBonuses(inst);
    for (const [k, v] of Object.entries(bonuses) as [keyof EquipBonuses, number | undefined][]) {
      if (typeof v === 'number' && v !== 0) {
        total[k] = (total[k] ?? 0) + v;
      }
    }
  }
  return total;
}

/** สุ่มไอเทมดรอปจากมอนทั่วไป (ธรรมดา/ดี) หรือบอส (มีโอกาสออกหายาก) */
export function rollEquipmentDrop(isBoss: boolean, rng: Rng): EquipmentId {
  const r = rng();
  let rarity: Rarity;
  if (isBoss) {
    rarity = r < 0.25 ? 'rare' : r < 0.7 ? 'uncommon' : 'common';
  } else {
    rarity = r < 0.25 ? 'uncommon' : 'common';
  }
  const active = Object.values(EQUIPMENT).filter((e) => !e.disabled);
  const pool = active.filter((e) => e.rarity === rarity);
  const finalPool = pool.length > 0 ? pool : active;
  return finalPool[Math.floor(rng() * finalPool.length) % finalPool.length].id;
}
