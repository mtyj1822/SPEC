import { EQUIPMENT, type EquippedGear } from '../data/equipment';
import {
  LAYER_ASSETS,
  LAYER_TEMPLATE,
  resolveEquippedLayers,
} from '../data/characterLayers';

interface CropSpec {
  frame: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * กรอบครอบ (crop box) จากเฟรมที่เห็นตัวอุปกรณ์ชัดที่สุดบนแม่แบบ 64×64 (512×256)
 * ทำให้ไอเทมแสดงเต็มกรอบและคมชัดแบบพิกเซล โดยไม่ต้องวาดไฟล์ไอคอนแยก
 */
const CROP_BY_KIND: Record<
  'bow' | 'sword' | 'staff' | 'armor' | 'pants' | 'hat' | 'offhand' | 'wing',
  CropSpec
> = {
  bow: { frame: 26, x: 25, y: 6, w: 30, h: 55 },
  sword: { frame: 19, x: 22, y: 40, w: 40, h: 24 },
  staff: { frame: 3, x: 23, y: 41, w: 14, h: 10 },
  armor: { frame: 6, x: 20, y: 29, w: 24, h: 24 },
  pants: { frame: 6, x: 20, y: 42, w: 24, h: 16 },
  hat: { frame: 6, x: 19, y: 12, w: 26, h: 29 },
  offhand: { frame: 6, x: 10, y: 27, w: 20, h: 30 },
  wing: { frame: 6, x: 4, y: 15, w: 56, h: 46 },
};

function makeSingleItemGear(itemId: string): EquippedGear {
  const def = EQUIPMENT[itemId];
  const empty: EquippedGear = {
    weapon: null,
    armor: null,
    offhand: null,
    accessory: null,
    wing: null,
    hat: null,
    pants: null,
  };
  if (!def) return empty;
  empty[def.slot] = { uid: itemId, itemId, enhanceLevel: 0, refineLevel: 0 };
  return empty;
}

interface ItemIconProps {
  itemId: string;
  size?: number;
  className?: string;
}

/**
 * แสดงไอคอนอุปกรณ์จากไฟล์เลเยอร์จริงใน public/assets/layers/
 * หากเป็นเครื่องประดับ (accessory) หรือคทาชุดเริ่มต้น (ไฟล์เล็กเกินไป) จะ fallback เป็น emoji
 */
export function ItemIcon({ itemId, size = 24, className = '' }: ItemIconProps) {
  const def = EQUIPMENT[itemId];
  if (!def) return null;

  // accessory ไม่มีเลเยอร์บนตัวละคร -> ใช้ emoji
  if (def.slot === 'accessory') {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center leading-none ${className}`}
        style={{ width: size, height: size, fontSize: Math.round(size * 0.78) }}
      >
        {def.icon}
      </span>
    );
  }

  const resolved = resolveEquippedLayers(makeSingleItemGear(itemId));
  let layerKey: string | null = null;
  let kind: keyof typeof CROP_BY_KIND = 'armor';

  if (def.slot === 'weapon') {
    layerKey = resolved.weapon;
    kind =
      def.attackType === 'ranged'
        ? 'bow'
        : def.attackType === 'magic'
          ? 'staff'
          : 'sword';
  } else if (def.slot === 'wing') {
    layerKey = resolved.wings_bg;
    kind = 'wing';
  } else {
    layerKey = resolved[def.slot];
    kind = def.slot;
  }

  const filename = layerKey ? LAYER_ASSETS[layerKey] : undefined;

  // คทาชุดเริ่มต้น (lyr_weapon_staff) มีขนาดเล็กมาก (10x6px) -> ใช้ emoji แทนจนกว่าจะลงไฟล์ tiered ใหม่
  if (!filename || layerKey === 'lyr_weapon_staff') {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center leading-none ${className}`}
        style={{ width: size, height: size, fontSize: Math.round(size * 0.78) }}
      >
        {def.icon}
      </span>
    );
  }

  const crop = CROP_BY_KIND[kind];
  const col = crop.frame % 8;
  const row = Math.floor(crop.frame / 8);

  // สเกลให้กรอบ crop พอดีในกล่อง size x size โดยคงอัตราส่วนเดิม (contain)
  const scale = size / Math.max(crop.w, crop.h);
  const bgW = LAYER_TEMPLATE.cellWidth * 8 * scale;
  const bgH = LAYER_TEMPLATE.cellHeight * 4 * scale;

  const drawW = crop.w * scale;
  const drawH = crop.h * scale;
  const offsetX = (size - drawW) / 2;
  const offsetY = (size - drawH) / 2;

  const srcX = col * LAYER_TEMPLATE.cellWidth + crop.x;
  const srcY = row * LAYER_TEMPLATE.cellHeight + crop.y;
  const posX = offsetX - srcX * scale;
  const posY = offsetY - srcY * scale;

  return (
    <span
      className={`inline-block shrink-0 overflow-hidden align-middle ${className}`}
      style={{
        width: size,
        height: size,
        backgroundImage: `url(${LAYER_TEMPLATE.basePath}/${filename})`,
        backgroundSize: `${bgW}px ${bgH}px`,
        backgroundPosition: `${posX}px ${posY}px`,
        backgroundRepeat: 'no-repeat',
        imageRendering: 'pixelated',
      }}
      role="img"
      aria-label={def.name}
    />
  );
}
