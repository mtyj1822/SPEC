import { EQUIPMENT, getInstanceBonuses, type EquipBonuses, type EquipInstance, type EquipSlot, SLOT_INFO } from '../data/equipment';
import { MATERIALS, type MaterialBag, type MaterialId } from '../data/materials';
import {
  getEnhanceRule,
  getRefineOreId,
  getRefineRule,
  getRefineSavePointFloor,
  MAX_ENHANCE_LEVEL,
  MAX_REFINE_LEVEL,
} from '../data/upgrade';
import type { Rng } from './combat';

export interface EnhancePreview {
  currentLevel: number;
  targetLevel: number;
  maxAllowedLevel: number;
  isMax: boolean;
  canUpgrade: boolean;
  reason?: string;
  materialId: MaterialId;
  materialName: string;
  materialCount: number;
  ownedMaterial: number;
  zenyCost: number;
  ownedZeny: number;
  successPct: number;
  failPct: number;
  dropPct: number; // 0 เสมอสำหรับ Enhance
  beforeBonuses: EquipBonuses;
  afterBonuses: EquipBonuses;
}

export interface EnhanceOutcome {
  executed: boolean;
  success: boolean;
  newInstance: EquipInstance;
  newMaterials: MaterialBag;
  newZeny: number;
  reason?: string;
  logText: string;
}

export interface RefinePreview {
  currentLevel: number;
  targetLevel: number;
  isMax: boolean;
  canUpgrade: boolean;
  reason?: string;
  oreId: MaterialId;
  oreName: string;
  oreCount: number;
  ownedOre: number;
  zenyCost: number;
  ownedZeny: number;
  useProtection: boolean;
  /** ขั้นนี้มีความเสี่ยงระดับลดจริงหรือไม่ (ถ้าอยู่ Save Point หรือ failDropPct = 0 จะเป็น false) */
  hasDropRisk: boolean;
  protectionOwned: number;
  successPct: number;
  failPct: number;
  /** โอกาสจริงที่ระดับจะลดลงเมื่อกดตีครั้งนี้ (%) */
  dropPct: number;
  /** ระดับที่จะลดไปหากพลาดและระดับลด */
  dropToLevel: number;
  savePointFloor: number;
  isSafeFromDrop: boolean;
  beforeBonuses: EquipBonuses;
  afterBonuses: EquipBonuses;
}

export interface RefineOutcome {
  executed: boolean;
  outcome: 'success' | 'fail_keep' | 'fail_drop' | 'blocked';
  newInstance: EquipInstance;
  newMaterials: MaterialBag;
  newZeny: number;
  reason?: string;
  logText: string;
}

export function getEnhancePreview(
  inst: EquipInstance,
  heroLevel: number,
  materials: MaterialBag,
  zeny: number,
): EnhancePreview {
  const maxAllowedLevel = Math.min(MAX_ENHANCE_LEVEL, Math.max(0, heroLevel));
  const isMax = inst.enhanceLevel >= MAX_ENHANCE_LEVEL;
  const targetLevel = Math.min(MAX_ENHANCE_LEVEL, inst.enhanceLevel + 1);
  const rule = getEnhanceRule(targetLevel);
  const ownedMaterial = materials[rule.materialId] ?? 0;

  let reason: string | undefined;
  if (isMax) reason = `ถึงระดับสูงสุด (+${MAX_ENHANCE_LEVEL}) แล้ว`;
  else if (targetLevel > maxAllowedLevel) reason = `ต้องมีเลเวลตัวละครอย่างน้อย Lv.${targetLevel}`;
  else if (ownedMaterial < rule.materialCount) reason = `${MATERIALS[rule.materialId].name} ไม่พอ`;
  else if (zeny < rule.zenyCost) reason = 'Zold ไม่พอ';

  const beforeBonuses = getInstanceBonuses(inst);
  const afterBonuses = getInstanceBonuses({ ...inst, enhanceLevel: targetLevel });

  return {
    currentLevel: inst.enhanceLevel,
    targetLevel,
    maxAllowedLevel,
    isMax,
    canUpgrade: !reason,
    reason,
    materialId: rule.materialId,
    materialName: MATERIALS[rule.materialId].name,
    materialCount: rule.materialCount,
    ownedMaterial,
    zenyCost: rule.zenyCost,
    ownedZeny: zeny,
    successPct: rule.successPct,
    failPct: 100 - rule.successPct,
    dropPct: 0,
    beforeBonuses,
    afterBonuses,
  };
}

