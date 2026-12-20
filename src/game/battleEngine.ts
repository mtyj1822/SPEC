import { BALANCE } from '../data/balance';
import { deriveStats, expForNext, jobExpForNext, STAT_KEYS, type Derived, type ExtraDerivedBonuses, type StatKey, type Stats } from '../data/stats';
import { ALL_SKILL_IDS, canUpgradeSkill, createDefaultSkillLevels, DEFAULT_EQUIPPED_SKILLS, getPassiveEffects, getSkillLevel, getSkillMult, getSkillResetCost, getUnlockedSkillsForLevel, isSkillId, SKILLS, SKILL_ORDER, type AnySkillId, type SkillId } from '../data/skills';
import { rollRandomAffixes } from '../data/affixes';
import { CRAFT_RECIPES, createEquipInstance, createEquippedGear, createSlotEnhanceLevels, EQUIPMENT, sumEquipmentBonuses, type AttackType, type EquipInstance, type EquipSlot, type EquippedGear, type Rarity, type SlotEnhanceLevels } from '../data/equipment';
import { getAffixTransferRule } from '../data/upgrade';
import { createMaterials, getFloorOreTier, getFloorTier, MATERIAL_IDS, MATERIALS, type MatFamily, type MaterialBag, type MaterialId } from '../data/materials';
import { ALL_MONSTER_KINDS, BOSSES, MONSTERS, scaleBoss, scaleMonster, type MonsterAttackType, type MonsterKind } from '../data/monsters';
import { formatFloor, getFloorBossKind, getFloorQuota, pickFloorMonster } from '../data/floors';
import { healAmount, rollHeroAttack, rollMonsterAttack, type Rng } from '../utils/combat';

// ---------- Types ----------
export interface Hero {
  level: number;
  exp: number;
  jobLevel: number;
  jobExp: number;
  statPoints: number;
  skillPoints: number;
  stats: Stats;
  hp: number;
  mp: number;
  zeny: number;
  potions: number;
  bluePotions: number;
  equipped: EquippedGear;
  slotEnhanceLevels: SlotEnhanceLevels;
  inventory: EquipInstance[];
  materials: MaterialBag;
  unlockedSkills: SkillId[];
  equippedSkills: [SkillId | null, SkillId | null, SkillId | null, SkillId | null];
  skillLevels: Record<string, number>;
}
export interface Settings {
  autoSkill: Record<SkillId, boolean>;
  skillPriority: SkillId[];
  autoPotion: boolean;
  autoRefill: boolean;
  autoBluePotion: boolean;
  autoBlueRefill: boolean;
  redPotionThresholdPct: number;
  bluePotionThresholdPct: number;
  farmLoop: boolean;
  autoChallenge: boolean;
  monthlyPass?: boolean;
}
export interface FloorRecord {
  clearSeconds: number[]; // เฉลี่ย 3 รอบล่าสุด (ใช้ใน M2)
  exp: number;
  zeny: number;
  kills: number;
  clears: number;
}
export interface Progress {
  currentFloor: number;
  highestClearedFloor: number;
  floorRecords: Record<number, FloorRecord>;
  monsterKills: Record<MonsterKind, number>;
}
export interface Enemy {
  id: number;
  kind: MonsterKind;
  name: string;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  flee: number;
  interval: number;
  timer: number;
  exp: number;
  zeny: number;
  attackType: MonsterAttackType;
  attackRange: number;
  moveSpeed: number;
  distance: number; // 0 (ฮีโร่) ถึง 100+ (ขอบขวา)
  isBoss?: boolean;
}
export type GameEvent =
  | { t: 'dmg'; to: 'enemy'; id: number; amount: number; crit: boolean; miss: boolean; src: 'basic' | 'slash' | 'arrow' | 'magic'; attackType?: AttackType }
  | { t: 'dmg'; to: 'hero'; from: number; amount: number; miss: boolean; attackType?: MonsterAttackType }
  | { t: 'heal'; amount: number; src: 'skill' | 'potion' }
  | { t: 'kill'; id: number }
  | { t: 'skill'; id: SkillId }
  | { t: 'toast'; text: string; color: string }
  | { t: 'drop'; enemyId: number; text: string; color: string }
  | { t: 'levelup' }
  | { t: 'floor'; floor: number };

export type LogTone = 'hero' | 'skill' | 'crit' | 'miss' | 'enemy' | 'dodge' | 'heal' | 'potion' | 'kill' | 'reward' | 'level' | 'floor' | 'dead';
export interface BattleLog {
  id: number;
  floor: number;
  time: string;
  text: string;
  tone: LogTone;
}

export type Phase = 'advance' | 'fight' | 'dead';
export interface Battle {
  phase: Phase;
  timer: number;
  bossActive: boolean;
  heroMoving: boolean;
  spawnTimer: number;
  floorTotal: number;
  enemies: Enemy[];
  nextId: number;
  heroTimer: number;
  cd: Record<SkillId, number>;
  potionCd: number;
  bluePotionCd: number;
  berserkTimer: number;
  blessingTimer: number;
  events: GameEvent[];
  logs: BattleLog[];
  nextLogId: number;
  floorTime: number;
  floorKills: number;
  floorExp: number;
  floorZeny: number;
  pendingSave: boolean;
  deaths: number;
}
export interface World {
  hero: Hero;
  settings: Settings;
  progress: Progress;
  battle: Battle;
}

// ---------- Factories ----------
export function createStats(): Stats {
  return Object.fromEntries(STAT_KEYS.map((k) => [k, BALANCE.startStat])) as Stats;
}
export function createHero(): Hero {
  const stats = createStats();
  const equipped = createEquippedGear();
  const slotEnhanceLevels = createSlotEnhanceLevels();
  const d = deriveStats(1, stats, sumEquipmentBonuses(equipped, slotEnhanceLevels));
  return {
    level: 1, exp: 0, jobLevel: 1, jobExp: 0, statPoints: 0, skillPoints: 0, stats, hp: d.maxHp, mp: d.maxMp,
    zeny: BALANCE.startZeny, potions: BALANCE.startPotions, bluePotions: BALANCE.startBluePotions,
    equipped, slotEnhanceLevels, inventory: [], materials: createMaterials(),
    unlockedSkills: getUnlockedSkillsForLevel(1, createDefaultSkillLevels()),
    equippedSkills: [...DEFAULT_EQUIPPED_SKILLS],
    skillLevels: createDefaultSkillLevels(),
  };
}
export function normalizeSkillPriority(raw?: unknown): SkillId[] {
  const valid: SkillId[] = [];
  if (Array.isArray(raw)) {
    for (const id of raw) {
      if (isSkillId(id) && !valid.includes(id)) valid.push(id);
    }
  }
  for (const id of SKILL_ORDER) {
    if (!valid.includes(id)) valid.push(id);
  }
  return valid;
}

export function createSettings(): Settings {
  const autoSkill = Object.fromEntries(ALL_SKILL_IDS.map((id) => [id, true])) as Record<SkillId, boolean>;
  return {
    autoSkill,
    skillPriority: [...SKILL_ORDER],
    autoPotion: true,
    autoRefill: true,
    autoBluePotion: false,
    autoBlueRefill: false,
    redPotionThresholdPct: BALANCE.potionAutoHpPct,
    bluePotionThresholdPct: BALANCE.bluePotionAutoMpPct,
    farmLoop: false,
    autoChallenge: false,
    monthlyPass: false,
  };
}
export function createMonsterKills(): Record<MonsterKind, number> {
  return Object.fromEntries(ALL_MONSTER_KINDS.map((k) => [k, 0])) as Record<MonsterKind, number>;
}
export function createProgress(): Progress {
  return { currentFloor: 1, highestClearedFloor: 0, floorRecords: {}, monsterKills: createMonsterKills() };
}
export function createBattle(): Battle {
  const cd = Object.fromEntries(ALL_SKILL_IDS.map((id) => [id, 0])) as Record<SkillId, number>;
  return {
    phase: 'advance', timer: 0, bossActive: false, heroMoving: true, spawnTimer: 0, floorTotal: 0, enemies: [], nextId: 1, heroTimer: 0,
    cd, potionCd: 0, bluePotionCd: 0, berserkTimer: 0, blessingTimer: 0, events: [], logs: [], nextLogId: 1,
    floorTime: 0, floorKills: 0, floorExp: 0, floorZeny: 0, pendingSave: false, deaths: 0,
  };
}
export function createWorld(): World {
  const w = { hero: createHero(), settings: createSettings(), progress: createProgress(), battle: createBattle() };
  startFloor(w);
  return w;
}

