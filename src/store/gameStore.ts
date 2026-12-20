import { create } from 'zustand';
import '../data/dataRegistry';
import { BALANCE } from '../data/balance';
import { createEquipInstance, createSlotEnhanceLevels, EQUIPMENT_IDS, type EquipInstance, type EquipSlot } from '../data/equipment';
import { ALL_SKILL_IDS, SKILLS, type AnySkillId, type SkillId } from '../data/skills';
import { craftItem as engineCraftItem, derive, allocateStat, castSkill, challengeBoss as engineChallengeBoss, createBattle, createHero, createMonsterKills, createProgress, createSettings, equipItem as engineEquipItem, getFreeBagSlots, grantOfflineRewards, moveSkillPriority as engineMoveSkillPriority, pushLog, reorderSkillSlot as engineReorderSkillSlot, resetSkills as engineResetSkills, salvageItem as engineSalvageItem, salvageItemsByRarity as engineSalvageItemsByRarity, selectFloor as engineSelectFloor, sellItem as engineSellItem, sellItemsByRarity as engineSellItemsByRarity, sellMaterial as engineSellMaterial, setEquippedSkillSlot as engineSetSkillSlot, startFloor, step, syncUnlockedSkills, transferAffix as engineTransferAffix, unequipItem as engineUnequipItem, upgradeSkill as engineUpgradeSkill, type Battle, type BattleLog, type Hero, type Phase, type Progress, type Settings, type World } from '../game/battleEngine';
import type { Rarity } from '../data/equipment';
import { createMaterials, type MaterialId } from '../data/materials';
import type { StatKey } from '../data/stats';
import { backupRaw, getSaveOwner, loadGame, saveGame, SAVE_KEY, setSaveOwner, type OfflineSession, type SaveData } from '../utils/saveManager';
import { calculateOfflineRewards, type OfflineReward } from '../utils/offlineCalculator';
import { attemptEnhance, attemptRefine, attemptSlotEnhance } from '../utils/upgradeEngine';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { fetchCloudSave, fetchUserEntitlements, invokeGameAction, invokeServerOfflineClaim, invokeServerUpgradeRoll } from '../services/cloudSave';

export interface View {
  phase: Phase;
  kills: number;
  total: number;
  bossActive: boolean;
  cd: Record<SkillId, number>;
  cdMax: Record<SkillId, number>;
  potionCd: number;
  bluePotionCd: number;
  berserkTimer: number;
  deathTimer: number;
  maxHp: number;
  maxMp: number;
  logs: BattleLog[];
}

export type GearTarget = { kind: 'equipped'; slot: EquipSlot } | { kind: 'bag'; index: number };

interface GameState {
  hero: Hero;
  settings: Settings;
  progress: Progress;
  battle: Battle; // mutable: ให้ Phaser อ่านโดยตรง
  view: View;
  paused: boolean;
  offlineSession: OfflineSession | null;
  pendingOfflineReward: OfflineReward | null;
  offlinePickerOpen: boolean;
  blacksmithOpen: boolean;
  skillTreeOpen: boolean;
  dashboardOpen: boolean;
  leaderboardOpen: boolean;
  craftingOpen: boolean;
  saveBlocked: { reason: string; raw: string } | null;
  saveHydrated: boolean;
  lastSavedAt: number | null;
  saveFailed: boolean;
  hint: string;
  authUser: { id: string; email: string | null } | null;
  authLoading: boolean;
  isAdmin: boolean;
  serverMonthlyPass: boolean;
  cloudSyncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  cloudSyncError: string | null;
  initAuth: () => void;
  retryLoadCloudSave: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<string | null>;
  signUpWithEmail: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  syncCloudNow: () => Promise<void>;
  tick: (dt: number) => void;
  cast: (id: SkillId) => void;
  challengeBoss: () => void;
  selectFloor: (floor: number) => void;
  allocate: (k: StatKey) => void;
  equipItem: (bagIndex: number) => void;
  unequipItem: (slot: EquipSlot) => boolean;
  sellItem: (bagIndex: number) => void;
  sellByRarity: (rarities: Rarity[] | 'common' | 'uncommon') => { count: number; zeny: number };
  salvageItem: (bagIndex: number) => { ok: boolean; materials: Partial<Record<MaterialId, number>> };
  salvageByRarity: (rarities: Rarity[]) => { count: number; materials: Partial<Record<MaterialId, number>> };
  sellMaterial: (id: MaterialId, qty?: number) => number;
  setSkillSlot: (slotIndex: 0 | 1 | 2 | 3, skillId: SkillId | null) => void;
  reorderSkillSlot: (slotIndex: 0 | 1 | 2 | 3, dir: -1 | 1) => void;
  moveSkillPriority: (id: SkillId, dir: -1 | 1) => void;
  upgradeSkill: (id: AnySkillId) => boolean;
  resetSkills: () => boolean;
  enhanceGear: (target: GearTarget) => Promise<{ executed: boolean; success: boolean; logText: string }>;
  enhanceSlot: (slot: EquipSlot) => Promise<{ executed: boolean; success: boolean; newLevel: number; logText: string }>;
  refineGear: (target: GearTarget, useProtection: boolean) => Promise<{ executed: boolean; outcome: string; logText: string }>;
  craftGear: (recipeId: string) => { ok: boolean; item?: EquipInstance; reason?: string };
  transferGearAffix: (targetBagIdx: number, donorBagIdx: number) => Promise<{ ok: boolean; success: boolean; reason?: string; logText: string }>;
  debug: (action: 'quota' | 'points10' | 'points50' | 'resetStats' | 'level1' | 'level5' | 'unlockAll' | 'resources' | 'healFull' | 'offline30m' | 'starterGear') => void;
  setAutoSkill: (id: SkillId, v: boolean) => void;
  setSetting: <K extends keyof Settings>(k: K, v: Settings[K]) => void;
  setPaused: (p: boolean) => void;
  setOfflinePickerOpen: (open: boolean) => void;
  setBlacksmithOpen: (open: boolean) => void;
  setSkillTreeOpen: (open: boolean) => void;
  setDashboardOpen: (open: boolean) => void;
  setLeaderboardOpen: (open: boolean) => void;
  setCraftingOpen: (open: boolean) => void;
  refreshView: () => void;
  startOfflineFarm: (floor: number) => void;
  wakeFromOfflineFarm: () => void;
  checkHiddenReturn: (hiddenSeconds: number) => void;
  claimOfflineReward: () => void;
  saveNow: () => void;
  newGame: () => void;
  resetEverything: () => void;
}

