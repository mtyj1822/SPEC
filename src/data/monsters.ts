import { BALANCE } from './balance';

export type LegacyMonsterKind =
  | 'S' | 'H' | 'W' | 'M' | 'B' | 'G'
  | 'SC' | 'MU' | 'AN'
  | 'YE' | 'IS' | 'ID'
  | 'IM' | 'LK' | 'PH'
  | 'GA' | 'DK' | 'DL';

export type MonsterFamilyId = 'wood' | 'iron' | 'sinew' | 'gem' | 'cloth' | 'leather' | 'feather' | 'boss';
export type TierNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
export type TierMonsterKind = `tm_${MonsterFamilyId}_t${TierNumber}`;
export type MonsterKind = LegacyMonsterKind | TierMonsterKind;

export const LEGACY_MONSTER_ORDER: LegacyMonsterKind[] = [
  'S', 'H', 'W', 'M', 'B', 'G',
  'SC', 'MU', 'AN',
  'YE', 'IS', 'ID',
  'IM', 'LK', 'PH',
  'GA', 'DK', 'DL',
];

export const MONSTER_HABITAT: Record<MonsterKind, string> = {
  S: 'Map 1–10 · ทุ่งหญ้าหน้าเมืองหลวง',
  H: 'Map 1–10 · ทุ่งหญ้าหน้าเมืองหลวง',
  W: 'Map 1–10 · ทุ่งหญ้า / ชายป่า',
  M: 'Map 2–10 · ป่าสนพลบค่ำ',
  B: 'Map 2–10 · ป่าสนพลบค่ำ',
  G: 'Map 2–10 · ป่าสนพลบค่ำ',
  SC: 'Map 11–20 · ทะเลทราย & ซากโบราณ',
  MU: 'Map 11–20 · ทะเลทราย & ซากโบราณ',
  AN: 'Map 11–20 · ทะเลทราย & ซากโบราณ',
  YE: 'Map 21–30 · ถ้ำผลึกน้ำแข็ง',
  IS: 'Map 21–30 · ถ้ำผลึกน้ำแข็ง',
  ID: 'Map 21–30 · ถ้ำผลึกน้ำแข็ง',
  IM: 'Map 31–40 · หุบเขาภูเขาไฟ',
  LK: 'Map 31–40 · หุบเขาภูเขาไฟ',
  PH: 'Map 31–40 · หุบเขาภูเขาไฟ',
  GA: 'Map 41–50 · ปราสาทจอมมาร',
  DK: 'Map 41–50 · ปราสาทจอมมาร',
  DL: 'Map 41–50 · ปราสาทจอมมาร',
} as Record<MonsterKind, string>;

export interface MonsterCustomDrop {
  itemId: string;
  rate: number; // 0..1 (เช่น 0.05 = 5%)
}

export interface MonsterDropRates {
  redPotion?: number;
  bluePotion?: number;
  equipment?: number;
  bossEquipment?: number;
  enhanceMat?: number;
  ore?: number;
  bossProtection?: number;
}

export type MonsterAttackType = 'melee' | 'ranged';

export interface MonsterBase {
  id: string;
  kind: MonsterKind;
  name: string;
  hp: number;
  atk: number;
  def: number;
  flee: number;
  interval: number;
  exp: number;
  zeny: number;
  attackType?: MonsterAttackType;
  attackRange?: number;
  moveSpeed?: number;
  dropRates?: MonsterDropRates;
  customDrops?: MonsterCustomDrop[];
}

