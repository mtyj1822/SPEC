import Phaser from 'phaser';
import { TIER_MONSTERS, type MonsterFamilyId, type TierNumber } from '../../data/monsters';

type Palette = Record<string, string>;

/** วาดสไปรต์จากตารางตัวอักษร (ไม่ใช้ไฟล์ภาพ) */
export function spriteTexture(scene: Phaser.Scene, key: string, rows: string[], pal: Palette): void {
  if (scene.textures.exists(key)) return;
  const w = Math.max(...rows.map((r) => r.length));
  const h = rows.length;
  const tex = scene.textures.createCanvas(key, w, h)!;
  const ctx = tex.getContext();
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const c = pal[row[x]];
      if (!c) continue;
      ctx.fillStyle = c;
      ctx.fillRect(x, y, 1, 1);
    }
  });
  tex.refresh();
}

export function canvasTexture(
  scene: Phaser.Scene, key: string, w: number, h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h)!;
  draw(tex.getContext());
  tex.refresh();
}

const HERO_SHEET_FRAMES: string[][] = [
  // 0: idle 1 (พร้อมสู้)
  [
    '.......kkkkkk...........',
    '......khhhhhhk..........',
    '.....khhHHHHhhk.........',
    '....khhhhhhhhhhk........',
    '....khhsssssshhk........',
    '....khsesssseshk........',
    '.....kssssssssk.........',
    '....rkksssssskk.........',
    '...rrkbbbbbbbbk.........',
    '..rrrkbbbbbbbbk...g.....',
    '..rrkbbbyyyybbbk..g.....',
    '..r.kssbbBBBbbkssgg.....',
    '....kssbbbbbbbbkgg......',
    '.....kkBbbbbbbBkk.......',
    '......kkBBBBBBkk........',
    '......kbbk..kbbk........',
    '......knnk..knnk........',
    '......kkkk..kkkk........',
  ],
  // 1: idle 2 (หายใจ/ผ้าคลุมปลิว)
  [
    '........................',
    '.......kkkkkk...........',
    '......khhhhhhk..........',
    '.....khhHHHHhhk.........',
    '....khhhhhhhhhhk........',
    '....khhsssssshhk........',
    '....khsesssseshk........',
    '.....kssssssssk.........',
    '...rrkksssssskk.........',
    '..rrrkbbbbbbbbk....g....',
    '..rrkbbbyyyybbbk...g....',
    '..r.kssbbBBBbbkss.gg....',
    '....kssbbbbbbbbkggg.....',
    '.....kkBbbbbbbBkk.......',
    '......kkBBBBBBkk........',
    '......kbbk..kbbk........',
    '......knnk..knnk........',
    '......kkkk..kkkk........',
  ],
  // 2: walk 1 (ก้าวขาซ้าย)
  [
    '.......kkkkkk...........',
    '......khhhhhhk..........',
    '.....khhHHHHhhk.........',
    '....khhhhhhhhhhk........',
    '....khhsssssshhk........',
    '....khsesssseshk........',
    '.....kssssssssk.........',
    '..rrrkksssssskk.........',
    '.rrrrkbbbbbbbbk.........',
    '.rr.kbbbyyyybbbk..g.....',
    '....kssbbBBBbbkss.g.....',
    '....kssbbbbbbbbkggg.....',
    '.....kkBbbbbbbBkk.......',
    '......kkBBBBBBkk........',
    '.....kbbk....kbbk.......',
    '....knnk......knnk......',
    '....kkkk......kkkk......',
    '........................',
  ],
  // 3: walk 2 (ผ่านกลาง)
  [
    '........................',
    '.......kkkkkk...........',
    '......khhhhhhk..........',
    '.....khhHHHHhhk.........',
    '....khhhhhhhhhhk........',
    '....khhsssssshhk........',
    '....khsesssseshk........',
    '.....kssssssssk.........',
    '...rrkksssssskk.........',
    '..rrrkbbbbbbbbk...g.....',
    '..rrkbbbyyyybbbk..g.....',
    '....kssbbBBBbbkssgg.....',
    '....kssbbbbbbbbkgg......',
    '.....kkBbbbbbbBkk.......',
    '......kkBBBBBBkk........',
    '......kbbkkbbk..........',
    '......knnkknnk..........',
    '......kkkkkkkk..........',
  ],
  // 4: walk 3 (ก้าวขาขวา)
  [
    '.......kkkkkk...........',
    '......khhhhhhk..........',
    '.....khhHHHHhhk.........',
    '....khhhhhhhhhhk........',
    '....khhsssssshhk........',
    '....khsesssseshk........',
    '.....kssssssssk.........',
    '..rrrkksssssskk.........',
    '.rrrrkbbbbbbbbk.........',
    '.rr.kbbbyyyybbbk...g....',
    '....kssbbBBBbbkss..g....',
    '....kssbbbbbbbbk..gg....',
    '.....kkBbbbbbbBkk.......',
    '......kkBBBBBBkk........',
    '......kbbk..kbbk........',
    '.....knnk....knnk.......',
    '.....kkkk....kkkk.......',
    '........................',
  ],
  // 5: walk 4 (ผ่านกลาง)
  [
    '........................',
    '.......kkkkkk...........',
    '......khhhhhhk..........',
    '.....khhHHHHhhk.........',
    '....khhhhhhhhhhk........',
    '....khhsssssshhk........',
    '....khsesssseshk........',
    '.....kssssssssk.........',
    '...rrkksssssskk.........',
    '..rrrkbbbbbbbbk...g.....',
    '..rrkbbbyyyybbbk..g.....',
    '....kssbbBBBbbkssgg.....',
    '....kssbbbbbbbbkgg......',
    '.....kkBbbbbbbBkk.......',
    '......kkBBBBBBkk........',
    '......kbbkkbbk..........',
    '......knnkknnk..........',
    '......kkkkkkkk..........',
  ],
  // 6: attack 1 (ง้างดาบ)
  [
    '......g.................',
    '.....ggkkkkkk...........',
    '.....gkhhhhhhk..........',
    '....kgkhhHHHHhhk........',
    '....ksshhhhhhhhk........',
    '....khhsssssshhk........',
    '....khsesssseshk........',
    '.....kssssssssk.........',
    '..rrrkksssssskk.........',
    '.rrrkbbbbbbbbbk.........',
    '.rr.kbbbyyyybbbk........',
    '....kssbbBBBbbkk........',
    '.....kkBbbbbbbBkk.......',
    '......kkBBBBBBkk........',
    '.....kbbk....kbbk.......',
    '....knnk......knnk......',
    '....kkkk......kkkk......',
    '........................',
  ],
  // 7: attack 2 (ฟันกวาด + เอฟเฟกต์แสงดาบ)
  [
    '..............wwww......',
    '.......kkkkkk....www....',
    '......khhhhhhk.....ww...',
    '.....khhHHHHhhk.....ww..',
    '....khhhhhhhhhhk.....w..',
    '....khhsssssshhk....gw..',
    '....khsesssseshk...ggw..',
    '.....kssssssssk...gggw..',
    '..rrrkksssssskk..gggg...',
    '.rrrkbbbbbbbbbkssgg.....',
    '.rr.kbbbyyyybbbkww......',
    '....kssbbBBBbbk.........',
    '.....kkBbbbbbbBkk.......',
    '......kkBBBBBBkk........',
    '.....kbbk....kbbk.......',
    '....knnk......knnk......',
    '....kkkk......kkkk......',
    '........................',
  ],
  // 8: attack 3 (ตามจังหวะ)
  [
    '........................',
    '.......kkkkkk...........',
    '......khhhhhhk..........',
    '.....khhHHHHhhk.........',
    '....khhhhhhhhhhk........',
    '....khhsssssshhk........',
    '....khsesssseshk........',
    '.....kssssssssk.........',
    '..rrrkksssssskk.........',
    '.rrrkbbbbbbbbbk.........',
    '.rr.kbbbyyyybbbk........',
    '....kssbbBBBbbkss.......',
    '.....kkBbbbbbbBkkggggg..',
    '......kkBBBBBBkk....w...',
    '.....kbbk....kbbk.......',
    '....knnk......knnk......',
    '....kkkk......kkkk......',
    '........................',
  ],
  // 9: hurt (โดนตี)
  [
    '........................',
    '.....kkkkkk.............',
    '....khhhhhhk............',
    '...khhHHHHhhk...........',
    '..khhhhhhhhhhk..........',
    '..khhsssssshhk..........',
    '..khsesssseshk..........',
    '...kssssssssk...........',
    '.rrkksssssskk...........',
    'rrrkbbbbbbbbk...........',
    'rrkbbbyyyybbbk..g.......',
    '..kssbbBBBbbkss.g.......',
    '...kkBbbbbbbBkkgg.......',
    '....kkBBBBBBkk..........',
    '...kbbk....kbbk.........',
    '..knnk......knnk........',
    '..kkkk......kkkk........',
    '........................',
  ],
];

