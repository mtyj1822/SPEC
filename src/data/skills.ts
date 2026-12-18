import { BALANCE } from './balance';
import type { ExtraDerivedBonuses } from './stats';

export type SkillCategoryId = 'attack' | 'support' | 'passive';
export type SkillKind = 'active' | 'passive';

export type ActiveSkillId =
  | 'slash'
  | 'cleave'
  | 'berserk_aura'
  | 'arrow'
  | 'arrow_shower'
  | 'fire_bolt'
  | 'thunder_storm'
  | 'heal'
  | 'blessing';

export type PassiveSkillId =
  | 'sword_mastery'
  | 'iron_body'
  | 'bloodlust'
  | 'eagle_eye'
  | 'wind_walk'
  | 'deadeye'
  | 'mage_mastery'
  | 'mana_flow'
  | 'overload'
  | 'mercy_heart'
  | 'meditation';

export type SkillId = ActiveSkillId;
export type AnySkillId = ActiveSkillId | PassiveSkillId;

export type SkillEffect =
  | 'melee'
  | 'aoe_melee'
  | 'ranged'
  | 'aoe_ranged'
  | 'heal'
  | 'magic'
  | 'aoe_magic'
  | 'buff'
  | 'blessing';

export interface SkillCategoryMeta {
  id: SkillCategoryId | 'all';
  label: string;
  icon: string;
}

export const SKILL_CATEGORIES: SkillCategoryMeta[] = [
  { id: 'all', label: 'ทั้งหมด', icon: '✨' },
  { id: 'attack', label: 'โจมตี', icon: '💥' },
  { id: 'support', label: 'ฟื้นฟู & บัฟ', icon: '💚' },
  { id: 'passive', label: 'Passive', icon: '💎' },
];

export interface SkillDef {
  id: ActiveSkillId;
  name: string;
  icon: string;
  category: 'attack' | 'support';
  kind: 'active';
  effect: SkillEffect;
  mult: number; // ตัวคูณพลังที่ Lv.1
  multPerLv: number; // เพิ่มต่อเลเวล
  hits: number;
  mp: number;
  cooldown: number; // วินาที
  maxLevel: number;
  startLevel?: number;
  unlockLevel: number;
  prereq?: { id: AnySkillId; level: number };
  duration?: number;
  autoNote: string;
  desc: string;
}

export interface PassiveSkillDef {
  id: PassiveSkillId;
  name: string;
  icon: string;
  category: 'passive';
  kind: 'passive';
  isKeystone?: boolean;
  maxLevel: number;
  prereq?: { id: AnySkillId; level: number };
  perLevelBonuses?: ExtraDerivedBonuses;
  special?: {
    meleeLifestealPct?: number;
    defMult?: number;
    maxHpMult?: number;
    deadeyeChance?: number;
    magicSkillMult?: number;
    magicMpCostMult?: number;
    healPowerPctPerLv?: number;
  };
  desc: string;
}

export type AnySkillDef = SkillDef | PassiveSkillDef;

export const ALL_SKILL_IDS: ActiveSkillId[] = [
  'slash', 'cleave', 'berserk_aura',
  'arrow', 'arrow_shower',
  'fire_bolt', 'thunder_storm',
  'heal', 'blessing',
];

export const SKILL_ORDER: ActiveSkillId[] = [
  'heal', 'blessing', 'berserk_aura', 'thunder_storm', 'arrow_shower', 'cleave', 'fire_bolt', 'slash', 'arrow',
];

export const DEFAULT_EQUIPPED_SKILLS: [ActiveSkillId | null, ActiveSkillId | null, ActiveSkillId | null, ActiveSkillId | null] = [
  'slash', 'arrow', 'heal', null,
];
export const SLOT_ORDER: (ActiveSkillId | null)[] = DEFAULT_EQUIPPED_SKILLS;

