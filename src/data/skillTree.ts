import { BALANCE } from './balance';
import type { ExtraDerivedBonuses } from './stats';

export type SkillBranch = 'core' | 'warrior' | 'ranger' | 'mage';
export type SkillNodeTier = 'root' | 'minor' | 'notable' | 'keystone';

export interface SkillNodeDef {
  id: string;
  name: string;
  icon: string;
  branch: SkillBranch;
  tier: SkillNodeTier;
  desc: string;
  /** พิกัดบนผัง Constellation (0..400) */
  x: number;
  y: number;
  neighbors: string[];
  bonuses?: ExtraDerivedBonuses;
  /** เอฟเฟกต์พิเศษระดับ Notable/Keystone */
  special?: {
    meleeSkillMult?: number; // +0.2 = แรงขึ้น 20%
    aoeMagicMult?: number;
    magicSkillMult?: number;
    magicMpCostMult?: number;
    meleeLifestealPct?: number; // ดูดเลือดจากดาเมจประชิด
    defMult?: number; // ตัวคูณ DEF (เช่น 0.75 = ลด 25%)
    maxHpMult?: number; // ตัวคูณ Max HP (เช่น 0.8 = ลด 20%)
    deadeyeChance?: number; // โอกาสตีปกติยิงซ้ำ 2 นัด (60% ดาเมจ)
  };
}

