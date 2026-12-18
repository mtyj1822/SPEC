import { useEffect, useRef } from 'react';
import { useGame } from '../store/gameStore';
import { BALANCE } from '../data/balance';
import { formatFloor } from '../data/floors';
import type { LogTone } from '../game/battleEngine';

const TONE_CLASS: Record<LogTone, string> = {
  hero: 'text-slate-100',
  skill: 'text-sky-300',
  crit: 'text-yellow-300 font-semibold',
  miss: 'text-slate-400',
  enemy: 'text-rose-300',
  dodge: 'text-teal-300',
  heal: 'text-emerald-300',
  potion: 'text-pink-300',
  kill: 'text-amber-300',
  reward: 'text-lime-300',
  level: 'text-yellow-300 font-bold',
  floor: 'text-cyan-300 font-semibold',
  dead: 'text-red-400 font-bold',
};

export function BattlePanel() {
  const progress = useGame((s) => s.progress);
  const view = useGame((s) => s.view);
  const floorKills = useGame((s) => s.battle.floorKills);
  const deaths = useGame((s) => s.battle.deaths);

  const listRef = useRef<HTMLDivElement>(null);
  const stickBottom = useRef(true);
  const latestId = view.logs[0]?.id ?? 0;

  useEffect(() => {
    const el = listRef.current;
    if (el && stickBottom.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [latestId]);

  const handleScroll = () => {
    const el = listRef.current;
    if (!el) return;
    stickBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
  };

  const orderedLogs = [...view.logs].reverse();

  return (
    <div className="flex h-full min-h-0 flex-col gap-1.5 text-xs">
      <div className="flex shrink-0 items-center justify-between gap-2 rounded border border-amber-400/40 bg-blue-950/60 px-2 py-1 text-[11px]">
        <span className="truncate font-semibold text-amber-200">
          ชั้น {formatFloor(progress.currentFloor)}/{formatFloor(BALANCE.m1MaxFloor)} · {view.bossActive ? '👑 บอสประจำชั้น' : `ตีแล้ว ${view.kills}/${view.total}`}
        </span>
        <span className="shrink-0 font-mono text-slate-300">
          ฆ่า {floorKills} · ตาย {deaths}
        </span>
      </div>

      <div className="flex min-h-0 flex-1 flex-col rounded border border-slate-700/80 bg-slate-950/60 px-2 py-1">
        <div className="mb-1 flex shrink-0 items-center justify-between text-[10px] text-slate-400">
          <span>บันทึกการต่อสู้ (ล่าสุด {view.logs.length}/100)</span>
          <span>ใหม่ล่าสุดอยู่ล่าง</span>
        </div>
        <div
          ref={listRef}
          onScroll={handleScroll}
          className="min-h-0 flex-1 space-y-0.5 overflow-y-auto pr-1 text-[11px] leading-snug"
        >
          {orderedLogs.length === 0 ? (
            <div className="py-2 text-center text-slate-500">ยังไม่มีกิจกรรม</div>
          ) : (
            orderedLogs.map((log) => (
              <div key={log.id} className={`flex items-start gap-1.5 ${TONE_CLASS[log.tone]}`}>
                <span className="shrink-0 font-mono text-[10px] text-slate-500">[{log.time}]</span>
                <span className="min-w-0 break-words">{log.text}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
