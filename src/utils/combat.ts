import { BALANCE } from '../data/balance';
import { HEAL_FORMULA } from '../data/skills';

export type Rng = () => number;

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const lerp = (range: [number, number], r: number) => range[0] + (range[1] - range[0]) * r;

/** โอกาสโดนของฮีโร่ (%) */
export function hitChance(hit: number, monsterFlee: number): number {
  return clamp(BALANCE.hitBase + hit - monsterFlee, BALANCE.hitMin, BALANCE.hitMax);
}

export interface HeroAttackInput {
  power: number;
  mult: number;
  def: number;
  hit: number;
  flee: number;
  crit: number;
  critDmg: number;
}
export interface AttackResult { miss: boolean; crit: boolean; dmg: number }

/** ดาเมจฮีโร่ (ลำดับสุ่ม: โดน → ความแปรผัน → คริ) */
export function rollHeroAttack(i: HeroAttackInput, rng: Rng): AttackResult {
  if (rng() * 100 >= hitChance(i.hit, i.flee)) return { miss: true, crit: false, dmg: 0 };
  let d = Math.max(1, i.power * i.mult - i.def) * lerp(BALANCE.heroDmgVar, rng());
  const crit = rng() * 100 < i.crit;
  if (crit) d *= i.critDmg;
  return { miss: false, crit, dmg: Math.max(1, Math.round(d)) };
}

/** ดาเมจมอนต่อฮีโร่ */
export function rollMonsterAttack(atk: number, heroDef: number, heroFlee: number, rng: Rng): AttackResult {
  if (rng() * 100 < heroFlee) return { miss: true, crit: false, dmg: 0 };
  const d = Math.max(1, Math.round(atk * lerp(BALANCE.monsterDmgVar, rng()) - heroDef));
  return { miss: false, crit: false, dmg: d };
}

export function healAmount(maxHp: number, matk: number, vit: number): number {
  return Math.floor(
    HEAL_FORMULA.maxHpPct * maxHp + HEAL_FORMULA.matkMult * matk + HEAL_FORMULA.vitMult * vit,
  );
}

export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
