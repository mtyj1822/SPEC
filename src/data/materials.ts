import type { Rng } from '../utils/combat';
import { parseFloor } from './floors';
import type { MonsterKind } from './monsters';

export type TierNum = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
export type MatFamily = 'wood' | 'iron' | 'sinew' | 'gem' | 'cloth' | 'leather' | 'feather';
export type TieredMatId = `mat_${MatFamily}_t${TierNum}`;

export type MaterialId =
  | TieredMatId
  | 'mat_enhance'
  | 'mat_transfer_boss'
  | 'mat_enhance_t1'
  | 'mat_enhance_t2'
  | 'mat_enhance_t3'
  | 'ore_ori_t1'
  | 'ore_ori_t2'
  | 'ore_ori_t3'
  | 'ore_ori_t4'
  | 'ore_eru_t1'
  | 'ore_eru_t2'
  | 'ore_eru_t3'
  | 'ore_eru_t4'
  | 'mat_protection';

export type MaterialBag = Record<MaterialId, number>;

export interface MaterialDef {
  id: MaterialId;
  name: string;
  icon: string;
  category: 'enhance' | 'ori' | 'eru' | 'protection' | 'craft' | 'transfer';
  tier: number;
  sellPrice: number;
  desc: string;
}

const FAMILY_META: Record<MatFamily, { name: string; icon: string }> = {
  wood: { name: 'ไม้', icon: '🪵' },
  iron: { name: 'เหล็ก', icon: '⛓️' },
  sinew: { name: 'เอ็น', icon: '🧵' },
  gem: { name: 'อัญมณี', icon: '💠' },
  cloth: { name: 'ผ้า', icon: '🧶' },
  leather: { name: 'หนัง', icon: '🐾' },
  feather: { name: 'ขนนก', icon: '🪶' },
};

