// ค่าสมดุลทั้งหมดของ M1 (ปรับได้ที่นี่ที่เดียว)
export const BALANCE = {
  saveVersion: 7,
  maxStat: 99,
  startStat: 1,
  statPointsPerLevel: 3,
  skillPointsPerJobLevel: 1,
  respecCostPerLevel: 100,

  // ยาและเงิน
  startPotions: 20,
  startBluePotions: 0,
  startZeny: 0,
  potionHeal: 60,
  potionAutoHpPct: 0.4,
  potionCooldown: 5,
  potionDropRate: 0.08,
  refillTarget: 10,
  potionPrice: 25,
  bluePotionHeal: 45,
  bluePotionAutoMpPct: 0.3,
  bluePotionCooldown: 5,
  bluePotionDropRate: 0.05,
  bluePotionRefillTarget: 10,
  bluePotionPrice: 35,

  // อุปกรณ์และกระเป๋า (M3.1) — ยกเลิกการดรอปอุปกรณ์ปกติ (ให้คราฟต์อุปกรณ์ Tier เท่านั้น)
  maxBagSlots: 30,
  equipDropRate: 0,
  bossEquipDropRate: 0,
  salvageRewards: {
    common: { matId: 'mat_enhance_t1' as const, qty: 1 },
    uncommon: {
      matId: 'mat_enhance_t1' as const,
      qty: 2,
      bonusMatId: 'mat_enhance_t2' as const,
      bonusQty: 1,
      bonusChance: 0.2,
    },
    rare: { matId: 'mat_enhance_t2' as const, qty: 2 },
  },

  // การต่อสู้
  hitBase: 88,
  hitMin: 60,
  hitMax: 100,
  heroDmgVar: [0.95, 1.05] as [number, number],
  monsterDmgVar: [0.9, 1.1] as [number, number],
  maxMonstersAttacking: 3,
  maxOnField: 4, // มอนที่อยู่ในฉากพร้อมกันสูงสุด
  spawnDelay: 0.55, // หน่วงก่อนมอนตัวถัดไปเข้าฉาก (วินาที)
  advanceTime: 0.8, // เวลามอนเดินเข้ามาก่อนเริ่มตี
  fieldDistance: 100, // ระยะสนาม 0 (ฮีโร่) ถึง 100 (ขอบขวา)
  heroMeleeRange: 22,
  heroRangedRange: 85,
  heroMoveSpeed: 36,
  monsterMeleeRange: 18,
  monsterRangedRange: 70,
  monsterMoveSpeed: 30,
  deathDelay: 3,
  autoHealHpPct: 0.7,

  // EXP & Job EXP
  expBase: 40,
  expPower: 1.6,
  jobExpRatio: 0.55,
  jobExpBase: 80,
  jobExpPower: 1.85,

  // หอคอย
  towerFloors: 1000,
  m1MaxFloor: 1000, // 100 Map (1-1..100-10)
  stagesPerChapter: 10, // รูปแบบชั้น 1-1..1-10, 2-1..2-10
  floorQuotaBase: 100, // ชั้น 1-1 ต้องตี 100 ตัว
  floorQuotaStep: 50, // เพิ่มชั้นละ 50 ตัว

  // บอสประจำชั้น
  bossHpMult: 5.5,
  bossAtkMult: 1.55,
  bossDefBonus: 2,
  bossIntervalMult: 0.9,
  bossExpMult: 6,
  bossZenyMult: 8,

  // ระบบ
  autosaveInterval: 60,
  maxFrameDt: 0.1,
  floorRecordKeep: 3,

  // ฟาร์มออฟไลน์ (M2)
  offlineRate: 1.0,
  offlineFreeCapSeconds: 3600, // ฟรี 1 ชั่วโมง
  offlinePassCapSeconds: 28800, // Monthly Pass 8 ชั่วโมง
  offlineHideThresholdSeconds: 60, // ซ่อนแท็บ/ปิดเว็บเกิน 60 วินาที
};
