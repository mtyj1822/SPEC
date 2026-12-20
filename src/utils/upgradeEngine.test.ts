import { describe, it, expect } from 'vitest';
import { AFFIX_IDS, rollRandomAffixes } from '../data/affixes';
import { CRAFT_RECIPE_LIST, CRAFT_RECIPES, createEquipInstance, getInstanceBonuses } from '../data/equipment';
import { createMaterials } from '../data/materials';
import { TIER_MONSTERS } from '../data/monsters';
import { computeFinalEquipBase } from '../data/stats';
import { getAffixTransferRule, getEnhanceRule, getRefineRule } from '../data/upgrade';
import { attemptEnhance, attemptRefine, getEnhancePreview, getRefinePreview } from './upgradeEngine';

describe('upgradeEngine', () => {
  it('enforces hero level cap for Enhance and never drops level on failure', () => {
    const inst = createEquipInstance('wpn_iron_blade', 5, 0, 'eq1');
    const mats = { ...createMaterials(), mat_enhance: 20 };

    // Hero Lv.5 cannot enhance to +6
    const blocked = getEnhancePreview(inst, 5, mats, 10000);
    expect(blocked.canUpgrade).toBe(false);
    expect(blocked.reason).toContain('Lv.6');

    // Hero Lv.10 can enhance to +6, failure keeps level 5 and consumes material + zold
    const rule = getEnhanceRule(6);
    const preview = getEnhancePreview(inst, 10, mats, 10000);
    expect(preview.canUpgrade).toBe(true);
    expect(preview.dropPct).toBe(0);

    const failRes = attemptEnhance(inst, 10, mats, 10000, () => 0.99);
    expect(failRes.executed).toBe(true);
    expect(failRes.success).toBe(false);
    expect(failRes.newInstance.enhanceLevel).toBe(5);
    expect(failRes.newMaterials.mat_enhance).toBe(20 - rule.materialCount);
    expect(failRes.newZeny).toBe(10000 - rule.zenyCost);

    const okRes = attemptEnhance(inst, 10, mats, 10000, () => 0.01);
    expect(okRes.success).toBe(true);
    expect(okRes.newInstance.enhanceLevel).toBe(6);
  });

  it('uses Ori for weapon/accessory and Eru for armor/offhand, respects Save Points and Protection', () => {
    const wpn = createEquipInstance('wpn_iron_blade', 0, 4, 'w1');
    const arm = createEquipInstance('arm_leather_mail', 0, 3, 'a1');
    const mats = { ...createMaterials(), ore_ori_t1: 10, ore_eru_t1: 10, mat_protection: 2 };

    // Weapon +4 -> +5 uses Ori T1 and can drop back to +3 (wait: +4->+5 drops -1 to +4? No, Save Point is +3, so +4->+5 drops -1 to +3? Wait: dropToLevel = max(savePointFloor=3, currentLevel-1=3) = 3!)
    const pWpn = getRefinePreview(wpn, false, mats, 50000);
    expect(pWpn.oreId).toBe('ore_ori_t1');
    expect(pWpn.savePointFloor).toBe(3);
    expect(pWpn.isSafeFromDrop).toBe(false);
    expect(pWpn.dropToLevel).toBe(3);
    expect(pWpn.dropPct).toBeGreaterThan(0);

    // Fail with drop rng (first roll >= 0.74 fails, second roll < 0.50 drops)
    const seq = [0.99, 0.1];
    let idx = 0;
    const dropRes = attemptRefine(wpn, false, mats, 50000, () => seq[idx++] ?? 0.1);
    expect(dropRes.outcome).toBe('fail_drop');
    expect(dropRes.newInstance.refineLevel).toBe(3);

    // At Save Point +3 -> +4 on Armor uses Eru T1 and is safe from drop even without Protection
    const pArm = getRefinePreview(arm, false, mats, 50000);
    expect(pArm.oreId).toBe('ore_eru_t1');
    expect(pArm.isSafeFromDrop).toBe(true);
    expect(pArm.dropPct).toBe(0);

    // With Protection enabled, dropPct is 0 and Protection scroll is consumed
    const pProt = getRefinePreview(wpn, true, mats, 50000);
    expect(pProt.isSafeFromDrop).toBe(true);
    expect(pProt.dropPct).toBe(0);
    const protFail = attemptRefine(wpn, true, mats, 50000, () => 0.99);
    expect(protFail.outcome).toBe('fail_keep');
    expect(protFail.newInstance.refineLevel).toBe(4);
    expect(protFail.newMaterials.mat_protection).toBe(1);
  });

  it('calculates Enhance (+5%/lv), Refine (+8%/lv), and Save Point special bonuses correctly', () => {
    const wpn = createEquipInstance('wpn_iron_blade', 10, 6, 'w2'); // +50% enh +48% ref = 1.98x, SP tiers = 2 (+0.06 critDmg)
    const bWpn = getInstanceBonuses(wpn);
    expect(bWpn.atk).toBeCloseTo(18 * 1.98, 2);
    expect(bWpn.critDmg).toBeCloseTo(0.06, 4);

    const arm = createEquipInstance('arm_cotton_shirt', 0, 3, 'a2'); // +24% ref = 1.24x, SP tiers = 1 (+3% maxHpPct)
    const bArm = getInstanceBonuses(arm);
    expect(bArm.def).toBeCloseTo(3 * 1.24, 2);
    expect(bArm.maxHpPct).toBeCloseTo(0.03, 4);

    // Refine +40 rule matches table
    const r40 = getRefineRule(40);
    expect(r40.oreCount).toBe(8);
    expect(r40.zenyCost).toBe(50400);
    expect(r40.successPct).toBe(5);
  });

  it('matches Excel v4 specs: 80 monsters, 210 recipes, 11 affixes, Enhance +100, Transfer 50%, Final Base formula', () => {
    expect(TIER_MONSTERS.length).toBe(80);
    expect(CRAFT_RECIPE_LIST.length).toBe(210);
    expect(CRAFT_RECIPES.craft_weapon_heavy_t10.requiredPrevCount).toBe(10);
    expect(CRAFT_RECIPES.craft_weapon_heavy_t10.baseMult).toBe(15.2);
    expect(AFFIX_IDS.length).toBe(11);

    const affixes = rollRandomAffixes(10, () => 0.5, 3);
    expect(affixes.length).toBe(3);
    expect(new Set(affixes.map((a) => a.id)).size).toBe(3);

    const e100 = getEnhanceRule(100);
    expect(e100.materialCount).toBe(251);
    expect(e100.zenyCost).toBe(100000);
    expect(e100.successPct).toBe(15);

    const t5 = getAffixTransferRule(5);
    expect(t5.materialCount).toBe(5);
    expect(t5.zoldCost).toBe(125000);
    expect(t5.successPct).toBe(50);

    expect(computeFinalEquipBase(100, 10, 5)).toBe(190);
  });

  it('uses Ori for wing and Eru for hat/pants in Refine', () => {
    const mats = { ...createMaterials(), ore_ori_t1: 5, ore_eru_t1: 5 };
    const wing = createEquipInstance('wing_feather_cape', 0, 0, 'wg1');
    const hat = createEquipInstance('hat_novice_cap', 0, 0, 'ht1');
    const pants = createEquipInstance('pants_cloth_trousers', 0, 0, 'pt1');

    expect(getRefinePreview(wing, false, mats, 10000).oreId).toBe('ore_ori_t1');
    expect(getRefinePreview(hat, false, mats, 10000).oreId).toBe('ore_eru_t1');
    expect(getRefinePreview(pants, false, mats, 10000).oreId).toBe('ore_eru_t1');
  });

  it('does not require or consume protection scroll on safe refine levels, and consumes only on risky levels', () => {
    const mats = { ...createMaterials(), ore_ori_t1: 10, mat_protection: 2 };
    // +3 -> +4 is a Save Point (safe, hasDropRisk = false)
    const safeItem = createEquipInstance('wing_feather_cape', 0, 3, 'safe1');
    const safePreview = getRefinePreview(safeItem, true, mats, 10000);
    expect(safePreview.hasDropRisk).toBe(false);
    expect(safePreview.useProtection).toBe(false);
    expect(safePreview.canUpgrade).toBe(true);

    const safeRes = attemptRefine(safeItem, true, mats, 10000, () => 0.99);
    expect(safeRes.executed).toBe(true);
    expect(safeRes.newMaterials.mat_protection).toBe(2);

    // +4 -> +5 has drop risk (hasDropRisk = true)
    const riskyItem = createEquipInstance('wing_feather_cape', 0, 4, 'risk1');
    const riskyPreview = getRefinePreview(riskyItem, true, mats, 10000);
    expect(riskyPreview.hasDropRisk).toBe(true);
    expect(riskyPreview.useProtection).toBe(true);
    expect(riskyPreview.dropPct).toBe(0);

    const riskyRes = attemptRefine(riskyItem, true, mats, 10000, () => 0.99);
    expect(riskyRes.executed).toBe(true);
    expect(riskyRes.outcome).toBe('fail_keep');
    expect(riskyRes.newMaterials.mat_protection).toBe(1);
  });
});
