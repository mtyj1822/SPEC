import type { Rng } from '../utils/combat';
import { affixesToBonuses, type AffixRoll, type EquipTier } from './affixes';
import type { MatFamily, TieredMatId } from './materials';

export const EQUIP_SLOTS = ['weapon', 'armor', 'offhand', 'accessory', 'wing', 'hat', 'pants'] as const;
export type EquipSlot = (typeof EQUIP_SLOTS)[number];

export type AttackType = 'melee' | 'ranged' | 'magic';
export type Rarity = 'common' | 'uncommon' | 'rare';
export type EquipPath = 'Heavy' | 'Light' | 'Robe';

export interface EquipBonuses {
  atk?: number;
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
  cdr?: number;
}

export interface EquipInstance {
  uid: string;
  itemId: EquipmentId;
  enhanceLevel: number;
  refineLevel: number;
  affixes?: AffixRoll[];
}

export interface EquipmentDef {
  id: EquipmentId;
  name: string;
  slot: EquipSlot;
  attackType?: AttackType;
  rarity: Rarity;
  tier?: EquipTier;
  path?: EquipPath;
  baseMult?: number;
  bonuses: EquipBonuses;
  sellPrice: number;
  icon: string;
  disabled?: boolean;
}

export type EquipmentId = string;

export type EquippedGear = Record<EquipSlot, EquipInstance | null>;
export type SlotEnhanceLevels = Record<EquipSlot, number>;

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
  ranged: 'ระยะไกล (ATK)',
  magic: 'เวท (MATK)',
};

