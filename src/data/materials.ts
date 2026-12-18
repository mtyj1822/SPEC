import type { Rng } from '../utils/combat';
import { parseFloor } from './floors';

export type MaterialId =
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
  category: 'enhance' | 'ori' | 'eru' | 'protection';
  tier: number;
  sellPrice: number;
  desc: string;
}

export const MATERIALS: Record<MaterialId, MaterialDef> = {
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

export function getFloorEnhanceMaterial(floor: number): MaterialId {
  const { chapter } = parseFloor(floor);
  if (chapter <= 15) return 'mat_enhance_t1';
  if (chapter <= 35) return 'mat_enhance_t2';
  return 'mat_enhance_t3';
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
  rates?: { enhanceMat?: number; ore?: number; bossProtection?: number },
): Partial<Record<MaterialId, number>> {
  const drops: Partial<Record<MaterialId, number>> = {};
  const add = (id: MaterialId, qty: number) => {
    drops[id] = (drops[id] ?? 0) + qty;
  };

  const enhRate = rates?.enhanceMat ?? 0.25;
  const oreRate = rates?.ore ?? 0.12;
  const protRate = rates?.bossProtection ?? 0.15;

  const enhId = getFloorEnhanceMaterial(floor);
  if (isBoss) {
    if (enhRate > 0) add(enhId, 2);
    const tier = getFloorOreTier(floor);
    if (oreRate > 0) add(rng() < 0.5 ? (`ore_ori_t${tier}` as MaterialId) : (`ore_eru_t${tier}` as MaterialId), 1);
    if (rng() < protRate) add('mat_protection', 1);
  } else {
    if (rng() < enhRate) add(enhId, 1);
    if (rng() < oreRate) {
      const tier = getFloorOreTier(floor);
      add(rng() < 0.5 ? (`ore_ori_t${tier}` as MaterialId) : (`ore_eru_t${tier}` as MaterialId), 1);
    }
  }
  return drops;
}
