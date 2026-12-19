import { BALANCE } from './balance';
import type { EquipBonuses } from './equipment';

export const STAT_KEYS = ['str', 'agi', 'vit', 'int', 'dex', 'luk'] as const;
export type StatKey = (typeof STAT_KEYS)[number];
export type Stats = Record<StatKey, number>;

export const STAT_INFO: Record<StatKey, { label: string; desc: string }> = {
  str: { label: 'STR', desc: 'พลังโจมตีประชิด (ATK)' },
  agi: { label: 'AGI', desc: 'ความเร็วโจมตี หลบหลีก' },
  vit: { label: 'VIT', desc: 'HP ป้องกัน ฟื้น HP' },
  int: { label: 'INT', desc: 'MP พลังเวท ฟื้น MP' },
  dex: { label: 'DEX', desc: 'แม่นยำ ลดคูลดาวน์' },
  luk: { label: 'LUK', desc: 'คริติคอล' },
};

export interface Derived {
  maxHp: number;
  maxMp: number;
  atk: number;
  matk: number;
  def: number;
  aspd: number;
  flee: number;
  hit: number;
  crit: number;
  critDmg: number;
  cdr: number; // %
  hpRegen: number;
  mpRegen: number;
}

export interface ExtraDerivedBonuses extends EquipBonuses {
  cdr?: number;
  hpRegen?: number;
  mpRegen?: number;
}

/** สูตรคำนวณค่าฐานอุปกรณ์หลัง Enhance + Refine: Final Base = Item Base * (1 + Enhance% + Refine%) */
export function computeFinalEquipBase(itemBase: number, enhanceLevel: number, refineLevel: number): number {
  const enhPct = Math.max(0, enhanceLevel) * 0.05;
  const refPct = Math.max(0, refineLevel) * 0.08;
  return Number((itemBase * (1 + enhPct + refPct)).toFixed(2));
}

export function deriveStats(L: number, s: Stats, bonus?: ExtraDerivedBonuses): Derived {
  const b = bonus ?? {};
  const baseMaxHp = 120 + 12 * (L - 1) + 10 * s.vit + (b.maxHp ?? 0);
  return {
    maxHp: Math.round(baseMaxHp * (1 + (b.maxHpPct ?? 0))),
    maxMp: 40 + 3 * (L - 1) + 5 * s.int + (b.maxMp ?? 0),
    atk: 10 + L + 1.6 * s.str + (b.atk ?? 0),
    matk: 10 + L + 2.5 * s.int + (b.matk ?? 0),
    def: Math.floor(0.5 * s.vit + 0.3 * L) + (b.def ?? 0),
    aspd: Math.max(0.1, Math.min(2.5, 1 + 0.03 * s.agi) + (b.aspd ?? 0)),
    flee: Math.min(50, 0.8 * s.agi) + (b.flee ?? 0),
    hit: 0.8 * s.dex + (b.hit ?? 0),
    crit: Math.min(60, 2 + 1.2 * s.luk) + (b.crit ?? 0),
    critDmg: 1.5 + 0.02 * s.luk + (b.critDmg ?? 0),
    cdr: Math.min(45, Math.min(30, 0.4 * s.dex) + (b.cdr ?? 0)),
    hpRegen: 0.5 + 0.1 * s.vit + (b.hpRegen ?? 0),
    mpRegen: 1 + 0.15 * s.int + (b.mpRegen ?? 0),
  };
}

export function expForNext(L: number): number {
  return Math.round(BALANCE.expBase * Math.pow(L, BALANCE.expPower));
}

export function jobExpForNext(jobL: number): number {
  return Math.round(BALANCE.jobExpBase * Math.pow(jobL, BALANCE.jobExpPower));
}
