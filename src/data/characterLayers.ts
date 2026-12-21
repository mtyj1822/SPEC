import type { EquipPath, EquipSlot, EquippedGear } from './equipment';
import { EQUIPMENT } from './equipment';
import layerManifest from './layerManifest.json';

/**
 * แม่แบบเลเยอร์ตัวละคร (Character Layer Template v1)
 * รายละเอียดเพิ่มเติมดูได้ที่ docs/CHARACTER_LAYER_SPEC.md
 * หากต้องการเปลี่ยนชุดภาพทั้งเกม (เช่น ซื้อ Asset หรือจ้างนักวาด)
 * เพียงวางไฟล์ PNG ขนาด 512x256 (กริด 64x64, 8x4 เฟรม) ทับใน public/assets/layers/
 */
export const LAYER_TEMPLATE = {
  cellWidth: 64,
  cellHeight: 64,
  basePath: '/assets/layers',
  scale: 1.8, // แสดงผลสูง ~115px (เท้าอยู่ที่ y ≈ 60*1.8)
  animations: {
    idle:      { frames: [0, 1], frameRate: 2, repeat: -1 },
    hurt:      { frames: [2, 3], frameRate: 6, repeat: 0 },
    dead:      { frames: [5],    frameRate: 1, repeat: 0 },
    frontIdle: { frames: [6, 7], frameRate: 2, repeat: -1 },
    walk:      { frames: [8, 9, 10, 11, 12, 13, 14, 15], frameRate: 10, repeat: -1 },
    slash:     { frames: [16, 17, 18, 19, 20, 21], frameRate: 14, repeat: 0 },
    shoot:     { frames: [24, 25, 26, 27], frameRate: 10, repeat: 0 },
    spellcast: { frames: [28, 29, 30, 31], frameRate: 10, repeat: 0 },
  },
} as const;

export type LayerSlotId =
  | 'wings_bg'
  | 'body'
  | 'pants'
  | 'boots'
  | 'armor'
  | 'hair'
  | 'hat'
  | 'wings_fg'
  | 'offhand'
  | 'weapon';

/** ลำดับการวาดจากหลังไปหน้า (Draw Order / Z-Order) */
export const LAYER_ORDER: readonly LayerSlotId[] = [
  'wings_bg',
  'body',
  'pants',
  'boots',
  'armor',
  'hair',
  'hat',
  'wings_fg',
  'offhand',
  'weapon',
];

/**
 * รายชื่อไฟล์ PNG ที่มีอยู่จริงใน public/assets/layers/ เท่านั้น (ป้องกัน 404 ตอน Preload)
 * เมื่อวางไฟล์ใหม่ตามมาตรฐานชื่อด้านล่าง (ดู buildLayerFilename) ให้เพิ่ม 1 บรรทัดที่นี่
 * ตัวอย่าง:
 *   lyr_weapon_sword_t2: 'weapon_sword_t2.png',
 *   lyr_armor_heavy_t3: 'armor_heavy_t3.png',
 *   lyr_wing_light_t2_bg: 'wing_light_t2_bg.png',
 *   lyr_wing_light_t2_fg: 'wing_light_t2_fg.png',
 */
export const LAYER_ASSETS: Record<string, string> = {
  // Base body & starter fallbacks
  lyr_body: 'body.png',
  lyr_hair: 'hair.png',
  lyr_boots: 'boots.png',
  lyr_pants_cloth: 'pants_cloth.png',
  lyr_pants_plate: 'pants_plate.png',
  lyr_armor_leather: 'armor_leather.png',
  lyr_armor_plate: 'armor_plate.png',
  lyr_hat_helm: 'hat_helm.png',
  lyr_wings_bg: 'wings_bg.png',
  lyr_wings_fg: 'wings_fg.png',
  lyr_shield_round: 'shield_round.png',
  lyr_weapon_sword: 'weapon_sword.png',
  lyr_weapon_staff: 'weapon_staff.png',

  // Tiered assets (auto-registered in src/data/layerManifest.json via Admin)
  ...(layerManifest as Record<string, string>),
};

export type VisualEquipSlot = Exclude<EquipSlot, 'accessory'>;
export type LayerPathKey = 'heavy' | 'light' | 'robe';

function toLayerPathKey(path?: EquipPath, isHeavyFallback = false): LayerPathKey {
  if (path === 'Heavy') return 'heavy';
  if (path === 'Light') return 'light';
  if (path === 'Robe') return 'robe';
  return isHeavyFallback ? 'heavy' : 'light';
}

/**
 * สร้างชื่อไฟล์ PNG มาตรฐานสำหรับอุปกรณ์ทุกช่อง/สาย/Tier
 * เช่น buildLayerFilename('weapon', 'Light', 4) => 'weapon_bow_t4.png'
 */
export function buildLayerFilename(
  slot: VisualEquipSlot,
  path: EquipPath,
  tier: number,
  wingPart: 'bg' | 'fg' = 'bg',
): string {
  const safeTier = Math.max(1, Math.floor(tier));
  const pathKey = toLayerPathKey(path);
  if (slot === 'weapon') {
    const kind = pathKey === 'light' ? 'bow' : pathKey === 'robe' ? 'staff' : 'sword';
    return `weapon_${kind}_t${safeTier}.png`;
  }
  if (slot === 'wing') {
    return `wing_${pathKey}_t${safeTier}_${wingPart}.png`;
  }
  return `${slot}_${pathKey}_t${safeTier}.png`;
}

