import Phaser from 'phaser';
import { useGame } from '../../store/gameStore';
import type { Enemy, GameEvent } from '../battleEngine';
import { EQUIPMENT, type EquippedGear } from '../../data/equipment';
import { SKILLS } from '../../data/skills';
import { getChapterBiome, parseFloor, type BiomeId } from '../../data/floors';
import { buildBackgroundTextures, buildSpriteTextures } from '../utils/pixelSprites';

const S = 4; // ขยายพิกเซล
const FONT = '"Chakra Petch", "Noto Sans Thai", sans-serif';

const TIER_TINTS: Record<number, number> = {
  1: 0xffffff, 2: 0xfef3c7, 3: 0xe0f2fe, 4: 0xfecaca, 5: 0xe9d5ff,
  6: 0xd9f99d, 7: 0xfef9c3, 8: 0x99f6e4, 9: 0xcbd5e1, 10: 0xfbcfe8,
};

const HAND_ANCHORS: Array<{ x: number; y: number; deg: number }> = [
  { x: 13, y: -34, deg: 0 },     // 0: idle (ดาบชี้เฉียงขึ้นขวาธรรมชาติ)
  { x: 16, y: -36, deg: 14 },    // 1: walk 1
  { x: 12, y: -33, deg: -6 },    // 2: walk 2
  { x: 17, y: -37, deg: 18 },    // 3: walk 3
  { x: -10, y: -58, deg: -100 }, // 4: wind-up (ง้างขึ้นสูง)
  { x: 22, y: -38, deg: 65 },    // 5: forward slash (ฟันลงข้างหน้า)
  { x: 20, y: -28, deg: 95 },    // 6: follow-through (ตามจังหวะ)
  { x: -8, y: -34, deg: -45 },   // 7: hurt
];

const OFFHAND_ANCHORS: Array<{ x: number; y: number; deg: number }> = [
  { x: -12, y: -34, deg: 0 },
  { x: -16, y: -36, deg: -14 },
  { x: -12, y: -33, deg: 0 },
  { x: -8, y: -35, deg: 12 },
  { x: 10, y: -38, deg: 15 },
  { x: -16, y: -40, deg: -20 },
  { x: -17, y: -34, deg: -14 },
  { x: 12, y: -32, deg: 20 },
];

const HEAD_ANCHORS: Array<{ x: number; y: number; deg: number }> = [
  { x: 1, y: -77, deg: 0 },
  { x: 2, y: -78, deg: 2 },
  { x: 1, y: -76, deg: 0 },
  { x: 3, y: -78, deg: 3 },
  { x: 0, y: -75, deg: -6 },
  { x: 6, y: -73, deg: 8 },
  { x: 8, y: -71, deg: 10 },
  { x: -5, y: -72, deg: -16 },
];

interface EnemyView {
  img: Phaser.GameObjects.Image;
  bar: Phaser.GameObjects.Graphics;
  baseX: number;
  offX: number; // ระยะกระเด็นเชิงภาพ
  lunge: number;
  laneY: number; // กระจายตำแหน่งแนวลึกให้ดูเป็นฝูง
}

export class BattleScene extends Phaser.Scene {
  private sky!: Phaser.GameObjects.Image;
  private clouds!: Phaser.GameObjects.TileSprite;
  private far!: Phaser.GameObjects.TileSprite;
  private mid!: Phaser.GameObjects.TileSprite;
  private ground!: Phaser.GameObjects.TileSprite;
  private dirt!: Phaser.GameObjects.Rectangle;
  private mill!: Phaser.GameObjects.Image;
  private blades!: Phaser.GameObjects.Image;
  private obelisk!: Phaser.GameObjects.Image;
  private currentBiome: BiomeId = 'grass';
  private heroContainer!: Phaser.GameObjects.Container;
  private hero!: Phaser.GameObjects.Sprite;
  private pdWing!: Phaser.GameObjects.Sprite;
  private pdArmor!: Phaser.GameObjects.Sprite;
  private pdOffhand!: Phaser.GameObjects.Sprite;
  private pdHat!: Phaser.GameObjects.Sprite;
  private pdWeapon!: Phaser.GameObjects.Sprite;
  private usePngGear = false;
  private lastGearSig = '';
  private heroX = 0;
  private heroLunge = 0;
  private heroAnimLock = 0;
  private groundTop = 0;
  private feetY = 0;
  private scroll = 0;
  private clock = 0;
  private floatIdx = 0;
  private enemies = new Map<number, EnemyView>();
  private lastEnemyPos = new Map<number, { x: number; y: number }>();

