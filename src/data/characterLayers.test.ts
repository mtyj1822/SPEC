import { describe, expect, it } from 'vitest';
import type { EquippedGear } from './equipment';
import {
  LAYER_ASSETS,
  buildLayerFilename,
  pickTieredLayerKey,
  resolveEquippedLayers,
} from './characterLayers';

function makeEmptyGear(): EquippedGear {
  return {
    weapon: null,
    armor: null,
    offhand: null,
    accessory: null,
    wing: null,
    hat: null,
    pants: null,
  };
}

function inst(itemId: string) {
  return { uid: itemId, itemId, enhanceLevel: 0, refineLevel: 0 };
}

describe('characterLayers', () => {
  it('builds standardized filenames for every visual slot/path/tier', () => {
    expect(buildLayerFilename('weapon', 'Heavy', 2)).toBe('weapon_sword_t2.png');
    expect(buildLayerFilename('weapon', 'Light', 4)).toBe('weapon_bow_t4.png');
    expect(buildLayerFilename('weapon', 'Robe', 10)).toBe('weapon_staff_t10.png');
    expect(buildLayerFilename('armor', 'Heavy', 3)).toBe('armor_heavy_t3.png');
    expect(buildLayerFilename('pants', 'Light', 1)).toBe('pants_light_t1.png');
    expect(buildLayerFilename('hat', 'Robe', 5)).toBe('hat_robe_t5.png');
    expect(buildLayerFilename('offhand', 'Light', 2)).toBe('offhand_light_t2.png');
    expect(buildLayerFilename('wing', 'Robe', 3, 'bg')).toBe('wing_robe_t3_bg.png');
    expect(buildLayerFilename('wing', 'Robe', 3, 'fg')).toBe('wing_robe_t3_fg.png');
  });

  it('resolves exact bow tiers and falls back to highest lower tier for T4+', () => {
    expect(resolveEquippedLayers({ ...makeEmptyGear(), weapon: inst('craft_weapon_light_t1') }).weapon).toBe(
      'lyr_weapon_bow_t1',
    );
    expect(resolveEquippedLayers({ ...makeEmptyGear(), weapon: inst('craft_weapon_light_t2') }).weapon).toBe(
      'lyr_weapon_bow_t2',
    );
    expect(resolveEquippedLayers({ ...makeEmptyGear(), weapon: inst('craft_weapon_light_t3') }).weapon).toBe(
      'lyr_weapon_bow_t3',
    );
    // Falls back to exact key when registered, otherwise highest lower tier
    expect(resolveEquippedLayers({ ...makeEmptyGear(), weapon: inst('craft_weapon_light_t5') }).weapon).toBe(
      pickTieredLayerKey('lyr_weapon_bow', 5, 'lyr_weapon_bow_t1'),
    );
  });

  it('always resolves valid keys in LAYER_ASSETS for every equipped slot', () => {
    const resolved = resolveEquippedLayers({
      weapon: inst('craft_weapon_heavy_t7'),
      armor: inst('craft_armor_heavy_t6'),
      pants: inst('craft_pants_light_t2'),
      hat: inst('craft_hat_robe_t9'),
      offhand: inst('craft_offhand_light_t4'),
      wing: inst('craft_wing_robe_t8'),
      accessory: inst('craft_accessory_light_t5'),
    });

    for (const key of Object.values(resolved)) {
      if (key !== null) {
        expect(key in LAYER_ASSETS).toBe(true);
      }
    }
    expect(resolved.hair).toBeNull();
    expect(resolved.armor).toBe('lyr_armor_plate');
    expect(resolved.pants).toBe('lyr_pants_cloth');
    expect(resolved.hat).toBe('lyr_hat_helm');
    expect(resolved.offhand).toBe(pickTieredLayerKey('lyr_offhand_light', 4, 'lyr_shield_round'));
    expect(resolved.wings_bg).toBe('lyr_wings_bg');
    expect(resolved.wings_fg).toBe('lyr_wings_fg');
  });

  it('pickTieredLayerKey returns fallback when no tiered asset exists', () => {
    expect(pickTieredLayerKey('lyr_armor_robe', 5, 'lyr_armor_leather')).toBe('lyr_armor_leather');
  });
});
