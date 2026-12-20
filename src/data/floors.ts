import { BALANCE } from './balance';
import {
  getTierMonsters,
  getZoneBoss,
  NORMAL_MONSTER_FAMILIES,
  TIER_ZONES,
  type MonsterKind,
  type TierNumber,
} from './monsters';

export type WaveLayout = string; // เช่น "SSH"

export const FLOOR_LAYOUT: Record<number, WaveLayout[]> = {
  1: ['SSS', 'SSS', 'SSS'],
  2: ['SSS', 'SSS', 'SSH'],
  3: ['SSS', 'SSH', 'SHH'],
  4: ['SSH', 'SHH', 'SHH'],
  5: ['SHH', 'HHH', 'HHW'],
  6: ['SHH', 'HHH', 'HHW'],
  7: ['HHH', 'HHW', 'HHW'],
  8: ['HHH', 'HHW', 'HWW'],
  9: ['HHW', 'HWW', 'HWW'],
  10: ['HHW', 'HWW', 'WWW'],
  11: ['WMM', 'MMM', 'MMM'],
  12: ['MMM', 'MMM', 'MMB'],
  13: ['MMM', 'MMB', 'MBB'],
  14: ['MMB', 'MBB', 'MBB'],
  15: ['MBB', 'BBB', 'BBG'],
  16: ['MBB', 'BBB', 'BBG'],
  17: ['BBB', 'BBG', 'BBG'],
  18: ['BBB', 'BBG', 'BGG'],
  19: ['BBG', 'BGG', 'BGG'],
  20: ['BBG', 'BGG', 'GGG'],
};

export interface MapInfo {
  chapter: number;
  name: string;
  theme: string;
}

export type BiomeId =
  | 'grass'
  | 'desert'
  | 'ice'
  | 'volcano'
  | 'demon'
  | 'graveyard'
  | 'sky'
  | 'ocean'
  | 'mecha'
  | 'celestial';

const TIER_BIOMES: Record<TierNumber, BiomeId> = {
  1: 'grass',
  2: 'desert',
  3: 'ice',
  4: 'volcano',
  5: 'demon',
  6: 'graveyard',
  7: 'sky',
  8: 'ocean',
  9: 'mecha',
  10: 'celestial',
};

export const MAPS: MapInfo[] = [];

export function getChapterTier(chapter: number): TierNumber {
  const ch = Math.max(1, Math.floor(chapter));
  return Math.min(10, Math.max(1, Math.ceil(ch / 10))) as TierNumber;
}

export function getChapterBiome(chapter: number): BiomeId {
  return TIER_BIOMES[getChapterTier(chapter)];
}

export function getMapInfo(chapter: number): MapInfo {
  const ch = Math.min(100, Math.max(1, Math.floor(chapter)));
  const tier = getChapterTier(ch);
  const zone = TIER_ZONES[tier - 1];
  const subIdx = ((ch - 1) % 10) + 1;
  const theme = getTierMonsters(tier)
    .filter((m) => !m.isBoss)
    .map((m) => m.name)
    .join(' · ');
  return {
    chapter: ch,
    name: `${zone.zoneName} เขต ${subIdx}`,
    theme,
  };
}

/** ช่อง override รายชื่อมอนสเตอร์ราย Map (แก้ไขได้จาก Dashboard / Admin) */
export const CUSTOM_MAP_POOLS: Record<number, MonsterKind[]> = {};

/** ช่อง override รายชื่อมอนสเตอร์เจาะจงรายด่าน (floor 1..1000 เช่น 1-1, 1-2) */
export const CUSTOM_FLOOR_POOLS: Record<number, MonsterKind[]> = {};

/** ช่อง override บอสเจาะจงรายด่าน (floor 1..1000) */
export const CUSTOM_FLOOR_BOSSES: Record<number, MonsterKind> = {};