/**
 * เลือก texture key จาก LAYER_ASSETS ตาม Tier แบบ Fallback อัตโนมัติ:
 * 1. ใช้ `${prefix}_t${tier}${suffix}` ถ้ามีไฟล์จริง
 * 2. ถ้าไม่มี ให้ถอยกลับไปใช้ Tier สูงสุดที่มีอยู่ซึ่ง <= tier
 * 3. ถ้าไม่มีไฟล์แบบระบุ Tier เลย ให้ใช้ `fallbackKey`
 */
export function pickTieredLayerKey(
  prefix: string,
  tier: number,
  fallbackKey: string,
  suffix = '',
): string {
  const safeTier = Math.max(1, Math.floor(tier));
  const exactKey = `${prefix}_t${safeTier}${suffix}`;
  if (exactKey in LAYER_ASSETS) return exactKey;

  for (let t = safeTier - 1; t >= 1; t -= 1) {
    const candidate = `${prefix}_t${t}${suffix}`;
    if (candidate in LAYER_ASSETS) return candidate;
  }
  return fallbackKey;
}

/** แปลงอุปกรณ์ที่สวมใส่ -> ชุด texture key ของแต่ละเลเยอร์ (null = ซ่อนเลเยอร์นั้น) */
export function resolveEquippedLayers(eq: EquippedGear): Record<LayerSlotId, string | null> {
  const armorDef = eq.armor ? EQUIPMENT[eq.armor.itemId] : undefined;
  const pantsDef = eq.pants ? EQUIPMENT[eq.pants.itemId] : undefined;
  const hatDef = eq.hat ? EQUIPMENT[eq.hat.itemId] : undefined;
  const offhandDef = eq.offhand ? EQUIPMENT[eq.offhand.itemId] : undefined;
  const wingDef = eq.wing ? EQUIPMENT[eq.wing.itemId] : undefined;
  const weaponDef = eq.weapon ? EQUIPMENT[eq.weapon.itemId] : undefined;

  const isHeavyArmor = armorDef?.path === 'Heavy' || (armorDef?.tier ?? 0) >= 4;
  const isHeavyPants = pantsDef?.path === 'Heavy' || (pantsDef?.tier ?? 0) >= 4;
  const atkType = weaponDef?.attackType ?? 'melee';
  const weaponTier = weaponDef?.tier ?? 1;

  const armorPath = toLayerPathKey(armorDef?.path, isHeavyArmor);
  const pantsPath = toLayerPathKey(pantsDef?.path, isHeavyPants);
  const hatPath = toLayerPathKey(hatDef?.path, false);
  const offhandPath = toLayerPathKey(offhandDef?.path, false);
  const wingPath = toLayerPathKey(wingDef?.path, false);

  const weaponKey = eq.weapon
    ? atkType === 'ranged'
      ? pickTieredLayerKey('lyr_weapon_bow', weaponTier, 'lyr_weapon_bow_t1')
      : atkType === 'magic'
        ? pickTieredLayerKey('lyr_weapon_staff', weaponTier, 'lyr_weapon_staff')
        : pickTieredLayerKey('lyr_weapon_sword', weaponTier, 'lyr_weapon_sword')
    : null;

  return {
    wings_bg: eq.wing
      ? pickTieredLayerKey(`lyr_wing_${wingPath}`, wingDef?.tier ?? 1, 'lyr_wings_bg', '_bg')
      : null,
    body: 'lyr_body',
    pants: eq.pants
      ? pickTieredLayerKey(
          `lyr_pants_${pantsPath}`,
          pantsDef?.tier ?? 1,
          isHeavyPants ? 'lyr_pants_plate' : 'lyr_pants_cloth',
        )
      : null,
    boots: 'lyr_boots',
    armor: eq.armor
      ? pickTieredLayerKey(
          `lyr_armor_${armorPath}`,
          armorDef?.tier ?? 1,
          isHeavyArmor ? 'lyr_armor_plate' : 'lyr_armor_leather',
        )
      : null,
    // ซ่อนผมเมื่อใส่หมวกปิดศีรษะ เพื่อไม่ให้ผมทะลุหมวก
    hair: eq.hat ? null : 'lyr_hair',
    hat: eq.hat
      ? pickTieredLayerKey(`lyr_hat_${hatPath}`, hatDef?.tier ?? 1, 'lyr_hat_helm')
      : null,
    wings_fg: eq.wing
      ? pickTieredLayerKey(`lyr_wing_${wingPath}`, wingDef?.tier ?? 1, 'lyr_wings_fg', '_fg')
      : null,
    offhand: eq.offhand
      ? pickTieredLayerKey(`lyr_offhand_${offhandPath}`, offhandDef?.tier ?? 1, 'lyr_shield_round')
      : null,
    weapon: weaponKey,
  };
}
