import type { EquipTier } from './affixes';
import type { EquipSlot } from './equipment';
import type { MaterialId } from './materials';

export const MAX_ENHANCE_LEVEL = 100;
export const MAX_REFINE_LEVEL = 40;
export const ENHANCE_BONUS_PER_LEVEL = 0.05; // +5% ต่อขั้น
export const REFINE_BONUS_PER_LEVEL = 0.08;  // +8% ต่อขั้น
export const REFINE_SAVE_POINT_STEP = 3;
export const REFINE_SPECIAL_BONUS_PCT = 0.03; // +3% ต่อ Save Point
export const AFFIX_TRANSFER_SUCCESS_PCT = 50;

export interface EnhanceRule {
  targetLevel: number;
  materialId: MaterialId;
  materialCount: number;
  zenyCost: number;
  successPct: number;
}

export interface RefineRule {
  targetLevel: number;
  oreTier: 1 | 2 | 3 | 4;
  oreCount: number;
  zenyCost: number;
  successPct: number;
  /** โอกาสระดับลดลง -1 เมื่อล้มเหลว (ไม่รวมกรณี Protection) */
  failDropPct: number;
  isSavePoint: boolean;
  bonusPct: number;
}

// ตาราง Refine +1 ถึง +40 ตาม Sheet 6_Refine_Item (v4)
const REFINE_DATA: Array<[number, number, number, number, number]> = [
  // [targetLevel, oreCount, zoldCost, successPct, failDropPct]
  [1, 1, 200, 100, 0],
  [2, 1, 100, 97.5, 0],
  [3, 1, 300, 95, 0],
  [4, 1, 500, 92.5, 0],
  [5, 1, 800, 90, 50],
  [6, 2, 1100, 87.5, 50],
  [7, 2, 1500, 85, 0],
  [8, 2, 2000, 82.5, 50],
  [9, 2, 2600, 80, 50],
  [10, 2, 3200, 77.5, 0],
  [11, 3, 3800, 75, 50],
  [12, 3, 4500, 72.5, 50],
  [13, 3, 5300, 70, 0],
  [14, 3, 6200, 67.5, 50],
  [15, 3, 7100, 65, 50],
  [16, 4, 8100, 62.5, 0],
  [17, 4, 9100, 60, 50],
  [18, 4, 10200, 57.5, 50],
  [19, 4, 11400, 55, 0],
  [20, 4, 12600, 52.5, 50],
  [21, 5, 13900, 19.2, 50],
  [22, 5, 15200, 18.5, 0],
  [23, 5, 16700, 17.8, 50],
  [24, 5, 18100, 17, 50],
  [25, 5, 19700, 16.2, 0],
  [26, 6, 21300, 15.5, 50],
  [27, 6, 23000, 14.8, 50],
  [28, 6, 24700, 14, 0],
  [29, 6, 26500, 13.2, 50],
  [30, 6, 28400, 12.5, 50],
  [31, 7, 30300, 11.8, 0],
  [32, 7, 32300, 11, 50],
  [33, 7, 34300, 10.2, 50],
  [34, 7, 36400, 9.5, 0],
  [35, 7, 38600, 8.8, 50],
  [36, 8, 40800, 8, 50],
  [37, 8, 43100, 7.2, 0],
  [38, 8, 45500, 6.5, 50],
  [39, 8, 47900, 5.8, 50],
  [40, 8, 50400, 5, 0],
];

export const REFINE_TABLE: RefineRule[] = REFINE_DATA.map(([targetLevel, oreCount, zenyCost, successPct, failDropPct]) => ({
  targetLevel,
  oreTier: (targetLevel <= 10 ? 1 : targetLevel <= 20 ? 2 : targetLevel <= 30 ? 3 : 4) as 1 | 2 | 3 | 4,
  oreCount,
  zenyCost,
  successPct,
  failDropPct,
  isSavePoint: targetLevel % REFINE_SAVE_POINT_STEP === 0,
  bonusPct: targetLevel * 8,
}));

/** Enhance Slot-bound (+1..+100) ตาม Sheet 5_Enhance_Slot */
export function getEnhanceRule(targetLevel: number): EnhanceRule {
  const lv = Math.min(MAX_ENHANCE_LEVEL, Math.max(1, Math.floor(targetLevel)));
  const materialCount = Math.ceil(Math.pow(lv, 1.35) / 2);
  const zenyCost = lv * 100 * Math.ceil(lv / 10);
  const successPct = Math.max(15, Number((100 - (lv - 1) * 0.9).toFixed(1)));
  return {
    targetLevel: lv,
    materialId: 'mat_enhance',
    materialCount,
    zenyCost,
    successPct,
  };
}

export function getRefineRule(targetLevel: number): RefineRule {
  const idx = Math.min(MAX_REFINE_LEVEL, Math.max(1, Math.floor(targetLevel))) - 1;
  return REFINE_TABLE[idx];
}

export function getRefineOreFamily(slot: EquipSlot): 'ori' | 'eru' {
  return slot === 'weapon' || slot === 'accessory' || slot === 'wing' ? 'ori' : 'eru';
}

export function getRefineOreId(slot: EquipSlot, tier: 1 | 2 | 3 | 4): MaterialId {
  const family = getRefineOreFamily(slot);
  return `ore_${family}_t${tier}` as MaterialId;
}

export function getRefineSavePointFloor(currentLevel: number): number {
  return Math.floor(Math.max(0, currentLevel) / REFINE_SAVE_POINT_STEP) * REFINE_SAVE_POINT_STEP;
}

export interface AffixTransferRule {
  tier: EquipTier;
  materialId: MaterialId;
  materialCount: number;
  zoldCost: number;
  successPct: number;
}

/** ตารางย้ายออฟชัน (Affix Transfer — แบบ B, T1–T10) ตาม Sheet 7_Affix_Transfer */
export function getAffixTransferRule(tier: EquipTier): AffixTransferRule {
  return {
    tier,
    materialId: 'mat_transfer_boss',
    materialCount: tier,
    zoldCost: 5000 * tier * tier,
    successPct: AFFIX_TRANSFER_SUCCESS_PCT,
  };
}
