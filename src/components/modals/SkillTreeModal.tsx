import { useState } from 'react';
import { useGame } from '../../store/gameStore';
import {
  ALL_ANY_SKILLS,
  canUpgradeSkill,
  createDefaultSkillLevels,
  getSkillLevel,
  getSkillMult,
  getSkillResetCost,
  SKILL_CATEGORIES,
  SKILLS,
  type AnySkillDef,
  type SkillCategoryId,
  type SkillId,
} from '../../data/skills';

type CategoryFilter = SkillCategoryId | 'all';

export function SkillTreeModal() {
  const open = useGame((s) => s.skillTreeOpen);
  const setOpen = useGame((s) => s.setSkillTreeOpen);
  const hero = useGame((s) => s.hero);
  const autoSkill = useGame((s) => s.settings.autoSkill);
  const setAutoSkill = useGame((s) => s.setAutoSkill);
  const upgradeSkill = useGame((s) => s.upgradeSkill);
  const resetSkills = useGame((s) => s.resetSkills);
  const setSkillSlot = useGame((s) => s.setSkillSlot);
  const reorderSkillSlot = useGame((s) => s.reorderSkillSlot);

  const [category, setCategory] = useState<CategoryFilter>('all');
  const [activeSlot, setActiveSlot] = useState<0 | 1 | 2 | 3>(0);
  const [detailSkill, setDetailSkill] = useState<AnySkillDef | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!open) return null;

  const defaults = createDefaultSkillLevels();
  const hasSpent = Object.entries(hero.skillLevels ?? {}).some(([id, lv]) => lv > (defaults[id] ?? 0));
  const resetCost = getSkillResetCost(hero.level);

  const list = ALL_ANY_SKILLS.filter((s) => category === 'all' || s.category === category);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2" onClick={() => setOpen(false)}>
      <div
        className="ro-window ro-skin flex max-h-[92dvh] w-full max-w-[440px] flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="ro-title flex items-center justify-between gap-2 py-1.5">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded bg-black/30 px-2 py-0.5 text-[11px] font-bold text-white active:scale-95"
          >
            &lt; กลับ
          </button>
          <span className="font-bold">⚔️ ทักษะ / สกิล (อิสระ)</span>
          {!confirmReset ? (
            <button
              type="button"
              disabled={!hasSpent}
              onClick={() => setConfirmReset(true)}
              className="rounded bg-amber-500/90 px-2 py-0.5 text-[10px] font-bold text-black active:scale-95 disabled:opacity-40"
            >
              รีเซ็ต
            </button>
          ) : (
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={hero.zeny < resetCost}
                onClick={() => {
                  resetSkills();
                  setConfirmReset(false);
                }}
                className="rounded bg-red-600 px-1.5 py-0.5 text-[9px] font-bold text-white disabled:opacity-40"
              >
                -{resetCost.toLocaleString()} Z
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded bg-slate-600 px-1.5 py-0.5 text-[9px] text-white"
              >
                ✕
              </button>
            </div>
          )}
        </div>

        {/* Status Strip */}
        <div className="flex items-center justify-between border-b border-slate-600/70 bg-[#101a34] px-3 py-1.5 text-xs">
          <span>
            แต้มสกิลคงเหลือ: <b className="font-mono text-amber-300">{hero.skillPoints} SP</b>
          </span>
          <span className="font-semibold text-sky-300">(Job Lv.{hero.jobLevel})</span>
        </div>

        {/* หมวดหมู่ตามหน้าที่ (ไม่มีอาชีพ) */}
        <div className="grid grid-cols-4 gap-1 border-b border-slate-600/60 bg-[#0d152a] p-1.5">
          {SKILL_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`rounded border py-1 text-[10px] font-bold transition ${
                category === c.id
                  ? 'border-amber-400 bg-amber-500/25 text-amber-200'
                  : 'border-slate-700 bg-slate-800/60 text-slate-300'
              }`}
            >
              {c.icon} {c.label}
            </button>
          ))}
        </div>

        {/* รายการ Card สกิล */}
        <div className="flex-1 space-y-2 overflow-y-auto bg-[#0b1224] p-2.5 text-xs">
          {list.map((s) => {
            const lv = getSkillLevel(hero.skillLevels, s.id);
            const check = canUpgradeSkill(hero.skillLevels, s.id);
            const isLocked = lv === 0 && !check.ok && Boolean(s.prereq);
            const isActive = s.kind === 'active';
            const sid = s.id as SkillId;
            const isAutoOn = isActive && Boolean(autoSkill[sid]);
            const equippedIdx = isActive ? hero.equippedSkills.indexOf(sid) : -1;

            const cardBorder = isLocked
              ? 'border-slate-700 bg-slate-900/60 opacity-70'
              : isActive
                ? 'border-amber-400/80 bg-[#1c233a]'
                : 'border-sky-400/70 bg-[#132238]';

            return (
              <div key={s.id} className={`rounded border-2 p-2 transition ${cardBorder}`}>
                <div className="flex items-start gap-2">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-slate-600 bg-black/35 text-lg">
                    {isLocked ? '🔒' : s.icon}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate font-bold text-slate-100">{s.name}</span>
                      <div className="flex shrink-0 items-center gap-1">
                        {isActive && lv > 0 && (
                          <button
                            type="button"
                            onClick={() => setAutoSkill(sid, !isAutoOn)}
                            className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                              isAutoOn ? 'bg-emerald-500 text-black' : 'bg-slate-600 text-slate-200'
                            }`}
                          >
                            {isAutoOn ? 'AUTO: เปิด' : 'AUTO: ปิด'}
                          </button>
                        )}
                        <span
                          className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                            isActive
                              ? 'bg-amber-500/25 text-amber-300'
                              : s.isKeystone
                                ? 'bg-purple-500/30 text-purple-200'
                                : 'bg-sky-500/25 text-sky-300'
                          }`}
                        >
                          {isActive ? 'Active' : s.isKeystone ? 'Keystone' : 'Passive'}
                        </span>
                      </div>
                    </div>

                    {isLocked ? (
                      <div className="mt-1 text-[10px] font-semibold text-red-300">{check.reason}</div>
                    ) : (
                      <>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[10px] text-slate-300">
                          <span>
                            Lv. <b className="text-white">{lv}</b> / {s.maxLevel}
                          </span>
                          {isActive ? (
                            <span className="text-sky-300">MP {s.mp} · CD {s.cooldown}s</span>
                          ) : (
                            <span className="truncate text-emerald-300">{s.desc}</span>
                          )}
                        </div>

                        <div className="mt-1.5 flex items-center justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => setDetailSkill(s)}
                            className="rounded border border-slate-500 bg-slate-700/80 px-2 py-0.5 text-[10px] font-semibold text-slate-200 active:scale-95"
                          >
                            รายละเอียด
                          </button>

                          <div className="flex items-center gap-1">
                            {isActive && lv > 0 && (
                              <button
                                type="button"
                                onClick={() => setSkillSlot(activeSlot, sid)}
                                className={`rounded px-2 py-0.5 text-[10px] font-bold active:scale-95 ${
                                  equippedIdx === activeSlot
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-sky-600 text-white'
                                }`}
                              >
                                {equippedIdx >= 0 ? `ปุ่มลัด #${equippedIdx + 1}` : `ใส่ปุ่มลัด #${activeSlot + 1}`}
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={!check.ok || hero.skillPoints <= 0}
                              onClick={() => upgradeSkill(s.id)}
                              className="rounded bg-amber-500 px-2.5 py-0.5 text-[10px] font-bold text-black active:scale-95 disabled:bg-slate-700 disabled:text-slate-400"
                            >
                              {lv >= s.maxLevel ? 'MAX' : '+ อัป'}
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* แถบปุ่มลัดกดมือ (4 ช่อง) */}
        <div className="border-t border-[#1d2a55] bg-[#121c38] p-2 text-xs">
          <div className="mb-1 flex items-center justify-between text-[10px] text-slate-300">
            <span className="font-bold text-amber-200">ปุ่มลัดกดมือ (4 ช่อง) — สกิล Auto ร่ายได้ทุกสกิลที่เปิดไว้</span>
            <div className="flex gap-1">
              <button
                type="button"
                disabled={activeSlot === 0}
                onClick={() => {
                  reorderSkillSlot(activeSlot, -1);
                  setActiveSlot((s) => Math.max(0, s - 1) as 0 | 1 | 2 | 3);
                }}
                className="rounded bg-slate-700 px-1.5 py-0.5 text-[9px] text-white disabled:opacity-30"
              >
                ◀
              </button>
              <button
                type="button"
                disabled={activeSlot === 3}
                onClick={() => {
                  reorderSkillSlot(activeSlot, 1);
                  setActiveSlot((s) => Math.min(3, s + 1) as 0 | 1 | 2 | 3);
                }}
                className="rounded bg-slate-700 px-1.5 py-0.5 text-[9px] text-white disabled:opacity-30"
              >
                ▶
              </button>
              {hero.equippedSkills[activeSlot] && (
                <button
                  type="button"
                  onClick={() => setSkillSlot(activeSlot, null)}
                  className="rounded bg-red-700/80 px-1.5 py-0.5 text-[9px] text-white"
                >
                  ถอด
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {([0, 1, 2, 3] as const).map((idx) => {
              const sid = hero.equippedSkills[idx];
              const def = sid ? SKILLS[sid] : null;
              const isSelected = activeSlot === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveSlot(idx)}
                  className={`flex h-11 flex-col items-center justify-center rounded border-2 px-1 text-center transition ${
                    isSelected
                      ? 'border-amber-400 bg-amber-500/20'
                      : 'border-slate-600 bg-slate-900/60'
                  }`}
                >
                  <span className="text-[8px] font-bold text-slate-400">ปุ่ม {idx + 1}</span>
                  {def ? (
                    <>
                      <span className="text-sm leading-none">{def.icon}</span>
                      <span className="w-full truncate text-[9px] font-semibold text-white">{def.name}</span>
                    </>
                  ) : (
                    <span className="text-xs font-bold text-slate-400">[ + ]</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Popup ดูรายละเอียดสกิล */}
        {detailSkill && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setDetailSkill(null)}>
            <div className="ro-window ro-skin w-full max-w-[320px] overflow-hidden shadow-xl" onClick={(e) => e.stopPropagation()}>
              <div className="ro-title flex items-center justify-between py-1.5">
                <span>{detailSkill.icon} {detailSkill.name}</span>
                <span className="text-[10px]">Lv.{getSkillLevel(hero.skillLevels, detailSkill.id)}/{detailSkill.maxLevel}</span>
              </div>
              <div className="space-y-2 p-3 text-xs">
                <div className="ro-inset p-2 text-[11px] text-slate-200">{detailSkill.desc}</div>
                {detailSkill.kind === 'active' && detailSkill.mult > 0 && (
                  <div className="text-[11px] text-amber-200">
                    ตัวคูณพลังปัจจุบัน: <b>{Math.round(getSkillMult(detailSkill, Math.max(1, getSkillLevel(hero.skillLevels, detailSkill.id))) * 100)}%</b>
                    {' '}({detailSkill.multPerLv > 0 ? `+${Math.round(detailSkill.multPerLv * 100)}%/เลเวล` : 'คงที่'})
                  </div>
                )}
                {detailSkill.kind === 'active' && (
                  <div className="text-[10px] text-slate-300">
                    MP: {detailSkill.mp} · คูลดาวน์: {detailSkill.cooldown} วิ · Auto: {detailSkill.autoNote}
                  </div>
                )}
                <div className="flex justify-end">
                  <button type="button" onClick={() => setDetailSkill(null)} className="ro-menu-btn px-3 py-1 text-[11px] font-bold">
                    ปิด
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
