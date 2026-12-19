import type { EquipSlot } from './equipment';
import type { MaterialId } from './materials';

export const MAX_ENHANCE_LEVEL = 30;
export const MAX_REFINE_LEVEL = 40;
export const ENHANCE_BONUS_PER_LEVEL = 0.05; // +5% ต่อขั้น
export const REFINE_BONUS_PER_LEVEL = 0.08;  // +8% ต่อขั้น
export const REFINE_SAVE_POINT_STEP = 3;
export const REFINE_SPECIAL_BONUS_PCT = 0.03; // +3% ต่อ Save Point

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

// ตาราง Refine +1 ถึง +40 ตาม SPEC.md
const REFINE_DATA: Array<[number, number, number, number, number]> = [
  // [targetLevel, oreCount, zenyCost, successPct, failDropPct]
  [1, 1, 200, 100, 0],
  [2, 1, 500, 90, 0],
  [3, 1, 1000, 85, 0],
  [4, 1, 1600, 80, 0],
  [5, 1, 2200, 74, 50],
  [6, 2, 2900, 68, 50],
  [7, 2, 3700, 62, 0],
  [8, 2, 4500, 56, 50],
  [9, 2, 5400, 50, 50],
  [10, 2, 6300, 45, 0],
  [11, 3, 7300, 40, 50],
  [12, 3, 8300, 38, 50],
  [13, 3, 9400, 36, 0],
  [14, 3, 10500, 33, 50],
  [15, 3, 11600, 31, 50],
  [16, 4, 12800, 29, 0],
  [17, 4, 14000, 27, 50],
  [18, 4, 15300, 24, 50],
  [19, 4, 16600, 22, 0],
  [20, 4, 18000, 20, 50],
  [21, 5, 19200, 18, 50],
  [22, 5, 20600, 17, 0],
  [23, 5, 22000, 16, 50],
  [24, 5, 23500, 15, 50],
  [25, 5, 25000, 14, 0],
  [26, 6, 26500, 14, 50],
  [27, 6, 28000, 13, 50],
  [28, 6, 29600, 12, 0],
  [29, 6, 31200, 11, 50],
  [30, 6, 33000, 10, 50],
  [31, 7, 34500, 9, 0],
  [32, 7, 36200, 9, 50],
  [33, 7, 38000, 8, 50],
  [34, 7, 39700, 8, 0],
  [35, 7, 41400, 7, 50],
  [36, 8, 43200, 7, 50],
  [37, 8, 45000, 6, 0],
  [38, 8, 46800, 6, 50],
  [39, 8, 48700, 5, 50],
  [40, 8, 50600, 5, 0],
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

export function getEnhanceRule(targetLevel: number): EnhanceRule {
  const lv = Math.min(MAX_ENHANCE_LEVEL, Math.max(1, Math.floor(targetLevel)));
  if (lv <= 10) {
    // 100% ที่ +1 ลดลงทีละ 3% ถึง 73% (ช่วง 70%-100%)
    const successPct = Math.max(70, 100 - (lv - 1) * 3);
    return { targetLevel: lv, materialId: 'mat_enhance_t1', materialCount: 1, zenyCost: 50 * lv, successPct };
  }
  if (lv <= 20) {
    // 65% ที่ +11 ลดลงทีละ 2% ถึง 47% (ช่วง 45%-65%)
    const successPct = Math.max(45, 65 - (lv - 11) * 2);
    return { targetLevel: lv, materialId: 'mat_enhance_t2', materialCount: 2, zenyCost: 100 * lv, successPct };
  }
  // 40% ที่ +21 ลดลงทีละ 1.5% ถึง 26% (ช่วง 25%-40%)
  const successPct = Math.max(25, Math.round(40 - (lv - 21) * 1.5));
  return { targetLevel: lv, materialId: 'mat_enhance_t3', materialCount: 3, zenyCost: 200 * lv, successPct };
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
