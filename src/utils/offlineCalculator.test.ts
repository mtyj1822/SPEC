import { describe, it, expect } from 'vitest';
import { calculateOfflineRewards, formatDurationTh } from './offlineCalculator';
import type { FloorRecord } from '../game/battleEngine';

const SAMPLE_RECORD: FloorRecord = {
  clearSeconds: [100, 120, 140], // avg = 120s
  exp: 900,
  zeny: 300,
  kills: 100,
  clears: 3,
};

describe('offlineCalculator', () => {
  it('computes offline rewards with single formula and floors fractional values', () => {
    const r = calculateOfflineRewards({
      floor: 1,
      elapsedSeconds: 600, // 10 minutes -> 5 runs
      capSeconds: 3600,
      record: SAMPLE_RECORD,
      heroLevel: 1,
      heroExp: 0,
    });
    expect(r).not.toBeNull();
    expect(r!.seconds).toBe(600);
    expect(r!.capped).toBe(false);
    expect(r!.runs).toBeCloseTo(5);
    expect(r!.exp).toBe(4500);
    expect(r!.zeny).toBe(1500);
    expect(r!.redPotion).toBe(40); // floor(5 * 100 * 0.08)
    expect(r!.equipmentDrops.length).toBe(20); // floor(5 * 100 * 0.04)
    expect(r!.kills).toBe(500);
    expect(r!.levelsGained).toBeGreaterThan(0);
    expect(r!.statPointsGained).toBe(r!.levelsGained * 3);
  });

  it('caps elapsed time at capSeconds (1h free vs 8h monthly pass)', () => {
    const free = calculateOfflineRewards({
      floor: 1,
      elapsedSeconds: 10000,
      capSeconds: 3600,
      record: SAMPLE_RECORD,
      heroLevel: 10,
      heroExp: 0,
    });
    expect(free!.seconds).toBe(3600);
    expect(free!.capped).toBe(true);
    expect(free!.exp).toBe(27000); // 30 runs * 900

    const pass = calculateOfflineRewards({
      floor: 1,
      elapsedSeconds: 10000,
      capSeconds: 28800,
      record: SAMPLE_RECORD,
      heroLevel: 10,
      heroExp: 0,
    });
    expect(pass!.seconds).toBe(10000);
    expect(pass!.capped).toBe(false);
  });

  it('returns null when record is missing or invalid', () => {
    expect(calculateOfflineRewards({
      floor: 1, elapsedSeconds: 600, capSeconds: 3600, record: undefined, heroLevel: 1, heroExp: 0,
    })).toBeNull();
    expect(calculateOfflineRewards({
      floor: 1, elapsedSeconds: 0, capSeconds: 3600, record: SAMPLE_RECORD, heroLevel: 1, heroExp: 0,
    })).toBeNull();
  });

  it('caps offline equipment drops by available bag slots', () => {
    const r = calculateOfflineRewards({
      floor: 1,
      elapsedSeconds: 600,
      capSeconds: 3600,
      record: SAMPLE_RECORD,
      heroLevel: 1,
      heroExp: 0,
      bagFreeSlots: 3,
    });
    expect(r!.equipmentDrops.length).toBe(3);
  });

  it('formats duration in Thai', () => {
    expect(formatDurationTh(45)).toBe('45 วิ');
    expect(formatDurationTh(125)).toBe('2 นาที 5 วิ');
    expect(formatDurationTh(3660)).toBe('1 ชม. 1 นาที');
  });
});