export function getFloorPool(floor: number): MonsterKind[] {
  const f = Math.min(Math.max(1, Math.floor(floor)), BALANCE.m1MaxFloor);
  if (CUSTOM_FLOOR_POOLS[f] && CUSTOM_FLOOR_POOLS[f].length > 0) {
    return CUSTOM_FLOOR_POOLS[f];
  }
  const { chapter } = parseFloor(f);
  if (CUSTOM_MAP_POOLS[chapter] && CUSTOM_MAP_POOLS[chapter].length > 0) {
    return CUSTOM_MAP_POOLS[chapter];
  }
  const tier = getChapterTier(chapter);
  return NORMAL_MONSTER_FAMILIES.map((fam) => `tm_${fam}_t${tier}` as MonsterKind);
}

/** คืนค่ารายการเลข Map (1..50) ทั้งหมดที่มอนสเตอร์ตัวนี้เกิดจริง */
export function getMonsterMaps(kind: MonsterKind): number[] {
  const totalMaps = BALANCE.m1MaxFloor / BALANCE.stagesPerChapter;
  const maps: number[] = [];
  for (let ch = 1; ch <= totalMaps; ch++) {
    const start = (ch - 1) * BALANCE.stagesPerChapter + 1;
    let found = false;
    for (let s = 0; s < BALANCE.stagesPerChapter; s++) {
      if (getFloorPool(start + s).includes(kind)) {
        found = true;
        break;
      }
    }
    if (found) maps.push(ch);
  }
  return maps;
}

/** สรุปช่วง Map ที่มอนสเตอร์เกิดจริงแบบอัตโนมัติ (เช่น "Map 1–10 · ทุ่งหญ้าหน้าเมืองหลวง") */
export function formatMonsterHabitat(kind: MonsterKind): string {
  const maps = getMonsterMaps(kind);
  if (maps.length === 0) return 'ยังไม่กำหนดแมพ';
  const ranges: string[] = [];
  let start = maps[0];
  let prev = maps[0];
  for (let i = 1; i < maps.length; i++) {
    if (maps[i] === prev + 1) {
      prev = maps[i];
    } else {
      ranges.push(start === prev ? `${start}` : `${start}–${prev}`);
      start = prev = maps[i];
    }
  }
  ranges.push(start === prev ? `${start}` : `${start}–${prev}`);
  const firstMapName = getMapInfo(maps[0]).name;
  return `Map ${ranges.join(', ')} · ${firstMapName}`;
}

/** แปลงเลขชั้นภายใน (1, 2, ..., 10, 11, 12) เป็นบทและด่าน (1-1..1-10, 2-1..2-2) */
export function parseFloor(floor: number): { chapter: number; stage: number } {
  const f = Math.max(1, Math.floor(floor));
  const per = BALANCE.stagesPerChapter;
  return {
    chapter: Math.floor((f - 1) / per) + 1,
    stage: ((f - 1) % per) + 1,
  };
}

/** แสดงชื่อชั้นในรูปแบบ "1-1", "1-2", ..., "1-10", "2-1", "2-2" */
export function formatFloor(floor: number): string {
  const { chapter, stage } = parseFloor(floor);
  return `${chapter}-${stage}`;
}

/** จำนวนมอนที่ต้องตีในชั้นนี้ก่อนปลดล็อกปุ่มท้าทายบอส: ชั้น 1 = 100, เพิ่มชั้นละ 50 */
export function getFloorQuota(floor: number): number {
  const f = Math.max(1, floor);
  return BALANCE.floorQuotaBase + BALANCE.floorQuotaStep * (f - 1);
}

/** สุ่มชนิดมอนปกติของชั้นนั้นตามสัดส่วนในด่าน */
export function pickFloorMonster(floor: number, rng: () => number): MonsterKind {
  const pool = getFloorPool(floor);
  const idx = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
  return pool[idx];
}

/** ชนิดของบอสประจำชั้น (ดึงบอสประจำเขตของ Tier นั้นจาก TIER_MONSTERS) */
export function getFloorBossKind(floor: number): MonsterKind {
  const f = Math.min(Math.max(1, Math.floor(floor)), BALANCE.m1MaxFloor);
  if (CUSTOM_FLOOR_BOSSES[f]) return CUSTOM_FLOOR_BOSSES[f];
  const { chapter } = parseFloor(f);
  const tier = getChapterTier(chapter);
  return getZoneBoss(tier)?.id ?? (`tm_boss_t${tier}` as MonsterKind);
}
