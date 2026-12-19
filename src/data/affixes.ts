import type { Rng } from '../utils/combat';

export type EquipTier = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export const AFFIX_IDS = [
  'atk',
  'matk',
  'maxHp',
  'maxMp',
  'def',
  'hit',
  'flee',
  'crit',
  'critDmg',
  'aspd',
  'cdReduce',
] as const;

export type AffixId = (typeof AFFIX_IDS)[number];
export type AffixUnit = 'Flat' | '%';

export interface AffixDef {
  id: AffixId;
  label: string;
  unit: AffixUnit;
  /** ช่วงค่าสุ่มสำหรับ T1..T10 (index 0 = T1, index 9 = T10) */
  ranges: readonly [number, number][];
}

export interface AffixRoll {
  id: AffixId;
  value: number;
}

export const AFFIX_DEFS: Record<AffixId, AffixDef> = {
  atk: {
    id: 'atk',
    label: 'ATK (กายภาพ: ประชิด+ไกล)',
    unit: 'Flat',
    ranges: [
      [2, 6], [7, 14], [15, 26], [27, 42], [43, 65],
      [66, 95], [96, 130], [131, 175], [176, 230], [231, 300],
    ],
  },
  matk: {
    id: 'matk',
    label: 'MATK (โจมตีเวท)',
    unit: 'Flat',
    ranges: [
      [2, 6], [7, 14], [15, 26], [27, 42], [43, 65],
      [66, 95], [96, 130], [131, 175], [176, 230], [231, 300],
    ],
  },
  maxHp: {
    id: 'maxHp',
    label: 'Max HP',
    unit: 'Flat',
    ranges: [
      [25, 60], [65, 140], [150, 260], [270, 420], [430, 680],
      [690, 1000], [1050, 1450], [1500, 2000], [2100, 2800], [2900, 4000],
    ],
  },
  maxMp: {
    id: 'maxMp',
    label: 'Max MP',
    unit: 'Flat',
    ranges: [
      [10, 30], [32, 65], [70, 120], [125, 190], [200, 300],
      [310, 440], [450, 600], [620, 800], [820, 1050], [1100, 1400],
    ],
  },
  def: {
    id: 'def',
    label: 'DEF (ป้องกัน)',
    unit: 'Flat',
    ranges: [
      [1, 4], [5, 9], [10, 17], [18, 28], [29, 42],
      [43, 60], [61, 82], [83, 110], [111, 145], [146, 190],
    ],
  },
  hit: {
    id: 'hit',
    label: 'HIT (แม่นยำ)',
    unit: 'Flat',
    ranges: [
      [2, 5], [6, 11], [12, 20], [21, 32], [33, 48],
      [49, 68], [69, 92], [93, 122], [123, 160], [161, 210],
    ],
  },
  flee: {
    id: 'flee',
    label: 'FLEE (หลบหลีก)',
    unit: '%',
    ranges: [
      [1, 2], [2, 4], [4, 6], [6, 8], [8, 11],
      [11, 14], [14, 17], [17, 21], [21, 25], [25, 30],
    ],
  },
  crit: {
    id: 'crit',
    label: 'CRIT (โอกาสคริติคอล)',
    unit: '%',
    ranges: [
      [1, 3], [3, 5], [5, 7], [7, 10], [10, 13],
      [13, 16], [16, 20], [20, 24], [24, 28], [28, 35],
    ],
  },
  critDmg: {
    id: 'critDmg',
    label: 'CRIT DMG (ความแรงคริ)',
    unit: '%',
    ranges: [
      [2, 5], [5, 9], [9, 14], [14, 20], [20, 27],
      [27, 35], [35, 44], [44, 54], [54, 65], [65, 80],
    ],
  },
  aspd: {
    id: 'aspd',
    label: 'ASPD (ความเร็วโจมตี)',
    unit: '%',
    ranges: [
      [1, 2], [2, 4], [4, 6], [6, 8], [8, 11],
      [11, 14], [14, 17], [17, 20], [20, 23], [23, 26],
    ],
  },
  cdReduce: {
    id: 'cdReduce',
    label: 'ลดคูลดาวน์สกิล (CD Reduce)',
    unit: '%',
    ranges: [
      [1, 2], [2, 3], [3, 5], [5, 7], [7, 9],
      [9, 11], [11, 13], [13, 15], [15, 18], [18, 20],
    ],
  },
};

/** สุ่ม 3 ออฟชันไม่ซ้ำจากพูล 11 รายการตาม Tier (T1–T10) */
export function rollRandomAffixes(tier: EquipTier, rng: Rng, count = 3): AffixRoll[] {
  const pool = [...AFFIX_IDS];
  const n = Math.min(count, pool.length);
  const picked: AffixRoll[] = [];
  for (let i = 0; i < n; i++) {
    const idx = i + (Math.floor(rng() * (pool.length - i)) % (pool.length - i));
    const tmp = pool[i];
    pool[i] = pool[idx];
    pool[idx] = tmp;

    const id = pool[i];
    const [min, max] = AFFIX_DEFS[id].ranges[tier - 1];
    const span = max - min + 1;
    const value = min + (Math.floor(rng() * span) % span);
    picked.push({ id, value });
  }
  return picked;
}

/** แปลง AffixRoll[] เป็นก้อนโบนัสสำหรับนำไปรวมใน deriveStats */
export function affixesToBonuses(affixes?: AffixRoll[]): Partial<Record<AffixId | 'cdr', number>> {
  const out: Partial<Record<AffixId | 'cdr', number>> = {};
  if (!affixes) return out;
  for (const a of affixes) {
    if (a.id === 'critDmg' || a.id === 'aspd') {
      out[a.id] = Number(((out[a.id] ?? 0) + a.value / 100).toFixed(4));
    } else if (a.id === 'cdReduce') {
      out.cdr = (out.cdr ?? 0) + a.value;
    } else {
      out[a.id] = (out[a.id] ?? 0) + a.value;
    }
  }
  return out;
}