const HERO_PAL: Palette = {
  k: '#222034', h: '#8a4b2a', H: '#b86f3a', s: '#f6d0a8', e: '#222034',
  b: '#3b6fd4', B: '#284a96', y: '#f2c94c', g: '#dfe6ea', n: '#5b3a1e',
  r: '#c0392b', w: '#fef08a',
};

const SLIME = [
  '....kkkkkk....',
  '..kkppppppkk..',
  '.kppPPppppppk.',
  '.kpPPpppppppk.',
  'kppppppppppppk',
  'kppkppppkppppk',
  'kpppppppppppdk',
  'kdpppppppppddk',
  '.kddddddddddk.',
  '..kkkkkkkkkk..',
];
const SLIME_PAL: Palette = { k: '#3d1f33', p: '#ff8fb8', P: '#ffd0e2', d: '#d9608f' };

const HOPPER = [
  '..k.........k...',
  '...k.......k....',
  '....kkkkkkkk....',
  '...kggggggggk...',
  '..kgrrgggggggk..',
  '..kggggggggggk..',
  '.kgglllllllggk..',
  '.kGGGGGGGGGGGk..',
  '..kkGkkkkkkGkk..',
  '.kGk.k....k.kGk.',
  'kGk..........kGk',
];
const HOPPER_PAL: Palette = { k: '#1f3a1a', g: '#6fcf4a', G: '#3f9a2e', l: '#b5ee86', r: '#d9453d' };