const TIERS: TierNum[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const FAMILIES: MatFamily[] = ['wood', 'iron', 'sinew', 'gem', 'cloth', 'leather', 'feather'];

const CRAFT_MATERIALS = Object.fromEntries(
  FAMILIES.flatMap((fam) =>
    TIERS.map((t) => {
      const id = `mat_${fam}_t${t}` as TieredMatId;
      const meta = FAMILY_META[fam];
      return [
        id,
        {
          id,
          name: `${meta.name} T${t}`,
          icon: meta.icon,
          category: 'craft' as const,
          tier: t,
          sellPrice: 5 * t,
          desc: `วัตถุดิบคราฟต์สาย${meta.name} ระดับ T${t}`,
        },
      ];
    }),
  ),
) as Record<TieredMatId, MaterialDef>;

export const MATERIALS: Record<MaterialId, MaterialDef> = {
  ...CRAFT_MATERIALS,
  mat_enhance: { id: 'mat_enhance', name: 'หิน Enhance', icon: '🪨', category: 'enhance', tier: 0, sellPrice: 10, desc: 'ใช้ Enhance ช่องอุปกรณ์ +1 ถึง +100 (ไร้ Tier)' },
  mat_transfer_boss: { id: 'mat_transfer_boss', name: 'ศิลาถ่ายทอดออฟชัน', icon: '🧿', category: 'transfer', tier: 1, sellPrice: 200, desc: 'ใช้ย้าย Affix จากอุปกรณ์ Donor ไปยัง Target (ดรอปจากบอส)' },
  mat_enhance_t1: { id: 'mat_enhance_t1', name: 'วัสดุมอนสเตอร์ T1', icon: '🦴', category: 'enhance', tier: 1, sellPrice: 5, desc: 'ใช้ Enhance +1 ถึง +10 (Map 1–15)' },
  mat_enhance_t2: { id: 'mat_enhance_t2', name: 'วัสดุมอนสเตอร์ T2', icon: '🧬', category: 'enhance', tier: 2, sellPrice: 12, desc: 'ใช้ Enhance +11 ถึง +20 (Map 16–35)' },
  mat_enhance_t3: { id: 'mat_enhance_t3', name: 'วัสดุมอนสเตอร์ T3', icon: '🔮', category: 'enhance', tier: 3, sellPrice: 25, desc: 'ใช้ Enhance +21 ถึง +30 (Map 36–50)' },
  ore_ori_t1: { id: 'ore_ori_t1', name: 'แร่ Ori T1', icon: '🔶', category: 'ori', tier: 1, sellPrice: 15, desc: 'Refine อาวุธ/ประดับ +1 ถึง +10' },
  ore_ori_t2: { id: 'ore_ori_t2', name: 'แร่ Ori T2', icon: '🔸', category: 'ori', tier: 2, sellPrice: 35, desc: 'Refine อาวุธ/ประดับ +11 ถึง +20' },
  ore_ori_t3: { id: 'ore_ori_t3', name: 'แร่ Ori T3', icon: '💎', category: 'ori', tier: 3, sellPrice: 70, desc: 'Refine อาวุธ/ประดับ +21 ถึง +30' },
  ore_ori_t4: { id: 'ore_ori_t4', name: 'แร่ Ori T4', icon: '💠', category: 'ori', tier: 4, sellPrice: 140, desc: 'Refine อาวุธ/ประดับ +31 ถึง +40' },
  ore_eru_t1: { id: 'ore_eru_t1', name: 'แร่ Eru T1', icon: '🔷', category: 'eru', tier: 1, sellPrice: 15, desc: 'Refine เกราะ/ของรอง +1 ถึง +10' },
  ore_eru_t2: { id: 'ore_eru_t2', name: 'แร่ Eru T2', icon: '🔹', category: 'eru', tier: 2, sellPrice: 35, desc: 'Refine เกราะ/ของรอง +11 ถึง +20' },
  ore_eru_t3: { id: 'ore_eru_t3', name: 'แร่ Eru T3', icon: '🛡️', category: 'eru', tier: 3, sellPrice: 70, desc: 'Refine เกราะ/ของรอง +21 ถึง +30' },
  ore_eru_t4: { id: 'ore_eru_t4', name: 'แร่ Eru T4', icon: '⚜️', category: 'eru', tier: 4, sellPrice: 140, desc: 'Refine เกราะ/ของรอง +31 ถึง +40' },
  mat_protection: { id: 'mat_protection', name: 'ใบ Protection', icon: '📜', category: 'protection', tier: 1, sellPrice: 100, desc: 'ป้องกันระดับลดเมื่อ Refine พลาด' },
};

export const MATERIAL_IDS = Object.keys(MATERIALS) as MaterialId[];

export function createMaterials(): MaterialBag {
  return Object.fromEntries(MATERIAL_IDS.map((id) => [id, 0])) as MaterialBag;
}

export function isMaterialId(v: unknown): v is MaterialId {
  return typeof v === 'string' && v in MATERIALS;
}

export function getFloorTier(floor: number): TierNum {
  const { chapter } = parseFloor(floor);
  return Math.min(10, Math.max(1, Math.ceil(chapter / 10))) as TierNum;
}

export function getFloorEnhanceMaterial(_floor: number): MaterialId {
  return 'mat_enhance';
}

export function getFloorOreTier(floor: number): 1 | 2 | 3 | 4 {
  const { chapter } = parseFloor(floor);
  if (chapter <= 15) return 1;
  if (chapter <= 30) return 2;
  if (chapter <= 40) return 3;
  return 4;
}

export function rollMonsterMaterials(
  floor: number,
  isBoss: boolean,
  rng: Rng,
  rates?: { enhanceMat?: number; ore?: number; bossProtection?: number; craftMat?: number },
  monsterKind?: MonsterKind,
): Partial<Record<MaterialId, number>> {
  const drops: Partial<Record<MaterialId, number>> = {};
  const add = (id: MaterialId, qty: number) => {
    drops[id] = (drops[id] ?? 0) + qty;
  };

  const enhRate = rates?.enhanceMat ?? 0.25;
  const oreRate = rates?.ore ?? 0.12;
  const protRate = rates?.bossProtection ?? 0.15;
  const craftRate = rates?.craftMat ?? 0.35;

  const floorTier = getFloorTier(floor);
  const matchedFamily = monsterKind?.match(/^tm_(wood|iron|sinew|gem|cloth|leather|feather)_t\d+$/)?.[1] as MatFamily | undefined;
  const dropFam = matchedFamily ?? FAMILIES[Math.floor(rng() * FAMILIES.length) % FAMILIES.length];
  const craftId = `mat_${dropFam}_t${floorTier}` as MaterialId;

  if (isBoss) {
    if (enhRate > 0) add('mat_enhance', 2);
    if (craftRate > 0) add(craftId, 2);
    const oreTier = getFloorOreTier(floor);
    if (oreRate > 0) add(rng() < 0.5 ? (`ore_ori_t${oreTier}` as MaterialId) : (`ore_eru_t${oreTier}` as MaterialId), 1);
    if (rng() < 0.35) add('mat_transfer_boss', 1);
    if (rng() < protRate) add('mat_protection', 1);
  } else {
    if (rng() < enhRate) add('mat_enhance', 1);
    if (rng() < craftRate) add(craftId, 1);
    if (rng() < oreRate) {
      const oreTier = getFloorOreTier(floor);
      add(rng() < 0.5 ? (`ore_ori_t${oreTier}` as MaterialId) : (`ore_eru_t${oreTier}` as MaterialId), 1);
    }
  }
  return drops;
}
