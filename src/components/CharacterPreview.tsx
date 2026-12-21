import { useEffect, useState } from 'react';
import type { EquippedGear } from '../data/equipment';
import {
  LAYER_ASSETS,
  LAYER_ORDER,
  LAYER_TEMPLATE,
  resolveEquippedLayers,
} from '../data/characterLayers';

interface CharacterPreviewProps {
  equipped: EquippedGear;
  /** ขนาดกรอบแสดงผลเป็น px (เช่น 96 หรือ 128) */
  size?: number;
  /** เปิดแอนิเมชันหายใจเบาๆ สลับเฟรม 6 <-> 7 */
  animate?: boolean;
  className?: string;
}

/**
 * แสดงตัวละครหันหน้าตรง (Front-Facing) แบบซ้อนเลเยอร์ตามแม่แบบกลาง
 * ใช้เฟรม 6 และ 7 จาก public/assets/layers/*.png โดยไม่ต้องวาดแยก
 */
export function CharacterPreview({
  equipped,
  size = 96,
  animate = true,
  className = '',
}: CharacterPreviewProps) {
  const [frameIdx, setFrameIdx] = useState(0);

  useEffect(() => {
    if (!animate) {
      setFrameIdx(0);
      return;
    }
    const id = window.setInterval(() => {
      setFrameIdx((prev) => (prev === 0 ? 1 : 0));
    }, 550);
    return () => window.clearInterval(id);
  }, [animate]);

  const resolved = resolveEquippedLayers(equipped);
  const frame = LAYER_TEMPLATE.animations.frontIdle.frames[frameIdx] ?? 6;
  const col = frame % 8;
  const row = Math.floor(frame / 8);

  const scale = size / LAYER_TEMPLATE.cellWidth;
  const bgW = LAYER_TEMPLATE.cellWidth * 8 * scale;
  const bgH = LAYER_TEMPLATE.cellHeight * 4 * scale;
  const posX = -col * LAYER_TEMPLATE.cellWidth * scale;
  const posY = -row * LAYER_TEMPLATE.cellHeight * scale;

  return (
    <div
      className={`ro-inset relative shrink-0 overflow-hidden ${className}`}
      style={{ width: size, height: size }}
      aria-label="ตัวละครหันหน้าตรง"
    >
      {/* เงาพื้นใต้เท้า */}
      <div
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-full bg-black/45"
        style={{
          bottom: Math.round(size * 0.06),
          width: Math.round(size * 0.44),
          height: Math.round(size * 0.09),
        }}
      />
      {LAYER_ORDER.map((slotId) => {
        const texKey = resolved[slotId];
        if (!texKey) return null;
        const filename = LAYER_ASSETS[texKey];
        if (!filename) return null;
        return (
          <div
            key={slotId}
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage: `url(${LAYER_TEMPLATE.basePath}/${filename})`,
              backgroundSize: `${bgW}px ${bgH}px`,
              backgroundPosition: `${posX}px ${posY}px`,
              backgroundRepeat: 'no-repeat',
              imageRendering: 'pixelated',
            }}
          />
        );
      })}
    </div>
  );
}
