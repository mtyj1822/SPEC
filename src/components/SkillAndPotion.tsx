import { useGame } from '../store/gameStore';
import { getSkillLevel, SKILLS } from '../data/skills';
import { BALANCE } from '../data/balance';
import { normalizeSkillPriority } from '../game/battleEngine';

function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-5 w-10 shrink-0 rounded-full border p-0.5 ${on ? 'border-emerald-300 bg-emerald-600' : 'border-slate-500 bg-slate-700'}`}
    >
      <span className={`block h-3.5 w-3.5 rounded-full bg-white transition-transform ${on ? 'translate-x-5' : ''}`} />
    </button>
  );
}

const THRESHOLD_OPTIONS = [0.2, 0.3, 0.4, 0.5, 0.7];

export function SkillAndPotion() {
  const settings = useGame((s) => s.settings);
  const hero = useGame((s) => s.hero);
  const setAuto = useGame((s) => s.setAutoSkill);
  const moveSkillPriority = useGame((s) => s.moveSkillPriority);
  const setSetting = useGame((s) => s.setSetting);
  const setSkillTreeOpen = useGame((s) => s.setSkillTreeOpen);

  const redThresh = settings.redPotionThresholdPct ?? BALANCE.potionAutoHpPct;
  const blueThresh = settings.bluePotionThresholdPct ?? BALANCE.bluePotionAutoMpPct;
  const priorityList = normalizeSkillPriority(settings.skillPriority).filter(
    (id) => getSkillLevel(hero.skillLevels, id) > 0,
  );

  return (
    <div className="space-y-2 text-xs">
      {/* เปิดหน้าต่าง ทักษะ / สกิล */}
      <div className="flex items-center justify-between gap-2 rounded border border-amber-400/50 bg-amber-950/25 px-2.5 py-2">
        <div className="leading-tight">
          <div className="font-bold text-amber-200">⚔️ ทักษะ / สกิล (Job Lv.{hero.jobLevel})</div>
          <div className="text-[10px] text-slate-300">
            แต้มสกิลคงเหลือ: <b className="text-amber-300">{hero.skillPoints} SP</b> · เลือกใช้สกิลอิสระ
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSkillTreeOpen(true)}
          className="ro-menu-btn shrink-0 px-2.5 py-1 text-[11px] font-bold active:scale-95"
        >
          เปิดหน้าสกิล{hero.skillPoints > 0 ? ` (+${hero.skillPoints})` : ''}
        </button>
      </div>

      {/* ลำดับและสวิตช์ Auto ของทุกสกิลที่ปลดล็อก */}
      <div className="flex items-center justify-between">
        <span className="font-bold text-amber-200">Auto สกิลทั้งหมดที่ปลดล็อก</span>
        <span className="text-[10px] text-slate-400">ร่ายบน ➔ ล่าง</span>
      </div>
      <div className="space-y-1">
        {priorityList.map((id, idx) => {
          const def = SKILLS[id];
          const lv = getSkillLevel(hero.skillLevels, id);
          return (
            <div key={id} className="flex items-center gap-1.5 rounded border border-slate-700/60 bg-blue-950/40 px-2 py-1">
              <div className="flex shrink-0 flex-col gap-0.5">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveSkillPriority(id, -1)}
                  className="rounded bg-slate-700 px-1 text-[8px] leading-tight text-white disabled:opacity-30"
                >
                  ▲
                </button>
                <button
                  type="button"
                  disabled={idx === priorityList.length - 1}
                  onClick={() => moveSkillPriority(id, 1)}
                  className="rounded bg-slate-700 px-1 text-[8px] leading-tight text-white disabled:opacity-30"
                >
                  ▼
                </button>
              </div>
              <span className="text-sm">{def.icon}</span>
              <div className="min-w-0 flex-1 leading-tight">
                <div className="truncate font-semibold">
                  {def.name} <span className="text-[10px] text-amber-300">Lv.{lv}</span>
                </div>
                <div className="truncate text-[10px] text-slate-300">MP {def.mp} · CD {def.cooldown}s</div>
              </div>
              <Toggle on={Boolean(settings.autoSkill[id])} onClick={() => setAuto(id, !settings.autoSkill[id])} />
            </div>
          );
        })}
      </div>

      {/* Red Potion */}
      <div className="border-t border-slate-600 pt-1.5 font-bold text-amber-200">Red Potion 🧪 ×{hero.potions}</div>
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1 leading-tight">
          <div>ใช้ยาแดงอัตโนมัติ (ฟื้น {BALANCE.potionHeal} HP)</div>
          <div className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-300">
            <span>เมื่อ HP &lt;</span>
            <select
              value={redThresh}
              onChange={(e) => setSetting('redPotionThresholdPct', Number(e.target.value))}
              className="rounded border border-slate-500 bg-white px-1 text-[10px] font-bold text-slate-900"
            >
              {THRESHOLD_OPTIONS.map((p) => (
                <option key={p} value={p}>{Math.round(p * 100)}%</option>
              ))}
            </select>
            <span>· CD {BALANCE.potionCooldown}s</span>
          </div>
        </div>
        <Toggle on={settings.autoPotion} onClick={() => setSetting('autoPotion', !settings.autoPotion)} />
      </div>
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1 leading-tight">
          <div>เติมยาแดงอัตโนมัติ</div>
          <div className="text-[10px] text-slate-300">ต้นชั้น ซื้อครบ {BALANCE.refillTarget} ขวด ({BALANCE.potionPrice} Z/ขวด)</div>
        </div>
        <Toggle on={settings.autoRefill} onClick={() => setSetting('autoRefill', !settings.autoRefill)} />
      </div>

      {/* Blue Potion */}
      <div className="border-t border-slate-600 pt-1.5 font-bold text-sky-300">Blue Potion 💧 ×{hero.bluePotions}</div>
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1 leading-tight">
          <div>ใช้ยาฟ้าอัตโนมัติ (ฟื้น {BALANCE.bluePotionHeal} MP)</div>
          <div className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-300">
            <span>เมื่อ MP &lt;</span>
            <select
              value={blueThresh}
              onChange={(e) => setSetting('bluePotionThresholdPct', Number(e.target.value))}
              className="rounded border border-slate-500 bg-white px-1 text-[10px] font-bold text-slate-900"
            >
              {THRESHOLD_OPTIONS.map((p) => (
                <option key={p} value={p}>{Math.round(p * 100)}%</option>
              ))}
            </select>
            <span>· CD {BALANCE.bluePotionCooldown}s</span>
          </div>
        </div>
        <Toggle on={settings.autoBluePotion} onClick={() => setSetting('autoBluePotion', !settings.autoBluePotion)} />
      </div>
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1 leading-tight">
          <div>เติมยาฟ้าอัตโนมัติ</div>
          <div className="text-[10px] text-slate-300">ต้นชั้น ซื้อครบ {BALANCE.bluePotionRefillTarget} ขวด ({BALANCE.bluePotionPrice} Z/ขวด)</div>
        </div>
        <Toggle on={settings.autoBlueRefill} onClick={() => setSetting('autoBlueRefill', !settings.autoBlueRefill)} />
      </div>

      {/* Auto Challenge Boss */}
      <div className="flex items-center gap-2 border-t border-slate-600 pt-1.5">
        <div className="min-w-0 flex-1 leading-tight">
          <div>ท้าทายบอสอัตโนมัติ</div>
          <div className="text-[10px] text-slate-300">สู้บอสทันทีเมื่อครบโควตาของชั้น</div>
        </div>
        <Toggle on={settings.autoChallenge} onClick={() => setSetting('autoChallenge', !settings.autoChallenge)} />
      </div>
    </div>
  );
}
