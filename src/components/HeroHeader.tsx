import { useGame } from '../store/gameStore';
import { expForNext, jobExpForNext } from '../data/stats';

export function HeroHeader() {
  const hero = useGame((s) => s.hero);
  const view = useGame((s) => s.view);

  const hpPct = view.maxHp > 0 ? Math.min(100, (hero.hp / view.maxHp) * 100) : 0;
  const mpPct = view.maxMp > 0 ? Math.min(100, (hero.mp / view.maxMp) * 100) : 0;
  const expMax = expForNext(hero.level);
  const expPct = expMax > 0 ? Math.min(100, (hero.exp / expMax) * 100) : 0;
  const jobMax = jobExpForNext(hero.jobLevel);
  const jobPct = jobMax > 0 ? Math.min(100, (hero.jobExp / jobMax) * 100) : 0;

  return (
    <div className="shrink-0 border-b-2 border-[#c69142] bg-gradient-to-b from-[#3a2313] to-[#21140b] px-2.5 py-1.5 text-[#f7ebd8] shadow-[inset_0_1px_0_rgba(255,220,165,0.18),0_2px_6px_rgba(0,0,0,0.45)]">
      {/* แถวบน: ชื่อ + แต้มคงเหลือ + Zold */}
      <div className="mb-1 flex items-center justify-between gap-1.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-xs font-bold tracking-wide text-[#f7ebd8]">⚔️ นักผจญภัย</span>
          {(hero.statPoints > 0 || hero.skillPoints > 0) && (
            <span className="shrink-0 animate-pulse rounded border border-[#fde68a] bg-[#cf8f2b]/30 px-1 py-0.5 text-[9px] font-bold leading-none text-[#fde68a]">
              {hero.statPoints > 0 ? `+${hero.statPoints}` : ''}
              {hero.skillPoints > 0 ? ` 🌳${hero.skillPoints}` : ''}
            </span>
          )}
        </div>
        <div className="shrink-0 font-mono text-xs font-bold text-[#f8d87c]">
          🪙 {hero.zeny.toLocaleString()}
        </div>
      </div>

      {/* หลอด HP */}
      <div className="space-y-[3px]">
        <div className="flex items-center gap-1.5">
          <span className="w-8 shrink-0 text-[10px] font-extrabold text-[#f87171]">HP</span>
          <div className="relative h-[13px] min-w-0 flex-1 overflow-hidden rounded-sm border border-[#6b3428] bg-[#160b08]">
            <div
              className="h-full transition-[width] duration-100"
              style={{ width: `${hpPct}%`, background: 'linear-gradient(90deg, #991b1b, #ef4444, #f87171)' }}
            />
            <div className="absolute inset-x-0 top-0 h-[4px] bg-white/20" />
            <div className="absolute inset-0 flex items-center justify-center text-[9px] font-bold leading-none text-[#fff8eb] [text-shadow:0_1px_2px_#000]">
              HP {Math.floor(hero.hp)} / {Math.floor(view.maxHp)}
            </div>
          </div>
        </div>

        {/* หลอด MP */}
        <div className="flex items-center gap-1.5">
          <span className="w-8 shrink-0 text-[10px] font-extrabold text-[#7dd3fc]">MP</span>
          <div className="relative h-[13px] min-w-0 flex-1 overflow-hidden rounded-sm border border-[#4a3a2a] bg-[#120d0a]">
            <div
              className="h-full transition-[width] duration-100"
              style={{ width: `${mpPct}%`, background: 'linear-gradient(90deg, #1e3a8a, #2563eb, #60a5fa)' }}
            />
            <div className="absolute inset-x-0 top-0 h-[4px] bg-white/20" />
            <div className="absolute inset-0 flex items-center justify-center text-[9px] font-bold leading-none text-[#fff8eb] [text-shadow:0_1px_2px_#000]">
              {Math.floor(hero.mp)} / {Math.floor(view.maxMp)}
            </div>
          </div>
        </div>

        {/* หลอด Base EXP (ซ้าย->ขวา) และ Job EXP (ขวา->ซ้าย) */}
        <div className="flex items-center gap-1 pt-0.5">
          <span className="shrink-0 rounded-full border border-[#c69142]/80 bg-[#2c1c10] px-1.5 py-[1px] text-[9px] font-bold leading-none text-[#f8d87c]">
            Base Lv.{hero.level}
          </span>
          <div className="flex min-w-0 flex-1 items-center gap-1">
            <div className="relative h-[8px] min-w-0 flex-1 overflow-hidden rounded-full border border-[#633e22] bg-[#140c07]">
              <div
                className="h-full rounded-full transition-[width] duration-100"
                style={{ width: `${expPct}%`, background: 'linear-gradient(90deg, #ec4899, #f59e0b, #fde047)' }}
              />
            </div>
            <div className="relative flex h-[8px] min-w-0 flex-1 justify-end overflow-hidden rounded-full border border-[#4a3a2a] bg-[#140c07]">
              <div
                className="h-full rounded-full transition-[width] duration-100"
                style={{ width: `${jobPct}%`, background: 'linear-gradient(270deg, #06b6d4, #38bdf8, #7dd3fc)' }}
              />
            </div>
          </div>
          <span className="shrink-0 rounded-full border border-[#5ea8c4]/70 bg-[#12252e] px-1.5 py-[1px] text-[9px] font-bold leading-none text-[#7dd3fc]">
            Job Lv.{hero.jobLevel}
          </span>
        </div>
      </div>
    </div>
  );
}