  constructor() { super('Battle'); }

  preload(): void {
    this.load.spritesheet('paperdoll_body', '/assets/paperdoll-body.png', {
      frameWidth: 128,
      frameHeight: 128,
    });
    this.load.spritesheet('paperdoll_armor', '/assets/paperdoll-armor.png', {
      frameWidth: 128,
      frameHeight: 128,
    });
    this.load.spritesheet('paperdoll_gear', '/assets/paperdoll-gear.png', {
      frameWidth: 128,
      frameHeight: 128,
    });
  }

  create(): void {
    buildSpriteTextures(this);
    buildBackgroundTextures(this);
    this.sky = this.add.image(0, 0, 'sky').setOrigin(0, 0);
    this.clouds = this.add.tileSprite(0, 0, 10, 10, 'clouds').setOrigin(0, 0);
    this.far = this.add.tileSprite(0, 0, 10, 10, 'far').setOrigin(0, 1);
    this.mid = this.add.tileSprite(0, 0, 10, 10, 'mid').setOrigin(0, 1);
    this.mill = this.add.image(0, 0, 'mill').setOrigin(0.5, 1).setScale(S);
    this.blades = this.add.image(0, 0, 'blades').setScale(S * 0.7);
    this.obelisk = this.add.image(0, 0, 'obelisk').setOrigin(0.5, 1).setScale(S).setVisible(false);
    this.dirt = this.add.rectangle(0, 0, 10, 10, 0x9b6b3f).setOrigin(0, 0);
    this.ground = this.add.tileSprite(0, 0, 10, 10, 'ground').setOrigin(0, 0);
    const usePaperdoll = this.textures.exists('paperdoll_body') && this.textures.get('paperdoll_body').frameTotal > 1;
    const usePngArmor = this.textures.exists('paperdoll_armor') && this.textures.get('paperdoll_armor').frameTotal > 1;
    this.usePngGear = this.textures.exists('paperdoll_gear') && this.textures.get('paperdoll_gear').frameTotal > 1;
    const heroKey = usePaperdoll ? 'paperdoll_body' : 'hero';
    const heroScale = usePaperdoll ? 0.68 : S;
    if (!this.anims.exists('hero_idle')) {
      this.anims.create({
        key: 'hero_idle',
        frames: this.anims.generateFrameNumbers(heroKey, { frames: usePaperdoll ? [0] : [0, 1] }),
        frameRate: 3,
        repeat: usePaperdoll ? 0 : -1,
      });
      this.anims.create({
        key: 'hero_walk',
        frames: this.anims.generateFrameNumbers(heroKey, { frames: usePaperdoll ? [1, 2, 3, 2] : [2, 3, 4, 5] }),
        frameRate: 8,
        repeat: -1,
      });
      this.anims.create({
        key: 'hero_attack',
        frames: this.anims.generateFrameNumbers(heroKey, { frames: usePaperdoll ? [4, 5, 6] : [6, 7, 8] }),
        frameRate: 12,
        repeat: 0,
      });
      this.anims.create({
        key: 'hero_hurt',
        frames: [{ key: heroKey, frame: usePaperdoll ? 7 : 9 }],
        frameRate: 6,
        repeat: 0,
      });
    }
    this.pdWing = this.add.sprite(-10, -54, this.usePngGear ? 'paperdoll_gear' : 'pd_wing', this.usePngGear ? 7 : 0)
      .setScale(this.usePngGear ? 0.44 : 2.3)
      .setVisible(false);
    this.hero = this.add.sprite(0, 0, heroKey, 0).setOrigin(0.5, 1).setScale(heroScale);
    this.pdArmor = this.add.sprite(0, 0, usePngArmor ? 'paperdoll_armor' : 'pd_armor', 0)
      .setOrigin(0.5, usePngArmor ? 1 : 0.5)
      .setScale(usePngArmor ? 0.68 : 2.45)
      .setVisible(false);
    this.pdOffhand = this.add.sprite(-12, -35, this.usePngGear ? 'paperdoll_gear' : 'pd_offhand', this.usePngGear ? 3 : 0)
      .setScale(this.usePngGear ? 0.24 : 1.9)
      .setVisible(false);
    this.pdHat = this.add.sprite(1, -77, this.usePngGear ? 'paperdoll_gear' : 'pd_hat', this.usePngGear ? 5 : 0)
      .setScale(this.usePngGear ? 0.22 : 2.1)
      .setVisible(false);
    this.pdWeapon = this.add.sprite(14, -35, this.usePngGear ? 'paperdoll_gear' : 'pd_wpn_melee', 0)
      .setOrigin(0.22, 0.78)
      .setScale(this.usePngGear ? 0.34 : 2.2)
      .setVisible(false);
    this.heroContainer = this.add.container(0, 0, [
      this.pdWing,
      this.hero,
      this.pdArmor,
      this.pdOffhand,
      this.pdHat,
      this.pdWeapon,
    ]).setDepth(11);
    this.hero.play('hero_idle');
    this.syncPaperdollGear(useGame.getState().hero.equipped);
    this.scale.on('resize', this.layout, this);
    this.layout();
    this.applyMapTheme(parseFloor(useGame.getState().progress.currentFloor).chapter);
  }

