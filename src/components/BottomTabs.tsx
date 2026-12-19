import { useState } from 'react';
import { StatPanel } from './StatPanel';
import { MonsterPanel } from './MonsterPanel';
import { SkillAndPotion } from './SkillAndPotion';
import { BattlePanel } from './BattlePanel';
import { BagPanel } from './BagPanel';
import { SystemPanel } from './SystemPanel';
import { useGame } from '../store/gameStore';

const TABS = [
  { id: 'menu', label: 'เมนู', icon: '☰' },
  { id: 'skill', label: 'สกิล', icon: '⚡' },
  { id: 'battle', label: 'ต่อสู้', icon: '⚔️' },
  { id: 'bag', label: 'กระเป๋า', icon: '🎒' },
  { id: 'sys', label: 'ตั้งค่า', icon: '⚙️' },
] as const;

type ContentTab = 'skill' | 'battle' | 'bag' | 'sys';

export function BottomTabs() {
  const [tab, setTab] = useState<ContentTab>('battle');
  const [hubModal, setHubModal] = useState<'none' | 'menu' | 'stat' | 'monsters'>('none');
  const pts = useGame((s) => s.hero.statPoints);
  const setBlacksmithOpen = useGame((s) => s.setBlacksmithOpen);
  const setLeaderboardOpen = useGame((s) => s.setLeaderboardOpen);
  const setCraftingOpen = useGame((s) => s.setCraftingOpen);

  return (
    <div className="flex min-h-0 flex-1 flex-col pt-1">
      <div key={tab} className="ro-inset mx-2 min-h-0 flex-1 overflow-y-auto p-2">
        {tab === 'skill' && <SkillAndPotion />}
        {tab === 'battle' && <BattlePanel />}
        {tab === 'bag' && <BagPanel />}
        {tab === 'sys' && <SystemPanel />}
      </div>

      <nav className="grid shrink-0 grid-cols-5 gap-1 p-1.5">
        {TABS.map((t) => {
          const active = t.id === 'menu' ? hubModal !== 'none' : tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                if (t.id === 'menu') setHubModal((m) => (m === 'none' ? 'menu' : 'none'));
                else setTab(t.id);
              }}
              className={`ro-menu-btn relative flex flex-col items-center justify-center py-1 text-[10px] leading-tight active:translate-y-px ${active ? 'active font-bold' : ''}`}
            >
              <span className="text-sm leading-none">{t.icon}</span>
              <span className="mt-0.5 truncate">{t.label}</span>
              {t.id === 'menu' && pts > 0 && (
                <span className="absolute right-1.5 top-1 h-2 w-2 animate-pulse rounded-full bg-amber-400" />
              )}
            </button>
          );
        })}
      </nav>

      {/* หน้าต่างเมนูกลาง */}
      {hubModal === 'menu' && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setHubModal('none')}
        >
          <div
            className="ro-window ro-skin w-full max-w-[340px] overflow-hidden shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ro-title flex items-center justify-between py-1.5">
              <span>เมนู</span>
              <button type="button" onClick={() => setHubModal('none')} className="text-[11px] opacity-90 hover:opacity-100">
                ✕
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 p-3 text-xs">
              <button
                type="button"
                onClick={() => setHubModal('stat')}
                className="ro-menu-btn relative flex items-center gap-2 px-3 py-2.5 font-bold active:scale-95"
              >
                <span className="text-base">📊</span>
                <span>สเตตัส</span>
                {pts > 0 && (
                  <span className="ml-auto rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-black">
                    +{pts}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setHubModal('monsters')}
                className="ro-menu-btn flex items-center gap-2 px-3 py-2.5 font-bold active:scale-95"
              >
                <span className="text-base">👾</span>
                <span>มอนสเตอร์</span>
              </button>
              <button
                type="button"
                onClick={() => { setHubModal('none'); setBlacksmithOpen(true); }}
                className="ro-menu-btn flex items-center gap-2 px-3 py-2.5 font-bold active:scale-95"
              >
                <span className="text-base">⚒️</span>
                <span>โรงตีเหล็ก</span>
              </button>
              <button
                type="button"
                onClick={() => { setHubModal('none'); setCraftingOpen(true); }}
                className="ro-menu-btn flex items-center gap-2 px-3 py-2.5 font-bold active:scale-95"
              >
                <span className="text-base">🔨</span>
                <span>คราฟต์</span>
              </button>
              <button
                type="button"
                onClick={() => { setTab('skill'); setHubModal('none'); }}
                className="ro-menu-btn flex items-center gap-2 px-3 py-2.5 font-bold active:scale-95"
              >
                <span className="text-base">⚡</span>
                <span>สกิล & ยา</span>
              </button>
              <button
                type="button"
                onClick={() => { setTab('bag'); setHubModal('none'); }}
                className="ro-menu-btn flex items-center gap-2 px-3 py-2.5 font-bold active:scale-95"
              >
                <span className="text-base">🎒</span>
                <span>กระเป๋า</span>
              </button>
              <button
                type="button"
                onClick={() => { setTab('sys'); setHubModal('none'); }}
                className="ro-menu-btn flex items-center gap-2 px-3 py-2.5 font-bold active:scale-95"
              >
                <span className="text-base">⚙️</span>
                <span>ตั้งค่า</span>
              </button>
              <button
                type="button"
                onClick={() => { setHubModal('none'); setLeaderboardOpen(true); }}
                className="ro-menu-btn col-span-2 flex items-center justify-center gap-2 px-3 py-2 font-bold active:scale-95"
              >
                <span className="text-base">🏆</span>
                <span>อันดับผู้เล่น (Leaderboard)</span>
              </button>
            </div>
            <div className="flex justify-end border-t border-[#a9b8dd] px-3 py-2">
              <button
                type="button"
                onClick={() => setHubModal('none')}
                className="ro-menu-btn px-3 py-1 text-xs font-semibold active:scale-95"
              >
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}

      {/* หน้าต่างสเตตัสกลาง */}
      {hubModal === 'stat' && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setHubModal('none')}
        >
          <div
            className="ro-window ro-skin flex max-h-[80vh] w-full max-w-[380px] flex-col overflow-hidden shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ro-title flex items-center justify-between py-1.5">
              <span>📊 สเตตัสตัวละคร</span>
              <button type="button" onClick={() => setHubModal('none')} className="text-[11px] opacity-90 hover:opacity-100">
                ✕
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-3">
              <StatPanel />
            </div>
            <div className="flex items-center justify-between border-t border-[#a9b8dd] px-3 py-2">
              <button
                type="button"
                onClick={() => setHubModal('menu')}
                className="ro-menu-btn px-3 py-1 text-xs font-semibold active:scale-95"
              >
                ← กลับเมนู
              </button>
              <button
                type="button"
                onClick={() => setHubModal('none')}
                className="ro-menu-btn px-3 py-1 text-xs font-semibold active:scale-95"
              >
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}

      {/* หน้าต่างสารานุกรมมอนสเตอร์กลาง */}
      {hubModal === 'monsters' && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setHubModal('none')}
        >
          <div
            className="ro-window ro-skin flex max-h-[80vh] w-full max-w-[380px] flex-col overflow-hidden shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ro-title flex items-center justify-between py-1.5">
              <span>👾 ข้อมูลมอนสเตอร์</span>
              <button type="button" onClick={() => setHubModal('none')} className="text-[11px] opacity-90 hover:opacity-100">
                ✕
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-3">
              <MonsterPanel />
            </div>
            <div className="flex items-center justify-between border-t border-[#a9b8dd] px-3 py-2">
              <button
                type="button"
                onClick={() => setHubModal('menu')}
                className="ro-menu-btn px-3 py-1 text-xs font-semibold active:scale-95"
              >
                ← กลับเมนู
              </button>
              <button
                type="button"
                onClick={() => setHubModal('none')}
                className="ro-menu-btn px-3 py-1 text-xs font-semibold active:scale-95"
              >
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