export const BONUS_LABELS: { key: keyof EquipBonuses; label: string; suffix?: string }[] = [
  { key: 'atk', label: 'ATK' },
  { key: 'matk', label: 'MATK' },
  { key: 'def', label: 'DEF' },
  { key: 'maxHp', label: 'Max HP' },
  { key: 'maxMp', label: 'Max MP' },
  { key: 'hit', label: 'HIT' },
  { key: 'flee', label: 'FLEE', suffix: '%' },
  { key: 'crit', label: 'CRIT', suffix: '%' },
  { key: 'critDmg', label: 'CRIT DMG' },
  { key: 'aspd', label: 'ASPD' },
  { key: 'cdr', label: 'CD Reduce', suffix: '%' },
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
    bonuses: { atk: 6, hit: 3 },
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
    bonuses: { aspd: 4, atk: 2, matk: 2 },
    sellPrice: 20,
    icon: '🪽',
  },
  wing_angel_wing: {
    id: 'wing_angel_wing',
    name: 'ปีกนางฟ้า',
    slot: 'wing',
    rarity: 'rare',
    bonuses: { aspd: 10, critDmg: 0.15, atk: 8, matk: 8 },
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

// ============ ระบบคราฟต์ 7 ช่อง × 3 สาย × 10 Tier (210 สูตร) ============
export const TIER_BASE_MULT: Record<EquipTier, number> = {
  1: 1.0, 2: 1.5, 3: 2.2, 4: 3.1, 5: 4.2,
  6: 5.6, 7: 7.3, 8: 9.4, 9: 12.0, 10: 15.2,
};

export interface CraftRecipe {
  recipeId: string;
  resultItemId: EquipmentId;
  slot: EquipSlot;
  path: EquipPath;
  name: string;
  tier: EquipTier;
  requiredPrevItemId: EquipmentId | null;
  requiredPrevCount: number;
  primaryMatId: TieredMatId;
  primaryMatQty: number;
  secondaryMatId: TieredMatId;
  secondaryMatQty: number;
  zoldCost: number;
  baseMult: number;
  refineRule: string;
}

interface PathTemplate {
  slot: EquipSlot;
  path: EquipPath;
  baseName: string;
  icon: string;
  attackType?: AttackType;
  primaryFam: MatFamily;
  secondaryFam: MatFamily;
  baseBonuses: EquipBonuses;
}

const CRAFT_TEMPLATES: PathTemplate[] = [
  { slot: 'weapon', path: 'Heavy', baseName: 'ดาบ', icon: '⚔️', attackType: 'melee', primaryFam: 'wood', secondaryFam: 'iron', baseBonuses: { atk: 12, hit: 2 } },
  { slot: 'weapon', path: 'Light', baseName: 'ธนู', icon: '🏹', attackType: 'ranged', primaryFam: 'wood', secondaryFam: 'sinew', baseBonuses: { atk: 11, crit: 3, hit: 4 } },
  { slot: 'weapon', path: 'Robe', baseName: 'คทา', icon: '🪄', attackType: 'magic', primaryFam: 'wood', secondaryFam: 'gem', baseBonuses: { matk: 13, hit: 2 } },
  { slot: 'offhand', path: 'Heavy', baseName: 'โล่เหล็ก', icon: '🛡️', primaryFam: 'wood', secondaryFam: 'iron', baseBonuses: { def: 6, maxHp: 45 } },
  { slot: 'offhand', path: 'Light', baseName: 'ซองธนู', icon: '🎒', primaryFam: 'wood', secondaryFam: 'sinew', baseBonuses: { def: 3, flee: 3, maxHp: 25 } },
  { slot: 'offhand', path: 'Robe', baseName: 'คัมภีร์เวท', icon: '📘', primaryFam: 'cloth', secondaryFam: 'gem', baseBonuses: { def: 3, maxHp: 25, maxMp: 20 } },
  { slot: 'armor', path: 'Heavy', baseName: 'เกราะเหล็ก', icon: '🦺', primaryFam: 'iron', secondaryFam: 'leather', baseBonuses: { def: 8, maxHp: 75 } },
  { slot: 'armor', path: 'Light', baseName: 'เกราะหนัง', icon: '🧥', primaryFam: 'leather', secondaryFam: 'sinew', baseBonuses: { def: 6, maxHp: 55 } },
  { slot: 'armor', path: 'Robe', baseName: 'ชุดคลุมผ้า', icon: '👘', primaryFam: 'cloth', secondaryFam: 'gem', baseBonuses: { def: 4, maxHp: 45, maxMp: 25 } },
  { slot: 'hat', path: 'Heavy', baseName: 'หมวกเหล็ก', icon: '🪖', primaryFam: 'iron', secondaryFam: 'leather', baseBonuses: { def: 5, maxMp: 15 } },
  { slot: 'hat', path: 'Light', baseName: 'หมวกหนัง', icon: '👒', primaryFam: 'leather', secondaryFam: 'sinew', baseBonuses: { def: 4, maxMp: 20, cdr: 1 } },
  { slot: 'hat', path: 'Robe', baseName: 'หมวกเวท', icon: '🎩', primaryFam: 'cloth', secondaryFam: 'gem', baseBonuses: { matk: 6, maxMp: 35, def: 3, cdr: 2 } },
  { slot: 'pants', path: 'Heavy', baseName: 'กางเกงเหล็ก', icon: '🛡️', primaryFam: 'iron', secondaryFam: 'leather', baseBonuses: { def: 6, maxHp: 45, flee: 1 } },
  { slot: 'pants', path: 'Light', baseName: 'กางเกงหนัง', icon: '👖', primaryFam: 'leather', secondaryFam: 'sinew', baseBonuses: { def: 4, maxHp: 35, flee: 3 } },
  { slot: 'pants', path: 'Robe', baseName: 'กางเกงผ้า', icon: '🩳', primaryFam: 'cloth', secondaryFam: 'gem', baseBonuses: { def: 3, maxHp: 30, flee: 2 } },
  { slot: 'accessory', path: 'Heavy', baseName: 'แหวนพลัง', icon: '💍', primaryFam: 'iron', secondaryFam: 'gem', baseBonuses: { crit: 3, hit: 4, aspd: 0.03 } },
  { slot: 'accessory', path: 'Light', baseName: 'สร้อยว่องไว', icon: '📿', primaryFam: 'sinew', secondaryFam: 'gem', baseBonuses: { crit: 4, hit: 3, flee: 3, aspd: 0.04 } },
  { slot: 'accessory', path: 'Robe', baseName: 'จี้เวทมนตร์', icon: '🔮', primaryFam: 'cloth', secondaryFam: 'gem', baseBonuses: { crit: 3, hit: 5, aspd: 0.03 } },
  { slot: 'wing', path: 'Heavy', baseName: 'ปีกเหล็ก', icon: '🪽', primaryFam: 'feather', secondaryFam: 'iron', baseBonuses: { aspd: 0.05, critDmg: 0.06, atk: 5 } },
  { slot: 'wing', path: 'Light', baseName: 'ปีกสายลม', icon: '🕊️', primaryFam: 'feather', secondaryFam: 'sinew', baseBonuses: { aspd: 0.08, critDmg: 0.08, atk: 4 } },
  { slot: 'wing', path: 'Robe', baseName: 'ปีกเวท', icon: '✨', primaryFam: 'feather', secondaryFam: 'gem', baseBonuses: { aspd: 0.06, critDmg: 0.07, matk: 6 } },
];

const EQUIP_TIERS: EquipTier[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function scaleBaseBonuses(base: EquipBonuses, mult: number): EquipBonuses {
  const out: EquipBonuses = {};
  for (const [k, v] of Object.entries(base) as [keyof EquipBonuses, number | undefined][]) {
    if (typeof v === 'number' && v !== 0) {
      out[k] = Number((v * mult).toFixed(2));
    }
  }
  return out;
}

const CUSTOM_CRAFT_NAMES: Record<string, string> = {
  craft_weapon_light_t1: 'ธนูไม้ T1',
  craft_weapon_light_t2: 'Akneewat T2',
  craft_weapon_light_t3: 'Assaneewat T3',
};

export const CRAFT_RECIPE_LIST: CraftRecipe[] = EQUIP_TIERS.flatMap((tier) =>
  CRAFT_TEMPLATES.map((tpl) => {
    const pathLower = tpl.path.toLowerCase();
    const id = `craft_${tpl.slot}_${pathLower}_t${tier}`;
    const prevId = tier === 1 ? null : `craft_${tpl.slot}_${pathLower}_t${tier - 1}`;
    const mult = TIER_BASE_MULT[tier];
    return {
      recipeId: id,
      resultItemId: id,
      slot: tpl.slot,
      path: tpl.path,
      name: CUSTOM_CRAFT_NAMES[id] ?? `${tpl.baseName} T${tier}`,
      tier,
      requiredPrevItemId: prevId,
      requiredPrevCount: tier === 1 ? 0 : tier,
      primaryMatId: `mat_${tpl.primaryFam}_t${tier}` as TieredMatId,
      primaryMatQty: 5 * tier,
      secondaryMatId: `mat_${tpl.secondaryFam}_t${tier}` as TieredMatId,
      secondaryMatQty: 4 * tier,
      zoldCost: 1000 * tier * tier,
      baseMult: mult,
      refineRule: tier === 1 ? 'เริ่ม +0' : 'max(0, old_refine - 1)',
    };
  }),
);

export const CRAFT_RECIPES: Record<string, CraftRecipe> = Object.fromEntries(
  CRAFT_RECIPE_LIST.map((r) => [r.recipeId, r]),
);

for (const r of CRAFT_RECIPE_LIST) {
  const tpl = CRAFT_TEMPLATES.find((t) => t.slot === r.slot && t.path === r.path)!;
  const rarity: Rarity = r.tier <= 3 ? 'common' : r.tier <= 6 ? 'uncommon' : 'rare';
  EQUIPMENT[r.resultItemId] = {
    id: r.resultItemId,
    name: r.name,
    slot: r.slot,
    attackType: tpl.attackType,
    rarity,
    tier: r.tier,
    path: r.path,
    baseMult: r.baseMult,
    bonuses: scaleBaseBonuses(tpl.baseBonuses, r.baseMult),
    sellPrice: Math.round(r.zoldCost * 0.25),
    icon: tpl.icon,
  };
}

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

export function createSlotEnhanceLevels(): SlotEnhanceLevels {
  return { weapon: 0, armor: 0, offhand: 0, accessory: 0, wing: 0, hat: 0, pants: 0 };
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
    o.enhanceLevel <= 100 &&
    typeof o.refineLevel === 'number' &&
    Number.isInteger(o.refineLevel) &&
    o.refineLevel >= 0 &&
    o.refineLevel <= 40
  );
}

/** คำนวณโบนัสสุทธิของอุปกรณ์ 1 ชิ้น: Final Base = Item Base * (1 + Enhance% + Refine%) + Save Point + 3 Affixes */
export function getInstanceBonuses(inst: EquipInstance, slotEnhanceLevel = inst.enhanceLevel): EquipBonuses {
  const def = EQUIPMENT[inst.itemId];
  if (!def) return {};
  const mult = 1 + slotEnhanceLevel * 0.05 + inst.refineLevel * 0.08;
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
  if (inst.affixes && inst.affixes.length > 0) {
    const affixBonus = affixesToBonuses(inst.affixes);
    for (const [k, v] of Object.entries(affixBonus) as [keyof EquipBonuses, number | undefined][]) {
      if (typeof v === 'number' && v !== 0) {
        out[k] = Number(((out[k] ?? 0) + v).toFixed(4));
      }
    }
  }
  return out;
}

export function sumEquipmentBonuses(equipped: EquippedGear, slotEnhanceLevels?: SlotEnhanceLevels): EquipBonuses {
  const total: EquipBonuses = {};
  for (const slot of EQUIP_SLOTS) {
    const inst = equipped[slot];
    if (!inst) continue;
    const enhLv = slotEnhanceLevels ? slotEnhanceLevels[slot] : inst.enhanceLevel;
    const bonuses = getInstanceBonuses(inst, enhLv);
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
  const active = Object.values(EQUIPMENT).filter((e) => !e.disabled && !e.id.startsWith('craft_'));
  const pool = active.filter((e) => e.rarity === rarity);
  const finalPool = pool.length > 0 ? pool : active;
  return finalPool[Math.floor(rng() * finalPool.length) % finalPool.length].id;
}