const WOLF = [
  '..kk.kk.............',
  '.kcckcck.........kk.',
  '.kcccccckkkkkkkkkcck',
  'kccerccccccccccccck.',
  'kwcnccccCCCCcccccck.',
  'kkwwccccccccccccck..',
  '.kkccccccccccccck...',
  '..kccccCCCCCCcccck..',
  '..kcckkcckkkccckk...',
  '..kck.kck..kck.kck..',
  '..kk..kk...kk..kk...',
];
const WOLF_PAL: Palette = { k: '#262a33', c: '#9aa6b5', C: '#6c7889', w: '#ffffff', e: '#ffd23f', r: '#d9453d', n: '#222034' };

const MUSHROOM = [
  '....kkkkkk....',
  '..kkmmmmmmkk..',
  '.kmwmmMMmmwmk.',
  '.kmmmmmmmmmmk.',
  'kmmwmmmmmmwmmk',
  'kmmmmmmmmmmmmk',
  '.kkddddddddkk.',
  '...kssssssk...',
  '...ksessesk...',
  '...kssssssk...',
  '....kkkkkk....',
];
const MUSHROOM_PAL: Palette = { k: '#2b1636', m: '#9b4dca', M: '#c678dd', d: '#6a2c91', w: '#f7d6ff', s: '#f2e4c9', e: '#222034' };

const BAT = [
  'kk..........kk',
  'kpk........kpk',
  'kppkk.kk.kkppk',
  '.kppkkkkkkppk.',
  '.kpkkppppkkpk.',
  '..kprpkkprpk..',
  '..kppppppppk..',
  '...kppwwppk...',
  '....kkkkkk....',
];
const BAT_PAL: Palette = { k: '#1c1528', p: '#5c4678', r: '#ff5c77', w: '#ffffff' };

const GOLEM = [
  '....kkkkkkkk....',
  '...kssssssssk...',
  '..kssSSssssSSk..',
  '..kscscssssscsk.',
  '.kksssssssssskk.',
  'kssSSssssssSSssk',
  'kssDDssssssDDssk',
  'kssDDksssskDDssk',
  '.kk..kssssk..kk.',
  '.....kssssk.....',
  '....kDDkkDDk....',
  '....kkk..kkk....',
];
const GOLEM_PAL: Palette = { k: '#20242c', s: '#7f8a99', S: '#a6b1bf', D: '#56606e', c: '#5cf2ff' };