  private applyMapTheme(chapter: number): void {
    const biome = getChapterBiome(chapter);
    this.currentBiome = biome;
    const sfxMap: Record<BiomeId, string> = {
      grass: '',
      desert: '_desert',
      ice: '_ice',
      volcano: '_volcano',
      demon: '_demon',
      graveyard: '_graveyard',
      sky: '_sky',
      ocean: '_ocean',
      mecha: '_mecha',
      celestial: '_celestial',
    };
    const dirtMap: Record<BiomeId, number> = {
      grass: 0x9b6b3f,
      desert: 0x92400e,
      ice: 0x1e40af,
      volcano: 0x292524,
      demon: 0x18181b,
      graveyard: 0x1c1917,
      sky: 0x94a3b8,
      ocean: 0x042f2e,
      mecha: 0x0f172a,
      celestial: 0x1e1b4b,
    };
    const sfx = sfxMap[biome];
    this.sky.setTexture(`sky${sfx}`);
    this.clouds.setTexture(`clouds${sfx}`);
    this.far.setTexture(`far${sfx}`);
    this.mid.setTexture(`mid${sfx}`);
    this.ground.setTexture(`ground${sfx}`);
    this.dirt.setFillStyle(dirtMap[biome]);
    this.mill.setVisible(biome === 'grass');
    this.blades.setVisible(biome === 'grass');
    this.obelisk.setVisible(biome === 'graveyard' || biome === 'demon');
  }

  private layout(): void {
    const w = this.scale.width, h = this.scale.height;
    this.groundTop = Math.round(h * 0.62);
    this.feetY = this.groundTop + Math.min(34, (h - this.groundTop) * 0.5);
    this.sky.setDisplaySize(w, h);
    this.clouds.setSize(w, 40 * S).setPosition(0, h * 0.1).setTileScale(S * 0.75);
    this.far.setSize(w, 56 * S).setPosition(0, this.groundTop + 6).setTileScale(S);
    this.mid.setSize(w, 36 * S).setPosition(0, this.groundTop + 6).setTileScale(S);
    this.ground.setSize(w, 24 * S).setPosition(0, this.groundTop).setTileScale(S);
    this.dirt.setSize(w, h).setPosition(0, this.groundTop + 24 * S - 2);
    this.heroX = Math.round(w * 0.2);
  }

  update(_t: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.1);
    this.clock += dt;
    const st = useGame.getState();
    const chapter = parseFloor(st.progress.currentFloor).chapter;
    if (getChapterBiome(chapter) !== this.currentBiome) this.applyMapTheme(chapter);
    st.tick(dt);
    const b = st.battle;
    const moving = b.heroMoving;