export const SKILLS: Record<ActiveSkillId, SkillDef> = {
  slash: {
    id: 'slash', name: 'ฟันพลังช้างสาร', icon: '⚔️', category: 'attack', kind: 'active', effect: 'melee',
    mult: 1.8, multPerLv: 0.14, hits: 1, mp: 12, cooldown: 6, maxLevel: 10, startLevel: 1, unlockLevel: 1,
    autoNote: 'พร้อมเมื่อไรใช้เลย', desc: 'โจมตีประชิดเป้าหมายเดี่ยว (ATK)',
  },
  cleave: {
    id: 'cleave', name: 'ฟันกวาด', icon: '🌀', category: 'attack', kind: 'active', effect: 'aoe_melee',
    mult: 1.35, multPerLv: 0.12, hits: 1, mp: 14, cooldown: 7, maxLevel: 10, unlockLevel: 1,
    prereq: { id: 'slash', level: 3 },
    autoNote: 'พร้อมเมื่อไรใช้เลย', desc: 'ฟันกวาดมอนทุกตัวในระยะประชิด (ATK)',
  },
  berserk_aura: {
    id: 'berserk_aura', name: 'คลั่งพลัง', icon: '💢', category: 'support', kind: 'active', effect: 'buff',
    mult: 0, multPerLv: 0, hits: 0, mp: 25, cooldown: 18, duration: 8, maxLevel: 5, unlockLevel: 1,
    prereq: { id: 'cleave', level: 3 },
    autoNote: 'พร้อมเมื่อไรใช้เลย', desc: 'บัฟเพิ่ม ASPD +25% และ CRIT +15% (นานขึ้นตามเลเวล)',
  },
  arrow: {
    id: 'arrow', name: 'ยิงธนูเบิ้ล', icon: '🏹', category: 'attack', kind: 'active', effect: 'ranged',
    mult: 1.25, multPerLv: 0.1, hits: 2, mp: 10, cooldown: 5, maxLevel: 10, startLevel: 1, unlockLevel: 1,
    autoNote: 'พร้อมเมื่อไรใช้เลย', desc: 'ยิงธนู 2 ดอกซ้อนใส่ศัตรู (RATK)',
  },
  arrow_shower: {
    id: 'arrow_shower', name: 'ฝนธนู', icon: '🌧️', category: 'attack', kind: 'active', effect: 'aoe_ranged',
    mult: 1.15, multPerLv: 0.1, hits: 1, mp: 20, cooldown: 8, maxLevel: 10, unlockLevel: 1,
    prereq: { id: 'arrow', level: 3 },
    autoNote: 'พร้อมเมื่อไรใช้เลย', desc: 'ยิงธนูหมู่มอนทุกตัวบนฉาก (RATK)',
  },
  fire_bolt: {
    id: 'fire_bolt', name: 'ศรเพลิง', icon: '🔥', category: 'attack', kind: 'active', effect: 'magic',
    mult: 2.2, multPerLv: 0.16, hits: 1, mp: 16, cooldown: 5, maxLevel: 10, unlockLevel: 1,
    autoNote: 'พร้อมเมื่อไรใช้เลย', desc: 'ยิงลูกไฟเวทเดี่ยวใส่เป้าหมาย (MATK)',
  },
  thunder_storm: {
    id: 'thunder_storm', name: 'พายุสายฟ้า', icon: '🌩️', category: 'attack', kind: 'active', effect: 'aoe_magic',
    mult: 1.4, multPerLv: 0.12, hits: 1, mp: 28, cooldown: 9, maxLevel: 10, unlockLevel: 1,
    prereq: { id: 'fire_bolt', level: 3 },
    autoNote: 'พร้อมเมื่อไรใช้เลย', desc: 'โจมตีเวทหมู่ทุกตัวบนฉาก (MATK)',
  },
  heal: {
    id: 'heal', name: 'ปฐมพยาบาล', icon: '💚', category: 'support', kind: 'active', effect: 'heal',
    mult: 1, multPerLv: 0.08, hits: 0, mp: 18, cooldown: 12, maxLevel: 10, startLevel: 1, unlockLevel: 1,
    autoNote: 'HP < 70%', desc: 'ฟื้นฟู HP ทันทีตาม MaxHP + MATK + VIT',
  },
  blessing: {
    id: 'blessing', name: 'พรคุ้มครอง', icon: '🛡️', category: 'support', kind: 'active', effect: 'blessing',
    mult: 0, multPerLv: 0, hits: 0, mp: 22, cooldown: 16, duration: 10, maxLevel: 5, unlockLevel: 1,
    prereq: { id: 'heal', level: 3 },
    autoNote: 'พร้อมเมื่อไรใช้เลย', desc: 'บัฟเพิ่ม DEF +20% และฟื้น HP ต่อเนื่อง',
  },
};