export function buildSpriteTextures(scene: Phaser.Scene): void {
  if (!scene.textures.exists('hero')) {
    const fw = 24;
    const fh = 18;
    const tex = scene.textures.createCanvas('hero', fw * HERO_SHEET_FRAMES.length, fh)!;
    const ctx = tex.getContext();
    HERO_SHEET_FRAMES.forEach((rows, idx) => {
      const ox = idx * fw;
      rows.forEach((row, y) => {
        for (let x = 0; x < row.length; x++) {
          const c = HERO_PAL[row[x]];
          if (!c) continue;
          ctx.fillStyle = c;
          ctx.fillRect(ox + x, y, 1, 1);
        }
      });
      tex.add(idx, 0, ox, 0, fw, fh);
    });
    tex.refresh();
  }
  spriteTexture(scene, 'mon_S', SLIME, SLIME_PAL);
  spriteTexture(scene, 'mon_H', HOPPER, HOPPER_PAL);
  spriteTexture(scene, 'mon_W', WOLF, WOLF_PAL);
  spriteTexture(scene, 'mon_M', MUSHROOM, MUSHROOM_PAL);
  spriteTexture(scene, 'mon_B', BAT, BAT_PAL);
  spriteTexture(scene, 'mon_G', GOLEM, GOLEM_PAL);

  // มอนสเตอร์ Map 11-50 (วาดพิกเซลอาร์ตกระชับด้วยโค้ด)
  const extraMons: Array<[string, string, string, string]> = [
    ['mon_SC', '#d97706', '#fde047', '#451a03'], // แมงป่องทราย
    ['mon_MU', '#e5e7eb', '#9ca3af', '#1f2937'], // มัมมี่
    ['mon_AN', '#1e293b', '#facc15', '#38bdf8'], // อะนูบิส
    ['mon_YE', '#f8fafc', '#93c5fd', '#1e3a8a'], // เยติ
    ['mon_IS', '#67e8f9', '#cffafe', '#0e7490'], // วิญญาณน้ำแข็ง
    ['mon_ID', '#38bdf8', '#e0f2fe', '#1d4ed8'], // มังกรเกล็ดน้ำแข็ง
    ['mon_IM', '#ef4444', '#fde047', '#450a0a'], // อิมป์เพลิง
    ['mon_LK', '#991b1b', '#fb923c', '#1c1917'], // อัศวินลาวา
    ['mon_PH', '#f97316', '#fef08a', '#b91c1c'], // ฟีนิกซ์
    ['mon_GA', '#64748b', '#cbd5e1', '#0f172a'], // การ์กอยล์
    ['mon_DK', '#312e81', '#a855f7', '#09090b'], // อัศวินความมืด
    ['mon_DL', '#4c1d95', '#f43f5e', '#000000'], // จอมมารแห่งมิดการ์ด
  ];
  for (const [key, body, hi, dark] of extraMons) {
    const isBossStyle = key === 'mon_AN' || key === 'mon_ID' || key === 'mon_PH' || key === 'mon_DL';
    const rows = isBossStyle
      ? [
          '..kk......kk..',
          '.khhk....khhk.',
          '.kbbkkkkkkbbk.',
          'kbbbbbbbbbbbbk',
          'kbhhbbkkbbhhbk',
          'kbbbbbbbbbbbbk',
          '.kbbddddddbbk.',
          '..kbbbbbbbbk..',
          '..kbbk..kbbk..',
          '..kkk....kkk..',
        ]
      : [
          '...kkkkkkkk...',
          '..kbbbbbbbbk..',
          '.kbbhhbbhhbbk.',
          '.kbbbbbbbbbbk.',
          'kbbkbbbbbbkbbk',
          'kbbbbbbbbbbbbk',
          '.kbddddddddbk.',
          '..kbbk..kbbk..',
          '..kkk....kkk..',
        ];
    spriteTexture(scene, key, rows, { k: dark, b: body, h: hi, d: dark });
  }

  // มอนสเตอร์ T1–T10 (8 ตระกูล x 10 Tier = 80 ตัว)
  const familyShapes: Record<MonsterFamilyId, string[]> = {
    wood: [
      '...kkkkkkkk...',
      '..khhhhhhhhk..',
      '.khhbbbbbbhhk.',
      '.kbbbbbbbbbbk.',
      '..kkddddddkk..',
      '...kbbddbbk...',
      '...kbeddebk...',
      '...kbbbbbbk...',
      '..kddk..kddk..',
      '..kkk....kkk..',
    ],
    iron: [
      '....kkkkkkkk....',
      '...kbbbbbbbbk...',
      '..kbbhhbbhhbbk..',
      '..kbebbbbbbebk..',
      '.kkbbbbbbbbbbkk.',
      'kbbhhbbbbbbhhbbk',
      'kbbddbbbbbbddbbk',
      'kbbddkbbbbkddbbk',
      '.kk..kbbbbk..kk.',
      '....kddkkddk....',
      '....kkk..kkk....',
    ],
    sinew: [
      '..k..........k..',
      '...k........k...',
      '....kkkkkkkk....',
      '...kbbbbbbbbk...',
      '..kbeebbbbeebk..',
      '..kbbbbbbbbbbk..',
      '.kbbhhhhhhhhbbk.',
      '.kddddddddddddk.',
      '..kkdkkkkkkdkk..',
      '.kdk..k..k..kdk.',
      'kdk..........kdk',
    ],
    gem: [
      '......kkkk......',
      '.....khhhhk.....',
      '....khhbbhhk....',
      '...khbbebbbhk...',
      '..kbbbbbbbbbbk..',
      '..kbbddbbddbbk..',
      '...kddddddddk...',
      '....kddddddk....',
      '.....kddddk.....',
      '......kkkk......',
    ],
    cloth: [
      '....kkkkkkkk....',
      '...kbbbbbbbbk...',
      '..kbbhhhhhhbbk..',
      '..kbbebbbebbbk..',
      '..kbbbbbbbbbbk..',
      '.kbbbbbbbbbbbbk.',
      '.kbbddddddddbbk.',
      '.kbdkbdkkbdkbdk.',
      '..k..kk..kk..k..',
    ],
    leather: [
      '..kk.kk...........',
      '.kbbkbbk.......kk.',
      '.kbbbbbbkkkkkkkbbk',
      'kbbebbbbbbbbbbbbk.',
      'khhbbbbhhhhbbbbbk.',
      'kkhhbbbbbbbbbbddk.',
      '.kkbbbbbbbbbbddk..',
      '..kbbbbhhhhbbddk..',
      '..kbbkkbbkkkbbkk..',
      '..kbk.kbk..kbk.kbk',
      '..kk..kk...kk..kk.',
    ],
    feather: [
      'kk............kk',
      'kbk..........kbk',
      'kbbkk..kk..kkbbk',
      '.kbbkkkkkkkkbbk.',
      '.kbkkbbbbbbkkbk.',
      '..kbebkbbkbebk..',
      '..kbbbbhhbbbbk..',
      '...kbbddddbbk...',
      '....kkkkkkkk....',
    ],
    boss: [
      '..kk........kk..',
      '.khhk......khhk.',
      '.kbbkkkkkkkkbbk.',
      'kbbhhhhhhhhhhbbk',
      'kbhhbkkkkkkbhhbk',
      'kbebbkkkkkkbbebk',
      'kbbbbbbbbbbbbbbk',
      '.kbbddddddddbbk.',
      '..kbbbbbbbbbbk..',
      '..kbbk....kbbk..',
      '..kkk......kkk..',
    ],
  };

  const tierPalettes: Record<TierNumber, { k: string; b: string; h: string; d: string; e: string }> = {
    1: { k: '#1e293b', b: '#4ade80', h: '#bbf7d0', d: '#15803d', e: '#fde047' }, // T1 ทุ่งหญ้า
    2: { k: '#451a03', b: '#f59e0b', h: '#fde68a', d: '#b45309', e: '#ef4444' }, // T2 ทะเลทราย
    3: { k: '#1e3a8a', b: '#38bdf8', h: '#e0f2fe', d: '#0284c7', e: '#fef08a' }, // T3 น้ำแข็ง
    4: { k: '#450a0a', b: '#ef4444', h: '#fb923c', d: '#991b1b', e: '#fde047' }, // T4 ภูเขาไฟ
    5: { k: '#09090b', b: '#7c3aed', h: '#c084fc', d: '#4c1d95', e: '#f43f5e' }, // T5 ปราสาทจอมมาร
    6: { k: '#14532d', b: '#84cc16', h: '#d9f99d', d: '#3f6212', e: '#c084fc' }, // T6 สุสานพิษ
    7: { k: '#334155', b: '#f8fafc', h: '#fef08a', d: '#94a3b8', e: '#38bdf8' }, // T7 วิหารลอยฟ้า
    8: { k: '#082f49', b: '#0d9488', h: '#5eead4', d: '#115e59', e: '#facc15' }, // T8 มหาสมุทรลึก
    9: { k: '#0f172a', b: '#94a3b8', h: '#e2e8f0', d: '#475569', e: '#22d3ee' }, // T9 นครจักรกล
    10: { k: '#311042', b: '#f472b6', h: '#fde047', d: '#9333ea', e: '#ffffff' }, // T10 แดนสวรรค์/มิติ
  };

  for (const tm of TIER_MONSTERS) {
    const pal = tierPalettes[tm.tier];
    spriteTexture(scene, `mon_${tm.id}`, familyShapes[tm.family], pal);
  }

  canvasTexture(scene, 'arrow', 8, 3, (c) => {
    c.fillStyle = '#e8d9a8'; c.fillRect(0, 1, 6, 1);
    c.fillStyle = '#fff'; c.fillRect(6, 0, 2, 3);
  });
  canvasTexture(scene, 'magic_orb', 6, 6, (c) => {
    c.fillStyle = '#67e8f9'; c.fillRect(1, 0, 4, 6); c.fillRect(0, 1, 6, 4);
    c.fillStyle = '#ffffff'; c.fillRect(2, 2, 2, 2);
  });
  spriteTexture(scene, 'loot_chest', [
    '..kkkkkkkk..',
    '.kggggggggk.',
    'kggyyyyyyggk',
    'kbbbbbbbbbbk',
    'kbbbyyybbbbk',
    'kbbbyyybbbbk',
    'kddddddddddk',
    '.kkkkkkkkkk.',
  ], { k: '#29170b', g: '#b45309', y: '#facc15', b: '#92400e', d: '#78350f' });

  buildPaperdollGearTextures(scene);
}