    this.scroll += dt * (moving ? 90 : 10);
    this.clouds.tilePositionX = this.scroll * 0.06;
    this.far.tilePositionX = this.scroll * 0.12;
    this.mid.tilePositionX = this.scroll * 0.35;
    this.ground.tilePositionX = this.scroll * 0.25;
    const w = this.scale.width;
    const mx = ((600 - this.scroll * 0.35 * S * 0.25) % (w + 240) + (w + 240)) % (w + 240) - 120;
    this.mill.setPosition(mx, this.groundTop + 6);
    this.blades.setPosition(mx + 2, this.groundTop + 6 - 28 * S * 0.9).setRotation(this.clock * 0.8);
    this.obelisk.setPosition(mx, this.groundTop + 6);

    // ฮีโร่ + Paper-doll
    this.syncPaperdollGear(st.hero.equipped);
    const bob = moving ? Math.abs(Math.sin(this.clock * 12)) * -2 : 0;
    this.heroLunge *= Math.pow(0.001, dt);
    this.heroAnimLock = Math.max(0, this.heroAnimLock - dt);
    this.heroContainer.setPosition(this.heroX + this.heroLunge, this.feetY + bob);
    if (b.phase === 'dead') {
      this.hero.stop();
      this.hero.setFrame(this.hero.texture.key === 'paperdoll_body' ? 7 : 9);
      this.heroContainer.setAngle(80).setAlpha(0.7);
    } else {
      this.heroContainer.setAngle(0).setAlpha(1);
      if (this.heroAnimLock <= 0) {
        const want = moving ? 'hero_walk' : 'hero_idle';
        if (this.hero.anims.currentAnim?.key !== want) this.hero.play(want);
      }
    }
    this.syncPaperdollAnchors();