export function attemptEnhance(
  inst: EquipInstance,
  heroLevel: number,
  materials: MaterialBag,
  zeny: number,
  rng: Rng = Math.random,
): EnhanceOutcome {
  const preview = getEnhancePreview(inst, heroLevel, materials, zeny);
  if (!preview.canUpgrade) {
    return {
      executed: false,
      success: false,
      newInstance: inst,
      newMaterials: materials,
      newZeny: zeny,
      reason: preview.reason,
      logText: preview.reason ?? 'ไม่สามารถ Enhance ได้',
    };
  }

  const newMaterials: MaterialBag = {
    ...materials,
    [preview.materialId]: (materials[preview.materialId] ?? 0) - preview.materialCount,
  };
  const newZeny = zeny - preview.zenyCost;
  const success = rng() * 100 < preview.successPct;
  const itemName = EQUIPMENT[inst.itemId]?.name ?? inst.itemId;

  if (success) {
    const newInstance: EquipInstance = { ...inst, enhanceLevel: preview.targetLevel };
    return {
      executed: true,
      success: true,
      newInstance,
      newMaterials,
      newZeny,
      logText: `⚒️ Enhance ${itemName} สำเร็จ! (+${preview.targetLevel})`,
    };
  }

  return {
    executed: true,
    success: false,
    newInstance: { ...inst },
    newMaterials,
    newZeny,
    logText: `💥 Enhance ${itemName} พลาด (ระดับคงเดิม +${inst.enhanceLevel})`,
  };
}

/** Enhance แบบ Slot-bound (ผูกกับช่องสวมใส่ทั้ง 7 ช่อง +1..+100) */
export function getSlotEnhancePreview(
  slot: EquipSlot,
  slotEnhanceLevel: number,
  equippedInst: EquipInstance | null,
  heroLevel: number,
  materials: MaterialBag,
  zeny: number,
): EnhancePreview {
  const maxAllowedLevel = Math.min(MAX_ENHANCE_LEVEL, Math.max(0, heroLevel));
  const isMax = slotEnhanceLevel >= MAX_ENHANCE_LEVEL;
  const targetLevel = Math.min(MAX_ENHANCE_LEVEL, slotEnhanceLevel + 1);
  const rule = getEnhanceRule(targetLevel);
  const ownedMaterial = materials[rule.materialId] ?? 0;

  let reason: string | undefined;
  if (isMax) reason = `ถึงระดับสูงสุด (+${MAX_ENHANCE_LEVEL}) แล้ว`;
  else if (targetLevel > maxAllowedLevel) reason = `ต้องมีเลเวลตัวละครอย่างน้อย Lv.${targetLevel}`;
  else if (ownedMaterial < rule.materialCount) reason = `${MATERIALS[rule.materialId].name} ไม่พอ`;
  else if (zeny < rule.zenyCost) reason = 'Zold ไม่พอ';

  const beforeBonuses = equippedInst ? getInstanceBonuses(equippedInst, slotEnhanceLevel) : {};
  const afterBonuses = equippedInst ? getInstanceBonuses(equippedInst, targetLevel) : {};

  return {
    currentLevel: slotEnhanceLevel,
    targetLevel,
    maxAllowedLevel,
    isMax,
    canUpgrade: !reason,
    reason,
    materialId: rule.materialId,
    materialName: MATERIALS[rule.materialId].name,
    materialCount: rule.materialCount,
    ownedMaterial,
    zenyCost: rule.zenyCost,
    ownedZeny: zeny,
    successPct: rule.successPct,
    failPct: Number((100 - rule.successPct).toFixed(1)),
    dropPct: 0,
    beforeBonuses,
    afterBonuses,
  };
}

export function attemptSlotEnhance(
  slot: EquipSlot,
  slotEnhanceLevel: number,
  equippedInst: EquipInstance | null,
  heroLevel: number,
  materials: MaterialBag,
  zeny: number,
  rng: Rng = Math.random,
): {
  executed: boolean;
  success: boolean;
  newLevel: number;
  newMaterials: MaterialBag;
  newZeny: number;
  reason?: string;
  logText: string;
} {
  const preview = getSlotEnhancePreview(slot, slotEnhanceLevel, equippedInst, heroLevel, materials, zeny);
  if (!preview.canUpgrade) {
    return {
      executed: false,
      success: false,
      newLevel: slotEnhanceLevel,
      newMaterials: materials,
      newZeny: zeny,
      reason: preview.reason,
      logText: preview.reason ?? 'ไม่สามารถ Enhance ได้',
    };
  }
  const newMaterials: MaterialBag = {
    ...materials,
    [preview.materialId]: (materials[preview.materialId] ?? 0) - preview.materialCount,
  };
  const newZeny = zeny - preview.zenyCost;
  const success = rng() * 100 < preview.successPct;
  const slotName = SLOT_INFO[slot].label;
  if (success) {
    return {
      executed: true,
      success: true,
      newLevel: preview.targetLevel,
      newMaterials,
      newZeny,
      logText: `⚒️ Enhance ช่อง${slotName} สำเร็จ! (+${preview.targetLevel})`,
    };
  }
  return {
    executed: true,
    success: false,
    newLevel: slotEnhanceLevel,
    newMaterials,
    newZeny,
    logText: `💥 Enhance ช่อง${slotName} พลาด (ระดับคงเดิม +${slotEnhanceLevel})`,
  };
}