export const PASSIVE_SKILLS: Record<PassiveSkillId, PassiveSkillDef> = {
  sword_mastery: {
    id: 'sword_mastery', name: 'ชำนาญดาบ', icon: '🗡️', category: 'passive', kind: 'passive', maxLevel: 10,
    perLevelBonuses: { atk: 4 },
    desc: 'เพิ่ม ATK +4 ต่อเลเวล',
  },
  iron_body: {
    id: 'iron_body', name: 'กายาเหล็ก', icon: '🛡️', category: 'passive', kind: 'passive', maxLevel: 10,
    perLevelBonuses: { maxHp: 25, def: 2 },
    desc: 'เพิ่ม Max HP +25 และ DEF +2 ต่อเลเวล',
  },
  bloodlust: {
    id: 'bloodlust', name: 'จอมคลั่ง (Keystone)', icon: '🩸', category: 'passive', kind: 'passive', isKeystone: true, maxLevel: 1,
    prereq: { id: 'sword_mastery', level: 5 },
    special: { meleeLifestealPct: 0.04, defMult: 0.75 },
    desc: 'ดูดเลือดประชิด 4% ของดาเมจที่ทำได้ แต่ลด DEF -25%',
  },
  eagle_eye: {
    id: 'eagle_eye', name: 'สายตาเหยี่ยว', icon: '🎯', category: 'passive', kind: 'passive', maxLevel: 10,
    perLevelBonuses: { ratk: 4, hit: 2 },
    desc: 'เพิ่ม RATK +4 และ HIT +2 ต่อเลเวล',
  },
  wind_walk: {
    id: 'wind_walk', name: 'ก้าวพริ้ว', icon: '💨', category: 'passive', kind: 'passive', maxLevel: 10,
    perLevelBonuses: { aspd: 0.04, flee: 1.5 },
    desc: 'เพิ่ม ASPD +0.04 และ FLEE +1.5% ต่อเลเวล',
  },
  deadeye: {
    id: 'deadeye', name: 'สังหารเฉียบพลัน (Keystone)', icon: '🦅', category: 'passive', kind: 'passive', isKeystone: true, maxLevel: 1,
    prereq: { id: 'eagle_eye', level: 5 },
    special: { deadeyeChance: 0.18, maxHpMult: 0.8 },
    desc: 'ตีปกติมีโอกาส 18% ยิงซ้ำ 2 นัด (60% ดาเมจ) แต่ Max HP -20%',
  },
  mage_mastery: {
    id: 'mage_mastery', name: 'ชำนาญเวท', icon: '🔮', category: 'passive', kind: 'passive', maxLevel: 10,
    perLevelBonuses: { matk: 4, maxMp: 12 },
    desc: 'เพิ่ม MATK +4 และ Max MP +12 ต่อเลเวล',
  },
  mana_flow: {
    id: 'mana_flow', name: 'กระแสเวท', icon: '🌊', category: 'passive', kind: 'passive', maxLevel: 10,
    perLevelBonuses: { mpRegen: 0.6, cdr: 1.5 },
    desc: 'เพิ่มฟื้น MP +0.6/วิ และลดคูลดาวน์ +1.5% ต่อเลเวล',
  },
  overload: {
    id: 'overload', name: 'คลังเวทไร้ขีด (Keystone)', icon: '💠', category: 'passive', kind: 'passive', isKeystone: true, maxLevel: 1,
    prereq: { id: 'mage_mastery', level: 5 },
    special: { magicSkillMult: 0.35, magicMpCostMult: 1.3 },
    desc: 'สกิลเวทแรงขึ้น +35% แต่ใช้ MP เพิ่ม +30%',
  },
  mercy_heart: {
    id: 'mercy_heart', name: 'เมตตาจิต', icon: '💖', category: 'passive', kind: 'passive', maxLevel: 10,
    perLevelBonuses: { maxHp: 20 },
    special: { healPowerPctPerLv: 0.08 },
    desc: 'เพิ่ม Max HP +20 และผลสกิลฮีล +8% ต่อเลเวล',
  },
  meditation: {
    id: 'meditation', name: 'ฟื้นฟูจิต', icon: '✨', category: 'passive', kind: 'passive', maxLevel: 10,
    perLevelBonuses: { hpRegen: 0.5, mpRegen: 0.5 },
    desc: 'เพิ่มฟื้น HP +0.5/วิ และฟื้น MP +0.5/วิ ต่อเลเวล',
  },
};

export const ALL_PASSIVE_IDS = Object.keys(PASSIVE_SKILLS) as PassiveSkillId[];
export const ALL_ANY_SKILLS: AnySkillDef[] = [
  ...ALL_SKILL_IDS.map((id) => SKILLS[id]),
  ...ALL_PASSIVE_IDS.map((id) => PASSIVE_SKILLS[id]),
];
export const ANY_SKILL_MAP: Record<string, AnySkillDef> = Object.fromEntries(
  ALL_ANY_SKILLS.map((s) => [s.id, s]),
);

