import { describe, it, expect } from 'vitest';
import { hitChance, rollHeroAttack, rollMonsterAttack, healAmount } from './combat';
import { deriveStats, expForNext } from '../data/stats';
import { scaleMonster } from '../data/monsters';
import { FLOOR_LAYOUT } from '../data/floors';

const seq = (...v: number[]) => { let i = 0; return () => v[i++ % v.length]; };

describe('formulas', () => {
  it('Lv1 derived stats', () => {
    const d = deriveStats(1, { str: 1, agi: 1, vit: 1, int: 1, dex: 1, luk: 1 });
    expect(d.maxHp).toBe(130);
    expect(d.maxMp).toBe(45);
    expect(d.atk).toBeCloseTo(12.6);
    expect(d.aspd).toBeCloseTo(1.03);
    expect(d.def).toBe(0);
  });
  it('caps', () => {
    const d = deriveStats(1, { str: 1, agi: 99, vit: 1, int: 1, dex: 99, luk: 99 });
    expect(d.aspd).toBe(2.5);
    expect(d.flee).toBe(50);
    expect(d.crit).toBe(60);
    expect(d.cdr).toBe(30);
  });
  it('exp table matches spec', () => {
    const exp = [40, 121, 232, 368, 525, 703, 900, 1114, 1345, 1592, 1855, 2132];
    exp.forEach((e, i) => expect(expForNext(i + 1)).toBe(e));
  });
});

describe('combat', () => {
  it('hit chance clamps 60..100', () => {
    expect(hitChance(0, 50)).toBe(60);
    expect(hitChance(50, 0)).toBe(100);
    expect(hitChance(2, 5)).toBe(85);
  });
  it('hero attack: miss, normal, crit, min 1', () => {
    const base = { power: 20, mult: 1, def: 5, hit: 0, flee: 0, crit: 0, critDmg: 2 };
    expect(rollHeroAttack(base, seq(0.99)).miss).toBe(true);
    const n = rollHeroAttack(base, seq(0, 0.5, 0.99));
    expect(n).toMatchObject({ miss: false, crit: false, dmg: 15 });
    const c = rollHeroAttack({ ...base, crit: 100 }, seq(0, 0.5, 0));
    expect(c).toMatchObject({ crit: true, dmg: 30 });
    expect(rollHeroAttack({ ...base, def: 999 }, seq(0, 0.5, 0.99)).dmg).toBe(1);
  });
  it('monster attack and dodge', () => {
    expect(rollMonsterAttack(10, 2, 50, seq(0.1)).miss).toBe(true);
    expect(rollMonsterAttack(10, 2, 0, seq(0.5, 0.5))).toMatchObject({ miss: false, dmg: 8 });
    expect(rollMonsterAttack(1, 50, 0, seq(0.5, 0.5)).dmg).toBe(1);
  });
  it('heal formula', () => {
    expect(healAmount(130, 12.5, 1)).toBe(Math.floor(13 + 15 + 0.5));
  });
});

describe('floor tables match spec', () => {
  const spec: Record<number, [number, number]> = {
    1: [81, 27], 2: [96, 30], 3: [117, 42], 4: [143, 46], 5: [196, 66],
    6: [206, 74], 7: [250, 84], 8: [288, 93], 9: [343, 116], 10: [387, 132],
  };
  for (const f of Object.keys(spec).map(Number)) {
    it(`floor ${f} totals`, () => {
      let exp = 0, zeny = 0;
      for (const w of FLOOR_LAYOUT[f]) for (const k of w) {
        const m = scaleMonster(k as 'S' | 'H' | 'W', f);
        exp += m.exp; zeny += m.zeny;
      }
      expect([exp, zeny]).toEqual(spec[f]);
    });
  }
});