const rng = Math.random;

function buildView(w: World): View {
  const b = w.battle;
  const d = derive(w.hero, b.berserkTimer > 0, b.blessingTimer > 0);
  const cdMax = {} as Record<SkillId, number>;
  for (const id of ALL_SKILL_IDS) cdMax[id] = SKILLS[id].cooldown * (1 - d.cdr / 100);
  return {
    phase: b.phase, kills: b.floorKills, total: b.floorTotal, bossActive: b.bossActive,
    cd: { ...b.cd },
    cdMax,
    potionCd: b.potionCd,
    bluePotionCd: b.bluePotionCd,
    berserkTimer: b.berserkTimer,
    deathTimer: Math.max(0, b.timer),
    maxHp: d.maxHp, maxMp: d.maxMp,
    logs: [...b.logs],
  };
}

function getOfflineCap(s: Settings): number {
  return s.monthlyPass ? BALANCE.offlinePassCapSeconds : BALANCE.offlineFreeCapSeconds;
}

function computeOfflineStateFromSave(
  d: SaveData,
  hero: Hero,
  settings: Settings,
): { offlineSession: OfflineSession | null; pendingOfflineReward: OfflineReward | null } {
  const now = Date.now();
  const cap = getOfflineCap(settings);
  if (d.offlineSession && d.offlineSession.floor >= 1 && d.floorRecords[d.offlineSession.floor]) {
    const elapsed = (now - d.offlineSession.startedAt) / 1000;
    const calc = calculateOfflineRewards({
      floor: d.offlineSession.floor,
      elapsedSeconds: elapsed,
      capSeconds: cap,
      record: d.floorRecords[d.offlineSession.floor],
      heroLevel: hero.level,
      heroExp: hero.exp,
      heroJobLevel: hero.jobLevel,
      heroJobExp: hero.jobExp,
      bagFreeSlots: getFreeBagSlots(hero),
    });
    if (calc) return { offlineSession: null, pendingOfflineReward: calc };
    return { offlineSession: d.offlineSession, pendingOfflineReward: null };
  }
  if (d.highestClearedFloor >= 1 && d.floorRecords[d.highestClearedFloor] && typeof d.lastSeenAt === 'number') {
    const elapsed = (now - d.lastSeenAt) / 1000;
    if (elapsed >= BALANCE.offlineHideThresholdSeconds) {
      const calc = calculateOfflineRewards({
        floor: d.highestClearedFloor,
        elapsedSeconds: elapsed,
        capSeconds: cap,
        record: d.floorRecords[d.highestClearedFloor],
        heroLevel: hero.level,
        heroExp: hero.exp,
        heroJobLevel: hero.jobLevel,
        heroJobExp: hero.jobExp,
        bagFreeSlots: getFreeBagSlots(hero),
      });
      return { offlineSession: null, pendingOfflineReward: calc };
    }
  }
  return { offlineSession: null, pendingOfflineReward: null };
}