export const HEAL_FORMULA = { maxHpPct: 0.1, matkMult: 1.2, vitMult: 0.5 };

export function isSkillId(v: unknown): v is ActiveSkillId {
  return typeof v === 'string' && v in SKILLS;
}

export function isAnySkillId(v: unknown): v is AnySkillId {
  return typeof v === 'string' && v in ANY_SKILL_MAP;
}

export function createDefaultSkillLevels(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const id of ALL_SKILL_IDS) {
    if (SKILLS[id].startLevel) out[id] = SKILLS[id].startLevel;
  }
  return out;
}

export function getSkillLevel(skillLevels: Record<string, number> | undefined, id: AnySkillId): number {
  const raw = skillLevels?.[id] ?? 0;
  if (raw > 0) return raw;
  const def = ANY_SKILL_MAP[id];
  return def && def.kind === 'active' && def.startLevel ? def.startLevel : 0;
}

export function canUpgradeSkill(skillLevels: Record<string, number> | undefined, id: AnySkillId): { ok: boolean; reason?: string } {
  const def = ANY_SKILL_MAP[id];
  if (!def) return { ok: false, reason: 'ไม่พบสกิล' };
  const lv = getSkillLevel(skillLevels, id);
  if (lv >= def.maxLevel) return { ok: false, reason: 'เลเวลเต็มแล้ว' };
  if (def.prereq) {
    const reqLv = getSkillLevel(skillLevels, def.prereq.id);
    if (reqLv < def.prereq.level) {
      const reqName = ANY_SKILL_MAP[def.prereq.id]?.name ?? def.prereq.id;
      return { ok: false, reason: `ต้องการ ${reqName} Lv.${def.prereq.level}` };
    }
  }
  return { ok: true };
}

export function getUnlockedSkillsForLevel(_level: number, skillLevels?: Record<string, number>): ActiveSkillId[] {
  return ALL_SKILL_IDS.filter((id) => getSkillLevel(skillLevels, id) > 0);
}

export function getSkillMult(def: SkillDef, lv: number): number {
  return def.mult + Math.max(0, lv - 1) * def.multPerLv;
}

export interface PassiveSkillEffects {
  bonuses: ExtraDerivedBonuses;
  meleeLifestealPct: number;
  defMult: number;
  maxHpMult: number;
  deadeyeChance: number;
  magicSkillMult: number;
  magicMpCostMult: number;
  healPowerMult: number;
}

export function getPassiveEffects(skillLevels: Record<string, number> | undefined): PassiveSkillEffects {
  const bonuses: ExtraDerivedBonuses = {};
  const out: PassiveSkillEffects = {
    bonuses,
    meleeLifestealPct: 0,
    defMult: 1,
    maxHpMult: 1,
    deadeyeChance: 0,
    magicSkillMult: 1,
    magicMpCostMult: 1,
    healPowerMult: 1,
  };
  for (const pid of ALL_PASSIVE_IDS) {
    const lv = getSkillLevel(skillLevels, pid);
    if (lv <= 0) continue;
    const p = PASSIVE_SKILLS[pid];
    if (p.perLevelBonuses) {
      for (const [k, v] of Object.entries(p.perLevelBonuses) as [keyof ExtraDerivedBonuses, number | undefined][]) {
        if (v) bonuses[k] = (bonuses[k] ?? 0) + v * lv;
      }
    }
    const sp = p.special;
    if (sp) {
      if (sp.meleeLifestealPct) out.meleeLifestealPct += sp.meleeLifestealPct;
      if (sp.defMult) out.defMult *= sp.defMult;
      if (sp.maxHpMult) out.maxHpMult *= sp.maxHpMult;
      if (sp.deadeyeChance) out.deadeyeChance += sp.deadeyeChance;
      if (sp.magicSkillMult) out.magicSkillMult += sp.magicSkillMult;
      if (sp.magicMpCostMult) out.magicMpCostMult *= sp.magicMpCostMult;
      if (sp.healPowerPctPerLv) out.healPowerMult += sp.healPowerPctPerLv * lv;
    }
  }
  return out;
}

export function getSkillResetCost(level: number): number {
  return Math.max(100, level * BALANCE.respecCostPerLevel);
}