export function derive(h: Hero, berserkActive = false, blessingActive = false): Derived {
  const eq = sumEquipmentBonuses(h.equipped, h.slotEnhanceLevels);
  const passive = getPassiveEffects(h.skillLevels);
  const combined: ExtraDerivedBonuses = { ...eq };
  for (const [k, v] of Object.entries(passive.bonuses) as [keyof ExtraDerivedBonuses, number | undefined][]) {
    if (v) combined[k] = (combined[k] ?? 0) + v;
  }
  const base = deriveStats(h.level, h.stats, combined);
  const defWithKeystone = Math.max(0, Math.floor(base.def * passive.defMult));
  return {
    ...base,
    maxHp: Math.max(1, Math.round(base.maxHp * passive.maxHpMult)),
    def: blessingActive ? Math.floor(defWithKeystone * 1.2) : defWithKeystone,
    aspd: berserkActive ? base.aspd * 1.25 : base.aspd,
    crit: berserkActive ? base.crit + 15 : base.crit,
    hpRegen: blessingActive ? base.hpRegen + 3 : base.hpRegen,
  };
}

export function getHeroAttackType(h: Hero): AttackType {
  const wpn = h.equipped?.weapon;
  return wpn ? (EQUIPMENT[wpn.itemId]?.attackType ?? 'melee') : 'melee';
}

export function getHeroRange(h: Hero): number {
  return getHeroAttackType(h) === 'melee' ? BALANCE.heroMeleeRange : BALANCE.heroRangedRange;
}

/** จำนวนช่องกระเป๋าที่ใช้จริง (อุปกรณ์ + กองวัตถุดิบ/แร่ที่มีจำนวน > 0) */
export function getUsedBagSlots(h: Hero): number {
  const matSlots = MATERIAL_IDS.filter((id) => (h.materials?.[id] ?? 0) > 0).length;
  return h.inventory.length + matSlots;
}

export function getFreeBagSlots(h: Hero): number {
  return Math.max(0, BALANCE.maxBagSlots - getUsedBagSlots(h));
}

function tryAddMaterial(w: World, mid: MaterialId, qty: number, labelPrefix = '', enemyId?: number): boolean {
  if (qty <= 0) return false;
  const h = w.hero;
  const current = h.materials[mid] ?? 0;
  if (current === 0 && getFreeBagSlots(h) <= 0) {
    pushLog(w, `⚠️ กระเป๋าเต็ม (${getUsedBagSlots(h)}/${BALANCE.maxBagSlots}) พลาด ${MATERIALS[mid].name}`, 'miss');
    return false;
  }
  h.materials[mid] = current + qty;
  pushLog(w, `${MATERIALS[mid].icon} ${labelPrefix}${MATERIALS[mid].name} ×${qty}`, 'reward');
  if (enemyId !== undefined) {
    emit(w, {
      t: 'drop',
      enemyId,
      text: `${MATERIALS[mid].icon} ${MATERIALS[mid].name}${qty > 1 ? ` ×${qty}` : ''}`,
      color: '#fde68a',
    });
  }
  return true;
}

const MAX_LOGS = 100;

