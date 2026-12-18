import { BALANCE } from './balance';
import { MONSTER_ORDER, type MonsterKind } from './monsters';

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

export type BiomeId = 'grass' | 'forest' | 'desert' | 'ice' | 'volcano' | 'demon';

interface BiomeConfig {
  id: BiomeId;
  name: string;
  theme: string;
  pools: MonsterKind[][];
}

const BIOME_CONFIGS: Record<BiomeId, BiomeConfig> = {
  grass: {
    id: 'grass',
    name: 'ทุ่งหญ้าตะวันออก',
    theme: 'สไลม์ · ตั๊กแตน · หมาป่า',
    pools: [
      ['S', 'S', 'H', 'H'],
      ['S', 'H', 'H', 'W'],
      ['H', 'H', 'W', 'W'],
    ],
  },
  forest: {
    id: 'forest',
    name: 'ป่าสนโบราณ',
    theme: 'เห็ดพิษ · ค้างคาว · โกเลม',
    pools: [
      ['W', 'M', 'M', 'B'],
      ['M', 'B', 'B', 'G'],
      ['B', 'B', 'G', 'G'],
    ],
  },
  desert: {
    id: 'desert',
    name: 'ทะเลทราย & ซากโบราณ',
    theme: 'แมงป่องทราย · มัมมี่ · อะนูบิส',
    pools: [
      ['SC', 'SC', 'MU'],
      ['SC', 'MU', 'AN'],
      ['MU', 'AN', 'AN'],
    ],
  },
  ice: {
    id: 'ice',
    name: 'ถ้ำผลึกน้ำแข็ง',
    theme: 'เยติ · วิญญาณน้ำแข็ง · มังกรเกล็ดน้ำแข็ง',
    pools: [
      ['YE', 'YE', 'IS'],
      ['YE', 'IS', 'ID'],
      ['IS', 'ID', 'ID'],
    ],
  },
  volcano: {
    id: 'volcano',
    name: 'หุบเขาภูเขาไฟ',
    theme: 'อิมป์เพลิง · อัศวินลาวา · ฟีนิกซ์',
    pools: [
      ['IM', 'IM', 'LK'],
      ['IM', 'LK', 'PH'],
      ['LK', 'PH', 'PH'],
    ],
  },
  demon: {
    id: 'demon',
    name: 'ปราสาทจอมมาร',
    theme: 'การ์กอยล์ · อัศวินความมืด · จอมมารแห่งมิดการ์ด',
    pools: [
      ['GA', 'GA', 'DK'],
      ['GA', 'DK', 'DL'],
      ['DK', 'DL', 'DL'],
    ],
  },
};

export const MAPS: MapInfo[] = [
  { chapter: 1, name: 'ทุ่งหญ้าหน้าเมืองหลวง', theme: 'สไลม์ · ตั๊กแตน · หมาป่า' },
  { chapter: 2, name: 'ป่าสนพลบค่ำ', theme: 'เห็ดพิษ · ค้างคาว · โกเลม' },
];

export function getChapterBiome(chapter: number): BiomeId {
  if (chapter === 1) return 'grass';
  if (chapter === 2) return 'forest';
  if (chapter <= 10) return chapter % 2 === 1 ? 'grass' : 'forest';
  if (chapter <= 20) return 'desert';
  if (chapter <= 30) return 'ice';
  if (chapter <= 40) return 'volcano';
  return 'demon';
}

export function getMapInfo(chapter: number): MapInfo {
  const fixed = MAPS.find((m) => m.chapter === chapter);
  if (fixed) return fixed;
  const biomeId = getChapterBiome(chapter);
  const cfg = BIOME_CONFIGS[biomeId];
  const subIdx = chapter <= 10 ? Math.ceil((chapter - 2) / 2) : ((chapter - 11) % 10) + 1;
  return {
    chapter,
    name: `${cfg.name} เขต ${subIdx}`,
    theme: cfg.theme,
  };
}

/** ช่อง override รายชื่อมอนสเตอร์ราย Map (แก้ไขได้จาก Dashboard) */
export const CUSTOM_MAP_POOLS: Record<number, MonsterKind[]> = {};

export function getFloorPool(floor: number): MonsterKind[] {
  const f = Math.min(Math.max(1, Math.floor(floor)), BALANCE.m1MaxFloor);
  const { chapter, stage } = parseFloor(f);
  if (CUSTOM_MAP_POOLS[chapter] && CUSTOM_MAP_POOLS[chapter].length > 0) {
    return CUSTOM_MAP_POOLS[chapter];
  }
  if (FLOOR_LAYOUT[f]) {
    return FLOOR_LAYOUT[f].join('').split('') as MonsterKind[];
  }
  const cfg = BIOME_CONFIGS[getChapterBiome(chapter)];
  const tierIdx = Math.min(cfg.pools.length - 1, Math.floor((stage - 1) / 4));
  return cfg.pools[tierIdx];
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

/** ชนิดของบอสประจำชั้น (เลือกมอนที่แกร่งที่สุดของชั้นนั้น) */
export function getFloorBossKind(floor: number): MonsterKind {
  const pool = getFloorPool(floor);
  for (let i = MONSTER_ORDER.length - 1; i >= 0; i--) {
    if (pool.includes(MONSTER_ORDER[i])) return MONSTER_ORDER[i];
  }
  return 'S';
}
