import { useCallback, useEffect, useRef } from 'react';
import { useGame } from '../store/gameStore';
import { STAT_INFO, STAT_KEYS, type StatKey } from '../data/stats';
import { derive } from '../game/battleEngine';
import { BALANCE } from '../data/balance';

export function StatPanel() {
  const hero = useGame((s) => s.hero);
  const allocate = useGame((s) => s.allocate);
  const d = derive(hero);
  const f1 = (n: number) => n.toFixed(1);

  const delayRef = useRef<number | null>(null);
  const repeatRef = useRef<number | null>(null);

  const stopHold = useCallback(() => {
    if (delayRef.current !== null) { window.clearTimeout(delayRef.current); delayRef.current = null; }
    if (repeatRef.current !== null) { window.clearInterval(repeatRef.current); repeatRef.current = null; }
  }, []);

  useEffect(() => {
    window.addEventListener('pointerup', stopHold);
    window.addEventListener('pointercancel', stopHold);
    return () => {
      stopHold();
      window.removeEventListener('pointerup', stopHold);
      window.removeEventListener('pointercancel', stopHold);
    };
  }, [stopHold]);

  useEffect(() => {
    if (hero.statPoints <= 0) stopHold();
  }, [hero.statPoints, stopHold]);

  const startHold = (k: StatKey) => {
    stopHold();
    allocate(k);
    delayRef.current = window.setTimeout(() => {
      repeatRef.current = window.setInterval(() => {
        const cur = useGame.getState().hero;
        if (cur.statPoints <= 0 || cur.stats[k] >= BALANCE.maxStat) {
          stopHold();
          return;
        }
        allocate(k);
      }, 65);
    }, 320);
  };

  const rows: [string, string][] = [
    ['Max HP', String(Math.floor(d.maxHp))], ['Max MP', String(Math.floor(d.maxMp))],
    ['ATK', f1(d.atk)], ['RATK', f1(d.ratk)], ['MATK', f1(d.matk)], ['DEF', String(d.def)],
    ['ASPD', `${d.aspd.toFixed(2)}/วิ`], ['FLEE', `${f1(d.flee)}%`], ['HIT', f1(d.hit)],
    ['CRIT', `${f1(d.crit)}%`], ['CRIT DMG', `×${d.critDmg.toFixed(2)}`], ['ลดคูลดาวน์', `${f1(d.cdr)}%`],
    ['ฟื้น HP/วิ', f1(d.hpRegen)], ['ฟื้น MP/วิ', f1(d.mpRegen)],
  ];

  return (
    <div className="text-xs">
      <div className="mb-1 flex items-center justify-between">
        <span className="text-slate-300">แต้มคงเหลือ</span>
        <span className="rounded bg-amber-500/90 px-2 font-bold text-black">{hero.statPoints}</span>
      </div>
      <div className="space-y-1">
        {STAT_KEYS.map((k) => (
          <div key={k} className="flex items-center gap-2">
            <span className="w-9 font-bold text-amber-200">{STAT_INFO[k].label}</span>
            <span className="w-7 text-right font-mono">{hero.stats[k]}</span>
            <span className="min-w-0 flex-1 truncate text-[10px] text-slate-300">{STAT_INFO[k].desc}</span>
            <button
              type="button"
              disabled={hero.statPoints <= 0 || hero.stats[k] >= BALANCE.maxStat}
              onPointerDown={(e) => {
                if (e.button !== 0 && e.pointerType === 'mouse') return;
                startHold(k);
              }}
              onPointerLeave={stopHold}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  allocate(k);
                }
              }}
              className="h-6 w-8 shrink-0 touch-none rounded bg-emerald-600 text-sm font-bold text-white disabled:bg-slate-600 disabled:text-slate-400 active:scale-95"
            >+</button>
          </div>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-0.5 border-t border-slate-600 pt-1.5">
        {rows.map(([l, v]) => (
          <div key={l} className="flex justify-between gap-1">
            <span className="truncate text-slate-300">{l}</span>
            <span className="shrink-0 font-mono">{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
