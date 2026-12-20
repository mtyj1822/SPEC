import { describe, it, expect } from 'vitest';
import { createWorld, startFloor, challengeBoss, selectFloor, step, allocateStat, derive, equipItem, unequipItem, sellItem, sellItemsByRarity, sellMaterial, salvageItem, salvageItemsByRarity, rollSalvageRewards, craftItem, transferAffix, getUsedBagSlots, reorderSkillSlot, moveSkillPriority, upgradeSkill, resetSkills, getHeroAttackType, castSkill, syncUnlockedSkills } from './battleEngine';
import { BALANCE } from '../data/balance';
import { createEquipInstance } from '../data/equipment';
import { formatFloor, getFloorBossKind, getFloorQuota, parseFloor, pickFloorMonster } from '../data/floors';
import { seededRng } from '../utils/combat';
import { STAT_KEYS, type StatKey } from '../data/stats';

const BUILDS: Record<string, Record<StatKey, number>> = {
  balanced: { str: 1, agi: 1, vit: 1, int: 1, dex: 1, luk: 1 },
  str: { str: 5, agi: 1, vit: 3, int: 0, dex: 1, luk: 0 },
  agi: { str: 3, agi: 5, vit: 2, int: 0, dex: 0, luk: 0 },
  vit: { str: 3, agi: 0, vit: 6, int: 0, dex: 1, luk: 0 },
};

function simulate(ratio: Record<StatKey, number>, seed: number, targetFloor = 3) {
  const w = createWorld();
  w.settings.autoChallenge = true;
  const rng = seededRng(seed);
  const spent: Record<StatKey, number> = { str: 0, agi: 0, vit: 0, int: 0, dex: 0, luk: 0 };
  let t = 0;
  while (w.progress.highestClearedFloor < targetFloor && t < 7200) {
    while (w.hero.statPoints > 0) {
      const score = (k: StatKey) => (ratio[k] > 0 ? spent[k] / ratio[k] : Infinity);
      const key = STAT_KEYS.reduce((a, k) => (score(k) < score(a) ? k : a));
      allocateStat(w.hero, key); spent[key]++;
    }
    if (!w.settings.autoChallenge && w.battle.floorKills >= w.battle.floorTotal && !w.battle.bossActive) {
      challengeBoss(w);
    }
    step(w, 0.05, rng);
    w.battle.events.length = 0;
    t += 0.05;
  }
  return { cleared: w.progress.highestClearedFloor, minutes: t / 60, deaths: w.battle.deaths, level: w.hero.level };
}

