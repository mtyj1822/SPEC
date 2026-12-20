import { useEffect, useRef } from 'react';
import { useGame } from '../store/gameStore';
import { createGame } from '../game/PhaserGame';
import { TopFloorBar } from './TopFloorBar';
import { HeroHeader } from './HeroHeader';
import { SkillBar } from './SkillBar';
import { BottomTabs } from './BottomTabs';
import { SaveErrorModal } from './modals/SaveErrorModal';
import { OfflineModal } from './modals/OfflineModal';
import { BlacksmithModal } from './modals/BlacksmithModal';
import { SkillTreeModal } from './modals/SkillTreeModal';
import { AdminDashboardModal } from './modals/AdminDashboardModal';
import { LeaderboardModal } from './modals/LeaderboardModal';
import { CraftingModal } from './modals/CraftingModal';
import { AuthGate } from './AuthGate';
import { isSupabaseConfigured } from '../lib/supabase';
import { BALANCE } from '../data/balance';

function GameCanvas() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const game = createGame(ref.current);
    return () => game.destroy(true);
  }, []);
  return <div ref={ref} className="absolute inset-0" />;
}

function DeathOverlay() {
  const phase = useGame((s) => s.view.phase);
  const t = useGame((s) => s.view.deathTimer);
  if (phase !== 'dead') return null;
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/70 text-center px-4">
      <div className="text-3xl font-bold text-red-400">คุณพ่ายแพ้!</div>
      <div className="mt-2 text-white">ฟื้นคืนชีพที่ชั้นเดิมใน {Math.ceil(t)} วินาที</div>
      <div className="mt-1 text-xs text-slate-300">จำนวนที่ตีไปแล้ว เลเวล สเตตัส เงิน และของยังอยู่ครบ</div>
    </div>
  );
}

export default function App() {
  const setPaused = useGame((s) => s.setPaused);
  const checkHiddenReturn = useGame((s) => s.checkHiddenReturn);
  const initAuth = useGame((s) => s.initAuth);
  const authUser = useGame((s) => s.authUser);
  const authLoading = useGame((s) => s.authLoading);
  const saveHydrated = useGame((s) => s.saveHydrated);
  const isAdmin = useGame((s) => s.isAdmin);
  const hiddenAtRef = useRef<number | null>(null);
  useEffect(() => {
    initAuth();
    const onVis = () => {
      if (document.hidden) {
        hiddenAtRef.current = Date.now();
        setPaused(true);
      } else {
        setPaused(false);
        if (hiddenAtRef.current !== null) {
          const elapsed = (Date.now() - hiddenAtRef.current) / 1000;
          hiddenAtRef.current = null;
          checkHiddenReturn(elapsed);
        }
      }
    };
    const onUnload = () => useGame.getState().saveNow();
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('beforeunload', onUnload);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('beforeunload', onUnload);
    };
  }, [setPaused, checkHiddenReturn, initAuth]);

  if (isSupabaseConfigured && (authLoading || !authUser || !saveHydrated)) {
    return <AuthGate />;
  }

  return (
    <div className="mx-auto flex h-[100dvh] w-full max-w-[480px] flex-col bg-[#0b1222] select-none shadow-[0_0_0_2px_#b48a3e]">
      <HeroHeader />
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <GameCanvas />
        <TopFloorBar />
        <DeathOverlay />
        <PausedOverlay />
      </div>
      <div className="ro-window ro-skin relative flex h-[55%] min-h-0 flex-col !rounded-none !border-x-0 !border-b-0">
        <SkillBar />
        <BottomTabs />
      </div>
      <SaveErrorModal />
      <OfflineModal />
      <BlacksmithModal />
      <SkillTreeModal />
      <LeaderboardModal />
      <CraftingModal />
      {(import.meta.env.DEV || isAdmin) && <AdminDashboardModal />}
    </div>
  );
}

function PausedOverlay() {
  const paused = useGame((s) => s.paused);
  if (!paused) return null;
  return <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/50 text-lg">หยุดชั่วคราว</div>;
}

export const _unused = BALANCE;
