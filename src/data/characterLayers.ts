import type { EquippedGear } from './equipment';
import { EQUIPMENT } from './equipment';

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

/** รายชื่อไฟล์ PNG ทั้งหมดที่ต้อง Preload */
export const LAYER_ASSETS: Record<string, string> = {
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
  lyr_weapon_bow: 'weapon_bow.png',
  lyr_weapon_bow_fire: 'weapon_bow_fire.png',
  lyr_weapon_bow_lightning: 'weapon_bow_lightning.png',
  lyr_weapon_staff: 'weapon_staff.png',
};

/** แปลงอุปกรณ์ที่สวมใส่ -> ชุด texture key ของแต่ละเลเยอร์ (null = ซ่อนเลเยอร์นั้น) */
export function resolveEquippedLayers(eq: EquippedGear): Record<LayerSlotId, string | null> {
  const armorDef = eq.armor ? EQUIPMENT[eq.armor.itemId] : undefined;
  const pantsDef = eq.pants ? EQUIPMENT[eq.pants.itemId] : undefined;
  const weaponDef = eq.weapon ? EQUIPMENT[eq.weapon.itemId] : undefined;

  const isHeavyArmor = armorDef?.path === 'Heavy' || (armorDef?.tier ?? 0) >= 4;
  const isHeavyPants = pantsDef?.path === 'Heavy' || (pantsDef?.tier ?? 0) >= 4;
  const atkType = weaponDef?.attackType ?? 'melee';
  const weaponTier = weaponDef?.tier ?? 1;

  return {
    wings_bg: eq.wing ? 'lyr_wings_bg' : null,
    body: 'lyr_body',
    pants: eq.pants ? (isHeavyPants ? 'lyr_pants_plate' : 'lyr_pants_cloth') : null,
    boots: 'lyr_boots',
    armor: eq.armor ? (isHeavyArmor ? 'lyr_armor_plate' : 'lyr_armor_leather') : null,
    // ซ่อนผมเมื่อใส่หมวกปิดศีรษะ เพื่อไม่ให้ผมทะลุหมวก
    hair: eq.hat ? null : 'lyr_hair',
    hat: eq.hat ? 'lyr_hat_helm' : null,
    wings_fg: eq.wing ? 'lyr_wings_fg' : null,
    offhand: eq.offhand ? 'lyr_shield_round' : null,
    weapon: eq.weapon
      ? atkType === 'ranged'
        ? weaponTier === 2
          ? 'lyr_weapon_bow_fire'
          : weaponTier === 3
            ? 'lyr_weapon_bow_lightning'
            : 'lyr_weapon_bow'
        : atkType === 'magic'
          ? 'lyr_weapon_staff'
          : 'lyr_weapon_sword'
      : null,
  };
}