/** ผังสกิล PoE2 Mini (28 โหนด: ศูนย์กลาง + 3 กิ่ง + สะพานเชื่อมข้ามกิ่ง) */
export const SKILL_TREE_NODES: SkillNodeDef[] = [
  // ศูนย์กลาง
  {
    id: 'root', name: 'นักผจญภัย', icon: '⭐', branch: 'core', tier: 'root',
    desc: 'จุดเริ่มต้นผังสกิล: Max HP +15, Max MP +10',
    x: 200, y: 200,
    neighbors: ['w1', 'r1', 'm1'],
    bonuses: { maxHp: 15, maxMp: 10 },
  },

  // กิ่งแดง: วิถีนักรบ (ซ้าย-ล่าง)
  {
    id: 'w1', name: 'กล้ามเนื้อเหล็ก', icon: '🗡️', branch: 'warrior', tier: 'minor',
    desc: 'ATK +5',
    x: 155, y: 230, neighbors: ['root', 'w2', 'w3'], bonuses: { atk: 5 },
  },
  {
    id: 'w2', name: 'กายาอึด', icon: '❤️', branch: 'warrior', tier: 'minor',
    desc: 'Max HP +40',
    x: 112, y: 215, neighbors: ['w1', 'w4', 'r3'], bonuses: { maxHp: 40 },
  },
  {
    id: 'w3', name: 'หนังเหนียว', icon: '🛡️', branch: 'warrior', tier: 'minor',
    desc: 'DEF +3',
    x: 155, y: 278, neighbors: ['w1', 'w5', 'm2'], bonuses: { def: 3 },
  },
  {
    id: 'w4', name: 'ฟื้นฟูศึก', icon: '💚', branch: 'warrior', tier: 'minor',
    desc: 'ฟื้น HP +1.0/วิ, Max HP +30',
    x: 72, y: 245, neighbors: ['w2', 'w_notable1'], bonuses: { hpRegen: 1.0, maxHp: 30 },
  },
  {
    id: 'w5', name: 'คมดาบหนัก', icon: '⚔️', branch: 'warrior', tier: 'minor',
    desc: 'ATK +8, CRIT +2%',
    x: 120, y: 318, neighbors: ['w3', 'w_notable1'], bonuses: { atk: 8, crit: 2 },
  },
  {
    id: 'w_notable1', name: 'เลือดเดือด', icon: '🔥', branch: 'warrior', tier: 'notable',
    desc: 'สกิลฟันพลังช้างสารและฟันกวาดแรงขึ้น +20%, ATK +10',
    x: 72, y: 298, neighbors: ['w4', 'w5', 'w6', 'w7'],
    bonuses: { atk: 10 }, special: { meleeSkillMult: 0.2 },
  },
  {
    id: 'w6', name: 'ป้อมปราการ', icon: '🏰', branch: 'warrior', tier: 'minor',
    desc: 'DEF +5, Max HP +50',
    x: 42, y: 335, neighbors: ['w_notable1', 'w_notable2'], bonuses: { def: 5, maxHp: 50 },
  },
  {
    id: 'w7', name: 'สังหารประชิด', icon: '💥', branch: 'warrior', tier: 'minor',
    desc: 'ATK +12, CRIT DMG +10%',
    x: 96, y: 356, neighbors: ['w_notable1', 'w_notable2'], bonuses: { atk: 12, critDmg: 0.1 },
  },
  {
    id: 'w_notable2', name: 'จอมคลั่ง (Keystone)', icon: '🩸', branch: 'warrior', tier: 'keystone',
    desc: 'Keystone: ดาเมจประชิดดูดเลือด 4% ของดาเมจที่ทำได้ แต่ DEF -25%',
    x: 56, y: 374, neighbors: ['w6', 'w7'],
    special: { meleeLifestealPct: 0.04, defMult: 0.75 },
  },

  // กิ่งเขียว: วิถีพราน (บน)
  {
    id: 'r1', name: 'สายตาเหยี่ยว', icon: '🏹', branch: 'ranger', tier: 'minor',
    desc: 'RATK +5',
    x: 200, y: 148, neighbors: ['root', 'r2', 'r3'], bonuses: { ratk: 5 },
  },
  {
    id: 'r2', name: 'ก้าวพริ้ว', icon: '💨', branch: 'ranger', tier: 'minor',
    desc: 'ASPD +0.08, FLEE +3%',
    x: 242, y: 122, neighbors: ['r1', 'r4', 'm3'], bonuses: { aspd: 0.08, flee: 3 },
  },
  {
    id: 'r3', name: 'เล็งจุดตาย', icon: '🎯', branch: 'ranger', tier: 'minor',
    desc: 'HIT +5, CRIT +3%',
    x: 158, y: 122, neighbors: ['r1', 'r5', 'w2'], bonuses: { hit: 5, crit: 3 },
  },
  {
    id: 'r4', name: 'ลมกรด', icon: '🍃', branch: 'ranger', tier: 'minor',
    desc: 'ASPD +0.12, RATK +6',
    x: 248, y: 78, neighbors: ['r2', 'r_notable1'], bonuses: { aspd: 0.12, ratk: 6 },
  },
  {
    id: 'r5', name: 'ธนูคม', icon: '✨', branch: 'ranger', tier: 'minor',
    desc: 'CRIT +4%, CRIT DMG +12%',
    x: 152, y: 78, neighbors: ['r3', 'r_notable1'], bonuses: { crit: 4, critDmg: 0.12 },
  },
  {
    id: 'r_notable1', name: 'ศรแม่นยำ', icon: '⚡', branch: 'ranger', tier: 'notable',
    desc: 'CRIT DMG +20%, RATK +10, HIT +6',
    x: 200, y: 66, neighbors: ['r4', 'r5', 'r6', 'r7'],
    bonuses: { critDmg: 0.2, ratk: 10, hit: 6 },
  },
  {
    id: 'r6', name: 'ยิงรัวต่อเนื่อง', icon: '🌪️', branch: 'ranger', tier: 'minor',
    desc: 'ASPD +0.15',
    x: 244, y: 38, neighbors: ['r_notable1', 'r_keystone'], bonuses: { aspd: 0.15 },
  },
  {
    id: 'r7', name: 'พิฆาตจุดอ่อน', icon: '💫', branch: 'ranger', tier: 'minor',
    desc: 'RATK +12, CRIT +5%',
    x: 156, y: 38, neighbors: ['r_notable1', 'r_keystone'], bonuses: { ratk: 12, crit: 5 },
  },
  {
    id: 'r_keystone', name: 'สังหารเฉียบพลัน (Keystone)', icon: '🦅', branch: 'ranger', tier: 'keystone',
    desc: 'Keystone: ตีปกติมีโอกาส 18% ยิงซ้ำ 2 นัด (60% ดาเมจ) แต่ Max HP -20%',
    x: 200, y: 24, neighbors: ['r6', 'r7'],
    special: { deadeyeChance: 0.18, maxHpMult: 0.8 },
  },

  // กิ่งฟ้า: วิถีจอมเวท (ขวา-ล่าง)
  {
    id: 'm1', name: 'ประกายมานา', icon: '🔮', branch: 'mage', tier: 'minor',
    desc: 'MATK +5',
    x: 245, y: 230, neighbors: ['root', 'm2', 'm3'], bonuses: { matk: 5 },
  },
  {
    id: 'm2', name: 'บ่อน้ำเวท', icon: '💧', branch: 'mage', tier: 'minor',
    desc: 'Max MP +25',
    x: 245, y: 278, neighbors: ['m1', 'm4', 'w3'], bonuses: { maxMp: 25 },
  },
  {
    id: 'm3', name: 'ร่ายเร็ว', icon: '⏱️', branch: 'mage', tier: 'minor',
    desc: 'ลดคูลดาวน์ +4%',
    x: 288, y: 215, neighbors: ['m1', 'm5', 'r2'], bonuses: { cdr: 4 },
  },
  {
    id: 'm4', name: 'กระแสเวท', icon: '🌊', branch: 'mage', tier: 'minor',
    desc: 'ฟื้น MP +1.5/วิ, Max MP +20',
    x: 280, y: 318, neighbors: ['m2', 'm_notable1'], bonuses: { mpRegen: 1.5, maxMp: 20 },
  },
  {
    id: 'm5', name: 'ปัญญาจอมเวท', icon: '📘', branch: 'mage', tier: 'minor',
    desc: 'MATK +10, ลดคูลดาวน์ +3%',
    x: 328, y: 245, neighbors: ['m3', 'm_notable1'], bonuses: { matk: 10, cdr: 3 },
  },
  {
    id: 'm_notable1', name: 'พายุโหม', icon: '🌩️', branch: 'mage', tier: 'notable',
    desc: 'พายุสายฟ้าแรงขึ้น +20%, MATK +12',
    x: 328, y: 298, neighbors: ['m4', 'm5', 'm6', 'm7'],
    bonuses: { matk: 12 }, special: { aoeMagicMult: 0.2 },
  },
  {
    id: 'm6', name: 'คลังอาคม', icon: '✨', branch: 'mage', tier: 'minor',
    desc: 'Max MP +35, ฟื้น MP +1.5/วิ',
    x: 304, y: 356, neighbors: ['m_notable1', 'm_keystone'], bonuses: { maxMp: 35, mpRegen: 1.5 },
  },
  {
    id: 'm7', name: 'เพลิงเวท', icon: '🔥', branch: 'mage', tier: 'minor',
    desc: 'MATK +14, ลดคูลดาวน์ +4%',
    x: 358, y: 335, neighbors: ['m_notable1', 'm_keystone'], bonuses: { matk: 14, cdr: 4 },
  },
  {
    id: 'm_keystone', name: 'คลังเวทไร้ขีด (Keystone)', icon: '💠', branch: 'mage', tier: 'keystone',
    desc: 'Keystone: สกิลเวทแรงขึ้น +35% แต่ใช้ MP เพิ่ม +30%',
    x: 344, y: 374, neighbors: ['m6', 'm7'],
    special: { magicSkillMult: 0.35, magicMpCostMult: 1.3 },
  },
];