function formatLogTime(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function pushLog(w: World, text: string, tone: LogTone): void {
  const b = w.battle;
  b.logs.unshift({ id: b.nextLogId++, floor: w.progress.currentFloor, time: formatLogTime(), text, tone });
  if (b.logs.length > MAX_LOGS) b.logs.length = MAX_LOGS;
}

const emit = (w: World, e: GameEvent) => {
  const ev = w.battle.events;
  ev.push(e);
  if (ev.length > 150) ev.splice(0, ev.length - 150);
};

// ---------- Floor flow ----------
export function startFloor(w: World, keepKills = false, rng: Rng = Math.random): void {
  const { hero: h, settings: s, progress: p, battle: b } = w;
  p.currentFloor = Math.min(Math.max(1, p.currentFloor), BALANCE.m1MaxFloor);
  if (s.autoRefill && h.potions < BALANCE.refillTarget) {
    const n = Math.min(BALANCE.refillTarget - h.potions, Math.floor(h.zeny / BALANCE.potionPrice));
    if (n > 0) {
      h.potions += n;
      h.zeny -= n * BALANCE.potionPrice;
      emit(w, { t: 'toast', text: `ซื้อ Red Potion ×${n}`, color: '#ff9aa8' });
      pushLog(w, `🧪 เติม Red Potion ×${n} (-${n * BALANCE.potionPrice} Zold)`, 'potion');
    }
  }
  if (s.autoBlueRefill && h.bluePotions < BALANCE.bluePotionRefillTarget) {
    const n = Math.min(BALANCE.bluePotionRefillTarget - h.bluePotions, Math.floor(h.zeny / BALANCE.bluePotionPrice));
    if (n > 0) {
      h.bluePotions += n;
      h.zeny -= n * BALANCE.bluePotionPrice;
      emit(w, { t: 'toast', text: `ซื้อ Blue Potion ×${n}`, color: '#7fd8ff' });
      pushLog(w, `💧 เติม Blue Potion ×${n} (-${n * BALANCE.bluePotionPrice} Zold)`, 'potion');
    }
  }
  if (!keepKills) {
    b.floorTime = 0; b.floorKills = 0; b.floorExp = 0; b.floorZeny = 0;
  }
  b.bossActive = false;
  b.heroTimer = 0;
  emit(w, { t: 'floor', floor: p.currentFloor });
  if (!keepKills) pushLog(w, `🏰 เข้าสู่ชั้น ${formatFloor(p.currentFloor)} (โควตา ${getFloorQuota(p.currentFloor)} ตัว)`, 'floor');
  spawnFloorMonsters(w, rng);
}

function makeEnemy(w: World, kind: MonsterKind, distance: number = BALANCE.fieldDistance): Enemy {
  const b = w.battle;
  const m = scaleMonster(kind, w.progress.currentFloor);
  return {
    id: b.nextId++, kind: m.kind, name: m.name, hp: m.hp, maxHp: m.hp, atk: m.atk, def: m.def, flee: m.flee,
    interval: m.interval, timer: 0, exp: m.exp, zeny: m.zeny,
    attackType: m.attackType, attackRange: m.attackRange, moveSpeed: m.moveSpeed, distance,
  };
}

function makeBoss(w: World): Enemy {
  const b = w.battle;
  const kind = getFloorBossKind(w.progress.currentFloor);
  const m = scaleBoss(kind, w.progress.currentFloor);
  return {
    id: b.nextId++, kind: m.kind, name: m.name, hp: m.hp, maxHp: m.hp, atk: m.atk, def: m.def, flee: m.flee,
    interval: m.interval, timer: 0, exp: m.exp, zeny: m.zeny,
    attackType: m.attackType, attackRange: m.attackRange, moveSpeed: m.moveSpeed, distance: BALANCE.fieldDistance, isBoss: true,
  };
}

/** ปล่อยมอนปกติเข้าฉากเริ่มต้นสูงสุด maxOnField ตัว ที่เหลือสุ่มเติมเข้ามาเรื่อย ๆ */
function spawnFloorMonsters(w: World, rng: Rng): void {
  const b = w.battle;
  b.floorTotal = getFloorQuota(w.progress.currentFloor);
  b.enemies = [];
  for (let i = 0; i < BALANCE.maxOnField; i++) {
    b.enemies.push(makeEnemy(w, pickFloorMonster(w.progress.currentFloor, rng), 78 + i * 11));
  }
  b.enemies.sort((a, c) => a.distance - c.distance);
  b.spawnTimer = BALANCE.spawnDelay;
  b.phase = 'advance';
  b.heroMoving = true;
  b.timer = BALANCE.advanceTime;
}

/** ท้าทายบอสประจำชั้น (ต้องตีครบโควตาของชั้นก่อน) */
export function challengeBoss(w: World): boolean {
  const b = w.battle;
  if (b.phase === 'dead' || b.bossActive || b.floorKills < b.floorTotal) return false;
  const boss = makeBoss(w);
  b.bossActive = true;
  b.enemies = [boss];
  b.heroTimer = 0;
  b.phase = 'advance';
  b.timer = BALANCE.advanceTime;
  emit(w, { t: 'toast', text: `👑 บอสชั้น ${formatFloor(w.progress.currentFloor)}: ${boss.name}!`, color: '#ffd24c' });
  pushLog(w, `👑 ท้าทายบอสประจำชั้น ${formatFloor(w.progress.currentFloor)}: ${boss.name} (HP ${boss.maxHp})`, 'floor');
  return true;
}

/** เปลี่ยนชั้นที่กำลังฟาร์ม (เลือกได้เฉพาะชั้นที่ปลดล็อกแล้ว: 1 ถึง highestClearedFloor + 1) */
export function selectFloor(w: World, floor: number, rng: Rng = Math.random): boolean {
  const maxUnlocked = Math.min(BALANCE.m1MaxFloor, w.progress.highestClearedFloor + 1);
  const target = Math.floor(floor);
  if (!Number.isFinite(target) || target < 1 || target > maxUnlocked) return false;
  if (target === w.progress.currentFloor) return false;
  w.progress.currentFloor = target;
  w.battle.pendingSave = true;
  startFloor(w, false, rng);
  return true;
}

export function syncUnlockedSkills(h: Hero): SkillId[] {
  const expected = getUnlockedSkillsForLevel(h.level, h.skillLevels);
  const newlyUnlocked: SkillId[] = [];
  for (const id of expected) {
    if (!h.unlockedSkills.includes(id)) {
      h.unlockedSkills.push(id);
      newlyUnlocked.push(id);
    }
  }
  h.unlockedSkills = h.unlockedSkills.filter((id) => expected.includes(id));
  return newlyUnlocked;
}

function addExp(w: World, amount: number): void {
  const h = w.hero;
  h.exp += amount;
  let leveled = false;
  while (h.exp >= expForNext(h.level)) {
    h.exp -= expForNext(h.level);
    h.level++;
    h.statPoints += BALANCE.statPointsPerLevel;
    leveled = true;
  }
  if (leveled) {
    const newly = syncUnlockedSkills(h);
    const d = derive(h, w.battle.berserkTimer > 0);
    h.hp = d.maxHp; h.mp = d.maxMp; // เลเวลอัปฟื้นเต็ม
    emit(w, { t: 'levelup' });
    emit(w, { t: 'toast', text: `LEVEL UP! Lv.${h.level}`, color: '#ffe36b' });
    pushLog(w, `⭐ LEVEL UP! เป็น Lv.${h.level} (ฟื้น HP/MP เต็ม)`, 'level');
    for (const sid of newly) {
      pushLog(w, `⚡ ปลดล็อกสกิลใหม่: ${SKILLS[sid].name}`, 'skill');
    }
  }
}

function addJobExp(w: World, amount: number): void {
  if (amount <= 0) return;
  const h = w.hero;
  h.jobExp += amount;
  let jobLeveled = false;
  while (h.jobExp >= jobExpForNext(h.jobLevel)) {
    h.jobExp -= jobExpForNext(h.jobLevel);
    h.jobLevel++;
    h.skillPoints += BALANCE.skillPointsPerJobLevel;
    jobLeveled = true;
  }
  if (jobLeveled) {
    emit(w, { t: 'toast', text: `JOB UP! Job Lv.${h.jobLevel} (+1 แต้มสกิล)`, color: '#a7f3d0' });
    pushLog(w, `✨ Job Lv.${h.jobLevel}! ได้รับ +${BALANCE.skillPointsPerJobLevel} Skill Point`, 'level');
  }
}

function clearFloor(w: World, rng: Rng): void {
  const { progress: p, battle: b, settings: s } = w;
  const cleared = p.currentFloor;
  p.highestClearedFloor = Math.max(p.highestClearedFloor, cleared);
  const rec = p.floorRecords[cleared] ?? { clearSeconds: [], exp: 0, zeny: 0, kills: 0, clears: 0 };
  rec.clearSeconds = [...rec.clearSeconds, b.floorTime].slice(-BALANCE.floorRecordKeep);
  rec.exp = b.floorExp; rec.zeny = b.floorZeny; rec.kills = b.floorKills; rec.clears++;
  p.floorRecords[cleared] = rec;
  if (!s.farmLoop) p.currentFloor = Math.min(cleared + 1, BALANCE.m1MaxFloor);
  b.pendingSave = true;
  emit(w, { t: 'toast', text: `🏆 เคลียร์ชั้น ${formatFloor(cleared)}!`, color: '#9dffb0' });
  pushLog(w, `🏆 โค่นบอสและเคลียร์ชั้น ${formatFloor(cleared)} สำเร็จ!`, 'reward');
  startFloor(w, false, rng);
}

function heroDie(w: World): void {
  const b = w.battle;
  const diedToBoss = b.bossActive;
  b.phase = 'dead';
  b.timer = BALANCE.deathDelay;
  b.bossActive = false;
  b.deaths++;
  b.enemies = [];
  b.pendingSave = true;
  if (diedToBoss && w.settings.autoChallenge) {
    w.settings.autoChallenge = false;
    pushLog(w, '⚠️ ปิด Auto ท้าทายบอสชั่วคราวหลังพ่ายแพ้บอส', 'dead');
  }
  pushLog(w, `☠️ คุณพ่ายแพ้! ฟื้นคืนชีพที่ชั้น ${formatFloor(w.progress.currentFloor)} ใน ${BALANCE.deathDelay} วินาที`, 'dead');
}

function respawn(w: World, rng: Rng): void {
  const d = derive(w.hero);
  w.hero.hp = d.maxHp; w.hero.mp = d.maxMp;
  startFloor(w, true, rng);
}

// ---------- Combat actions ----------
function killEnemy(w: World, e: Enemy, rng: Rng): void {
  const b = w.battle;
  const i = b.enemies.indexOf(e);
  if (i >= 0) b.enemies.splice(i, 1);
  if (!e.isBoss) {
    b.floorKills++;
    if (b.floorKills === b.floorTotal) {
      emit(w, { t: 'toast', text: '🔥 ครบโควตา! ท้าทายบอสได้แล้ว', color: '#ffd24c' });
      pushLog(w, `🔥 ตีครบ ${b.floorTotal} ตัวแล้ว! กดปุ่ม "ท้าทายบอส" เพื่อขึ้นชั้นถัดไป`, 'floor');
    }
  }
  // รับรางวัล EXP / Job EXP 100% ทุกตัว
  w.progress.monsterKills[e.kind] = (w.progress.monsterKills[e.kind] ?? 0) + 1;
  b.floorExp += e.exp;
  emit(w, { t: 'kill', id: e.id });
  addExp(w, e.exp);
  addJobExp(w, Math.max(1, Math.round(e.exp * BALANCE.jobExpRatio)));

  // คำนวณ Zold ตามความต่างเลเวล (ถ้าห่างจากเลเวลมอนสเตอร์มากๆ ลดลงแต่ไม่ถึง 0)
  const monsterLevel = Math.max(1, w.progress.currentFloor);
  const levelDiff = w.hero.level - monsterLevel;
  const zenyMult = levelDiff <= 5 ? 1 : Math.max(0.1, 1 - (levelDiff - 5) * 0.05);
  const zenyAmount = e.zeny > 0 ? Math.max(1, Math.round(e.zeny * zenyMult)) : 0;

  const sourceDef = e.isBoss ? BOSSES[e.kind] : MONSTERS[e.kind];
  const rates = sourceDef?.dropRates;
  const redRate = rates?.redPotion ?? BALANCE.potionDropRate;
  const blueRate = rates?.bluePotion ?? BALANCE.bluePotionDropRate;
  const floorTier = getFloorTier(w.progress.currentFloor);
  const oreTier = getFloorOreTier(w.progress.currentFloor);
  const famMatch = e.kind.match(/^tm_(wood|iron|sinew|gem|cloth|leather|feather)_t\d+$/)?.[1] as MatFamily | undefined;
  const allFams: MatFamily[] = ['wood', 'iron', 'sinew', 'gem', 'cloth', 'leather', 'feather'];
  const dropFam = famMatch ?? allFams[Math.floor(rng() * allFams.length) % allFams.length];
  const craftId = `mat_${dropFam}_t${floorTier}` as MaterialId;
  const oreId = (rng() < 0.5 ? `ore_ori_t${oreTier}` : `ore_eru_t${oreTier}`) as MaterialId;

  // สุ่มดรอปอื่น ๆ นอกจาก EXP เพียง 1 อย่าง (มีโอกาสไม่ดรอปอะไรเลย)
  const customDrops = sourceDef?.customDrops ?? [];
  const candidates: Array<{ prob: number; grant: () => void }> = [];
  for (const cd of customDrops) {
    if (cd.rate > 0 && cd.itemId in MATERIALS) {
      candidates.push({
        prob: cd.rate,
        grant: () => tryAddMaterial(w, cd.itemId as MaterialId, 1, 'ดรอปเฉพาะตัว: ', e.id),
      });
    }
  }
  if (zenyAmount > 0) {
    candidates.push({
      prob: e.isBoss ? 0.30 : 0.45,
      grant: () => {
        b.floorZeny += zenyAmount;
        w.hero.zeny += zenyAmount;
        pushLog(w, `${e.isBoss ? '👑' : '💀'} กำจัด ${e.name} +${e.exp} EXP, +${zenyAmount} Zold`, e.isBoss ? 'reward' : 'kill');
      },
    });
  }
  if (e.isBoss) {
    candidates.push(
      { prob: 0.20, grant: () => tryAddMaterial(w, 'mat_transfer_boss', 1, 'ได้รับ ', e.id) },
      { prob: 0.18, grant: () => tryAddMaterial(w, craftId, 2, 'ได้รับ ', e.id) },
      { prob: 0.12, grant: () => tryAddMaterial(w, 'mat_enhance', 2, 'ได้รับ ', e.id) },
      { prob: 0.08, grant: () => tryAddMaterial(w, oreId, 1, 'ได้รับ ', e.id) },
      { prob: rates?.bossProtection ?? 0.07, grant: () => tryAddMaterial(w, 'mat_protection', 1, 'ได้รับ ', e.id) },
    );
  } else {
    candidates.push(
      { prob: 0.18, grant: () => tryAddMaterial(w, craftId, 1, 'ได้รับ ', e.id) },
      { prob: 0.12, grant: () => tryAddMaterial(w, 'mat_enhance', 1, 'ได้รับ ', e.id) },
      {
        prob: redRate,
        grant: () => {
          w.hero.potions++;
          emit(w, { t: 'drop', enemyId: e.id, text: '🧪 Red Potion', color: '#ff9aa8' });
          pushLog(w, '🧪 ดรอป Red Potion ×1', 'potion');
        },
      },
      {
        prob: blueRate,
        grant: () => {
          w.hero.bluePotions++;
          emit(w, { t: 'drop', enemyId: e.id, text: '💧 Blue Potion', color: '#7fd8ff' });
          pushLog(w, '💧 ดรอป Blue Potion ×1', 'potion');
        },
      },
      { prob: 0.05, grant: () => tryAddMaterial(w, oreId, 1, 'ได้รับ ', e.id) },
    );
  }

  let acc = 0;
  const roll = rng();
  let dropped = false;
  for (const c of candidates) {
    acc += c.prob;
    if (roll < acc) {
      c.grant();
      dropped = true;
      break;
    }
  }
  if (!dropped) {
    pushLog(w, `${e.isBoss ? '👑' : '💀'} กำจัด ${e.name} +${e.exp} EXP`, e.isBoss ? 'reward' : 'kill');
  }
}

function strike(w: World, target: Enemy, power: number, mult: number, src: 'basic' | 'slash' | 'arrow' | 'magic', rng: Rng, attackType?: AttackType, skillLabel?: string): void {
  const d = derive(w.hero, w.battle.berserkTimer > 0, w.battle.blessingTimer > 0);
  const passive = getPassiveEffects(w.hero.skillLevels);
  const r = rollHeroAttack({ power, mult, def: target.def, hit: d.hit, flee: target.flee, crit: d.crit, critDmg: d.critDmg }, rng);
  emit(w, { t: 'dmg', to: 'enemy', id: target.id, amount: r.dmg, crit: r.crit, miss: r.miss, src, attackType });
  const label = skillLabel ?? (src === 'slash' ? 'ฟันพลังช้างสาร' : src === 'arrow' ? 'ยิงธนูเบิ้ล' : src === 'magic' ? 'เวทมนตร์' : 'โจมตี');
  if (r.miss) pushLog(w, `💨 ${label}ใส่ ${target.name} พลาด (MISS)`, 'miss');
  else if (r.crit) pushLog(w, `💥 ${label} ${target.name} คริติคอล! ${r.dmg}`, 'crit');
  else pushLog(w, `${src === 'basic' ? '🗡️' : '⚡'} ${label} ${target.name} ${r.dmg}`, src === 'basic' ? 'hero' : 'skill');
  if (!r.miss) {
    if (passive.meleeLifestealPct > 0 && (src === 'slash' || attackType === 'melee') && r.dmg > 0) {
      const steal = Math.max(1, Math.round(r.dmg * passive.meleeLifestealPct));
      w.hero.hp = Math.min(d.maxHp, w.hero.hp + steal);
    }
    target.hp -= r.dmg;
    if (target.hp <= 0) killEnemy(w, target, rng);
  }
}

export function castSkill(w: World, id: SkillId, rng: Rng, manual = false): boolean {
  const { hero: h, battle: b } = w;
  const def = SKILLS[id];
  if (!def) return false;
  const lv = getSkillLevel(h.skillLevels, id);
  if (lv <= 0) return false;
  const passive = getPassiveEffects(h.skillLevels);
  const isMagicSkill = def.effect === 'magic' || def.effect === 'aoe_magic';
  const mpCost = isMagicSkill ? Math.round(def.mp * passive.magicMpCostMult) : def.mp;
  if (b.phase !== 'fight' || b.cd[id] > 0 || h.mp < mpCost) return false;
  const d = derive(h, b.berserkTimer > 0, b.blessingTimer > 0);
  if (def.effect === 'heal') {
    if (h.hp >= d.maxHp) return false;
  } else if (def.effect !== 'buff' && def.effect !== 'blessing') {
    if (b.enemies.length === 0) return false;
    const front = b.enemies[0];
    if (def.effect === 'melee' && front.distance > BALANCE.heroMeleeRange) return false;
    if (def.effect === 'aoe_melee' && !b.enemies.some((e) => e.distance <= BALANCE.heroMeleeRange + 8)) return false;
    if ((def.effect === 'ranged' || def.effect === 'magic') && front.distance > BALANCE.heroRangedRange) return false;
  }
  h.mp -= mpCost;
  b.cd[id] = def.cooldown * (1 - d.cdr / 100);
  emit(w, { t: 'skill', id });
  const scaledMult = getSkillMult(def, lv);
  if (def.effect === 'heal') {
    const amt = healAmount(d.maxHp, d.matk, h.stats.vit) * scaledMult * passive.healPowerMult;
    const real = Math.min(amt, d.maxHp - h.hp);
    h.hp += real;
    emit(w, { t: 'heal', amount: Math.max(1, Math.round(real)), src: 'skill' });
    pushLog(w, `💚 ปฐมพยาบาล ฟื้น +${Math.max(1, Math.round(real))} HP`, 'heal');
  } else if (def.effect === 'buff') {
    b.berserkTimer = (def.duration ?? 8) + Math.max(0, lv - 1);
    emit(w, { t: 'toast', text: `💢 ${def.name}!`, color: '#ff9a4c' });
    pushLog(w, `💢 เปิดใช้งาน ${def.name} (${b.berserkTimer} วิ: ASPD +25%, CRIT +15%)`, 'skill');
  } else if (def.effect === 'blessing') {
    b.blessingTimer = (def.duration ?? 10) + Math.max(0, lv - 1);
    emit(w, { t: 'toast', text: `🛡️ ${def.name}!`, color: '#8dffb0' });
    pushLog(w, `🛡️ เปิดใช้งาน ${def.name} (${b.blessingTimer} วิ: DEF +20%, ฟื้น HP)`, 'skill');
  } else if (def.effect === 'aoe_magic') {
    const mult = scaledMult * passive.magicSkillMult;
    const targets = [...b.enemies];
    for (const t of targets) {
      strike(w, t, d.matk, mult, 'magic', rng, 'magic', def.name);
    }
  } else if (def.effect === 'aoe_ranged') {
    const targets = [...b.enemies];
    for (const t of targets) {
      strike(w, t, d.atk, scaledMult, 'arrow', rng, 'ranged', def.name);
    }
  } else if (def.effect === 'aoe_melee') {
    const targets = b.enemies.filter((e) => e.distance <= BALANCE.heroMeleeRange + 8);
    for (const t of targets) {
      strike(w, t, d.atk, scaledMult, 'slash', rng, 'melee', def.name);
    }
  } else if (def.effect === 'magic') {
    const t = b.enemies[0];
    if (t) strike(w, t, d.matk, scaledMult * passive.magicSkillMult, 'magic', rng, 'magic', def.name);
  } else {
    const power = d.atk;
    for (let i = 0; i < def.hits; i++) {
      const t = b.enemies[0];
      if (!t) break;
      strike(w, t, power, scaledMult, id === 'slash' ? 'slash' : 'arrow', rng, undefined, def.name);
    }
  }
  void manual;
  return true;
}

function usePotion(w: World): void {
  const { hero: h, battle: b } = w;
  const d = derive(h, b.berserkTimer > 0);
  const real = Math.min(BALANCE.potionHeal, d.maxHp - h.hp);
  h.potions--;
  b.potionCd = BALANCE.potionCooldown;
  h.hp += real;
  emit(w, { t: 'heal', amount: Math.round(real), src: 'potion' });
  pushLog(w, `🧪 ใช้ Red Potion ฟื้น +${Math.round(real)} HP`, 'potion');
}

function useBluePotion(w: World): void {
  const { hero: h, battle: b } = w;
  const d = derive(h, b.berserkTimer > 0);
  const real = Math.min(BALANCE.bluePotionHeal, d.maxMp - h.mp);
  h.bluePotions--;
  b.bluePotionCd = BALANCE.bluePotionCooldown;
  h.mp += real;
  emit(w, { t: 'toast', text: `+${Math.round(real)} MP`, color: '#7fd8ff' });
  pushLog(w, `💧 ใช้ Blue Potion ฟื้น +${Math.round(real)} MP`, 'potion');
}

export function allocateStat(h: Hero, key: StatKey): boolean {
  if (h.statPoints <= 0 || h.stats[key] >= BALANCE.maxStat) return false;
  h.statPoints--;
  h.stats = { ...h.stats, [key]: h.stats[key] + 1 };
  return true; // Max HP/MP เพิ่ม ค่าปัจจุบันคงเดิม
}

function clampHeroVitals(h: Hero): void {
  const d = derive(h);
  h.hp = Math.min(Math.max(1, h.hp), d.maxHp);
  h.mp = Math.min(Math.max(0, h.mp), d.maxMp);
}

/** สวมใส่อุปกรณ์จากกระเป๋า (สลับกับชิ้นเดิมในช่องเดียวกันอัตโนมัติ) */
export function equipItem(w: World, bagIndex: number): boolean {
  const h = w.hero;
  if (bagIndex < 0 || bagIndex >= h.inventory.length) return false;
  const inst = h.inventory[bagIndex];
  const def = EQUIPMENT[inst.itemId];
  if (!def) return false;
  const prev = h.equipped[def.slot];
  h.equipped = { ...h.equipped, [def.slot]: inst };
  if (prev) h.inventory[bagIndex] = prev;
  else h.inventory.splice(bagIndex, 1);
  clampHeroVitals(h);
  w.battle.pendingSave = true;
  pushLog(w, `🛡️ สวมใส่ ${def.name}`, 'reward');
  return true;
}

/** ถอดอุปกรณ์ที่สวมใส่อยู่กลับเข้ากระเป๋า */
export function unequipItem(w: World, slot: EquipSlot): boolean {
  const h = w.hero;
  const inst = h.equipped[slot];
  if (!inst || getFreeBagSlots(h) <= 0) return false;
  h.equipped = { ...h.equipped, [slot]: null };
  h.inventory.push(inst);
  clampHeroVitals(h);
  w.battle.pendingSave = true;
  pushLog(w, `🎒 ถอด ${EQUIPMENT[inst.itemId].name}`, 'hero');
  return true;
}

/** ขายอุปกรณ์จากกระเป๋ารับ Zeny */
export function sellItem(w: World, bagIndex: number): number {
  const h = w.hero;
  if (bagIndex < 0 || bagIndex >= h.inventory.length) return 0;
  const [inst] = h.inventory.splice(bagIndex, 1);
  const def = EQUIPMENT[inst.itemId];
  if (!def) return 0;
  h.zeny += def.sellPrice;
  w.battle.pendingSave = true;
  pushLog(w, `🪙 ขาย ${def.name} (+${def.sellPrice} Zold)`, 'reward');
  return def.sellPrice;
}

/** ขายด่วนอุปกรณ์ที่ยังไม่ได้ตีบวกตามระดับความหายากที่เลือก */
export function sellItemsByRarity(w: World, rarities: Rarity[] | 'common' | 'uncommon'): { count: number; zeny: number } {
  const h = w.hero;
  const allowed = Array.isArray(rarities)
    ? new Set<Rarity>(rarities)
    : rarities === 'common'
      ? new Set<Rarity>(['common'])
      : new Set<Rarity>(['common', 'uncommon']);
  let count = 0;
  let zeny = 0;
  const kept: EquipInstance[] = [];
  for (const inst of h.inventory) {
    const def = EQUIPMENT[inst.itemId];
    const upgraded = inst.enhanceLevel > 0 || inst.refineLevel > 0;
    if (def && !upgraded && allowed.has(def.rarity)) {
      count++;
      zeny += def.sellPrice;
    } else {
      kept.push(inst);
    }
  }
  if (count === 0) return { count: 0, zeny: 0 };
  h.inventory = kept;
  h.zeny += zeny;
  w.battle.pendingSave = true;
  pushLog(w, `🪙 ขายด่วน ${count} ชิ้น (+${zeny} Zold)`, 'reward');
  return { count, zeny };
}

/** คำนวณวัสดุมอนสเตอร์ที่ได้จากการย่อยอุปกรณ์ตาม rarity (ไม่ดรอป Ori/Eru) */
export function rollSalvageRewards(rarity: Rarity, rng: Rng): Partial<Record<MaterialId, number>> {
  const rewards: Partial<Record<MaterialId, number>> = {};
  if (rarity === 'common') {
    const cfg = BALANCE.salvageRewards.common;
    rewards[cfg.matId] = cfg.qty;
  } else if (rarity === 'uncommon') {
    const cfg = BALANCE.salvageRewards.uncommon;
    rewards[cfg.matId] = cfg.qty;
    if (rng() < cfg.bonusChance) {
      rewards[cfg.bonusMatId] = (rewards[cfg.bonusMatId] ?? 0) + cfg.bonusQty;
    }
  } else {
    const cfg = BALANCE.salvageRewards.rare;
    rewards[cfg.matId] = cfg.qty;
  }
  return rewards;
}

function formatMaterialRewardSummary(materials: Partial<Record<MaterialId, number>>): string {
  return (Object.entries(materials) as [MaterialId, number][])
    .filter(([, qty]) => qty > 0)
    .map(([id, qty]) => `${MATERIALS[id].icon} ${MATERIALS[id].name} ×${qty}`)
    .join(', ');
}

/** ย่อยอุปกรณ์ 1 ชิ้นจากกระเป๋าเป็นวัสดุมอนสเตอร์ (ห้ามย่อยของที่ตีบวกแล้ว) */
export function salvageItem(
  w: World,
  bagIndex: number,
  rng: Rng = Math.random,
): { ok: boolean; materials: Partial<Record<MaterialId, number>> } {
  const h = w.hero;
  if (bagIndex < 0 || bagIndex >= h.inventory.length) return { ok: false, materials: {} };
  const inst = h.inventory[bagIndex];
  if (inst.enhanceLevel > 0 || inst.refineLevel > 0) return { ok: false, materials: {} };
  const def = EQUIPMENT[inst.itemId];
  if (!def) return { ok: false, materials: {} };

  h.inventory.splice(bagIndex, 1);
  const materials = rollSalvageRewards(def.rarity, rng);
  for (const [id, qty] of Object.entries(materials) as [MaterialId, number][]) {
    if (qty > 0) h.materials[id] = (h.materials[id] ?? 0) + qty;
  }
  w.battle.pendingSave = true;
  pushLog(w, `🔨 ย่อย ${def.name} ได้รับ ${formatMaterialRewardSummary(materials)}`, 'reward');
  return { ok: true, materials };
}

/** ย่อยด่วนอุปกรณ์ที่ยังไม่ได้ตีบวกตามระดับความหายากที่เลือก */
export function salvageItemsByRarity(
  w: World,
  rarities: Rarity[],
  rng: Rng = Math.random,
): { count: number; materials: Partial<Record<MaterialId, number>> } {
  const h = w.hero;
  const allowed = new Set<Rarity>(rarities);
  let count = 0;
  const totalMaterials: Partial<Record<MaterialId, number>> = {};
  const kept: EquipInstance[] = [];

  for (const inst of h.inventory) {
    const def = EQUIPMENT[inst.itemId];
    const upgraded = inst.enhanceLevel > 0 || inst.refineLevel > 0;
    if (def && !upgraded && allowed.has(def.rarity)) {
      count++;
      const rolled = rollSalvageRewards(def.rarity, rng);
      for (const [id, qty] of Object.entries(rolled) as [MaterialId, number][]) {
        if (qty > 0) {
          totalMaterials[id] = (totalMaterials[id] ?? 0) + qty;
          h.materials[id] = (h.materials[id] ?? 0) + qty;
        }
      }
    } else {
      kept.push(inst);
    }
  }

  if (count === 0) return { count: 0, materials: {} };
  h.inventory = kept;
  w.battle.pendingSave = true;
  pushLog(w, `🔨 ย่อยด่วน ${count} ชิ้น ได้รับ ${formatMaterialRewardSummary(totalMaterials)}`, 'reward');
  return { count, materials: totalMaterials };
}

/** คราฟต์อุปกรณ์ตามสูตร 210 สูตร (T2–T10 ใช้ T(n-1) จำนวน n ชิ้น, สุ่ม 3 Affix, สืบทอด Refine) */
export function craftItem(
  w: World,
  recipeId: string,
  rng: Rng = Math.random,
): { ok: boolean; item?: EquipInstance; reason?: string } {
  const recipe = CRAFT_RECIPES[recipeId];
  if (!recipe) return { ok: false, reason: 'ไม่พบสูตรคราฟต์' };
  const h = w.hero;

  if ((h.materials[recipe.primaryMatId] ?? 0) < recipe.primaryMatQty) {
    return { ok: false, reason: `${MATERIALS[recipe.primaryMatId].name} ไม่พอ` };
  }
  if ((h.materials[recipe.secondaryMatId] ?? 0) < recipe.secondaryMatQty) {
    return { ok: false, reason: `${MATERIALS[recipe.secondaryMatId].name} ไม่พอ` };
  }
  if (h.zeny < recipe.zoldCost) {
    return { ok: false, reason: 'Zold ไม่พอ' };
  }

  const prevIndices: number[] = [];
  if (recipe.requiredPrevItemId && recipe.requiredPrevCount > 0) {
    for (let i = 0; i < h.inventory.length; i++) {
      if (h.inventory[i].itemId === recipe.requiredPrevItemId) {
        prevIndices.push(i);
      }
    }
    if (prevIndices.length < recipe.requiredPrevCount) {
      const prevName = EQUIPMENT[recipe.requiredPrevItemId]?.name ?? recipe.requiredPrevItemId;
      return { ok: false, reason: `ต้องมี ${prevName} ในกระเป๋า ${recipe.requiredPrevCount} ชิ้น` };
    }
  }

  if (recipe.requiredPrevCount === 0 && getFreeBagSlots(h) <= 0) {
    return { ok: false, reason: 'กระเป๋าเต็ม' };
  }

  // เลือกชิ้นที่ Refine สูงสุดมาใช้ก่อนเพื่อสืบทอด max(0, old_refine - 1)
  prevIndices.sort((a, b) => h.inventory[b].refineLevel - h.inventory[a].refineLevel);
  const consumedSet = new Set(prevIndices.slice(0, recipe.requiredPrevCount));
  let maxOldRefine = 0;
  for (const idx of consumedSet) {
    maxOldRefine = Math.max(maxOldRefine, h.inventory[idx].refineLevel);
  }
  const newRefine = recipe.tier === 1 ? 0 : Math.max(0, maxOldRefine - 1);

  h.inventory = h.inventory.filter((_, idx) => !consumedSet.has(idx));
  h.materials[recipe.primaryMatId] = (h.materials[recipe.primaryMatId] ?? 0) - recipe.primaryMatQty;
  h.materials[recipe.secondaryMatId] = (h.materials[recipe.secondaryMatId] ?? 0) - recipe.secondaryMatQty;
  h.zeny -= recipe.zoldCost;

  const newItem = createEquipInstance(recipe.resultItemId, 0, newRefine);
  newItem.affixes = rollRandomAffixes(recipe.tier, rng, 3);
  h.inventory.push(newItem);
  w.battle.pendingSave = true;
  pushLog(w, `🔨 คราฟต์ ${recipe.name}${newRefine > 0 ? ` R+${newRefine}` : ''} สำเร็จ!`, 'reward');
  return { ok: true, item: newItem };
}

/** ย้ายออฟชัน (Affix Transfer — แบบ B: Target & Donor ต้องถอดอยู่ในกระเป๋าและ Tier ตรงกัน) */
export function transferAffix(
  w: World,
  targetBagIdx: number,
  donorBagIdx: number,
  rng: Rng = Math.random,
): { ok: boolean; success: boolean; reason?: string; logText: string } {
  const h = w.hero;
  if (targetBagIdx === donorBagIdx) {
    return { ok: false, success: false, reason: 'Target และ Donor ต้องเป็นคนละชิ้น', logText: 'เลือกไอเทมซ้ำกัน' };
  }
  const target = h.inventory[targetBagIdx];
  const donor = h.inventory[donorBagIdx];
  if (!target || !donor) {
    return { ok: false, success: false, reason: 'ต้องถอด Target และ Donor ลงกระเป๋าก่อน', logText: 'ไม่พบไอเทมในกระเป๋า' };
  }
  const tDef = EQUIPMENT[target.itemId];
  const dDef = EQUIPMENT[donor.itemId];
  if (!tDef?.tier || !dDef?.tier || tDef.tier !== dDef.tier) {
    return { ok: false, success: false, reason: 'อุปกรณ์ทั้งคู่ต้องมี Tier ตรงกัน', logText: 'Tier ไม่ตรงกัน' };
  }
  if (!donor.affixes || donor.affixes.length === 0) {
    return { ok: false, success: false, reason: 'Donor ไม่มี Affix ให้ย้าย', logText: 'Donor ไม่มี Affix' };
  }

  const rule = getAffixTransferRule(tDef.tier);
  if ((h.materials[rule.materialId] ?? 0) < rule.materialCount) {
    return { ok: false, success: false, reason: `${MATERIALS[rule.materialId].name} ไม่พอ`, logText: 'วัสดุไม่พอ' };
  }
  if (h.zeny < rule.zoldCost) {
    return { ok: false, success: false, reason: 'Zold ไม่พอ', logText: 'Zold ไม่พอ' };
  }

  h.materials[rule.materialId] = (h.materials[rule.materialId] ?? 0) - rule.materialCount;
  h.zeny -= rule.zoldCost;

  const success = rng() * 100 < rule.successPct;
  const copiedAffixes = donor.affixes.map((a) => ({ ...a }));
  h.inventory = h.inventory.filter((_, idx) => idx !== donorBagIdx);

  if (success) {
    target.affixes = copiedAffixes;
    const logText = `🔮 ย้าย Affix ใส่ ${tDef.name} สำเร็จ! (Donor ถูกใช้แล้ว)`;
    w.battle.pendingSave = true;
    pushLog(w, logText, 'reward');
    return { ok: true, success: true, logText };
  }

  const logText = `💨 ย้าย Affix ใส่ ${tDef.name} ล้มเหลว (Target คงเดิม, Donor หาย)`;
  w.battle.pendingSave = true;
  pushLog(w, logText, 'miss');
  return { ok: true, success: false, logText };
}

/** ขายวัตถุดิบ/แร่จากกระเป๋า (qty ไม่ระบุ = ขายทั้งหมดในกอง) */
export function sellMaterial(w: World, id: MaterialId, qty?: number): number {
  const h = w.hero;
  const owned = h.materials[id] ?? 0;
  if (owned <= 0) return 0;
  const sellQty = qty === undefined ? owned : Math.min(owned, Math.max(0, Math.floor(qty)));
  if (sellQty <= 0) return 0;
  const def = MATERIALS[id];
  const zeny = sellQty * def.sellPrice;
  h.materials[id] = owned - sellQty;
  h.zeny += zeny;
  w.battle.pendingSave = true;
  pushLog(w, `🪙 ขาย ${def.name} ×${sellQty} (+${zeny} Zold)`, 'reward');
  return zeny;
}

/** ตั้งค่าสกิลในช่อง 1–4 (สลับอัตโนมัติหากซ้ำกับช่องอื่น) */
export function setEquippedSkillSlot(w: World, slotIndex: 0 | 1 | 2 | 3, skillId: SkillId | null): boolean {
  const h = w.hero;
  if (skillId !== null && getSkillLevel(h.skillLevels, skillId) <= 0) return false;
  const next = [...h.equippedSkills] as [SkillId | null, SkillId | null, SkillId | null, SkillId | null];
  if (skillId !== null) {
    const existingIdx = next.indexOf(skillId);
    if (existingIdx !== -1 && existingIdx !== slotIndex) {
      next[existingIdx] = next[slotIndex];
    }
  }
  next[slotIndex] = skillId;
  h.equippedSkills = next;
  w.battle.pendingSave = true;
  return true;
}

/** สลับลำดับช่องสกิล 1–4 เพื่อตั้งลำดับความสำคัญการร่าย Auto */
export function reorderSkillSlot(w: World, slotIndex: 0 | 1 | 2 | 3, dir: -1 | 1): boolean {
  const target = slotIndex + dir;
  if (target < 0 || target > 3) return false;
  const next = [...w.hero.equippedSkills] as [SkillId | null, SkillId | null, SkillId | null, SkillId | null];
  const tmp = next[slotIndex];
  next[slotIndex] = next[target];
  next[target] = tmp;
  w.hero.equippedSkills = next;
  w.battle.pendingSave = true;
  return true;
}

/** เลื่อนลำดับความสำคัญการร่าย Auto ของสกิลในรายการทั้งหมด */
export function moveSkillPriority(w: World, id: SkillId, dir: -1 | 1): boolean {
  const list = normalizeSkillPriority(w.settings.skillPriority);
  const idx = list.indexOf(id);
  const target = idx + dir;
  if (idx < 0 || target < 0 || target >= list.length) return false;
  const tmp = list[idx];
  list[idx] = list[target];
  list[target] = tmp;
  w.settings.skillPriority = list;
  w.battle.pendingSave = true;
  return true;
}

/** อัปเลเวลสกิล (Active/Passive) ด้วย Skill Point */
export function upgradeSkill(w: World, id: AnySkillId): boolean {
  const h = w.hero;
  if (h.skillPoints <= 0) return false;
  const check = canUpgradeSkill(h.skillLevels, id);
  if (!check.ok) return false;
  const curLv = getSkillLevel(h.skillLevels, id);
  h.skillPoints--;
  h.skillLevels = { ...h.skillLevels, [id]: curLv + 1 };
  syncUnlockedSkills(h);
  clampHeroVitals(h);
  w.battle.pendingSave = true;
  pushLog(w, `⬆️ อัปสกิล ${SKILLS[id as SkillId]?.name ?? id} เป็น Lv.${curLv + 1}`, 'skill');
  return true;
}

/** รีเซ็ตสกิลทั้งหมดคืน SP ด้วย Zeny */
export function resetSkills(w: World): boolean {
  const h = w.hero;
  const defaults = createDefaultSkillLevels();
  let spent = 0;
  for (const [id, lv] of Object.entries(h.skillLevels ?? {})) {
    const base = defaults[id] ?? 0;
    if (lv > base) spent += lv - base;
  }
  if (spent === 0) return false;
  const cost = getSkillResetCost(h.level);
  if (h.zeny < cost) return false;
  h.zeny -= cost;
  h.skillPoints += spent;
  h.skillLevels = defaults;
  syncUnlockedSkills(h);
  h.equippedSkills = h.equippedSkills.map((sid) =>
    sid && getSkillLevel(h.skillLevels, sid) > 0 ? sid : null,
  ) as [SkillId | null, SkillId | null, SkillId | null, SkillId | null];
  clampHeroVitals(h);
  w.battle.pendingSave = true;
  pushLog(w, `🔄 รีเซ็ตสกิลทั้งหมด คืน ${spent} SP (-${cost.toLocaleString()} Zold)`, 'reward');
  return true;
}

/** มอบรางวัลฟาร์มออฟไลน์ครั้งเดียว (ไม่หักยา ไม่ตาย) */
export function grantOfflineRewards(
  w: World,
  reward: {
    floor: number;
    exp: number;
    jobExp?: number;
    zeny: number;
    redPotion: number;
    bluePotion?: number;
    kills: number;
    equipmentDrops?: import('../data/equipment').EquipmentId[];
    materialDrops?: Partial<Record<MaterialId, number>>;
  },
): void {
  const h = w.hero;
  h.zeny += reward.zeny;
  h.potions += reward.redPotion;
  h.bluePotions += reward.bluePotion ?? 0;
  let addedEquip = 0;
  if (reward.equipmentDrops && reward.equipmentDrops.length > 0) {
    for (const id of reward.equipmentDrops) {
      if (getFreeBagSlots(h) <= 0) break;
      h.inventory.push(createEquipInstance(id));
      addedEquip++;
    }
  }
  if (reward.materialDrops) {
    for (const [mid, qty] of Object.entries(reward.materialDrops) as [MaterialId, number | undefined][]) {
      if (qty && qty > 0) {
        if ((h.materials[mid] ?? 0) > 0 || getFreeBagSlots(h) > 0) {
          h.materials[mid] = (h.materials[mid] ?? 0) + qty;
        }
      }
    }
  }
  if (reward.exp > 0) addExp(w, reward.exp);
  if (reward.jobExp && reward.jobExp > 0) addJobExp(w, reward.jobExp);
  const equipTxt = addedEquip > 0 ? `, +${addedEquip} อุปกรณ์` : '';
  const blueTxt = (reward.bluePotion ?? 0) > 0 ? `, +${reward.bluePotion} Blue` : '';
  pushLog(
    w,
    `🌙 รับรางวัลฟาร์มออฟไลน์ชั้น ${formatFloor(reward.floor)}: +${reward.exp} EXP, +${reward.zeny} Zold, +${reward.redPotion} ยา${blueTxt}${equipTxt} (${reward.kills} ตัว)`,
    'reward',
  );
}

// ---------- Main step ----------
export function step(w: World, dt: number, rng: Rng): void {
  const { hero: h, battle: b, settings: s } = w;

  if (b.phase === 'dead') {
    b.timer -= dt;
    if (b.timer <= 0) respawn(w, rng);
    return;
  }

  const d = derive(h, b.berserkTimer > 0, b.blessingTimer > 0);
  h.hp = Math.min(d.maxHp, h.hp + d.hpRegen * dt);
  h.mp = Math.min(d.maxMp, h.mp + d.mpRegen * dt);
  for (const id of SKILL_ORDER) b.cd[id] = Math.max(0, b.cd[id] - dt);
  b.potionCd = Math.max(0, b.potionCd - dt);
  b.bluePotionCd = Math.max(0, b.bluePotionCd - dt);
  b.berserkTimer = Math.max(0, b.berserkTimer - dt);
  b.blessingTimer = Math.max(0, b.blessingTimer - dt);

  if (b.phase === 'advance') {
    b.heroMoving = true;
    for (const e of b.enemies) {
      e.distance = Math.max(e.attackRange, e.distance - (e.moveSpeed + BALANCE.heroMoveSpeed) * dt);
    }
    b.enemies.sort((a, c) => a.distance - c.distance);
    b.timer -= dt;
    if (b.timer <= 0) { b.phase = 'fight'; b.heroTimer = 0; b.spawnTimer = BALANCE.spawnDelay; for (const e of b.enemies) e.timer = 0; }
    return;
  }

  // ----- fight -----
  b.floorTime += dt;

  // เคลื่อนที่ฮีโร่และมอนสเตอร์ตามระยะห่างสัมพัทธ์ (0..100)
  b.enemies.sort((a, c) => a.distance - c.distance);
  const heroRange = getHeroRange(h);
  const nearestBefore = b.enemies[0];
  const heroIsMoving = !nearestBefore || nearestBefore.distance > heroRange;
  b.heroMoving = heroIsMoving;
  for (const e of b.enemies) {
    if (heroIsMoving) {
      const closing = BALANCE.heroMoveSpeed + (e.distance > e.attackRange ? e.moveSpeed : 0);
      e.distance = Math.max(8, e.distance - closing * dt);
    } else if (e.distance > e.attackRange) {
      e.distance = Math.max(e.attackRange, e.distance - e.moveSpeed * dt);
    }
  }
  b.enemies.sort((a, c) => a.distance - c.distance);

  const redThresh = s.redPotionThresholdPct ?? BALANCE.potionAutoHpPct;
  const blueThresh = s.bluePotionThresholdPct ?? BALANCE.bluePotionAutoMpPct;
  if (s.autoPotion && h.potions > 0 && b.potionCd <= 0 && h.hp < d.maxHp * redThresh) usePotion(w);
  if (s.autoBluePotion && h.bluePotions > 0 && b.bluePotionCd <= 0 && h.mp < d.maxMp * blueThresh) useBluePotion(w);

  // ร่าย Auto ทุกสกิลที่ปลดล็อกและเปิดใช้งานไว้ ตามลำดับ skillPriority
  const priority = normalizeSkillPriority(s.skillPriority);
  for (const id of priority) {
    if (!s.autoSkill[id]) continue;
    if (getSkillLevel(h.skillLevels, id) <= 0) continue;
    if (id === 'heal' && h.hp >= d.maxHp * BALANCE.autoHealHpPct) continue;
    castSkill(w, id, rng);
  }

  // โจมตีปกติ (เปลี่ยนประเภทตามอาวุธ: melee/ranged=ATK, magic=MATK)
  const attackType = getHeroAttackType(h);
  const basicPower = attackType === 'magic' ? d.matk : d.atk;
  const interval = 1 / d.aspd;
  const frontTarget = b.enemies[0];
  const passive = getPassiveEffects(h.skillLevels);
  if (frontTarget && frontTarget.distance <= heroRange) {
    b.heroTimer += dt;
    while (b.heroTimer >= interval) {
      const t = b.enemies[0];
      if (!t || t.distance > heroRange) { b.heroTimer = 0; break; }
      b.heroTimer -= interval;
      strike(w, t, basicPower, 1, 'basic', rng, attackType);
      if (passive.deadeyeChance > 0 && rng() < passive.deadeyeChance) {
        for (let k = 0; k < 2; k++) {
          const t2 = b.enemies[0];
          if (!t2 || t2.distance > heroRange) break;
          strike(w, t2, basicPower, 0.6, 'basic', rng, attackType, 'สังหารเฉียบพลัน');
        }
      }
    }
  } else {
    b.heroTimer = Math.min(b.heroTimer + dt, interval * 0.5);
  }

  // มอนตีฮีโร่ (เฉพาะตัวที่เข้าสู่ระยะโจมตีของตัวเองแล้ว สูงสุด maxMonstersAttacking ตัว)
  const attackers = b.enemies.filter((e) => e.distance <= e.attackRange + 0.5).slice(0, BALANCE.maxMonstersAttacking);
  for (const e of attackers) {
    e.timer += dt;
    while (e.timer >= e.interval && h.hp > 0) {
      e.timer -= e.interval;
      const r = rollMonsterAttack(e.atk, d.def, d.flee, rng);
      emit(w, { t: 'dmg', to: 'hero', from: e.id, amount: r.dmg, miss: r.miss, attackType: e.attackType });
      if (r.miss) pushLog(w, `🛡️ หลบการโจมตีของ ${e.name} ได้`, 'dodge');
      else {
        h.hp -= r.dmg;
        pushLog(w, `💢 ถูก ${e.name} ตี -${r.dmg} HP`, 'enemy');
      }
    }
  }
  if (h.hp <= 0) { h.hp = 0; heroDie(w); return; }

  // ถ้ากำลังสู้บอสและโค่นบอสได้แล้ว → เคลียร์ชั้น
  if (b.bossActive) {
    if (b.enemies.length === 0) clearFloor(w, rng);
    return;
  }

  // ถ้าเปิด Auto ท้าทายบอส (และไม่ได้เปิดวนฟาร์ม) เมื่อครบโควตาให้เรียกบอสทันที
  if (s.autoChallenge && !s.farmLoop && b.floorKills >= b.floorTotal) {
    challengeBoss(w);
    return;
  }

  // มอนปกติทยอยเข้าฉากต่อเนื่องไม่หยุด
  if (b.enemies.length < BALANCE.maxOnField) {
    b.spawnTimer -= dt;
    if (b.spawnTimer <= 0) {
      b.enemies.push(makeEnemy(w, pickFloorMonster(w.progress.currentFloor, rng)));
      b.spawnTimer = BALANCE.spawnDelay;
    }
  } else {
    b.spawnTimer = BALANCE.spawnDelay;
  }
}