function initial(): {
  world: World;
  blocked: GameState['saveBlocked'];
  offlineSession: OfflineSession | null;
  pendingOfflineReward: OfflineReward | null;
} {
  const hero = createHero();
  const settings = createSettings();
  const progress = createProgress();
  if (isSupabaseConfigured) {
    // โหมด Online-Only: ห้ามอ่าน localStorage หรือคำนวณรางวัลออฟไลน์จากเซฟเก่าในเครื่อง
    const battle = createBattle();
    const world: World = { hero, settings, progress, battle };
    startFloor(world, false);
    return { world, blocked: null, offlineSession: null, pendingOfflineReward: null };
  }
  const loaded = loadGame();
  let blocked: GameState['saveBlocked'] = null;
  let savedKills = 0;
  let offlineSession: OfflineSession | null = null;
  let pendingOfflineReward: OfflineReward | null = null;
  if (loaded.status === 'ok') {
    const d = loaded.data;
    Object.assign(hero, d.hero, {
      stats: { ...hero.stats, ...d.hero.stats },
      equipped: { ...hero.equipped, ...(d.hero.equipped ?? {}) },
      slotEnhanceLevels: { ...createSlotEnhanceLevels(), ...(d.hero.slotEnhanceLevels ?? {}) },
      inventory: Array.isArray(d.hero.inventory) ? [...d.hero.inventory] : [],
      materials: { ...hero.materials, ...(d.hero.materials ?? {}) },
      unlockedSkills: Array.isArray(d.hero.unlockedSkills) ? [...d.hero.unlockedSkills] : hero.unlockedSkills,
      skillLevels: { ...hero.skillLevels, ...(d.hero.skillLevels ?? {}) },
      equippedSkills: Array.isArray(d.hero.equippedSkills)
        ? [...d.hero.equippedSkills.slice(0, 4), null, null, null, null].slice(0, 4) as [SkillId | null, SkillId | null, SkillId | null, SkillId | null]
        : hero.equippedSkills,
    });
    syncUnlockedSkills(hero);
    Object.assign(settings, d.settings, { autoSkill: { ...settings.autoSkill, ...d.settings.autoSkill } });
    settings.farmLoop = false; // ปิดวนฟาร์มอัตโนมัติหลังนำปุ่มวนฟาร์มออก
    progress.currentFloor = d.currentFloor;
    progress.highestClearedFloor = d.highestClearedFloor;
    progress.floorRecords = d.floorRecords;
    progress.monsterKills = { ...createMonsterKills(), ...(d.monsterKills ?? {}) };
    savedKills = typeof d.floorKills === 'number' && Number.isFinite(d.floorKills) && d.floorKills >= 0 ? Math.floor(d.floorKills) : 0;
    const dr = derive(hero);
    hero.hp = Math.min(Math.max(1, hero.hp), dr.maxHp);
    hero.mp = Math.min(Math.max(0, hero.mp), dr.maxMp);

    const off = computeOfflineStateFromSave(d, hero, settings);
    offlineSession = off.offlineSession;
    pendingOfflineReward = off.pendingOfflineReward;
  } else if (loaded.status === 'error') {
    blocked = { reason: loaded.reason, raw: loaded.raw };
  }
  const battle = createBattle();
  battle.floorKills = savedKills;
  const world: World = { hero, settings, progress, battle };
  startFloor(world, savedKills > 0);
  return { world, blocked, offlineSession, pendingOfflineReward };
}

const init = initial();
let publishAcc = 0;
let saveAcc = 0;