export const LEGACY_MONSTERS: Record<LegacyMonsterKind, MonsterBase> = {
  S: { id: 'm00001', kind: 'S', name: 'สไลม์ชมพู', hp: 45, atk: 7, def: 0, flee: 0, interval: 2.0, exp: 9, zeny: 3 },
  H: { id: 'm00002', kind: 'H', name: 'ตั๊กแตนเขียว', hp: 60, atk: 10, def: 2, flee: 8, interval: 1.7, exp: 14, zeny: 5 },
  W: { id: 'm00003', kind: 'W', name: 'หมาป่าทุ่งหญ้า', hp: 110, atk: 14, def: 4, flee: 5, interval: 1.8, exp: 24, zeny: 9 },
  M: { id: 'm00004', kind: 'M', name: 'เห็ดพิษม่วง', hp: 75, atk: 12, def: 3, flee: 6, interval: 1.9, exp: 18, zeny: 7 },
  B: { id: 'm00005', kind: 'B', name: 'ค้างคาวราตรี', hp: 95, atk: 16, def: 4, flee: 14, interval: 1.5, exp: 26, zeny: 10 },
  G: { id: 'm00006', kind: 'G', name: 'โกเลมหิน', hp: 160, atk: 20, def: 8, flee: 2, interval: 2.2, exp: 40, zeny: 16 },
  SC: { id: 'm00007', kind: 'SC', name: 'แมงป่องทราย', hp: 115, atk: 17, def: 5, flee: 10, interval: 1.7, exp: 28, zeny: 11 },
  MU: { id: 'm00008', kind: 'MU', name: 'มัมมี่', hp: 145, atk: 19, def: 7, flee: 6, interval: 1.9, exp: 34, zeny: 14 },
  AN: { id: 'm00009', kind: 'AN', name: 'อะนูบิส', hp: 185, atk: 24, def: 9, flee: 12, interval: 1.6, exp: 48, zeny: 19 },
  YE: { id: 'm00010', kind: 'YE', name: 'เยติ', hp: 165, atk: 21, def: 8, flee: 7, interval: 1.9, exp: 42, zeny: 16 },
  IS: { id: 'm00011', kind: 'IS', name: 'วิญญาณน้ำแข็ง', hp: 140, atk: 25, def: 6, flee: 16, interval: 1.5, exp: 46, zeny: 18 },
  ID: { id: 'm00012', kind: 'ID', name: 'มังกรเกล็ดน้ำแข็ง', hp: 220, atk: 29, def: 11, flee: 10, interval: 1.8, exp: 60, zeny: 24 },
  IM: { id: 'm00013', kind: 'IM', name: 'อิมป์เพลิง', hp: 155, atk: 27, def: 7, flee: 15, interval: 1.5, exp: 52, zeny: 20 },
  LK: { id: 'm00014', kind: 'LK', name: 'อัศวินลาวา', hp: 230, atk: 31, def: 13, flee: 8, interval: 1.9, exp: 68, zeny: 27 },
  PH: { id: 'm00015', kind: 'PH', name: 'ฟีนิกซ์', hp: 205, atk: 34, def: 10, flee: 17, interval: 1.6, exp: 74, zeny: 30 },
  GA: { id: 'm00016', kind: 'GA', name: 'การ์กอยล์', hp: 215, atk: 33, def: 12, flee: 14, interval: 1.7, exp: 76, zeny: 30 },
  DK: { id: 'm00017', kind: 'DK', name: 'อัศวินความมืด', hp: 265, atk: 37, def: 15, flee: 11, interval: 1.8, exp: 90, zeny: 36 },
  DL: { id: 'm00018', kind: 'DL', name: 'จอมมารแห่งมิดการ์ด', hp: 310, atk: 42, def: 17, flee: 13, interval: 1.7, exp: 110, zeny: 45 },
};

export const FLOOR_SCALE = { hp: 0.13, atk: 0.085, def: 0.4, flee: 1, exp: 0.12, zeny: 0.1 };

const RANGED_MONSTERS = new Set<MonsterKind>(['B', 'IS', 'IM', 'PH', 'DL']);
const MONSTER_SPEEDS: Partial<Record<MonsterKind, number>> = {
  S: 24, H: 36, W: 40, M: 24, B: 34, G: 22,
  SC: 34, MU: 26, AN: 32,
  YE: 26, IS: 34, ID: 30,
  IM: 36, LK: 28, PH: 38,
  GA: 34, DK: 30, DL: 32,
};

export function getMonsterCombatProfile(b: MonsterBase): {
  attackType: MonsterAttackType;
  attackRange: number;
  moveSpeed: number;
} {
  const attackType = b.attackType ?? (RANGED_MONSTERS.has(b.kind) ? 'ranged' : 'melee');
  const attackRange = b.attackRange ?? (attackType === 'ranged' ? BALANCE.monsterRangedRange : BALANCE.monsterMeleeRange);
  const moveSpeed = b.moveSpeed ?? MONSTER_SPEEDS[b.kind] ?? BALANCE.monsterMoveSpeed;
  return { attackType, attackRange, moveSpeed };
}