describe('floor quota & boss challenge', () => {
  it('formats floor numbers as chapter-stage (1-1..1-10, 2-1..2-2)', () => {
    expect(formatFloor(1)).toBe('1-1');
    expect(formatFloor(2)).toBe('1-2');
    expect(formatFloor(5)).toBe('1-5');
    expect(formatFloor(10)).toBe('1-10');
    expect(formatFloor(11)).toBe('2-1');
    expect(formatFloor(12)).toBe('2-2');
    expect(formatFloor(20)).toBe('2-10');
    expect(formatFloor(21)).toBe('3-1');
    expect(parseFloor(11)).toEqual({ chapter: 2, stage: 1 });
    expect(parseFloor(350)).toEqual({ chapter: 35, stage: 10 });
  });

  it('floor quota starts at 100 and increases by 50 per floor', () => {
    expect(getFloorQuota(1)).toBe(100);
    expect(getFloorQuota(2)).toBe(150);
    expect(getFloorQuota(3)).toBe(200);
    expect(getFloorQuota(10)).toBe(550);
  });

  it('cannot challenge boss before quota, unlocks at quota, advances floor on victory', () => {
    const w = createWorld();
    const rng = seededRng(11);
    expect(w.battle.floorTotal).toBe(100);
    expect(challengeBoss(w)).toBe(false);

    // Reach quota and buff hero so boss dies quickly
    w.battle.floorKills = 100;
    w.hero.level = 15;
    w.hero.stats.str = 40;
    expect(challengeBoss(w)).toBe(true);
    expect(w.battle.bossActive).toBe(true);
    expect(w.battle.enemies.length).toBe(1);
    expect(w.battle.enemies[0].isBoss).toBe(true);

    for (let i = 0; i < 1000 && w.progress.currentFloor === 1; i++) {
      step(w, 0.05, rng);
      w.battle.events.length = 0;
    }
    expect(w.progress.highestClearedFloor).toBe(1);
    expect(w.progress.currentFloor).toBe(2);
    expect(w.battle.floorKills).toBe(0);
    expect(w.battle.floorTotal).toBe(150);
    expect(w.battle.bossActive).toBe(false);
  });

  it('dying to boss respawns on the same floor and keeps kill quota', () => {
    const w = createWorld();
    const rng = seededRng(5);
    w.progress.currentFloor = 10;
    w.progress.highestClearedFloor = 9;
    w.hero.level = 2;
    w.hero.potions = 0;
    w.settings.autoChallenge = true;
    startFloor(w, false, rng);
    w.battle.floorKills = 550;
    expect(challengeBoss(w)).toBe(true);

    for (let i = 0; i < 4000 && w.battle.deaths === 0; i++) step(w, 0.05, rng);
    expect(w.battle.deaths).toBe(1);
    expect(w.battle.phase).toBe('dead');
    expect(w.settings.autoChallenge).toBe(false); // auto-disabled on boss defeat

    for (let i = 0; i < 70; i++) step(w, 0.05, rng);
    expect(w.progress.currentFloor).toBe(10); // stays on same floor
    expect(w.battle.floorKills).toBe(550); // keeps kills
    expect(w.battle.bossActive).toBe(false);
    expect(w.hero.hp).toBeGreaterThan(0);
  });

  it('supports Tier 1–10 zones (M1–100) with 7 material monsters and zone boss', () => {
    const rng = seededRng(42);
    expect(getFloorBossKind(1)).toBe('tm_boss_t1');
    expect(getFloorBossKind(11)).toBe('tm_boss_t1');
    expect(getFloorBossKind(101)).toBe('tm_boss_t2');
    expect(getFloorBossKind(901)).toBe('tm_boss_t10');
    expect(pickFloorMonster(1, rng)).toMatch(/^tm_(wood|iron|sinew|gem|cloth|leather|feather)_t1$/);
    expect(pickFloorMonster(101, rng)).toMatch(/^tm_(wood|iron|sinew|gem|cloth|leather|feather)_t2$/);
  });

  it('supports up to 100 maps (1000 floors: 1-1..100-10)', () => {
    const rng = seededRng(99);
    expect(formatFloor(1000)).toBe('100-10');
    for (let f = 1; f <= 1000; f += 10) {
      const m = pickFloorMonster(f, rng);
      const b = getFloorBossKind(f);
      expect(m).toBeTruthy();
      expect(b).toBeTruthy();
    }
  });

  it('allows selecting unlocked floors and blocks locked floors', () => {
    const w = createWorld();
    const rng = seededRng(9);
    w.progress.highestClearedFloor = 2;
    w.progress.currentFloor = 3;
    startFloor(w, false, rng);

    expect(selectFloor(w, 4, rng)).toBe(false); // locked
    expect(selectFloor(w, 3, rng)).toBe(false); // already on 3
    expect(selectFloor(w, 1, rng)).toBe(true);  // cleared floor
    expect(w.progress.currentFloor).toBe(1);
    expect(w.battle.floorKills).toBe(0);
    expect(w.battle.floorTotal).toBe(100);
    expect(selectFloor(w, 3, rng)).toBe(true);  // return to frontier floor
    expect(w.progress.currentFloor).toBe(3);
  });

  it('spawns normal monsters continuously and grants rewards per kill', () => {
    const w = createWorld();
    const rng = seededRng(3);
    startFloor(w, false, rng);
    expect(w.battle.enemies.length).toBe(BALANCE.maxOnField);
    let steps = 0;
    while (w.battle.floorKills === 0 && steps++ < 1000) step(w, 0.05, rng);
    expect(w.battle.floorKills).toBeGreaterThanOrEqual(1);
    const totalTrackedKills = Object.values(w.progress.monsterKills).reduce((sum, n) => sum + n, 0);
    expect(totalTrackedKills).toBeGreaterThanOrEqual(1);
    expect(w.battle.floorExp).toBeGreaterThan(0);
    for (let i = 0; i < 20; i++) step(w, 0.05, rng);
    expect(w.battle.enemies.length).toBe(BALANCE.maxOnField);
  });

  it('level up heals fully; stat allocation keeps current hp', () => {
    const w = createWorld();
    w.hero.statPoints = 2; w.hero.hp = 50;
    allocateStat(w.hero, 'vit');
    expect(w.hero.hp).toBe(50);
    expect(w.hero.stats.vit).toBe(2);
    expect(w.hero.statPoints).toBe(1);
  });

  it('caps battle logs at 100 entries', () => {
    const w = createWorld();
    const rng = seededRng(7);
    for (let i = 0; i < 600; i++) {
      step(w, 0.1, rng);
      w.battle.events.length = 0;
    }
    expect(w.battle.logs.length).toBe(100);
    expect(w.battle.logs[0].id).toBeGreaterThan(w.battle.logs[99].id);
  });

  for (const [name, ratio] of Object.entries(BUILDS)) {
    it(`build ${name} clears floor 3 with quota & boss`, () => {
      const r = simulate(ratio, 1, 3);
      expect(r.cleared).toBe(3);
    });
  }

  it('adds equipment bonuses to derived stats and supports equip/swap/unequip/sell', () => {
    const w = createWorld();
    const base = derive(w.hero);
    w.hero.inventory = [
      createEquipInstance('wpn_iron_blade'),
      createEquipInstance('arm_leather_mail'),
      createEquipInstance('off_wood_buckler'),
      createEquipInstance('acc_lucky_ring'),
      createEquipInstance('wpn_short_bow'),
    ];
    expect(equipItem(w, 0)).toBe(true); // wpn_iron_blade: ATK +18, CRIT +3
    expect(equipItem(w, 0)).toBe(true); // arm_leather_mail: DEF +8, MaxHP +80, FLEE +3
    expect(equipItem(w, 0)).toBe(true); // off_wood_buckler: DEF +4, MaxHP +20
    expect(equipItem(w, 0)).toBe(true); // acc_lucky_ring: CRIT +5, HIT +5, FLEE +4

    const geared = derive(w.hero);
    expect(geared.atk).toBeCloseTo(base.atk + 18);
    expect(geared.def).toBe(base.def + 12);
    expect(geared.maxHp).toBe(base.maxHp + 100);
    expect(geared.crit).toBeCloseTo(base.crit + 8);
    expect(geared.hit).toBeCloseTo(base.hit + 5);
    expect(geared.flee).toBeCloseTo(base.flee + 7);

    // Swap weapon with wpn_short_bow (now at index 0)
    expect(equipItem(w, 0)).toBe(true);
    expect(w.hero.equipped.weapon?.itemId).toBe('wpn_short_bow');
    expect(w.hero.inventory.some((i) => i.itemId === 'wpn_iron_blade')).toBe(true);

    // Fill bag to 30 and verify unequip is blocked, then sell frees space
    while (w.hero.inventory.length < BALANCE.maxBagSlots) w.hero.inventory.push(createEquipInstance('wpn_wood_sword'));
    expect(unequipItem(w, 'weapon')).toBe(false);
    const zenyBefore = w.hero.zeny;
    expect(sellItem(w, 0)).toBe(60); // wpn_iron_blade sells for 60
    expect(w.hero.zeny).toBe(zenyBefore + 60);
    expect(unequipItem(w, 'weapon')).toBe(true);
    expect(w.hero.equipped.weapon).toBeNull();
  });

  it('switches normal attack type (melee / ranged / magic) by equipped weapon using unified ATK/MATK', () => {
    const w = createWorld();
    const rng = seededRng(42);
    w.hero.stats = { str: 10, agi: 1, vit: 1, int: 30, dex: 10, luk: 1 };
    w.settings.autoSkill = { heal: false, blessing: false, slash: false, cleave: false, arrow: false, arrow_shower: false, fire_bolt: false, thunder_storm: false, berserk_aura: false };
    w.battle.phase = 'fight';
    w.battle.enemies = [{ id: 99, kind: 'S', name: 'Test', hp: 5000, maxHp: 5000, atk: 0, def: 0, flee: 0, interval: 99, timer: 0, exp: 1, zeny: 1, attackType: 'melee', attackRange: 18, moveSpeed: 30, distance: 15 }];

    // Unarmed -> melee (ATK)
    expect(getHeroAttackType(w.hero)).toBe('melee');
    w.battle.heroTimer = 10;
    step(w, 0.01, rng);
    const meleeEv = w.battle.events.find((e) => e.t === 'dmg' && e.to === 'enemy');
    expect(meleeEv && meleeEv.t === 'dmg' ? meleeEv.attackType : undefined).toBe('melee');
    const meleeDmg = meleeEv && meleeEv.t === 'dmg' ? meleeEv.amount : 0;
    w.battle.events.length = 0;

    // Bow -> ranged (uses unified ATK + weapon bonus)
    w.hero.equipped.weapon = createEquipInstance('wpn_short_bow');
    expect(getHeroAttackType(w.hero)).toBe('ranged');
    w.battle.heroTimer = 10;
    step(w, 0.01, rng);
    const rangedEv = w.battle.events.find((e) => e.t === 'dmg' && e.to === 'enemy');
    expect(rangedEv && rangedEv.t === 'dmg' ? rangedEv.attackType : undefined).toBe('ranged');
    const rangedDmg = rangedEv && rangedEv.t === 'dmg' ? rangedEv.amount : 0;
    expect(rangedDmg).toBeGreaterThan(meleeDmg);
    w.battle.events.length = 0;

    // Wand -> magic (MATK)
    w.hero.equipped.weapon = createEquipInstance('wpn_novice_wand');
    expect(getHeroAttackType(w.hero)).toBe('magic');
    w.battle.heroTimer = 10;
    step(w, 0.01, rng);
    const magicEv = w.battle.events.find((e) => e.t === 'dmg' && e.to === 'enemy');
    expect(magicEv && magicEv.t === 'dmg' ? magicEv.attackType : undefined).toBe('magic');
    const magicDmg = magicEv && magicEv.t === 'dmg' ? magicEv.amount : 0;
    expect(magicDmg).toBeGreaterThan(meleeDmg * 1.8);
  });

  it('supports INT AoE magic skill (Thunder Storm) and Blue Potion auto-use', () => {
    const w = createWorld();
    const rng = seededRng(77);
    w.hero.level = 12;
    w.hero.skillLevels = { ...w.hero.skillLevels, thunder_storm: 1 };
    syncUnlockedSkills(w.hero);
    w.hero.stats.int = 40;
    const d = derive(w.hero);
    w.hero.mp = d.maxMp;
    w.battle.phase = 'fight';
    w.battle.enemies = [
      { id: 1, kind: 'S', name: 'A', hp: 500, maxHp: 500, atk: 0, def: 0, flee: 0, interval: 99, timer: 0, exp: 1, zeny: 1, attackType: 'melee', attackRange: 18, moveSpeed: 30, distance: 18 },
      { id: 2, kind: 'S', name: 'B', hp: 500, maxHp: 500, atk: 0, def: 0, flee: 0, interval: 99, timer: 0, exp: 1, zeny: 1, attackType: 'melee', attackRange: 18, moveSpeed: 30, distance: 45 },
      { id: 3, kind: 'S', name: 'C', hp: 500, maxHp: 500, atk: 0, def: 0, flee: 0, interval: 99, timer: 0, exp: 1, zeny: 1, attackType: 'melee', attackRange: 18, moveSpeed: 30, distance: 80 },
    ];
    expect(castSkill(w, 'thunder_storm', rng)).toBe(true);
    expect(w.battle.enemies.every((e) => e.hp < 500)).toBe(true);

    // Blue Potion triggers when MP < 30%
    w.settings.autoSkill = { heal: false, blessing: false, slash: false, cleave: false, arrow: false, arrow_shower: false, fire_bolt: false, thunder_storm: false, berserk_aura: false };
    w.settings.autoBluePotion = true;
    w.settings.bluePotionThresholdPct = 0.3;
    w.hero.bluePotions = 2;
    w.hero.mp = 5;
    w.battle.bluePotionCd = 0;
    step(w, 0.01, rng);
    expect(w.hero.bluePotions).toBe(1);
    expect(w.hero.mp).toBeGreaterThan(40);
  });

  it('closes distance for melee hero vs ranged monster and lets ranged hero strike early', () => {
    const w = createWorld();
    const rng = seededRng(55);
    w.settings.autoSkill = { heal: false, blessing: false, slash: false, cleave: false, arrow: false, arrow_shower: false, fire_bolt: false, thunder_storm: false, berserk_aura: false };
    w.battle.phase = 'fight';
    w.battle.enemies = [
      { id: 10, kind: 'B', name: 'Bat', hp: 5000, maxHp: 5000, atk: 10, def: 0, flee: 0, interval: 0.5, timer: 0, exp: 1, zeny: 1, attackType: 'ranged', attackRange: 70, moveSpeed: 34, distance: 70 },
    ];

    // Melee hero is out of range (70 > 22) -> heroMoving = true, distance closes
    w.battle.heroTimer = 10;
    step(w, 0.5, rng);
    expect(w.battle.heroMoving).toBe(true);
    expect(w.battle.enemies[0].distance).toBeLessThan(70);
    expect(w.battle.enemies[0].hp).toBe(5000);

    // Equip bow -> ranged hero can shoot immediately at distance <= 85
    w.hero.equipped.weapon = createEquipInstance('wpn_short_bow');
    w.battle.heroTimer = 10;
    step(w, 0.05, rng);
    expect(w.battle.heroMoving).toBe(false);
    expect(w.battle.enemies[0].hp).toBeLessThan(5000);
  });

  it('supports melee AoE (Cleave) in close range and ranged AoE (Arrow Shower) across field', () => {
    const w = createWorld();
    const rng = seededRng(99);
    w.hero.level = 10;
    w.hero.skillLevels = { ...w.hero.skillLevels, cleave: 1, arrow_shower: 1 };
    syncUnlockedSkills(w.hero);
    w.hero.stats.str = 25;
    w.hero.stats.dex = 25;
    const d = derive(w.hero);
    w.hero.mp = d.maxMp;
    w.battle.phase = 'fight';
    w.battle.enemies = [
      { id: 1, kind: 'S', name: 'Near1', hp: 500, maxHp: 500, atk: 0, def: 0, flee: 0, interval: 99, timer: 0, exp: 1, zeny: 1, attackType: 'melee', attackRange: 18, moveSpeed: 30, distance: 18 },
      { id: 2, kind: 'S', name: 'Near2', hp: 500, maxHp: 500, atk: 0, def: 0, flee: 0, interval: 99, timer: 0, exp: 1, zeny: 1, attackType: 'melee', attackRange: 18, moveSpeed: 30, distance: 26 },
      { id: 3, kind: 'B', name: 'Far', hp: 500, maxHp: 500, atk: 0, def: 0, flee: 0, interval: 99, timer: 0, exp: 1, zeny: 1, attackType: 'ranged', attackRange: 70, moveSpeed: 34, distance: 78 },
    ];

    expect(castSkill(w, 'cleave', rng)).toBe(true);
    expect(w.battle.enemies[0].hp).toBeLessThan(500);
    expect(w.battle.enemies[1].hp).toBeLessThan(500);
    expect(w.battle.enemies[2].hp).toBe(500); // Far enemy untouched by melee cleave

    expect(castSkill(w, 'arrow_shower', rng)).toBe(true);
    expect(w.battle.enemies[2].hp).toBeLessThan(500); // Far enemy hit by arrow shower
  });

  it('quick-sells un-upgraded items by rarity while protecting upgraded gear', () => {
    const w = createWorld();
    const upgradedCommon = createEquipInstance('wpn_wood_sword');
    upgradedCommon.enhanceLevel = 3;
    w.hero.inventory = [
      createEquipInstance('wpn_wood_sword'), // common 15z
      createEquipInstance('wpn_iron_blade'), // uncommon 60z
      createEquipInstance('acc_lucky_ring'), // rare 120z
      upgradedCommon, // common +E3 (protected)
    ];
    const r1 = sellItemsByRarity(w, 'common');
    expect(r1).toEqual({ count: 1, zeny: 15 });
    expect(w.hero.inventory.length).toBe(3);

    const r2 = sellItemsByRarity(w, ['uncommon']);
    expect(r2).toEqual({ count: 1, zeny: 60 });
    expect(w.hero.inventory.length).toBe(2); // rare + upgradedCommon remain

    // Unified bag slots include owned material stacks and free up when sold
    w.hero.materials.ore_ori_t1 = 3;
    expect(getUsedBagSlots(w.hero)).toBe(3); // 2 equip + 1 material stack
    const earned = sellMaterial(w, 'ore_ori_t1');
    expect(earned).toBeGreaterThan(0);
    expect(getUsedBagSlots(w.hero)).toBe(2);
  });

  it('supports 4-branch skill upgrade/prereq/reset and 4-slot priority reordering', () => {
    const w = createWorld();
    const atkBefore = derive(w.hero).atk;
    expect(upgradeSkill(w, 'sword_mastery')).toBe(false); // 0 SP
    w.hero.skillPoints = 2;
    expect(upgradeSkill(w, 'cleave')).toBe(false); // prereq slash Lv.3 not met
    expect(upgradeSkill(w, 'sword_mastery')).toBe(true); // +4 ATK
    expect(w.hero.skillPoints).toBe(1);
    expect(derive(w.hero).atk).toBe(atkBefore + 4);

    // Reset refunds SP for Zeny
    w.hero.zeny = 1000;
    expect(resetSkills(w)).toBe(true);
    expect(w.hero.skillPoints).toBe(2);
    expect(derive(w.hero).atk).toBe(atkBefore);

    // Reorder 4-slot priority
    const initialOrder = [...w.hero.equippedSkills];
    expect(reorderSkillSlot(w, 0, -1)).toBe(false);
    expect(reorderSkillSlot(w, 0, 1)).toBe(true);
    expect(w.hero.equippedSkills[0]).toBe(initialOrder[1]);
    expect(w.hero.equippedSkills[1]).toBe(initialOrder[0]);

    // Auto-casts any unlocked skill with autoSkill=true even if not in 4 quick slots
    w.hero.skillLevels = { ...w.hero.skillLevels, fire_bolt: 1 };
    w.hero.mp = 100;
    w.battle.phase = 'fight';
    w.battle.enemies = [
      { id: 88, kind: 'S', name: 'Target', hp: 5000, maxHp: 5000, atk: 0, def: 0, flee: 0, interval: 99, timer: 0, exp: 1, zeny: 1, attackType: 'melee', attackRange: 18, moveSpeed: 30, distance: 40 },
    ];
    expect(moveSkillPriority(w, 'fire_bolt', -1)).toBe(true);
    step(w, 0.01, () => 0.5);
    expect(w.battle.events.some((e) => e.t === 'skill' && e.id === 'fire_bolt')).toBe(true);
  });

  it('salvages equipment into monster materials by rarity, never drops Ori/Eru, and protects upgraded gear', () => {
    expect(rollSalvageRewards('common', () => 0.5)).toEqual({ mat_enhance_t1: 1 });
    expect(rollSalvageRewards('uncommon', () => 0.1)).toEqual({ mat_enhance_t1: 2, mat_enhance_t2: 1 });
    expect(rollSalvageRewards('uncommon', () => 0.5)).toEqual({ mat_enhance_t1: 2 });
    expect(rollSalvageRewards('rare', () => 0.1)).toEqual({ mat_enhance_t2: 2 });

    const w = createWorld();
    const enhItem = createEquipInstance('wpn_wood_sword');
    enhItem.enhanceLevel = 1;
    const refItem = createEquipInstance('wpn_wood_sword');
    refItem.refineLevel = 1;

    w.hero.inventory = [
      createEquipInstance('wpn_wood_sword'), // common
      createEquipInstance('wpn_iron_blade'), // uncommon
      createEquipInstance('acc_lucky_ring'), // rare
      enhItem,
      refItem,
    ];

    // Upgraded items cannot be salvaged individually
    expect(salvageItem(w, 3, () => 0.5)).toEqual({ ok: false, materials: {} });
    expect(salvageItem(w, 4, () => 0.5)).toEqual({ ok: false, materials: {} });
    expect(w.hero.inventory.length).toBe(5);

    // Salvage common item
    const single = salvageItem(w, 0, () => 0.5);
    expect(single).toEqual({ ok: true, materials: { mat_enhance_t1: 1 } });
    expect(w.hero.materials.mat_enhance_t1).toBe(1);
    expect(w.hero.inventory.length).toBe(4);

    // Bulk salvage uncommon + rare (rng 0.1 triggers 20% bonus T2 on uncommon)
    const bulk = salvageItemsByRarity(w, ['uncommon', 'rare'], () => 0.1);
    expect(bulk).toEqual({
      count: 2,
      materials: { mat_enhance_t1: 2, mat_enhance_t2: 3 },
    });
    expect(w.hero.materials.mat_enhance_t1).toBe(3);
    expect(w.hero.materials.mat_enhance_t2).toBe(3);
    // Upgraded items remain untouched
    expect(w.hero.inventory.length).toBe(2);
    // Never drops Ori or Eru
    expect(w.hero.materials.ore_ori_t1).toBe(0);
    expect(w.hero.materials.ore_eru_t1).toBe(0);
  });

  it('crafts T1/T2 items with 3 affixes, inherits refine-1, and transfers affixes at 50%', () => {
    const w = createWorld();
    w.hero.zeny = 100000;
    w.hero.materials.mat_wood_t1 = 20;
    w.hero.materials.mat_iron_t1 = 20;
    w.hero.materials.mat_wood_t2 = 20;
    w.hero.materials.mat_iron_t2 = 20;
    w.hero.materials.mat_transfer_boss = 5;

    // Craft 2x T1 Heavy Sword (each gets 3 affixes)
    const c1 = craftItem(w, 'craft_weapon_heavy_t1', () => 0.1);
    const c2 = craftItem(w, 'craft_weapon_heavy_t1', () => 0.8);
    expect(c1.ok).toBe(true);
    expect(c2.ok).toBe(true);
    expect(c1.item?.affixes?.length).toBe(3);
    w.hero.inventory[0].refineLevel = 4;

    // Craft T2 Heavy Sword (consumes 2x T1, inherits max(0, 4-1) = +3 refine)
    const t2 = craftItem(w, 'craft_weapon_heavy_t2', () => 0.5);
    expect(t2.ok).toBe(true);
    expect(t2.item?.refineLevel).toBe(3);
    expect(w.hero.inventory.length).toBe(1);

    // Affix Transfer: create another T2 item as donor and transfer affixes
    w.hero.materials.mat_wood_t2 = 20;
    w.hero.materials.mat_sinew_t2 = 20;
    const t2Donor = createEquipInstance('craft_weapon_light_t2', 0, 0, 'donor1');
    t2Donor.affixes = [{ id: 'atk', value: 14 }, { id: 'crit', value: 5 }, { id: 'aspd', value: 4 }];
    w.hero.inventory.push(t2Donor);

    const tr = transferAffix(w, 0, 1, () => 0.1); // 0.1 * 100 < 50 -> success
    expect(tr.ok).toBe(true);
    expect(tr.success).toBe(true);
    expect(w.hero.inventory.length).toBe(1); // Donor consumed
    expect(w.hero.inventory[0].affixes).toEqual(t2Donor.affixes);
    expect(w.hero.inventory[0].refineLevel).toBe(3); // Refine preserved
  });
});
