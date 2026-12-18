import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { applyCustomData, CUSTOM_DATA_KEY, exportCustomData, loadCustomData, resetCustomData, saveCustomData } from './dataRegistry';
import { EQUIPMENT, rollEquipmentDrop } from './equipment';
import { getFloorPool } from './floors';
import { BOSS_NAMES, BOSSES, MONSTERS } from './monsters';
import { seededRng } from '../utils/combat';

describe('dataRegistry', () => {
  let store: Record<string, string>;

  beforeEach(() => {
    store = {};
    (globalThis as any).localStorage = {
      getItem: (k: string) => (k in store ? store[k] : null),
      setItem: (k: string, v: string) => { store[k] = String(v); },
      removeItem: (k: string) => { delete store[k]; },
    };
    resetCustomData();
  });

  afterEach(() => {
    resetCustomData();
  });

  it('persists monster & boss edits separately with m00001/b00001 IDs', () => {
    expect(MONSTERS.S.id).toBe('m00001');
    expect(BOSSES.S.id).toBe('b00001');
    applyCustomData({
      monsters: {
        S: { name: 'สไลม์ทองคำ', customDrops: [{ itemId: 'custom_ring', rate: 0.25 }] },
      },
      bosses: {
        S: { name: 'จักรพรรดิสไลม์', customDrops: [{ itemId: 'acc_lucky_ring', rate: 0.5 }] },
      },
      equipment: {
        custom_ring: {
          id: 'custom_ring',
          name: 'แหวนสไลม์',
          slot: 'accessory',
          rarity: 'rare',
          bonuses: { crit: 10, hit: 8 },
          sellPrice: 200,
          icon: '💍',
        },
      },
      mapPools: {
        1: ['S', 'G'],
      },
    });

    expect(MONSTERS.S.name).toBe('สไลม์ทองคำ');
    expect(BOSSES.S.name).toBe('จักรพรรดิสไลม์');
    expect(BOSS_NAMES.S).toBe('จักรพรรดิสไลม์');
    expect(MONSTERS.S.customDrops).toEqual([{ itemId: 'custom_ring', rate: 0.25 }]);
    expect(BOSSES.S.customDrops).toEqual([{ itemId: 'acc_lucky_ring', rate: 0.5 }]);
    expect(EQUIPMENT.custom_ring.bonuses.crit).toBe(10);
    expect(getFloorPool(1)).toEqual(['S', 'G']);

    expect(saveCustomData()).toBe(true);
    const savedRaw = store[CUSTOM_DATA_KEY];
    const exported = exportCustomData();
    resetCustomData();
    expect(MONSTERS.S.name).toBe('สไลม์ชมพู');
    expect(EQUIPMENT.custom_ring).toBeUndefined();

    // Restore raw JSON and re-load from localStorage
    store[CUSTOM_DATA_KEY] = savedRaw;
    expect(loadCustomData()).toBe(true);
    expect(MONSTERS.S.name).toBe('สไลม์ทองคำ');
    expect(EQUIPMENT.custom_ring.name).toBe('แหวนสไลม์');
    expect(exported.mapPools?.[1]).toEqual(['S', 'G']);
  });

  it('skips disabled items when rolling equipment drops', () => {
    applyCustomData({
      equipment: {
        acc_lucky_ring: { ...EQUIPMENT.acc_lucky_ring, disabled: true },
        custom_rare: {
          id: 'custom_rare',
          name: 'แหวนใหม่',
          slot: 'accessory',
          rarity: 'rare',
          bonuses: { crit: 12 },
          sellPrice: 300,
          icon: '💍',
        },
      },
    });
    const rng = seededRng(1);
    for (let i = 0; i < 30; i++) {
      const id = rollEquipmentDrop(true, rng);
      expect(id).not.toBe('acc_lucky_ring');
    }
  });
});