export interface ScaledMonster {
  kind: MonsterKind;
  name: string;
  hp: number;
  atk: number;
  def: number;
  flee: number;
  interval: number;
  exp: number;
  zeny: number;
  attackType: MonsterAttackType;
  attackRange: number;
  moveSpeed: number;
}

/** ปัดแบบ banker's rounding (.5 ปัดไปหาคู่) ตรงกับตารางในสเปค */
export function roundHalfEven(x: number): number {
  const f = Math.floor(x + 1e-9);
  const diff = x - f;
  if (Math.abs(diff - 0.5) < 1e-9) return f % 2 === 0 ? f : f + 1;
  return Math.round(x);
}

// ============ T1–T10 Monster Families (7 ตระกูล + 1 บอส = 80 ตัว) ============
export interface TierZoneInfo {
  tier: TierNumber;
  mapRange: string;
  zoneName: string;
}

export const TIER_ZONES: TierZoneInfo[] = [
  { tier: 1, mapRange: 'M1–10', zoneName: 'ทุ่งหญ้า' },
  { tier: 2, mapRange: 'M11–20', zoneName: 'ทะเลทราย' },
  { tier: 3, mapRange: 'M21–30', zoneName: 'น้ำแข็ง' },
  { tier: 4, mapRange: 'M31–40', zoneName: 'ภูเขาไฟ' },
  { tier: 5, mapRange: 'M41–50', zoneName: 'ปราสาทจอมมาร' },
  { tier: 6, mapRange: 'M51–60', zoneName: 'สุสานพิษ' },
  { tier: 7, mapRange: 'M61–70', zoneName: 'วิหารลอยฟ้า' },
  { tier: 8, mapRange: 'M71–80', zoneName: 'มหาสมุทรลึก' },
  { tier: 9, mapRange: 'M81–90', zoneName: 'นครจักรกล' },
  { tier: 10, mapRange: 'M91–100', zoneName: 'แดนสวรรค์/มิติ' },
];

export interface MonsterFamilyDef {
  family: MonsterFamilyId;
  themeLabel: string;
  dropLabel: string;
  namesByTier: readonly [string, string, string, string, string, string, string, string, string, string];
}