export const SKILL_TREE_MAP: Record<string, SkillNodeDef> = Object.fromEntries(
  SKILL_TREE_NODES.map((n) => [n.id, n]),
);

export function isSkillNodeId(v: unknown): v is string {
  return typeof v === 'string' && v in SKILL_TREE_MAP;
}

export function canUnlockSkillNode(unlocked: string[], nodeId: string): boolean {
  const node = SKILL_TREE_MAP[nodeId];
  if (!node) return false;
  if (unlocked.includes(nodeId)) return false;
  return node.neighbors.some((nb) => unlocked.includes(nb));
}

export interface SkillTreeComputed {
  bonuses: ExtraDerivedBonuses;
  meleeSkillMult: number;
  aoeMagicMult: number;
  magicSkillMult: number;
  magicMpCostMult: number;
  meleeLifestealPct: number;
  defMult: number;
  maxHpMult: number;
  deadeyeChance: number;
}

export function getSkillTreeEffects(unlocked: string[]): SkillTreeComputed {
  const bonuses: ExtraDerivedBonuses = {};
  const out: SkillTreeComputed = {
    bonuses,
    meleeSkillMult: 1,
    aoeMagicMult: 1,
    magicSkillMult: 1,
    magicMpCostMult: 1,
    meleeLifestealPct: 0,
    defMult: 1,
    maxHpMult: 1,
    deadeyeChance: 0,
  };
  for (const id of unlocked) {
    const node = SKILL_TREE_MAP[id];
    if (!node) continue;
    if (node.bonuses) {
      for (const [k, v] of Object.entries(node.bonuses) as [keyof ExtraDerivedBonuses, number | undefined][]) {
        if (v) bonuses[k] = (bonuses[k] ?? 0) + v;
      }
    }
    const sp = node.special;
    if (sp) {
      if (sp.meleeSkillMult) out.meleeSkillMult += sp.meleeSkillMult;
      if (sp.aoeMagicMult) out.aoeMagicMult += sp.aoeMagicMult;
      if (sp.magicSkillMult) out.magicSkillMult += sp.magicSkillMult;
      if (sp.magicMpCostMult) out.magicMpCostMult *= sp.magicMpCostMult;
      if (sp.meleeLifestealPct) out.meleeLifestealPct += sp.meleeLifestealPct;
      if (sp.defMult) out.defMult *= sp.defMult;
      if (sp.maxHpMult) out.maxHpMult *= sp.maxHpMult;
      if (sp.deadeyeChance) out.deadeyeChance += sp.deadeyeChance;
    }
  }
  return out;
}

export function getRespecCost(level: number): number {
  return Math.max(100, level * BALANCE.respecCostPerLevel);
}