export function getRefinePreview(
  inst: EquipInstance,
  useProtection: boolean,
  materials: MaterialBag,
  zeny: number,
): RefinePreview {
  const def = EQUIPMENT[inst.itemId];
  const isMax = inst.refineLevel >= MAX_REFINE_LEVEL;
  const targetLevel = Math.min(MAX_REFINE_LEVEL, inst.refineLevel + 1);
  const rule = getRefineRule(targetLevel);
  const oreId = getRefineOreId(def.slot, rule.oreTier);
  const ownedOre = materials[oreId] ?? 0;
  const protectionOwned = materials.mat_protection ?? 0;
  const savePointFloor = getRefineSavePointFloor(inst.refineLevel);

  // คำนวณระดับที่อาจลดลง (ไม่สามารถต่ำกว่า Save Point ล่าสุด และไม่ต่ำกว่า 0)
  const hasDropRisk = !isMax && rule.failDropPct > 0 && inst.refineLevel > savePointFloor;
  const effectiveUseProtection = useProtection && hasDropRisk;
  const canDropByRule = hasDropRisk && !effectiveUseProtection;
  const dropToLevel = canDropByRule ? Math.max(savePointFloor, inst.refineLevel - 1) : inst.refineLevel;
  const failPct = 100 - rule.successPct;
  // โอกาสระดับลดลงรวม = (โอกาสล้มเหลว%) * (failDropPct / 100)
  const dropPct = canDropByRule ? Number(((failPct * rule.failDropPct) / 100).toFixed(1)) : 0;

  let reason: string | undefined;
  if (isMax) reason = `ถึงระดับสูงสุด (+${MAX_REFINE_LEVEL}) แล้ว`;
  else if (ownedOre < rule.oreCount) reason = `${MATERIALS[oreId].name} ไม่พอ`;
  else if (zeny < rule.zenyCost) reason = 'Zold ไม่พอ';
  else if (effectiveUseProtection && protectionOwned < 1) reason = 'ใบ Protection ไม่พอ';

  return {
    currentLevel: inst.refineLevel,
    targetLevel,
    isMax,
    canUpgrade: !reason,
    reason,
    oreId,
    oreName: MATERIALS[oreId].name,
    oreCount: rule.oreCount,
    ownedOre,
    zenyCost: rule.zenyCost,
    ownedZeny: zeny,
    useProtection: effectiveUseProtection,
    hasDropRisk,
    protectionOwned,
    successPct: rule.successPct,
    failPct,
    dropPct,
    dropToLevel,
    savePointFloor,
    isSafeFromDrop: dropPct === 0,
    beforeBonuses: getInstanceBonuses(inst),
    afterBonuses: getInstanceBonuses({ ...inst, refineLevel: targetLevel }),
  };
}

export function attemptRefine(
  inst: EquipInstance,
  useProtection: boolean,
  materials: MaterialBag,
  zeny: number,
  rng: Rng = Math.random,
): RefineOutcome {
  const preview = getRefinePreview(inst, useProtection, materials, zeny);
  if (!preview.canUpgrade) {
    return {
      executed: false,
      outcome: 'blocked',
      newInstance: inst,
      newMaterials: materials,
      newZeny: zeny,
      reason: preview.reason,
      logText: preview.reason ?? 'ไม่สามารถ Refine ได้',
    };
  }

  const newMaterials: MaterialBag = {
    ...materials,
    [preview.oreId]: (materials[preview.oreId] ?? 0) - preview.oreCount,
  };
  if (preview.useProtection) {
    newMaterials.mat_protection = (newMaterials.mat_protection ?? 0) - 1;
  }
  const newZeny = zeny - preview.zenyCost;
  const itemName = EQUIPMENT[inst.itemId]?.name ?? inst.itemId;

  if (rng() * 100 < preview.successPct) {
    return {
      executed: true,
      outcome: 'success',
      newInstance: { ...inst, refineLevel: preview.targetLevel },
      newMaterials,
      newZeny,
      logText: `✨ Refine ${itemName} สำเร็จ! (+${preview.targetLevel})`,
    };
  }

  const rule = getRefineRule(preview.targetLevel);
  const dropped = !preview.isSafeFromDrop && rng() * 100 < rule.failDropPct;
  if (dropped) {
    return {
      executed: true,
      outcome: 'fail_drop',
      newInstance: { ...inst, refineLevel: preview.dropToLevel },
      newMaterials,
      newZeny,
      logText: `🔻 Refine ${itemName} พลาด! ระดับลดเหลือ +${preview.dropToLevel}`,
    };
  }

  return {
    executed: true,
    outcome: 'fail_keep',
    newInstance: { ...inst },
    newMaterials,
    newZeny,
    logText: `💥 Refine ${itemName} พลาด (ระดับคงเดิม +${inst.refineLevel})`,
  };
}