export const MONSTER_FAMILIES: MonsterFamilyDef[] = [
  {
    family: 'wood',
    themeLabel: 'พืช / ต้นไม้',
    dropLabel: 'ไม้ (wood)',
    namesByTier: ['ซุงเดินได้', 'กระบองเพชรหนาม', 'สนหิมะ', 'ต้นไม้ถ่านเพลิง', 'ต้นไม้ต้องสาป', 'รากไม้พิษ', 'ต้นไม้ทองคำ', 'สาหร่ายยักษ์', 'เสาไม้จักรกล', 'พฤกษาสวรรค์'],
  },
  {
    family: 'iron',
    themeLabel: 'หิน / แร่โลหะ',
    dropLabel: 'เหล็ก (iron)',
    namesByTier: ['โกเลมหินแร่', 'โกเลมทองแดง', 'โกเลมเหล็กเยือกแข็ง', 'อัศวินเหล็กหลอม', 'อัศวินความมืด', 'โกเลมเหล็กผุ', 'อัศวินทองคำ', 'โกเลมสมอเรือ', 'หุ่นรบเหล็กกล้า', 'เกราะเทพบรรพกาล'],
  },
  {
    family: 'sinew',
    themeLabel: 'แมลง / สัตว์เหนียว',
    dropLabel: 'เอ็น (sinew)',
    namesByTier: ['ตั๊กแตนเขียว', 'แมงป่องทราย', 'แมลงเกล็ดน้ำแข็ง', 'แมงป่องเพลิง', 'ตั๊กแตนปีศาจ', 'แมลงสุสาน', 'แมลงสายลม', 'แมลงเกราะน้ำ', 'แมลงนาโน', 'แมลงมิติ'],
  },
  {
    family: 'gem',
    themeLabel: 'คริสตัล / วิญญาณ',
    dropLabel: 'อัญมณี (gem)',
    namesByTier: ['พิกซี่ผลึก', 'สคารับอัญมณี', 'วิญญาณคริสตัล', 'ภูตหินลาวา', 'ดวงตาเวทมนตร์', 'ผลึกมรณะ', 'วิญญาณแสง', 'ไข่มุกปีศาจ', 'คอร์พลังงาน', 'ดาวดารา'],
  },
  {
    family: 'cloth',
    themeLabel: 'ผีผ้า / พืชเส้นใย',
    dropLabel: 'ผ้า (cloth)',
    namesByTier: ['โกสท์ผ้าคลุม', 'มัมมี่', 'ผีผ้าหิมะ', 'ปีศาจผ้าคลุมเพลิง', 'แบนชีผ้าขาด', 'ผีผ้าพันแผล', 'ผ้าคลุมเทพ', 'ภูตผ้าใบเรือ', 'ผ้ากันไฟฟ้า', 'อาภรณ์สวรรค์'],
  },
  {
    family: 'leather',
    themeLabel: 'สัตว์ป่า',
    dropLabel: 'หนัง (leather)',
    namesByTier: ['หมาป่าทุ่งหญ้า', 'ไฮยีน่า', 'เยติ', 'หมาป่าเพลิง', 'หมาป่าโลกันตร์', 'หมาป่าซากศพ', 'หมาป่าขาว', 'พรายน้ำ', 'หมาป่าเหล็ก', 'หมาป่าดวงดาว'],
  },
  {
    family: 'feather',
    themeLabel: 'สัตว์ปีก',
    dropLabel: 'ขนนก (feather)',
    namesByTier: ['ค้างคาว / อีกาทุ่ง', 'นกแร้งโบราณ', 'นกฮูกหิมะ', 'ฟีนิกซ์น้อย', 'การ์กอยล์', 'ค้างคาวพิษ', 'วิหคสวรรค์', 'นกนางนวลปีศาจ', 'โดรนปีกเหล็ก', 'เทวทูต'],
  },
  {
    family: 'boss',
    themeLabel: 'บอสประจำเขต',
    dropLabel: 'mat_transfer_boss + Enhance Stone + Ori/Eru',
    namesByTier: ['ราชาต้นไม้', 'อะนูบิส', 'มังกรเกล็ดน้ำแข็ง', 'ราชาอัศวินลาวา', 'จอมมารแห่งมิดการ์ด', 'จ้าวสุสาน', 'ราชันย์สวรรค์', 'เลวีอาธาน', 'โอเมก้าคอร์', 'เทพบรรพกาล'],
  },
];

export const NORMAL_MONSTER_FAMILIES: Exclude<MonsterFamilyId, 'boss'>[] = [
  'wood', 'iron', 'sinew', 'gem', 'cloth', 'leather', 'feather',
];

interface FamilyStatProfile {
  hpMult: number;
  atkMult: number;
  defBonus: number;
  fleeBase: number;
  interval: number;
  expMult: number;
  zenyMult: number;
  attackType: MonsterAttackType;
  moveSpeed: number;
}

const FAMILY_PROFILES: Record<MonsterFamilyId, FamilyStatProfile> = {
  wood: { hpMult: 1.1, atkMult: 0.9, defBonus: 2, fleeBase: 2, interval: 2.0, expMult: 1.0, zenyMult: 1.0, attackType: 'melee', moveSpeed: 24 },
  iron: { hpMult: 1.35, atkMult: 1.05, defBonus: 5, fleeBase: 1, interval: 2.2, expMult: 1.25, zenyMult: 1.25, attackType: 'melee', moveSpeed: 22 },
  sinew: { hpMult: 0.85, atkMult: 0.95, defBonus: 1, fleeBase: 10, interval: 1.65, expMult: 0.95, zenyMult: 0.95, attackType: 'melee', moveSpeed: 36 },
  gem: { hpMult: 0.9, atkMult: 1.15, defBonus: 2, fleeBase: 12, interval: 1.6, expMult: 1.1, zenyMult: 1.15, attackType: 'ranged', moveSpeed: 32 },
  cloth: { hpMult: 0.95, atkMult: 1.0, defBonus: 3, fleeBase: 8, interval: 1.85, expMult: 1.05, zenyMult: 1.05, attackType: 'ranged', moveSpeed: 28 },
  leather: { hpMult: 1.05, atkMult: 1.1, defBonus: 3, fleeBase: 7, interval: 1.75, expMult: 1.15, zenyMult: 1.1, attackType: 'melee', moveSpeed: 38 },
  feather: { hpMult: 0.9, atkMult: 1.12, defBonus: 2, fleeBase: 14, interval: 1.5, expMult: 1.1, zenyMult: 1.1, attackType: 'ranged', moveSpeed: 38 },
  boss: { hpMult: 1.5, atkMult: 1.25, defBonus: 6, fleeBase: 10, interval: 1.65, expMult: 1.5, zenyMult: 1.6, attackType: 'melee', moveSpeed: 30 },
};