/** สไปรต์ชิ้นส่วนอุปกรณ์สำหรับระบบ Paper-doll (แยกเลเยอร์ตามช่องสวมใส่) */
export function buildPaperdollGearTextures(scene: Phaser.Scene): void {
  // 1. อาวุธประชิด (ดาบ)
  spriteTexture(scene, 'pd_wpn_melee', [
    '..........kk',
    '.........ksk',
    '........kssk',
    '.......ksswk',
    '......ksswk.',
    '.....ksswk..',
    '..kk.ksswk..',
    '..kykkswk...',
    '...kyyyk....',
    '..knyyk.....',
    '.knnk.......',
    '.kkk........',
  ], { k: '#1e293b', s: '#cbd5e1', w: '#f8fafc', y: '#facc15', n: '#78350f' });

  // 2. อาวุธระยะไกล (ธนู)
  spriteTexture(scene, 'pd_wpn_ranged', [
    '..kkk......',
    '.kyyk......',
    '.knnk.c....',
    '..knk..c...',
    '...knk..c..',
    '...knk..c..',
    '...knk..c..',
    '..knk..c...',
    '.knnk.c....',
    '.kyyk......',
    '..kkk......',
  ], { k: '#29170b', n: '#92400e', y: '#facc15', c: '#e2e8f0' });

  // 3. อาวุธเวท (คทา)
  spriteTexture(scene, 'pd_wpn_magic', [
    '......kkk...',
    '.....kccck..',
    '....kcwwwck.',
    '.....kccck..',
    '......kyk...',
    '.....knynk..',
    '....knnk....',
    '...knnk.....',
    '..knnk......',
    '.knnk.......',
    '.kkk........',
  ], { k: '#1e293b', c: '#38bdf8', w: '#e0f2fe', y: '#facc15', n: '#78350f' });

  // 4. โล่ (Offhand)
  spriteTexture(scene, 'pd_offhand', [
    '.kkkkkkkk.',
    'kyyyyyyyyk',
    'kybbbbbbky',
    'kybbwwbbky',
    'kybbwwbbky',
    'kybbbbbbky',
    '.kybbbbyk.',
    '..kybbyk..',
    '...kyyk...',
    '....kk....',
  ], { k: '#1e293b', y: '#facc15', b: '#e2e8f0', w: '#fde047' });

  // 5. เกราะ/เสื้อ (Armor overlay)
  spriteTexture(scene, 'pd_armor', [
    '.kkk....kkk.',
    'kssskkkksssk',
    'kssbbbbbbssk',
    '.kkbbwwbbkk.',
    '..kbbbbbbk..',
    '..kyyyyyyk..',
    '..kddddddk..',
    '..kkkkkkkk..',
  ], { k: '#1e293b', s: '#f8fafc', b: '#cbd5e1', w: '#e2e8f0', y: '#facc15', d: '#94a3b8' });

  // 6. กางเกง/สนับแข้ง (Pants overlay)
  spriteTexture(scene, 'pd_pants', [
    '.kkkkkkkk.',
    'kbbbbbbbbk',
    'kbbk..kbbk',
    'kddk..kddk',
    '.kk....kk.',
  ], { k: '#1e293b', b: '#cbd5e1', d: '#94a3b8' });

  // 7. หมวก/มงกุฎ (Hat overlay)
  spriteTexture(scene, 'pd_hat', [
    '....kkkk....',
    '..kkrrrrkk..',
    '.kyyyyyyyyk.',
    'kbbbbbbbbbbk',
    'kddddddddddk',
    '.kkkkkkkkkk.',
  ], { k: '#1e293b', r: '#ef4444', y: '#facc15', b: '#e2e8f0', d: '#94a3b8' });

  // 8. ปีก (Wing behind body)
  spriteTexture(scene, 'pd_wing', [
    'kkkk..........kkkk',
    'kwwwkk......kkwwwk',
    'kwwwwkk....kkwwwwk',
    '.kwwwwkk..kkwwwwk.',
    '..kwwwkk..kkwwwk..',
    '...kwwk....kwwk...',
    '....kk......kk....',
  ], { k: '#334155', w: '#f8fafc' });
}