    this.syncEnemies(b.enemies, dt);
    const evs = b.events.splice(0);
    for (const e of evs) this.handleEvent(e);
    this.lastEnemyPos.clear();
  }

  private getTierTint(itemId?: string): number {
    if (!itemId) return 0xffffff;
    const def = EQUIPMENT[itemId];
    if (!def) return 0xffffff;
    if (def.tier && TIER_TINTS[def.tier]) return TIER_TINTS[def.tier];
    if (def.rarity === 'rare') return 0xfde68a;
    if (def.rarity === 'uncommon') return 0x93c5fd;
    return 0xe2e8f0;
  }

  private syncPaperdollGear(eq: EquippedGear): void {
    const sig = [
      eq.weapon?.itemId ?? '',
      eq.armor?.itemId ?? '',
      eq.offhand?.itemId ?? '',
      eq.hat?.itemId ?? '',
      eq.wing?.itemId ?? '',
      eq.pants?.itemId ?? '',
    ].join('|');
    if (sig === this.lastGearSig) return;
    this.lastGearSig = sig;

    if (eq.weapon) {
      const def = EQUIPMENT[eq.weapon.itemId];
      const atkType = def?.attackType ?? 'melee';
      if (this.usePngGear) {
        const frame = atkType === 'ranged' ? 1 : atkType === 'magic' ? 2 : 0;
        this.pdWeapon.setTexture('paperdoll_gear', frame).setOrigin(atkType === 'ranged' ? 0.45 : 0.22, atkType === 'ranged' ? 0.5 : 0.78);
      } else {
        const tex = atkType === 'ranged' ? 'pd_wpn_ranged' : atkType === 'magic' ? 'pd_wpn_magic' : 'pd_wpn_melee';
        this.pdWeapon.setTexture(tex);
      }
      this.pdWeapon.setTint(this.getTierTint(eq.weapon.itemId)).setVisible(true);
    } else {
      this.pdWeapon.setVisible(false);
    }

    if (eq.offhand) {
      this.pdOffhand.setTint(this.getTierTint(eq.offhand.itemId)).setVisible(true);
    } else {
      this.pdOffhand.setVisible(false);
    }

    const bodyArmorItem = eq.armor ?? eq.pants;
    if (bodyArmorItem) {
      this.pdArmor.setTint(this.getTierTint(bodyArmorItem.itemId)).setVisible(true);
    } else {
      this.pdArmor.setVisible(false);
    }

    if (eq.hat) {
      this.pdHat.setTint(this.getTierTint(eq.hat.itemId)).setVisible(true);
    } else {
      this.pdHat.setVisible(false);
    }

    if (eq.wing) {
      this.pdWing.setTint(this.getTierTint(eq.wing.itemId)).setVisible(true);
    } else {
      this.pdWing.setVisible(false);
    }
  }

  private syncPaperdollAnchors(): void {
    const f = Number(this.hero.frame?.name ?? 0);
    const idx = Number.isFinite(f) ? Math.max(0, Math.min(7, f)) : 0;
    if (this.pdArmor.visible && this.pdArmor.texture.key === 'paperdoll_armor') {
      this.pdArmor.setFrame(idx);
    }
    const idleBob = idx === 0 ? Math.sin(this.clock * 3.5) * 1.6 : 0;
    const idleRot = idx === 0 ? Math.sin(this.clock * 3.5) * 3 : 0;
    const hA = HAND_ANCHORS[idx];
    const oA = OFFHAND_ANCHORS[idx];
    const hdA = HEAD_ANCHORS[idx];
    const isBow = this.usePngGear && Number(this.pdWeapon.frame?.name) === 1;
    this.pdWeapon.setPosition(hA.x + (isBow ? 4 : 0), hA.y + idleBob).setAngle(hA.deg + idleRot);
    this.pdOffhand.setPosition(oA.x, oA.y + idleBob).setAngle(oA.deg - idleRot * 0.6);
    this.pdHat.setPosition(hdA.x, hdA.y + idleBob * 0.7).setAngle(hdA.deg);

    // ปีกกระพือเบาๆ ตลอดเวลา
    const flap = Math.sin(this.clock * 8);
    const baseWingScale = this.usePngGear ? 0.44 : 2.3;
    this.pdWing
      .setPosition(-10 + (idx === 7 ? -4 : 0), -54 + flap * 2)
      .setScale(baseWingScale + flap * (this.usePngGear ? 0.05 : 0.16), baseWingScale - flap * (this.usePngGear ? 0.03 : 0.1))
      .setAngle(flap * 4);
  }

  private distanceToX(distance: number): number {
    const w = this.scale.width;
    const minX = this.heroX + 46;
    const maxX = Math.max(minX + 60, w - 26);
    const t = Math.max(0, Math.min(1.2, (distance - 18) / 82));
    return Math.round(minX + t * (maxX - minX));
  }

  private syncEnemies(list: Enemy[], dt: number): void {
    const alive = new Set(list.map((e) => e.id));
    for (const [id, v] of this.enemies) {
      if (!alive.has(id)) {
        // เก็บตำแหน่งล่าสุดไว้ให้ damage นัดปิดฉากแสดงตรงจุดที่มอนสเตอร์ตาย
        this.lastEnemyPos.set(id, { x: v.img.x, y: v.img.y - v.img.displayHeight / 2 });
        this.enemies.delete(id);
        v.bar.destroy();
        this.tweens.add({ targets: v.img, alpha: 0, scaleY: 0.2, duration: 220, onComplete: () => v.img.destroy() });
      }
    }
    list.forEach((e) => {
      let v = this.enemies.get(e.id);
      if (!v) {
        const laneY = e.isBoss ? 2 : ((e.id * 17) % 25) - 10;
        const spawnX = e.distance >= 95 ? this.scale.width + 44 : this.distanceToX(e.distance);
        const texKey = this.textures.exists(`mon_${e.kind}`) ? `mon_${e.kind}` : 'mon_S';
        const img = this.add.image(spawnX, this.feetY + laneY, texKey).setOrigin(0.5, 1).setScale(S).setDepth(11 + laneY);
        v = { img, bar: this.add.graphics().setDepth(25), baseX: img.x, offX: 0, lunge: 0, laneY };
        this.enemies.set(e.id, v);
      }
      const targetX = this.distanceToX(e.distance);
      v.baseX += (targetX - v.baseX) * Math.min(1, dt * 10);
      v.offX *= Math.pow(0.0005, dt);
      v.lunge *= Math.pow(0.0005, dt);
      const isFlying =
        e.kind === 'B' || e.kind === 'IS' || e.kind === 'PH' || e.kind === 'GA'
        || e.kind.startsWith('tm_feather_') || e.kind.startsWith('tm_gem_') || e.kind.startsWith('tm_cloth_');
      const isHopper = e.kind === 'H' || e.kind.startsWith('tm_sinew_');
      const hop =
        isFlying
          ? -14 + Math.sin(this.clock * 9 + e.id) * 5
          : e.kind === 'S' || e.kind === 'M'
            ? Math.abs(Math.sin(this.clock * 5 + e.id)) * -6
            : isHopper
              ? Math.abs(Math.sin(this.clock * 7 + e.id)) * -9
              : Math.sin(this.clock * 8 + e.id) * -1.5;
      const dx = v.offX + v.lunge;
      const scale = e.isBoss ? S * 1.55 : S;
      const yPos = this.feetY + v.laneY;
      v.img.setPosition(v.baseX + dx, yPos + hop);
      v.img.setScale(scale);
      v.img.setDepth(11 + v.laneY);
      // วาดแถบ HP (บอสกว้างกว่าและกรอบสีทอง)
      const bw = e.isBoss ? 56 : 34;
      const bh = e.isBoss ? 6 : 4;
      const bx = v.img.x - bw / 2;
      const by = yPos - v.img.displayHeight - (e.isBoss ? 14 : 10);
      v.bar.clear();
      v.bar.fillStyle(e.isBoss ? 0xffd24c : 0x000000, e.isBoss ? 0.95 : 0.7).fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      v.bar.fillStyle(e.isBoss ? 0xb91c1c : 0xe5484d, 1).fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), bh);
    });
  }

  private enemyPos(id: number): { x: number; y: number } {
    const v = this.enemies.get(id);
    if (v) return { x: v.img.x, y: v.img.y - v.img.displayHeight / 2 };
    const last = this.lastEnemyPos.get(id);
    if (last) return last;
    return { x: this.scale.width * 0.6, y: this.feetY - 30 };
  }

  private float(x: number, y: number, text: string, color: string, size = 18): void {
    const slot = this.floatIdx++ % 4;
    const ox = (slot % 2 === 0 ? -1 : 1) * (6 + slot * 3);
    const oy = -slot * 11;
    const t = this.add.text(x + ox, Math.max(y + oy, 40), text, {
      fontFamily: FONT,
      fontSize: `${size}px`,
      fontStyle: 'bold',
      color,
      stroke: '#111827',
      strokeThickness: 5,
      shadow: { offsetX: 1, offsetY: 2, color: '#000000', blur: 0, fill: true },
    }).setOrigin(0.5).setDepth(50 + slot);
    this.tweens.add({ targets: t, y: t.y - 30, alpha: 0, duration: 850, ease: 'Cubic.easeOut', onComplete: () => t.destroy() });
  }

  private flash(img: Phaser.GameObjects.Image, color?: number): void {
    if (color === undefined) img.setTintFill(0xffffff); else img.setTint(color);
    this.time.delayedCall(80, () => { if (img.active) img.clearTint(); });
  }

  private handleEvent(e: GameEvent): void {
    const heroPos = { x: this.heroX, y: this.feetY - 40 };
    switch (e.t) {
      case 'dmg': {
        if (e.to === 'enemy') {
          const p = this.enemyPos(e.id);
          const v = this.enemies.get(e.id);
          if (e.miss) { this.float(p.x, p.y - 20, 'MISS', '#b8b8b8', 15); break; }
          if (v) { this.flash(v.img); v.offX = 10; }
          if (e.src === 'slash') {
            this.heroLunge = 26;
            this.heroAnimLock = 0.28;
            this.hero.play('hero_attack');
          } else if (e.src === 'arrow') {
            this.heroAnimLock = 0.22;
            this.hero.play('hero_attack');
            this.shoot(p.x, p.y, 'arrow');
          } else if (e.src === 'magic') {
            this.heroAnimLock = 0.22;
            this.hero.play('hero_attack');
            this.shoot(p.x, p.y, 'magic_orb');
          } else if (e.src === 'basic') {
            this.heroAnimLock = 0.24;
            this.hero.play('hero_attack');
            if (e.attackType === 'ranged') this.shoot(p.x, p.y, 'arrow');
            else if (e.attackType === 'magic') this.shoot(p.x, p.y, 'magic_orb');
            else this.heroLunge = 14;
          }
          if (e.crit) {
            this.float(p.x, p.y - 20, `${e.amount}!`, '#ffe24a', 26);
            this.cameras.main.shake(100, 0.004);
          } else this.float(p.x, p.y - 20, String(e.amount), '#ffffff', 18);
        } else {
          const v = this.enemies.get(e.from);
          if (e.attackType === 'ranged' && v) {
            const fp = this.enemyPos(e.from);
            this.shootFrom(fp.x, fp.y, heroPos.x, heroPos.y, 'magic_orb', 0xff6b6b);
          } else if (v) {
            v.lunge = -16;
          }
          if (e.miss) this.float(heroPos.x, heroPos.y - 10, 'MISS', '#b8b8b8', 15);
          else {
            this.flash(this.hero, 0xff7777);
            if (this.heroAnimLock <= 0) {
              this.heroAnimLock = 0.16;
              this.hero.play('hero_hurt');
            }
            this.float(heroPos.x, heroPos.y - 10, String(e.amount), '#ff6b6b', 18);
          }
        }
        break;
      }
      case 'heal':
        this.float(heroPos.x, heroPos.y - 20, `+${e.amount}`, '#5dff7a', 20);
        break;
      case 'skill':
        this.float(heroPos.x + 20, heroPos.y - 60, SKILLS[e.id].name, e.id === 'heal' ? '#8dffb0' : '#7fd8ff', 13);
        if (e.id === 'cleave') this.heroLunge = 28;
        else if (e.id === 'arrow_shower') {
          for (let k = 0; k < 4; k++) {
            const tx = this.scale.width * (0.45 + k * 0.12);
            this.shootFrom(this.heroX + 20, 20 + k * 10, tx, this.feetY - 12, 'arrow');
          }
        } else if (e.id === 'thunder_storm') {
          this.cameras.main.flash(140, 140, 210, 255);
        }
        break;
      case 'toast':
        this.float(this.scale.width / 2, this.groundTop - 20, e.text, e.color, 15);
        break;
      case 'drop': {
        const p = this.enemyPos(e.enemyId);
        const chestY = p.y + 10;
        const chest = this.add.image(p.x, chestY, 'loot_chest').setOrigin(0.5, 1).setScale(S * 0.85).setDepth(35);
        this.tweens.add({
          targets: chest,
          y: chestY - 8,
          duration: 180,
          yoyo: true,
          ease: 'Quad.easeOut',
          onComplete: () => {
            this.tweens.add({
              targets: chest,
              alpha: 0,
              duration: 900,
              delay: 250,
              ease: 'Cubic.easeIn',
              onComplete: () => chest.destroy(),
            });
          },
        });
        this.float(p.x, chestY - 22, e.text, e.color, 13);
        break;
      }
      case 'levelup':
        this.cameras.main.flash(250, 255, 240, 150);
        break;
      default: break;
    }
  }

  private shoot(tx: number, ty: number, key: 'arrow' | 'magic_orb' = 'arrow'): void {
    this.shootFrom(this.heroX + 20, this.feetY - 45, tx, ty, key);
  }

  private shootFrom(fx: number, fy: number, tx: number, ty: number, key: 'arrow' | 'magic_orb' = 'arrow', tint?: number): void {
    const a = this.add.image(fx, fy, key).setScale(S * 0.8).setDepth(30);
    if (tint !== undefined) a.setTint(tint);
    if (tx < fx) a.setFlipX(true);
    this.tweens.add({ targets: a, x: tx, y: ty, duration: 140, onComplete: () => a.destroy() });
  }
}