const RANGED_BOSS_TIERS = new Set<TierNumber>([5, 7, 9, 10]);

export interface TierMonsterDef {
  id: TierMonsterKind;
  tier: TierNumber;
  family: MonsterFamilyId;
  name: string;
  isBoss: boolean;
  dropMaterialId: string;
  zoneName: string;
  mapRange: string;
  hp: number;
  atk: number;
  def: number;
  flee: number;
  interval: number;
  exp: number;
  zeny: number;
  attackType: MonsterAttackType;
  attackRange: number;
  moveSpeed: number;
}

export const TIER_MONSTERS: TierMonsterDef[] = TIER_ZONES.flatMap((zone) =>
  MONSTER_FAMILIES.map((fam) => {
    const isBoss = fam.family === 'boss';
    const prof = FAMILY_PROFILES[fam.family];
    const t = zone.tier - 1;
    const baseHp = 55 + t * 45;
    const baseAtk = 10 + t * 6;
    const baseDef = 1 + t * 3;
    const baseFlee = t * 2;
    const baseExp = 12 + t * 18;
    const baseZeny = 5 + t * 7;
    const attackType: MonsterAttackType = isBoss && RANGED_BOSS_TIERS.has(zone.tier) ? 'ranged' : prof.attackType;
    const attackRange = attackType === 'ranged' ? BALANCE.monsterRangedRange : BALANCE.monsterMeleeRange;
    return {
      id: `tm_${fam.family}_t${zone.tier}` as TierMonsterKind,
      tier: zone.tier,
      family: fam.family,
      name: fam.namesByTier[zone.tier - 1],
      isBoss,
      dropMaterialId: isBoss ? 'mat_transfer_boss' : `mat_${fam.family}_t${zone.tier}`,
      zoneName: zone.zoneName,
      mapRange: zone.mapRange,
      hp: roundHalfEven(baseHp * prof.hpMult),
      atk: roundHalfEven(baseAtk * prof.atkMult),
      def: baseDef + prof.defBonus,
      flee: baseFlee + prof.fleeBase,
      interval: prof.interval,
      exp: roundHalfEven(baseExp * prof.expMult),
      zeny: roundHalfEven(baseZeny * prof.zenyMult),
      attackType,
      attackRange,
      moveSpeed: prof.moveSpeed,
    };
  }),
);

export const TIER_MONSTERS_BY_ID: Record<TierMonsterKind, TierMonsterDef> = Object.fromEntries(
  TIER_MONSTERS.map((m) => [m.id, m]),
) as Record<TierMonsterKind, TierMonsterDef>;

export const TIER_MONSTER_ORDER: TierMonsterKind[] = TIER_MONSTERS.map((m) => m.id);
export const MONSTER_ORDER: MonsterKind[] = TIER_MONSTER_ORDER;
export const ALL_MONSTER_KINDS: MonsterKind[] = [...LEGACY_MONSTER_ORDER, ...TIER_MONSTER_ORDER];

for (const tm of TIER_MONSTERS) {
  MONSTER_HABITAT[tm.id] = `${tm.mapRange} · ${tm.zoneName}`;
}

const TIER_MONSTER_BASES = Object.fromEntries(
  TIER_MONSTERS.map((tm) => [
    tm.id,
    {
      id: tm.id,
      kind: tm.id as MonsterKind,
      name: tm.name,
      hp: tm.hp,
      atk: tm.atk,
      def: tm.def,
      flee: tm.flee,
      interval: tm.interval,
      exp: tm.exp,
      zeny: tm.zeny,
      attackType: tm.attackType,
      attackRange: tm.attackRange,
      moveSpeed: tm.moveSpeed,
    } satisfies MonsterBase,
  ]),
) as Record<TierMonsterKind, MonsterBase>;

