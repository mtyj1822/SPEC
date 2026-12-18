import { useGame } from '../store/gameStore';
import { SKILLS } from '../data/skills';

export function SkillBar() {
  const hero = useGame((s) => s.hero);
  const view = useGame((s) => s.view);
  const auto = useGame((s) => s.settings.autoSkill);
  const cast = useGame((s) => s.cast);
  const setAuto = useGame((s) => s.setAutoSkill);
  const setSkillTreeOpen = useGame((s) => s.setSkillTreeOpen);
  const hint = useGame((s) => s.hint);

  return (
    <div className="shrink-0 space-y-1 px-2 pt-2">
      <div className="grid grid-cols-4 gap-1">
        {hero.equippedSkills.map((id, slotIdx) => {
          if (!id) {
            return (
              <button
                key={`empty-${slotIdx}`}
                type="button"
                onClick={() => setSkillTreeOpen(true)}
                className="flex h-10 flex-col items-center justify-center rounded border border-dashed border-slate-500/80 bg-blue-950/40 text-[10px] font-bold text-slate-300 active:scale-95"
              >
                <span>+ ช่อง {slotIdx + 1}</span>
              </button>
            );
          }
          const def = SKILLS[id];
          const cd = view.cd[id] ?? 0;
          const cdMax = view.cdMax[id] ?? def.cooldown;
          const frac = cdMax > 0 ? cd / cdMax : 0;
          const noMp = hero.mp < def.mp;
          return (
            <div key={`${id}-${slotIdx}`} className="relative">
              <button
                onClick={() => cast(id)}
                className={`relative h-10 w-full overflow-hidden rounded border text-left ${noMp ? 'border-slate-600 opacity-70' : 'border-amber-400/80'} bg-blue-900/80 active:scale-95`}
              >
                <div className="absolute inset-x-0 bottom-0 bg-black/60" style={{ height: `${frac * 100}%` }} />
                <div className="relative flex h-full items-center gap-0.5 px-1">
                  <span className="flex shrink-0 flex-col items-center">
                    <span className="text-[7px] font-bold leading-none text-amber-300">#{slotIdx + 1}</span>
                    <span className="text-xs leading-none">{def.icon}</span>
                  </span>
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block truncate text-[9px]">{def.name}</span>
                    <span className="block text-[8px] text-sky-300">
                      {cd > 0 ? `${cd.toFixed(1)}s` : `${def.mp}MP`}
                    </span>
                  </span>
                </div>
              </button>
              <button
                onClick={() => setAuto(id, !auto[id])}
                className={`absolute -right-0.5 -top-1 z-10 h-3.5 rounded px-1 text-[8px] font-bold leading-none ${auto[id] ? 'bg-emerald-500 text-black' : 'bg-slate-600 text-slate-200'}`}
              >
                {auto[id] ? 'A' : 'M'}
              </button>
            </div>
          );
        })}
      </div>
      <div className="h-3.5 truncate text-center text-[10px] text-amber-200">
        {hint || 'ปุ่มลัดกดมือ 1–4 · A/M สลับ Auto · ระบบ Auto ร่ายทุกสกิลที่เปิดไว้'}
      </div>
    </div>
  );
}