export function buildBackgroundTextures(scene: Phaser.Scene): void {
  canvasTexture(scene, 'sky', 2, 96, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 96);
    g.addColorStop(0, '#4fb0f5'); g.addColorStop(1, '#d6f1ff');
    c.fillStyle = g; c.fillRect(0, 0, 2, 96);
  });

  canvasTexture(scene, 'clouds', 128, 40, (c) => {
    const blob = (x: number, y: number, w: number) => {
      c.fillStyle = '#ffffff';
      c.fillRect(x + 3, y, w - 6, 3); c.fillRect(x, y + 3, w, 4); c.fillRect(x + 5, y - 2, w / 2, 2);
      c.fillStyle = '#d9eefc'; c.fillRect(x + 2, y + 7, w - 4, 1);
    };
    blob(6, 8, 30); blob(58, 22, 22); blob(92, 6, 28);
  });

  canvasTexture(scene, 'far', 160, 56, (c) => {
    c.fillStyle = '#a9cdea';
    for (let x = 0; x < 160; x++) {
      const y = 40 + Math.round(4 * Math.sin((x / 160) * Math.PI * 4) + 3 * Math.sin((x / 160) * Math.PI * 9));
      c.fillRect(x, y, 1, 56 - y);
    }
    // ปราสาทไกล ๆ
    c.fillStyle = '#c6cfee'; c.fillRect(66, 24, 30, 24);
    c.fillRect(60, 16, 9, 32); c.fillRect(93, 16, 9, 32); c.fillRect(74, 10, 14, 38);
    c.fillStyle = '#9fa9d4';
    for (let x = 66; x < 96; x += 4) c.fillRect(x, 22, 2, 2);
    c.fillRect(78, 34, 6, 14);
    c.fillStyle = '#d9606a';
    for (let i = 0; i < 6; i++) {
      c.fillRect(60 + i / 2 + 0, 15 - i, 9 - i, 1);
      c.fillRect(93 + i / 2, 15 - i, 9 - i, 1);
    }
    for (let i = 0; i < 7; i++) c.fillRect(74 + i, 9 - i, 14 - i * 2, 1);
    c.fillStyle = '#ffd23f'; c.fillRect(80, 0, 1, 4); c.fillRect(81, 0, 3, 2);
    c.fillStyle = '#8fb9a6';
    for (let x = 0; x < 160; x++) {
      const y = 46 + Math.round(2 * Math.sin((x / 160) * Math.PI * 6));
      c.fillRect(x, y, 1, 56 - y);
    }
  });

  canvasTexture(scene, 'mid', 96, 36, (c) => {
    const tree = (x: number) => {
      c.fillStyle = '#6b4423'; c.fillRect(x + 5, 20, 3, 16);
      c.fillStyle = '#2f8f3a'; c.fillRect(x, 8, 14, 14); c.fillRect(x + 2, 4, 10, 6);
      c.fillStyle = '#48b04a'; c.fillRect(x + 2, 8, 5, 4); c.fillRect(x + 4, 4, 4, 2);
    };
    tree(8); tree(64);
    c.fillStyle = '#3aa045'; c.fillRect(36, 28, 20, 8); c.fillRect(40, 25, 12, 4);
    c.fillStyle = '#58c25a'; c.fillRect(40, 28, 5, 2);
  });

  canvasTexture(scene, 'mill', 24, 36, (c) => {
    c.fillStyle = '#e9d9b0';
    for (let y = 8; y < 36; y++) { const inset = Math.floor((y - 8) * -0.12) + 3; c.fillRect(4 - inset + 3, y, 16 + inset * 2 - 6, 1); }
    c.fillStyle = '#c4b184'; c.fillRect(14, 8, 6, 28);
    c.fillStyle = '#c1443f'; c.fillRect(5, 4, 14, 5); c.fillRect(8, 1, 8, 4);
    c.fillStyle = '#6b4423'; c.fillRect(10, 26, 5, 10);
  });
  canvasTexture(scene, 'blades', 40, 40, (c) => {
    c.fillStyle = '#7a5a3a'; c.fillRect(18, 0, 4, 40); c.fillRect(0, 18, 40, 4);
    c.fillStyle = '#f3ead2';
    c.fillRect(22, 1, 6, 15); c.fillRect(12, 24, 6, 15); c.fillRect(1, 12, 15, 6); c.fillRect(24, 22, 15, 6);
    c.fillStyle = '#4a3320'; c.fillRect(18, 18, 4, 4);
  });

  canvasTexture(scene, 'ground', 32, 24, (c) => {
    c.fillStyle = '#86e05c'; c.fillRect(0, 0, 32, 2);
    c.fillStyle = '#58bd3d'; c.fillRect(0, 2, 32, 5);
    c.fillStyle = '#9b6b3f'; c.fillRect(0, 7, 32, 17);
    c.fillStyle = '#84582f';
    [[3, 10], [14, 14], [24, 11], [8, 19], [27, 20], [19, 8]].forEach(([x, y]) => c.fillRect(x, y, 3, 2));
    c.fillStyle = '#3f9a2e';
    [[2, 2], [9, 3], [18, 2], [26, 3]].forEach(([x, y]) => c.fillRect(x, y, 1, 3));
    c.fillStyle = '#ffd23f'; c.fillRect(12, 1, 2, 2);
    c.fillStyle = '#ffffff'; c.fillRect(28, 1, 2, 2);
  });

  // ===== Map 2: ป่าสนพลบค่ำ / ซากวิหารโบราณ =====
  canvasTexture(scene, 'sky_2', 2, 96, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 96);
    g.addColorStop(0, '#22244d'); g.addColorStop(0.6, '#58447a'); g.addColorStop(1, '#cf746b');
    c.fillStyle = g; c.fillRect(0, 0, 2, 96);
  });

  canvasTexture(scene, 'clouds_2', 128, 40, (c) => {
    const blob = (x: number, y: number, w: number) => {
      c.fillStyle = '#e5b8ce';
      c.fillRect(x + 3, y, w - 6, 3); c.fillRect(x, y + 3, w, 4); c.fillRect(x + 5, y - 2, w / 2, 2);
      c.fillStyle = '#ad87ab'; c.fillRect(x + 2, y + 7, w - 4, 1);
    };
    blob(10, 10, 28); blob(62, 20, 24); blob(96, 8, 26);
  });

  canvasTexture(scene, 'far_2', 160, 56, (c) => {
    c.fillStyle = '#3b3763';
    for (let x = 0; x < 160; x++) {
      const y = 32 + Math.round(7 * Math.sin((x / 160) * Math.PI * 3) + 4 * Math.cos((x / 160) * Math.PI * 8));
      c.fillRect(x, y, 1, 56 - y);
    }
    // ซากวิหาร/เสาหินไกล ๆ
    c.fillStyle = '#534f7d';
    c.fillRect(58, 20, 6, 28); c.fillRect(72, 14, 7, 34); c.fillRect(88, 24, 6, 24);
    c.fillRect(56, 18, 26, 3);
    c.fillStyle = '#7ef2ff';
    c.fillRect(75, 22, 2, 3); c.fillRect(60, 26, 2, 2);
    c.fillStyle = '#2a384c';
    for (let x = 0; x < 160; x++) {
      const y = 45 + Math.round(2 * Math.sin((x / 160) * Math.PI * 5));
      c.fillRect(x, y, 1, 56 - y);
    }
  });

  canvasTexture(scene, 'mid_2', 96, 36, (c) => {
    const pine = (x: number) => {
      c.fillStyle = '#3d2822'; c.fillRect(x + 5, 24, 3, 12);
      c.fillStyle = '#1d4f43';
      c.fillRect(x + 1, 18, 11, 7); c.fillRect(x + 2, 12, 9, 7); c.fillRect(x + 4, 6, 5, 7);
      c.fillStyle = '#2d7561';
      c.fillRect(x + 3, 18, 4, 4); c.fillRect(x + 4, 12, 3, 4);
    };
    pine(6); pine(58);
    // เห็ดเรืองแสง
    c.fillStyle = '#2d6b52'; c.fillRect(36, 30, 14, 6);
    c.fillStyle = '#6cf0c2'; c.fillRect(40, 28, 3, 2); c.fillRect(82, 31, 3, 2);
  });

  canvasTexture(scene, 'obelisk', 24, 36, (c) => {
    c.fillStyle = '#4e556b'; c.fillRect(6, 8, 12, 28); c.fillRect(8, 3, 8, 6); c.fillRect(10, 0, 4, 4);
    c.fillStyle = '#6e7691'; c.fillRect(6, 8, 4, 28); c.fillRect(8, 3, 3, 6);
    c.fillStyle = '#33384a'; c.fillRect(4, 32, 16, 4);
    c.fillStyle = '#6cf0ff'; c.fillRect(11, 11, 2, 5); c.fillRect(10, 19, 4, 2); c.fillRect(11, 24, 2, 4);
  });

  canvasTexture(scene, 'ground_2', 32, 24, (c) => {
    c.fillStyle = '#3c8f59'; c.fillRect(0, 0, 32, 2);
    c.fillStyle = '#26633e'; c.fillRect(0, 2, 32, 5);
    c.fillStyle = '#4a423e'; c.fillRect(0, 7, 32, 17);
    c.fillStyle = '#38312e';
    [[4, 11], [15, 15], [25, 10], [9, 19], [26, 20]].forEach(([x, y]) => c.fillRect(x, y, 4, 2));
    c.fillStyle = '#1b472d';
    [[3, 2], [11, 3], [20, 2], [28, 3]].forEach(([x, y]) => c.fillRect(x, y, 1, 3));
    c.fillStyle = '#7ef2ff'; c.fillRect(14, 1, 2, 2);
    c.fillStyle = '#c678dd'; c.fillRect(27, 1, 2, 2);
  });

  // ===== Map 11-100: ทะเลทราย / น้ำแข็ง / ภูเขาไฟ / ปราสาทจอมมาร / สุสานพิษ / วิหารลอยฟ้า / มหาสมุทรลึก / นครจักรกล / แดนสวรรค์ =====
  const biomeThemes: Array<{ sfx: string; skyTop: string; skyBot: string; far: string; mid: string; top: string; dirt: string }> = [
    { sfx: '_desert', skyTop: '#e89b3c', skyBot: '#fde68a', far: '#d97706', mid: '#b45309', top: '#fbbf24', dirt: '#92400e' },
    { sfx: '_ice', skyTop: '#1e3a8a', skyBot: '#bae6fd', far: '#60a5fa', mid: '#3b82f6', top: '#e0f2fe', dirt: '#1e40af' },
    { sfx: '_volcano', skyTop: '#450a0a', skyBot: '#ea580c', far: '#7f1d1d', mid: '#991b1b', top: '#dc2626', dirt: '#292524' },
    { sfx: '_demon', skyTop: '#09090b', skyBot: '#4c1d95', far: '#3b0764', mid: '#581c87', top: '#6b21a8', dirt: '#18181b' },
    { sfx: '_graveyard', skyTop: '#052e16', skyBot: '#365314', far: '#1a2e05', mid: '#3f6212', top: '#65a30d', dirt: '#1c1917' },
    { sfx: '_sky', skyTop: '#0284c7', skyBot: '#e0f2fe', far: '#7dd3fc', mid: '#bae6fd', top: '#f8fafc', dirt: '#94a3b8' },
    { sfx: '_ocean', skyTop: '#082f49', skyBot: '#0e7490', far: '#155e75', mid: '#0f766e', top: '#14b8a6', dirt: '#042f2e' },
    { sfx: '_mecha', skyTop: '#0f172a', skyBot: '#334155', far: '#1e293b', mid: '#475569', top: '#64748b', dirt: '#0f172a' },
    { sfx: '_celestial', skyTop: '#2e1065', skyBot: '#db2777', far: '#6b21a8', mid: '#a21caf', top: '#f472b6', dirt: '#1e1b4b' },
  ];
  for (const t of biomeThemes) {
    canvasTexture(scene, `sky${t.sfx}`, 2, 96, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 96);
      g.addColorStop(0, t.skyTop); g.addColorStop(1, t.skyBot);
      c.fillStyle = g; c.fillRect(0, 0, 2, 96);
    });
    canvasTexture(scene, `clouds${t.sfx}`, 128, 40, (c) => {
      c.fillStyle = 'rgba(255,255,255,0.45)';
      c.fillRect(8, 10, 26, 4); c.fillRect(62, 20, 24, 4); c.fillRect(96, 8, 22, 4);
    });
    canvasTexture(scene, `far${t.sfx}`, 160, 56, (c) => {
      c.fillStyle = t.far;
      for (let x = 0; x < 160; x++) {
        const y = 34 + Math.round(6 * Math.sin((x / 160) * Math.PI * 4));
        c.fillRect(x, y, 1, 56 - y);
      }
    });
    canvasTexture(scene, `mid${t.sfx}`, 96, 36, (c) => {
      c.fillStyle = t.mid;
      c.fillRect(8, 14, 10, 22); c.fillRect(58, 10, 12, 26);
    });
    canvasTexture(scene, `ground${t.sfx}`, 32, 24, (c) => {
      c.fillStyle = t.top; c.fillRect(0, 0, 32, 5);
      c.fillStyle = t.dirt; c.fillRect(0, 5, 32, 19);
    });
  }
}
