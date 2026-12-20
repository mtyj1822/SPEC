import Phaser from 'phaser';
import { useGame } from '../../store/gameStore';
import type { Enemy, GameEvent } from '../battleEngine';
import { type EquippedGear } from '../../data/equipment';
import {
  LAYER_ASSETS,
  LAYER_ORDER,
  LAYER_TEMPLATE,
  resolveEquippedLayers,
  type LayerSlotId,
} from '../../data/characterLayers';
import { SKILLS } from '../../data/skills';
import { getChapterBiome, parseFloor, type BiomeId } from '../../data/floors';
import { buildBackgroundTextures, buildSpriteTextures } from '../utils/pixelSprites';

const S = 4; // ขยายพิกเซล
const FONT = '"Chakra Petch", "Noto Sans Thai", sans-serif';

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
  private layerSprites = {} as Record<LayerSlotId, Phaser.GameObjects.Sprite>;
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
    for (const [key, filename] of Object.entries(LAYER_ASSETS)) {
      this.load.spritesheet(key, `${LAYER_TEMPLATE.basePath}/${filename}`, {
        frameWidth: LAYER_TEMPLATE.cellWidth,
        frameHeight: LAYER_TEMPLATE.cellHeight,
      });
    }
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
    const anims = LAYER_TEMPLATE.animations;
    if (!this.anims.exists('hero_idle')) {
      for (const [name, cfg] of Object.entries(anims)) {
        this.anims.create({
          key: `hero_${name}`,
          frames: this.anims.generateFrameNumbers('lyr_body', { frames: [...cfg.frames] }),
          frameRate: cfg.frameRate,
          repeat: cfg.repeat,
        });
      }
    }
    const children: Phaser.GameObjects.Sprite[] = [];
    for (const slotId of LAYER_ORDER) {
      const sp = this.add.sprite(0, 0, 'lyr_body', 0)
        .setOrigin(0.5, 1)
        .setScale(LAYER_TEMPLATE.scale)
        .setVisible(slotId === 'body');
      this.layerSprites[slotId] = sp;
      children.push(sp);
    }
    this.hero = this.layerSprites.body;
    this.heroContainer = this.add.container(0, 0, children).setDepth(11);
    this.hero.play('hero_idle');
    this.syncLayeredGear(useGame.getState().hero.equipped);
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

    // ฮีโร่ (ระบบเลเยอร์ตามแม่แบบ 64x64 8x4 เฟรม)
    this.syncLayeredGear(st.hero.equipped);
    this.heroLunge *= Math.pow(0.001, dt);
    this.heroAnimLock = Math.max(0, this.heroAnimLock - dt);
    // ชดเชยระยะฐานเท้าเล็กน้อยให้เท้าแตะพื้นพอดี
    this.heroContainer.setPosition(this.heroX + this.heroLunge, this.feetY + 6);
    if (b.phase === 'dead') {
      if (this.hero.anims.currentAnim?.key !== 'hero_dead') this.hero.play('hero_dead');
      this.heroContainer.setAlpha(0.75);
    } else {
      this.heroContainer.setAlpha(1);
      if (this.heroAnimLock <= 0) {
        const want = moving ? 'hero_walk' : 'hero_idle';
        if (this.hero.anims.currentAnim?.key !== want) this.hero.play(want);
      }
    }
    this.syncLayerFrames();

    this.syncEnemies(b.enemies, dt);
    const evs = b.events.splice(0);
    for (const e of evs) this.handleEvent(e);
    this.lastEnemyPos.clear();
  }

  private syncLayeredGear(eq: EquippedGear): void {
    const resolved = resolveEquippedLayers(eq);
    const sig = LAYER_ORDER.map((id) => resolved[id] ?? '').join('|');
    if (sig === this.lastGearSig) return;
    this.lastGearSig = sig;
    const frame = this.hero.frame?.name ?? 0;
    for (const slotId of LAYER_ORDER) {
      if (slotId === 'body') continue;
      const sp = this.layerSprites[slotId];
      const texKey = resolved[slotId];
      if (texKey && this.textures.exists(texKey)) {
        sp.setTexture(texKey, frame).setVisible(true);
      } else {
        sp.setVisible(false);
      }
    }
  }

  private syncLayerFrames(): void {
    const frame = this.hero.frame?.name ?? 0;
    for (const slotId of LAYER_ORDER) {
      if (slotId === 'body') continue;
      const sp = this.layerSprites[slotId];
      if (sp.visible) sp.setFrame(frame);
    }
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
            this.heroAnimLock = 0.36;
            this.hero.play('hero_slash');
          } else if (e.src === 'arrow') {
            this.heroAnimLock = 0.34;
            this.hero.play('hero_shoot');
            this.shoot(p.x, p.y, 'arrow');
          } else if (e.src === 'magic') {
            this.heroAnimLock = 0.34;
            this.hero.play('hero_spellcast');
            this.shoot(p.x, p.y, 'magic_orb');
          } else if (e.src === 'basic') {
            if (e.attackType === 'ranged') {
              this.heroAnimLock = 0.34;
              this.hero.play('hero_shoot');
              this.shoot(p.x, p.y, 'arrow');
            } else if (e.attackType === 'magic') {
              this.heroAnimLock = 0.34;
              this.hero.play('hero_spellcast');
              this.shoot(p.x, p.y, 'magic_orb');
            } else {
              this.heroLunge = 14;
              this.heroAnimLock = 0.32;
              this.hero.play('hero_slash');
            }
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
