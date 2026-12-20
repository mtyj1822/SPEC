import { describe, it, expect, beforeEach } from 'vitest';
import { validate, loadGame, saveGame, backupRaw, getSaveOwner, setSaveOwner, SAVE_KEY, type SaveData } from './saveManager';
import { BALANCE } from '../data/balance';
import { createEquipInstance } from '../data/equipment';
import { createHero, createSettings } from '../game/battleEngine';

function makeValidSave(): SaveData {
  return {
    saveVersion: BALANCE.saveVersion,
    lastSeenAt: Date.now(),
    hero: createHero(),
    currentFloor: 3,
    highestClearedFloor: 2,
    floorRecords: {},
    settings: createSettings(),
  };
}

describe('saveManager', () => {
  let store: Record<string, string>;

  beforeEach(() => {
    store = {};
    (globalThis as any).localStorage = {
      getItem: (k: string) => (k in store ? store[k] : null),
      setItem: (k: string, v: string) => { store[k] = String(v); },
      removeItem: (k: string) => { delete store[k]; },
    };
  });

  it('returns none when empty, ok when valid', () => {
    expect(loadGame()).toEqual({ status: 'none' });
    const data = makeValidSave();
    expect(saveGame(data)).toBe(true);
    const res = loadGame();
    expect(res.status).toBe('ok');
    if (res.status === 'ok') expect(res.data.currentFloor).toBe(3);
  });

  it('rejects version mismatch without overwriting', () => {
    const raw = JSON.stringify({ ...makeValidSave(), saveVersion: 999 });
    store[SAVE_KEY] = raw;
    const res = loadGame();
    expect(res.status).toBe('error');
    if (res.status === 'error') {
      expect(res.reason).toContain('เวอร์ชันเซฟไม่ตรง');
      expect(res.raw).toBe(raw);
    }
    expect(store[SAVE_KEY]).toBe(raw);
  });

  it('rejects corrupt JSON and invalid hero fields', () => {
    store[SAVE_KEY] = '{broken-json';
    expect(loadGame().status).toBe('error');
    expect(validate({ ...makeValidSave(), hero: { ...createHero(), level: 0 } })).not.toBeNull();
  });

  it('backs up raw save before reset', () => {
    const key = backupRaw('{"old":1}');
    expect(key).not.toBeNull();
    expect(store[key!]).toBe('{"old":1}');
  });

  it('tracks and clears local save owner', () => {
    expect(getSaveOwner()).toBeNull();
    setSaveOwner('user-123');
    expect(getSaveOwner()).toBe('user-123');
    setSaveOwner(null);
    expect(getSaveOwner()).toBeNull();
  });

  it('auto-migrates v1, v2, v3 and v4 saves to v5', () => {
    const v1Hero = {
      level: 5,
      exp: 10,
      statPoints: 2,
      stats: { str: 4, agi: 3, vit: 2, int: 1, dex: 1, luk: 1 },
      hp: 150,
      mp: 40,
      zeny: 250,
      potions: 12,
    };
    const v1Save = {
      saveVersion: 1,
      lastSeenAt: Date.now(),
      hero: v1Hero,
      currentFloor: 4,
      highestClearedFloor: 3,
      floorRecords: {},
      settings: { autoSkill: { heal: true, slash: true, arrow: true }, autoPotion: true, autoRefill: true, farmLoop: false, autoChallenge: false },
    };
    store[SAVE_KEY] = JSON.stringify(v1Save);
    const res1 = loadGame();
    expect(res1.status).toBe('ok');
    if (res1.status === 'ok') {
      expect(res1.data.saveVersion).toBe(7);
      expect(res1.data.hero.zeny).toBe(250);
      expect(res1.data.hero.equipped).toEqual({
        weapon: null,
        armor: null,
        offhand: null,
        accessory: null,
        wing: null,
        hat: null,
        pants: null,
      });
      expect(res1.data.hero.inventory).toEqual([]);
      expect(res1.data.hero.jobLevel).toBeGreaterThanOrEqual(1);
      expect(res1.data.hero.equippedSkills.length).toBe(4);
    }

    const v2Save = {
      saveVersion: 2,
      lastSeenAt: Date.now(),
      hero: {
        ...v1Hero,
        equipped: { weapon: 'wpn_iron_blade', armor: null, offhand: null, accessory: null },
        inventory: ['wpn_short_bow'],
      },
      currentFloor: 4,
      highestClearedFloor: 3,
      floorRecords: {},
      settings: v1Save.settings,
    };
    store[SAVE_KEY] = JSON.stringify(v2Save);
    const res2 = loadGame();
    expect(res2.status).toBe('ok');
    if (res2.status === 'ok') {
      expect(res2.data.saveVersion).toBe(7);
      expect(res2.data.hero.equipped.weapon?.itemId).toBe('wpn_iron_blade');
      expect(res2.data.hero.equipped.weapon?.enhanceLevel).toBe(0);
      expect(res2.data.hero.inventory[0]?.itemId).toBe('wpn_short_bow');
    }
  });

  it('migrates v5 saves to v6 and initializes wing, hat, pants slots as null', () => {
    const base = makeValidSave();
    const weaponInst = createEquipInstance('wpn_iron_blade', 2, 1, 'w_v5');
    const v5Save = {
      ...base,
      saveVersion: 5,
      hero: {
        ...base.hero,
        equipped: {
          weapon: weaponInst,
          armor: null,
          offhand: null,
          accessory: null,
        },
      },
    };
    store[SAVE_KEY] = JSON.stringify(v5Save);
    const res = loadGame();
    expect(res.status).toBe('ok');
    if (res.status === 'ok') {
      expect(res.data.saveVersion).toBe(7);
      expect(res.data.hero.equipped.weapon).toEqual(weaponInst);
      expect(res.data.hero.equipped.wing).toBeNull();
      expect(res.data.hero.equipped.hat).toBeNull();
      expect(res.data.hero.equipped.pants).toBeNull();
      expect(res.data.hero.slotEnhanceLevels.weapon).toBe(2);
    }
  });

  it('rejects invalid equipment slot or oversized inventory', () => {
    const base = makeValidSave();
    expect(validate({
      ...base,
      hero: { ...base.hero, equipped: { ...base.hero.equipped, weapon: createEquipInstance('arm_cotton_shirt') } },
    })).not.toBeNull();
    expect(validate({
      ...base,
      hero: { ...base.hero, inventory: Array.from({ length: 31 }, (_, i) => createEquipInstance('wpn_wood_sword', 0, 0, `u${i}`)) },
    })).not.toBeNull();
  });
});
