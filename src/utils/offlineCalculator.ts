import { BALANCE } from '../data/balance';
import { rollEquipmentDrop, type EquipmentId } from '../data/equipment';
import { getFloorEnhanceMaterial, getFloorOreTier, type MaterialId } from '../data/materials';
import { expForNext, jobExpForNext } from '../data/stats';
import type { FloorRecord } from '../game/battleEngine';
import { seededRng } from './combat';

export interface OfflineReward {
  floor: number;
  seconds: number;
  capSeconds: number;
  capped: boolean;
  runs: number;
  kills: number;
  exp: number;
  zeny: number;
  redPotion: number;
  bluePotion: number;
  equipmentDrops: EquipmentId[];
  materialDrops: Partial<Record<MaterialId, number>>;
  levelsGained: number;
  statPointsGained: number;
  newLevel: number;
  jobExp: number;
  jobLevelsGained: number;
  skillPointsGained: number;
  newJobLevel: number;
}

export function getAverageClearSeconds(record: FloorRecord | undefined): number {
  if (!record || !Array.isArray(record.clearSeconds) || record.clearSeconds.length === 0) return 0;
  const valid = record.clearSeconds.filter((s) => Number.isFinite(s) && s > 0);
  if (valid.length === 0) return 0;
  return valid.reduce((a, b) => a + b, 0) / valid.length;
}

export function estimateLevelGain(
  startLevel: number,
  startExp: number,
  gainedExp: number,
): { newLevel: number; levelsGained: number; statPointsGained: number } {
  let lv = startLevel;
  let exp = startExp + Math.max(0, gainedExp);
  while (exp >= expForNext(lv)) {
    exp -= expForNext(lv);
    lv++;
  }
  const levelsGained = lv - startLevel;
  return {
    newLevel: lv,
    levelsGained,
    statPointsGained: levelsGained * BALANCE.statPointsPerLevel,
  };
}

export function estimateJobLevelGain(
  startJobLevel: number,
  startJobExp: number,
  gainedJobExp: number,
): { newJobLevel: number; jobLevelsGained: number; skillPointsGained: number } {
  let jlv = startJobLevel;
  let jexp = startJobExp + Math.max(0, gainedJobExp);
  while (jexp >= jobExpForNext(jlv)) {
    jexp -= jobExpForNext(jlv);
    jlv++;
  }
  const jobLevelsGained = jlv - startJobLevel;
  return {
    newJobLevel: jlv,
    jobLevelsGained,
    skillPointsGained: jobLevelsGained * BALANCE.skillPointsPerJobLevel,
  };
}

export function calculateOfflineRewards(params: {
  floor: number;
  elapsedSeconds: number;
  capSeconds: number;
  record: FloorRecord | undefined;
  heroLevel: number;
  heroExp: number;
  heroJobLevel?: number;
  heroJobExp?: number;
  bagFreeSlots?: number;
}): OfflineReward | null {
  const avgClearSeconds = getAverageClearSeconds(params.record);
  if (avgClearSeconds <= 0 || !params.record) return null;

  const rawElapsed = Math.max(0, params.elapsedSeconds);
  const seconds = Math.min(rawElapsed, params.capSeconds);
  if (seconds <= 0) return null;

  const runs = (seconds / avgClearSeconds) * BALANCE.offlineRate;
  const exp = Math.floor(runs * params.record.exp);
  const zeny = Math.floor(runs * params.record.zeny);
  const redPotion = Math.floor(runs * params.record.kills * BALANCE.potionDropRate);
  const bluePotion = Math.floor(runs * params.record.kills * BALANCE.bluePotionDropRate);
  const kills = Math.floor(runs * params.record.kills);
  const freeSlots = Math.max(0, params.bagFreeSlots ?? BALANCE.maxBagSlots);
  const rawEquipCount = Math.floor(runs * params.record.kills * BALANCE.equipDropRate);
  const equipCount = Math.min(freeSlots, rawEquipCount);
  const equipmentDrops: EquipmentId[] = [];
  if (equipCount > 0) {
    const rng = seededRng(Math.floor(params.floor * 1000 + seconds + kills));
    for (let i = 0; i < equipCount; i++) {
      equipmentDrops.push(rollEquipmentDrop(false, rng));
    }
  }
  const materialDrops: Partial<Record<MaterialId, number>> = {};
  const enhQty = Math.floor(kills * 0.25 + runs * 2);
  if (enhQty > 0) materialDrops[getFloorEnhanceMaterial(params.floor)] = enhQty;
  const oreQty = Math.floor(kills * 0.12 + runs);
  if (oreQty > 0) {
    const tier = getFloorOreTier(params.floor);
    const oriQty = Math.ceil(oreQty / 2);
    const eruQty = Math.floor(oreQty / 2);
    if (oriQty > 0) materialDrops[`ore_ori_t${tier}` as MaterialId] = oriQty;
    if (eruQty > 0) materialDrops[`ore_eru_t${tier}` as MaterialId] = eruQty;
  }
  const protQty = Math.floor(runs * 0.15);
  if (protQty > 0) materialDrops.mat_protection = protQty;

  const lv = estimateLevelGain(params.heroLevel, params.heroExp, exp);
  const jobExp = Math.floor(exp * BALANCE.jobExpRatio);
  const jlv = estimateJobLevelGain(params.heroJobLevel ?? 1, params.heroJobExp ?? 0, jobExp);

  return {
    floor: params.floor,
    seconds,
    capSeconds: params.capSeconds,
    capped: rawElapsed >= params.capSeconds,
    runs,
    kills,
    exp,
    zeny,
    redPotion,
    bluePotion,
    equipmentDrops,
    materialDrops,
    levelsGained: lv.levelsGained,
    statPointsGained: lv.statPointsGained,
    newLevel: lv.newLevel,
    jobExp,
    jobLevelsGained: jlv.jobLevelsGained,
    skillPointsGained: jlv.skillPointsGained,
    newJobLevel: jlv.newJobLevel,
  };
}

export function formatDurationTh(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const parts: string[] = [];
  if (h > 0) parts.push(`${h} ชม.`);
  if (m > 0) parts.push(`${m} นาที`);
  if (sec > 0 || parts.length === 0) parts.push(`${sec} วิ`);
  return parts.join(' ');
}