export const MONSTERS: Record<MonsterKind, MonsterBase> = {
  ...LEGACY_MONSTERS,
  ...TIER_MONSTER_BASES,
};

export const BOSS_NAMES: Record<MonsterKind, string> = {
  S: 'ราชาสไลม์ชมพู',
  H: 'ราชาตั๊กแตนเขียว',
  W: 'จ่าฝูงหมาป่าทุ่งหญ้า',
  M: 'ราชินีเห็ดพิษ',
  B: 'จ้าวค้างคาวราตรี',
  G: 'ราชาโกเลมหิน',
  SC: 'ราชินีแมงป่องทราย',
  MU: 'ฟาโรห์มัมมี่',
  AN: 'มหาเทพอะนูบิส',
  YE: 'ราชันย์เยติ',
  IS: 'จ้าววิญญาณน้ำแข็ง',
  ID: 'จักรพรรดิมังกรน้ำแข็ง',
  IM: 'จ้าวอิมป์เพลิง',
  LK: 'แม่ทัพอัศวินลาวา',
  PH: 'ฟีนิกซ์อมตะ',
  GA: 'ราชันย์การ์กอยล์',
  DK: 'จอมทัพความมืด',
  DL: 'มหาจอมมารแห่งมิดการ์ด',
  ...(Object.fromEntries(
    TIER_MONSTERS.map((tm) => [tm.id, tm.isBoss ? tm.name : `จ้าว${tm.name}`]),
  ) as Record<TierMonsterKind, string>),
};

export const BOSSES: Record<MonsterKind, MonsterBase> = Object.fromEntries(
  ALL_MONSTER_KINDS.map((kind, idx) => {
    const m = MONSTERS[kind];
    return [
      kind,
      {
        id: kind.startsWith('tm_') ? `b_${kind}` : `b${String(idx + 1).padStart(5, '0')}`,
        kind,
        name: BOSS_NAMES[kind],
        hp: roundHalfEven(m.hp * BALANCE.bossHpMult),
        atk: roundHalfEven(m.atk * BALANCE.bossAtkMult),
        def: m.def + BALANCE.bossDefBonus,
        flee: m.flee,
        interval: Math.max(0.8, Number((m.interval * BALANCE.bossIntervalMult).toFixed(2))),
        exp: roundHalfEven(m.exp * BALANCE.bossExpMult),
        zeny: roundHalfEven(m.zeny * BALANCE.bossZenyMult),
        attackType: m.attackType,
        attackRange: m.attackRange,
        moveSpeed: m.moveSpeed,
      },
    ];
  }),
) as Record<MonsterKind, MonsterBase>;

function scaleBaseMonster(b: MonsterBase, kind: MonsterKind, floor: number): ScaledMonster {
  const n = floor - 1;
  const profile = getMonsterCombatProfile(b);
  return {
    kind,
    name: b.name,
    hp: roundHalfEven(b.hp * (1 + FLOOR_SCALE.hp * n)),
    atk: roundHalfEven(b.atk * (1 + FLOOR_SCALE.atk * n)),
    def: b.def + FLOOR_SCALE.def * n,
    flee: b.flee + FLOOR_SCALE.flee * n,
    interval: b.interval,
    exp: roundHalfEven(b.exp * (1 + FLOOR_SCALE.exp * n)),
    zeny: roundHalfEven(b.zeny * (1 + FLOOR_SCALE.zeny * n)),
    ...profile,
  };
}

export function scaleMonster(kind: MonsterKind, floor: number): ScaledMonster {
  return scaleBaseMonster(MONSTERS[kind], kind, floor);
}

export function scaleBoss(kind: MonsterKind, floor: number): ScaledMonster {
  return scaleBaseMonster(BOSSES[kind], kind, floor);
}

export function getTierMonsterDef(kind: MonsterKind): TierMonsterDef | undefined {
  return (TIER_MONSTERS_BY_ID as Record<string, TierMonsterDef | undefined>)[kind];
}

export function getTierMonsters(tier: TierZoneInfo['tier']): TierMonsterDef[] {
  return TIER_MONSTERS.filter((m) => m.tier === tier);
}

export function getZoneBoss(tier: TierZoneInfo['tier']): TierMonsterDef | undefined {
  return TIER_MONSTERS.find((m) => m.tier === tier && m.isBoss);
}