export const useGame = create<GameState>((set, get) => {
  const world = (): World => {
    const s = get();
    return { hero: s.hero, settings: s.settings, progress: s.progress, battle: s.battle };
  };
  const publish = () => {
    const w = world();
    set({ hero: { ...w.hero }, progress: { ...w.progress }, view: buildView(w) });
  };
  const persist = () => {
    const s = get();
    if (s.saveBlocked || !s.saveHydrated) return;
    const data: SaveData = {
      saveVersion: BALANCE.saveVersion,
      lastSeenAt: Date.now(),
      hero: s.hero,
      currentFloor: s.progress.currentFloor,
      floorKills: s.battle.floorKills,
      highestClearedFloor: s.progress.highestClearedFloor,
      floorRecords: s.progress.floorRecords,
      monsterKills: s.progress.monsterKills,
      offlineSession: s.offlineSession,
      settings: s.settings,
    };
    // บันทึกลง localStorage เสมอเป็นสำรองแบบ synchronous (กันข้อมูลหายตอนปิดแท็บก่อน Cloud sync เสร็จ)
    const localOk = saveGame(data);
    if (localOk && s.authUser) setSaveOwner(s.authUser.id);
    if (s.authUser && supabase) {
      void invokeGameAction('save_progress', { saveData: data }).then((res) => {
        set({
          saveFailed: !res.ok && !localOk,
          lastSavedAt: res.ok ? data.lastSeenAt : s.lastSavedAt,
          cloudSyncStatus: res.ok ? 'synced' : 'error',
          cloudSyncError: res.error ?? null,
        });
      });
      return;
    }
    set({ saveFailed: !localOk, lastSavedAt: localOk ? data.lastSeenAt : s.lastSavedAt });
  };

  let authInitialized = false;
  let loadedUserId: string | null = null;
  let loadingUserId: string | null = null;
  const applySaveData = (d: SaveData, ownerUserId?: string | null) => {
    const w = world();
    Object.assign(w.hero, d.hero, {
      slotEnhanceLevels: { ...createSlotEnhanceLevels(), ...(d.hero.slotEnhanceLevels ?? {}) },
      materials: { ...createMaterials(), ...(d.hero.materials ?? {}) },
    });
    syncUnlockedSkills(w.hero);
    Object.assign(w.settings, d.settings);
    w.progress.currentFloor = d.currentFloor;
    w.progress.highestClearedFloor = d.highestClearedFloor;
    w.progress.floorRecords = { ...d.floorRecords };
    w.progress.monsterKills = { ...createMonsterKills(), ...(d.monsterKills ?? {}) };
    w.battle.floorKills = d.floorKills ?? 0;
    startFloor(w, w.battle.floorKills > 0);
    const off = computeOfflineStateFromSave(d, w.hero, w.settings);
    if (saveGame(d) && ownerUserId) setSaveOwner(ownerUserId);
    set({
      hero: { ...w.hero },
      settings: { ...w.settings },
      progress: { ...w.progress },
      offlineSession: off.offlineSession,
      pendingOfflineReward: off.pendingOfflineReward,
      view: buildView(w),
    });
  };

  const loadCloudForUser = async (user: { id: string; email?: string | null }) => {
    if (loadingUserId === user.id) return;
    loadingUserId = user.id;
    set({
      authUser: { id: user.id, email: user.email ?? null },
      authLoading: true,
      saveHydrated: false,
      cloudSyncStatus: 'syncing',
      cloudSyncError: null,
    });
    try {
      const [ent, initRes] = await Promise.all([fetchUserEntitlements(user.id), invokeGameAction('init')]);
      if (loadingUserId !== user.id) return;
      set({ isAdmin: ent.isAdmin, serverMonthlyPass: ent.isMonthlyPass });
      const localRes = loadGame();
      const localOwner = getSaveOwner();
      const canUseLocal = localRes.status === 'ok' && (!localOwner || localOwner === user.id);
      const pickAndApply = (cloudSave: SaveData) => {
        if (!import.meta.env.DEV) cloudSave.settings.monthlyPass = ent.isMonthlyPass;
        // หากเซฟในเครื่องของบัญชีนี้ใหม่กว่าเซฟบน Cloud (เช่น ปิดแท็บก่อน Cloud sync เสร็จ) ให้ใช้เซฟในเครื่องแล้วซิงค์ขึ้น Cloud
        if (canUseLocal && localRes.data.lastSeenAt > cloudSave.lastSeenAt) {
          if (!import.meta.env.DEV) localRes.data.settings.monthlyPass = ent.isMonthlyPass;
          applySaveData(localRes.data, user.id);
          void invokeGameAction('save_progress', { saveData: localRes.data });
        } else {
          applySaveData(cloudSave, user.id);
        }
      };
      if (initRes.ok && initRes.saveData) {
        pickAndApply(initRes.saveData);
        loadedUserId = user.id;
        loadingUserId = null;
        set({ authLoading: false, saveHydrated: true, cloudSyncStatus: 'synced', cloudSyncError: null });
        return;
      }
      // Fallback: ลองอ่านตรงจาก player_saves
      const cloud = await fetchCloudSave(user.id);
      if (loadingUserId !== user.id) return;
      if (cloud.data) {
        pickAndApply(cloud.data);
        loadedUserId = user.id;
        loadingUserId = null;
        set({ authLoading: false, saveHydrated: true, cloudSyncStatus: 'synced', cloudSyncError: null });
        return;
      }
      loadingUserId = null;
      set({
        authLoading: false,
        saveHydrated: false,
        cloudSyncStatus: 'error',
        cloudSyncError: initRes.error ?? cloud.error ?? 'โหลดเซฟไม่สำเร็จ',
      });
    } catch (err) {
      if (loadingUserId !== user.id) return;
      loadingUserId = null;
      set({
        authLoading: false,
        saveHydrated: false,
        cloudSyncStatus: 'error',
        cloudSyncError: err instanceof Error ? err.message : 'เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ',
      });
    }
  };

  return {
    hero: init.world.hero,
    settings: init.world.settings,
    progress: init.world.progress,
    battle: init.world.battle,
    view: buildView(init.world),
    paused: false,
    offlineSession: init.offlineSession,
    pendingOfflineReward: init.pendingOfflineReward,
    offlinePickerOpen: false,
    blacksmithOpen: false,
    skillTreeOpen: false,
    dashboardOpen: false,
    leaderboardOpen: false,
    craftingOpen: false,
    saveBlocked: init.blocked,
    saveHydrated: !isSupabaseConfigured,
    lastSavedAt: null,
    saveFailed: false,
    hint: '',
    authUser: null,
    authLoading: isSupabaseConfigured,
    isAdmin: false,
    serverMonthlyPass: false,
    cloudSyncStatus: 'idle',
    cloudSyncError: null,

    initAuth: () => {
      if (authInitialized || !supabase) {
        if (!supabase) set({ authLoading: false, saveHydrated: true });
        return;
      }
      authInitialized = true;
      const client = supabase;
      const handleUser = async (user: { id: string; email?: string | null } | null) => {
        if (!user) {
          loadedUserId = null;
          loadingUserId = null;
          set({
            authUser: null,
            authLoading: false,
            saveHydrated: false,
            isAdmin: false,
            serverMonthlyPass: false,
            cloudSyncStatus: 'idle',
            cloudSyncError: null,
          });
          return;
        }
        // ป้องกัน TOKEN_REFRESHED หรือ event ซ้ำเขียนทับ state ที่กำลังเล่นอยู่
        if (loadedUserId === user.id) {
          set({ authUser: { id: user.id, email: user.email ?? null }, authLoading: false });
          return;
        }
        await loadCloudForUser(user);
      };
      void client.auth.getSession().then(({ data }) => handleUser(data.session?.user ?? null));
      client.auth.onAuthStateChange((_ev, session) => {
        void handleUser(session?.user ?? null);
      });
    },

    retryLoadCloudSave: async () => {
      const user = get().authUser;
      if (!user || !supabase) return;
      loadedUserId = null;
      await loadCloudForUser(user);
    },

    signInWithEmail: async (email, password) => {
      if (!supabase) return 'ยังไม่ได้ตั้งค่า Supabase (.env.local)';
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return error ? error.message : null;
    },

    signUpWithEmail: async (email, password) => {
      if (!supabase) return 'ยังไม่ได้ตั้งค่า Supabase (.env.local)';
      const { error } = await supabase.auth.signUp({ email, password });
      return error ? error.message : null;
    },

    signOut: async () => {
      if (!supabase) return;
      await supabase.auth.signOut();
    },

    syncCloudNow: async () => {
      const s = get();
      if (!s.authUser || !supabase || !s.saveHydrated) return;
      set({ cloudSyncStatus: 'syncing', cloudSyncError: null });
      const data: SaveData = {
        saveVersion: BALANCE.saveVersion,
        lastSeenAt: Date.now(),
        hero: s.hero,
        currentFloor: s.progress.currentFloor,
        floorKills: s.battle.floorKills,
        highestClearedFloor: s.progress.highestClearedFloor,
        floorRecords: s.progress.floorRecords,
        monsterKills: s.progress.monsterKills,
        offlineSession: s.offlineSession,
        settings: s.settings,
      };
      const res = await invokeGameAction('save_progress', { saveData: data });
      set({ cloudSyncStatus: res.ok ? 'synced' : 'error', cloudSyncError: res.error ?? null });
    },

    tick: (rawDt) => {
      const s = get();
      if (s.paused || s.saveBlocked || s.offlineSession || s.pendingOfflineReward) return;
      const dt = Math.min(rawDt, BALANCE.maxFrameDt);
      const w = world();
      step(w, dt, rng);
      publishAcc += dt;
      saveAcc += dt;
      let saved = false;
      if (w.battle.pendingSave || saveAcc >= BALANCE.autosaveInterval) {
        w.battle.pendingSave = false;
        saveAcc = 0;
        publish(); // ให้ state ล่าสุดถูกเซฟ
        persist();
        saved = true;
      }
      if (!saved && publishAcc >= 0.1) { publishAcc = 0; publish(); }
      else if (saved) publishAcc = 0;
    },

    cast: (id) => {
      if (get().paused || get().saveBlocked) return;
      const w = world();
      const def = SKILLS[id];
      const b = w.battle;
      const d = derive(w.hero);
      let hint = '';
      if (b.phase !== 'fight') hint = 'ใช้ได้เฉพาะตอนสู้กับมอน';
      else if (b.cd[id] > 0) hint = `${def.name} ยังติดคูลดาวน์ ${b.cd[id].toFixed(1)}s`;
      else if (w.hero.mp < def.mp) hint = `MP ไม่พอ (ต้อง ${def.mp})`;
      else if (id === 'heal' && w.hero.hp >= d.maxHp) hint = 'HP เต็มอยู่แล้ว';
      if (!hint && !castSkill(w, id, rng, true)) hint = 'ใช้ไม่ได้ในตอนนี้';
      publish();
      if (hint) {
        set({ hint });
        setTimeout(() => { if (get().hint === hint) set({ hint: '' }); }, 1500);
      }
    },

    challengeBoss: () => {
      if (get().paused || get().saveBlocked) return;
      const w = world();
      if (engineChallengeBoss(w)) {
        publish();
        persist();
      }
    },

    selectFloor: (floor) => {
      if (get().paused || get().saveBlocked) return;
      const w = world();
      if (engineSelectFloor(w, floor, rng)) {
        publish();
        persist();
      }
    },

    allocate: (k) => {
      const w = world();
      // allocateStat แทนที่ hero.stats ทั้งอ็อบเจ็กต์ จึงต้องแก้ใน hero ปัจจุบัน
      if (allocateStat(w.hero, k)) { publish(); persist(); }
    },

    equipItem: (bagIndex) => {
      const w = world();
      if (engineEquipItem(w, bagIndex)) { publish(); persist(); }
    },

    unequipItem: (slot) => {
      const w = world();
      const ok = engineUnequipItem(w, slot);
      if (ok) { publish(); persist(); }
      return ok;
    },

    sellItem: (bagIndex) => {
      const w = world();
      if (engineSellItem(w, bagIndex) > 0) { publish(); persist(); }
    },

    sellByRarity: (rarities) => {
      const w = world();
      const res = engineSellItemsByRarity(w, rarities);
      if (res.count > 0) { publish(); persist(); }
      return res;
    },

    salvageItem: (bagIndex) => {
      const w = world();
      const res = engineSalvageItem(w, bagIndex, rng);
      if (res.ok) {
        publish();
        persist();
        if (get().authUser && supabase) {
          void invokeGameAction('log_salvage', { details: { count: 1, materials: res.materials } });
        }
      }
      return res;
    },

    salvageByRarity: (rarities) => {
      const w = world();
      const res = engineSalvageItemsByRarity(w, rarities, rng);
      if (res.count > 0) {
        publish();
        persist();
        if (get().authUser && supabase) {
          void invokeGameAction('log_salvage', { details: { count: res.count, rarities, materials: res.materials } });
        }
      }
      return res;
    },

    sellMaterial: (id, qty) => {
      const w = world();
      const zeny = engineSellMaterial(w, id, qty);
      if (zeny > 0) { publish(); persist(); }
      return zeny;
    },

    setSkillSlot: (slotIndex, skillId) => {
      const w = world();
      if (engineSetSkillSlot(w, slotIndex, skillId)) { publish(); persist(); }
    },

    reorderSkillSlot: (slotIndex, dir) => {
      const w = world();
      if (engineReorderSkillSlot(w, slotIndex, dir)) { publish(); persist(); }
    },

    moveSkillPriority: (id, dir) => {
      const w = world();
      if (engineMoveSkillPriority(w, id, dir)) { publish(); persist(); }
    },

    upgradeSkill: (id) => {
      const w = world();
      const ok = engineUpgradeSkill(w, id);
      if (ok) { publish(); persist(); }
      return ok;
    },

    resetSkills: () => {
      const w = world();
      const ok = engineResetSkills(w);
      if (ok) { publish(); persist(); }
      return ok;
    },

    enhanceSlot: async (slot) => {
      const pre = world();
      const preLv = pre.hero.slotEnhanceLevels?.[slot] ?? 0;
      let rollFn = rng;
      if (get().authUser && supabase) {
        const serverRoll = await invokeServerUpgradeRoll('enhance', `slot_${slot}_${preLv}`, false);
        if (serverRoll !== null) rollFn = () => serverRoll;
      }
      const w = world();
      const curLv = w.hero.slotEnhanceLevels?.[slot] ?? 0;
      const res = attemptSlotEnhance(slot, curLv, w.hero.equipped[slot], w.hero.level, w.hero.materials, w.hero.zeny, rollFn);
      if (!res.executed) return { executed: false, success: false, newLevel: curLv, logText: res.logText };
      w.hero.materials = res.newMaterials;
      w.hero.zeny = res.newZeny;
      w.hero.slotEnhanceLevels = { ...(w.hero.slotEnhanceLevels ?? createSlotEnhanceLevels()), [slot]: res.newLevel };
      const d = derive(w.hero, w.battle.berserkTimer > 0, w.battle.blessingTimer > 0);
      w.hero.hp = Math.min(w.hero.hp, d.maxHp);
      w.hero.mp = Math.min(w.hero.mp, d.maxMp);
      pushLog(w, res.logText, res.success ? 'reward' : 'miss');
      publish();
      persist();
      return { executed: true, success: res.success, newLevel: res.newLevel, logText: res.logText };
    },

    craftGear: (recipeId) => {
      const w = world();
      const res = engineCraftItem(w, recipeId, rng);
      if (res.ok) { publish(); persist(); }
      return res;
    },

    transferGearAffix: async (targetBagIdx, donorBagIdx) => {
      const pre = world();
      const tInst = pre.hero.inventory[targetBagIdx];
      let rollFn = rng;
      if (tInst && get().authUser && supabase) {
        const serverRoll = await invokeServerUpgradeRoll('enhance', `transfer_${tInst.uid}`, false);
        if (serverRoll !== null) rollFn = () => serverRoll;
      }
      const w = world();
      const res = engineTransferAffix(w, targetBagIdx, donorBagIdx, rollFn);
      if (res.ok) { publish(); persist(); }
      return res;
    },

    enhanceGear: async (target) => {
      const pre = world();
      const preInst: EquipInstance | null =
        target.kind === 'equipped' ? pre.hero.equipped[target.slot] : (pre.hero.inventory[target.index] ?? null);
      if (!preInst) return { executed: false, success: false, logText: 'ไม่พบอุปกรณ์' };
      let rollFn = rng;
      if (get().authUser && supabase) {
        const serverRoll = await invokeServerUpgradeRoll('enhance', preInst.uid, false);
        if (serverRoll !== null) rollFn = () => serverRoll;
      }
      // ดึง world() ใหม่หลัง await เพื่อไม่ให้ถูก tick() เขียนทับ
      const w = world();
      const inst: EquipInstance | null =
        target.kind === 'equipped' ? w.hero.equipped[target.slot] : (w.hero.inventory[target.index] ?? null);
      if (!inst) return { executed: false, success: false, logText: 'ไม่พบอุปกรณ์' };
      const res = attemptEnhance(inst, w.hero.level, w.hero.materials, w.hero.zeny, rollFn);
      if (!res.executed) return { executed: false, success: false, logText: res.logText };
      w.hero.materials = res.newMaterials;
      w.hero.zeny = res.newZeny;
      if (target.kind === 'equipped') {
        w.hero.equipped = { ...w.hero.equipped, [target.slot]: res.newInstance };
        const d = derive(w.hero, w.battle.berserkTimer > 0, w.battle.blessingTimer > 0);
        w.hero.hp = Math.min(w.hero.hp, d.maxHp);
        w.hero.mp = Math.min(w.hero.mp, d.maxMp);
      } else {
        w.hero.inventory = w.hero.inventory.map((it, idx) => (idx === target.index ? res.newInstance : it));
      }
      pushLog(w, res.logText, res.success ? 'reward' : 'miss');
      publish();
      persist();
      return { executed: true, success: res.success, logText: res.logText };
    },

    refineGear: async (target, useProtection) => {
      const pre = world();
      const preInst: EquipInstance | null =
        target.kind === 'equipped' ? pre.hero.equipped[target.slot] : (pre.hero.inventory[target.index] ?? null);
      if (!preInst) return { executed: false, outcome: 'blocked', logText: 'ไม่พบอุปกรณ์' };
      let rollFn = rng;
      if (get().authUser && supabase) {
        const serverRoll = await invokeServerUpgradeRoll('refine', preInst.uid, useProtection);
        if (serverRoll !== null) rollFn = () => serverRoll;
      }
      // ดึง world() ใหม่หลัง await เพื่อไม่ให้ถูก tick() เขียนทับ
      const w = world();
      const inst: EquipInstance | null =
        target.kind === 'equipped' ? w.hero.equipped[target.slot] : (w.hero.inventory[target.index] ?? null);
      if (!inst) return { executed: false, outcome: 'blocked', logText: 'ไม่พบอุปกรณ์' };
      const res = attemptRefine(inst, useProtection, w.hero.materials, w.hero.zeny, rollFn);
      if (!res.executed) return { executed: false, outcome: res.outcome, logText: res.logText };
      w.hero.materials = res.newMaterials;
      w.hero.zeny = res.newZeny;
      if (target.kind === 'equipped') {
        w.hero.equipped = { ...w.hero.equipped, [target.slot]: res.newInstance };
        const d = derive(w.hero, w.battle.berserkTimer > 0, w.battle.blessingTimer > 0);
        w.hero.hp = Math.min(w.hero.hp, d.maxHp);
        w.hero.mp = Math.min(w.hero.mp, d.maxMp);
      } else {
        w.hero.inventory = w.hero.inventory.map((it, idx) => (idx === target.index ? res.newInstance : it));
      }
      pushLog(w, res.logText, res.outcome === 'success' ? 'reward' : 'miss');
      publish();
      persist();
      return { executed: true, outcome: res.outcome, logText: res.logText };
    },

    debug: (action) => {
      const w = world();
      const { hero: h, progress: p, battle: b } = w;
      switch (action) {
        case 'quota':
          b.floorKills = Math.max(b.floorKills, b.floorTotal);
          break;
        case 'points10':
          h.statPoints += 10;
          break;
        case 'points50':
          h.statPoints += 50;
          break;
        case 'resetStats': {
          let refunded = 0;
          for (const k of Object.keys(h.stats) as StatKey[]) {
            refunded += Math.max(0, h.stats[k] - BALANCE.startStat);
            h.stats = { ...h.stats, [k]: BALANCE.startStat };
          }
          h.statPoints += refunded;
          const d = derive(h);
          h.hp = Math.min(h.hp, d.maxHp);
          h.mp = Math.min(h.mp, d.maxMp);
          break;
        }
        case 'level1':
        case 'level5': {
          const add = action === 'level1' ? 1 : 5;
          h.level += add;
          h.statPoints += add * BALANCE.statPointsPerLevel;
          syncUnlockedSkills(h);
          const d = derive(h, w.battle.berserkTimer > 0);
          h.hp = d.maxHp;
          h.mp = d.maxMp;
          break;
        }
        case 'unlockAll':
          p.highestClearedFloor = BALANCE.m1MaxFloor;
          break;
        case 'resources':
          h.zeny += 5000;
          h.potions += 20;
          h.bluePotions += 15;
          break;
        case 'healFull': {
          const d = derive(h);
          h.hp = d.maxHp;
          h.mp = d.maxMp;
          break;
        }
        case 'offline30m': {
          const f = Math.max(1, p.highestClearedFloor);
          const rec = p.floorRecords[f] ?? { clearSeconds: [120], exp: 900, zeny: 300, kills: 100, clears: 1 };
          const reward = calculateOfflineRewards({
            floor: f,
            elapsedSeconds: 1800,
            capSeconds: getOfflineCap(w.settings),
            record: rec,
            heroLevel: h.level,
            heroExp: h.exp,
            heroJobLevel: h.jobLevel,
            heroJobExp: h.jobExp,
            bagFreeSlots: getFreeBagSlots(h),
          });
          if (reward) set({ pendingOfflineReward: reward });
          break;
        }
        case 'starterGear': {
          for (const id of EQUIPMENT_IDS) {
            if (h.inventory.length >= BALANCE.maxBagSlots) break;
            h.inventory.push(createEquipInstance(id));
          }
          break;
        }
      }
      publish();
      persist();
    },

    setAutoSkill: (id, v) => {
      const s = get();
      set({ settings: { ...s.settings, autoSkill: { ...s.settings.autoSkill, [id]: v } } });
      persist();
    },
    setSetting: (k, v) => {
      set({ settings: { ...get().settings, [k]: v } });
      persist();
    },

    setPaused: (p) => {
      if (p) { publish(); persist(); }
      set({ paused: p });
    },

    setOfflinePickerOpen: (open) => set({ offlinePickerOpen: open }),
    setBlacksmithOpen: (open) => set({ blacksmithOpen: open }),
    setSkillTreeOpen: (open) => set({ skillTreeOpen: open }),
    setDashboardOpen: (open) => set({ dashboardOpen: open }),
    setLeaderboardOpen: (open) => set({ leaderboardOpen: open }),
    setCraftingOpen: (open) => set({ craftingOpen: open }),
    refreshView: () => { publish(); },

    startOfflineFarm: (floor) => {
      const s = get();
      if (s.saveBlocked || floor < 1 || floor > s.progress.highestClearedFloor) return;
      if (!s.progress.floorRecords[floor]) return;
      publish();
      set({ offlineSession: { floor, startedAt: Date.now() }, offlinePickerOpen: false });
      persist();
    },

    wakeFromOfflineFarm: () => {
      const s = get();
      if (!s.offlineSession) return;
      const sessionFloor = s.offlineSession.floor;
      const localElapsed = (Date.now() - s.offlineSession.startedAt) / 1000;
      const finish = (elapsedSeconds: number, capSeconds: number) => {
        const cur = get();
        const reward = calculateOfflineRewards({
          floor: sessionFloor,
          elapsedSeconds,
          capSeconds,
          record: cur.progress.floorRecords[sessionFloor],
          heroLevel: cur.hero.level,
          heroExp: cur.hero.exp,
          heroJobLevel: cur.hero.jobLevel,
          heroJobExp: cur.hero.jobExp,
          bagFreeSlots: getFreeBagSlots(cur.hero),
        });
        set({ offlineSession: null, pendingOfflineReward: reward });
        persist();
      };
      if (s.authUser && supabase) {
        void invokeServerOfflineClaim().then((srv) => {
          if (srv) finish(srv.elapsedSeconds, srv.capSeconds);
          else finish(localElapsed, getOfflineCap(get().settings));
        });
      } else {
        finish(localElapsed, getOfflineCap(s.settings));
      }
    },

    checkHiddenReturn: (hiddenSeconds) => {
      const s = get();
      if (s.saveBlocked || s.offlineSession || s.pendingOfflineReward) return;
      if (hiddenSeconds < BALANCE.offlineHideThresholdSeconds) return;
      const f = s.progress.highestClearedFloor;
      if (f < 1 || !s.progress.floorRecords[f]) return;
      const finish = (elapsedSeconds: number, capSeconds: number) => {
        const cur = get();
        const reward = calculateOfflineRewards({
          floor: f,
          elapsedSeconds,
          capSeconds,
          record: cur.progress.floorRecords[f],
          heroLevel: cur.hero.level,
          heroExp: cur.hero.exp,
          heroJobLevel: cur.hero.jobLevel,
          heroJobExp: cur.hero.jobExp,
          bagFreeSlots: getFreeBagSlots(cur.hero),
        });
        if (reward) set({ pendingOfflineReward: reward });
      };
      if (s.authUser && supabase) {
        void invokeServerOfflineClaim().then((srv) => {
          if (srv) finish(srv.elapsedSeconds, srv.capSeconds);
          else finish(hiddenSeconds, getOfflineCap(get().settings));
        });
      } else {
        finish(hiddenSeconds, getOfflineCap(s.settings));
      }
    },

    claimOfflineReward: () => {
      const s = get();
      const reward = s.pendingOfflineReward;
      if (!reward) return;
      const w = world();
      grantOfflineRewards(w, reward);
      set({ pendingOfflineReward: null, offlineSession: null });
      publish();
      persist();
    },

    saveNow: () => { publish(); persist(); },

    newGame: () => {
      const s = get();
      if (s.saveBlocked) backupRaw(s.saveBlocked.raw);
      freshStart(set, persist);
    },

    resetEverything: () => {
      const s = get();
      if (s.authUser && supabase) {
        void invokeGameAction('reset_game').then((res) => {
          if (res.ok && res.saveData) applySaveData(res.saveData);
        });
        return;
      }
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (raw) backupRaw(raw);
      } catch { /* ignore */ }
      freshStart(set, persist);
    },
  };
});

function freshStart(set: (p: Partial<GameState>) => void, persist: () => void) {
  const world: World = { hero: createHero(), settings: createSettings(), progress: createProgress(), battle: createBattle() };
  startFloor(world);
  set({ ...world, view: buildView(world), saveBlocked: null, paused: false, offlineSession: null, pendingOfflineReward: null, offlinePickerOpen: false });
  persist();
}
