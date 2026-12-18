import { useMemo, useState } from 'react';
import { useGame, type GearTarget } from '../../store/gameStore';
import { BONUS_LABELS, EQUIP_SLOTS, EQUIPMENT, SLOT_INFO, type EquipBonuses, type EquipInstance } from '../../data/equipment';
import { MATERIALS } from '../../data/materials';
import { getEnhancePreview, getRefinePreview } from '../../utils/upgradeEngine';

type Tab = 'enhance' | 'refine';

function formatVal(key: keyof EquipBonuses, val: number): string {
  if (key === 'maxHpPct') return `${Math.round(val * 100)}%`;
  if (key === 'critDmg') return `×${val.toFixed(2)}`;
  const meta = BONUS_LABELS.find((b) => b.key === key);
  return `${Number(val.toFixed(1))}${meta?.suffix ?? ''}`;
}

function getTargetInstance(
  target: GearTarget | null,
  equipped: ReturnType<typeof useGame.getState>['hero']['equipped'],
  inventory: EquipInstance[],
): EquipInstance | null {
  if (!target) return null;
  if (target.kind === 'equipped') return equipped[target.slot];
  return inventory[target.index] ?? null;
}

export function BlacksmithModal() {
  const open = useGame((s) => s.blacksmithOpen);
  const setOpen = useGame((s) => s.setBlacksmithOpen);
  const hero = useGame((s) => s.hero);
  const enhanceGear = useGame((s) => s.enhanceGear);
  const refineGear = useGame((s) => s.refineGear);

  const [tab, setTab] = useState<Tab>('enhance');
  const [target, setTarget] = useState<GearTarget | null>({ kind: 'equipped', slot: 'weapon' });
  const [useProtection, setUseProtection] = useState(false);
  const [busy, setBusy] = useState(false);
  const [resultMsg, setResultMsg] = useState<{ text: string; ok: boolean } | null>(null);

  const allItems = useMemo(() => {
    const list: { key: string; target: GearTarget; inst: EquipInstance; equipped: boolean }[] = [];
    for (const slot of EQUIP_SLOTS) {
      const inst = hero.equipped[slot];
      if (inst) list.push({ key: `eq-${slot}`, target: { kind: 'equipped', slot }, inst, equipped: true });
    }
    hero.inventory.forEach((inst, idx) => {
      list.push({ key: `bag-${inst.uid}-${idx}`, target: { kind: 'bag', index: idx }, inst, equipped: false });
    });
    return list;
  }, [hero.equipped, hero.inventory]);

  if (!open) return null;

  const activeInst = getTargetInstance(target, hero.equipped, hero.inventory) ?? allItems[0]?.inst ?? null;
  const activeTarget: GearTarget | null =
    getTargetInstance(target, hero.equipped, hero.inventory) ? target : (allItems[0]?.target ?? null);

  const enhPreview = activeInst ? getEnhancePreview(activeInst, hero.level, hero.materials, hero.zeny) : null;
  const refPreview = activeInst ? getRefinePreview(activeInst, useProtection, hero.materials, hero.zeny) : null;

  const renderStatPreview = (before: EquipBonuses, after: EquipBonuses, isMax: boolean) => {
    const keys = (Object.keys({ ...before, ...after }) as (keyof EquipBonuses)[]).filter(
      (k) => (before[k] ?? 0) !== 0 || (after[k] ?? 0) !== 0,
    );
    if (keys.length === 0) return null;
    return (
      <div className="ro-inset space-y-0.5 p-2 text-[11px]">
        <div className="mb-1 text-[10px] font-bold text-slate-300">พรีวิวค่าพลังก่อน → หลัง</div>
        {keys.map((k) => {
          const b = before[k] ?? 0;
          const a = isMax ? b : (after[k] ?? 0);
          const label = k === 'maxHpPct' ? 'Max HP % (Save Point)' : (BONUS_LABELS.find((x) => x.key === k)?.label ?? k);
          return (
            <div key={k} className="flex items-center justify-between">
              <span className="text-slate-300">{label}</span>
              <span className="font-mono font-bold">
                <span className="text-slate-100">+{formatVal(k, b)}</span>
                {!isMax && a !== b && (
                  <span className="text-emerald-600"> → +{formatVal(k, a)}</span>
                )}
              </span>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3"
      onClick={() => setOpen(false)}
    >
      <div
        className="ro-window ro-skin flex max-h-[88vh] w-full max-w-[390px] flex-col overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ro-title flex items-center justify-between py-1.5">
          <span>⚒️ โรงตีเหล็ก (Blacksmith)</span>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] text-amber-200">🪙 {hero.zeny.toLocaleString()}</span>
            <button type="button" onClick={() => setOpen(false)} className="text-[11px] opacity-90 hover:opacity-100">
              ✕
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-2.5 text-xs">
          {/* เลือกอุปกรณ์ */}
          <div>
            <div className="mb-1 text-[11px] font-bold text-slate-300">เลือกอุปกรณ์ที่ต้องการตีบวก</div>
            {allItems.length === 0 ? (
              <div className="ro-inset p-3 text-center text-[11px] text-slate-400">
                ยังไม่มีอุปกรณ์ในตัวหรือในกระเป๋า
              </div>
            ) : (
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {allItems.map((entry) => {
                  const def = EQUIPMENT[entry.inst.itemId];
                  const isSel = activeInst?.uid === entry.inst.uid;
                  return (
                    <button
                      key={entry.key}
                      type="button"
                      onClick={() => { setTarget(entry.target); setResultMsg(null); }}
                      className={`shrink-0 rounded border-2 px-2 py-1 text-left transition active:scale-95 ${
                        isSel ? 'border-amber-400 bg-amber-950/60' : 'border-slate-600 bg-slate-800/75'
                      }`}
                    >
                      <div className="flex items-center gap-1 text-[11px] font-bold text-slate-100">
                        <span>{def.icon}</span>
                        <span className="max-w-[92px] truncate">{def.name}</span>
                      </div>
                      <div className="flex items-center justify-between gap-1 text-[9px] text-slate-400">
                        <span>{entry.equipped ? `ใส่(${SLOT_INFO[def.slot].label})` : 'กระเป๋า'}</span>
                        <span className="font-mono font-bold text-sky-300">
                          E+{entry.inst.enhanceLevel} R+{entry.inst.refineLevel}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {activeInst && activeTarget && (
            <>
              {/* แท็บ Enhance / Refine */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => { setTab('enhance'); setResultMsg(null); }}
                  className={`ro-menu-btn py-1.5 text-xs font-bold ${tab === 'enhance' ? 'active' : ''}`}
                >
                  🔨 Enhance (+{activeInst.enhanceLevel})
                </button>
                <button
                  type="button"
                  onClick={() => { setTab('refine'); setResultMsg(null); }}
                  className={`ro-menu-btn py-1.5 text-xs font-bold ${tab === 'refine' ? 'active' : ''}`}
                >
                  ✨ Refine (+{activeInst.refineLevel})
                </button>
              </div>

              {tab === 'enhance' && enhPreview && (
                <div className="space-y-2">
                  <div className="ro-inset space-y-1 p-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-100">
                        เป้าหมาย: Enhance +{enhPreview.currentLevel} → +{enhPreview.targetLevel}
                      </span>
                      <span className="text-[10px] text-slate-400">เพดาน Lv.{enhPreview.maxAllowedLevel}/30</span>
                    </div>

                    {/* บังคับแสดง % ความเสี่ยงชัดเจนทุกครั้ง */}
                    <div className="grid grid-cols-3 gap-1 rounded bg-blue-950/40 p-1.5 text-center text-[10px]">
                      <div>
                        <div className="text-slate-400">โอกาสสำเร็จ</div>
                        <div className="font-mono text-xs font-bold text-emerald-600">{enhPreview.successPct}%</div>
                      </div>
                      <div>
                        <div className="text-slate-400">โอกาสล้มเหลว</div>
                        <div className="font-mono text-xs font-bold text-amber-200">{enhPreview.failPct}%</div>
                      </div>
                      <div>
                        <div className="text-slate-400">โอกาสระดับลด</div>
                        <div className="font-mono text-xs font-bold text-emerald-600">0%</div>
                      </div>
                    </div>
                    <div className="text-center text-[10px] font-semibold text-emerald-600">
                      🛡️ ปลอดภัย: ระดับไม่ลด (เมื่อพลาดเสียเฉพาะวัสดุและ Zeny)
                    </div>
                  </div>

                  {renderStatPreview(enhPreview.beforeBonuses, enhPreview.afterBonuses, enhPreview.isMax)}

                  <div className="ro-inset space-y-1 p-2 text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-slate-300">{MATERIALS[enhPreview.materialId].icon} {enhPreview.materialName}</span>
                      <span className={`font-mono font-bold ${enhPreview.ownedMaterial >= enhPreview.materialCount ? 'text-emerald-600' : 'text-red-600'}`}>
                        {enhPreview.ownedMaterial} / {enhPreview.materialCount}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-300">🪙 ค่า Zeny</span>
                      <span className={`font-mono font-bold ${enhPreview.ownedZeny >= enhPreview.zenyCost ? 'text-emerald-600' : 'text-red-600'}`}>
                        {enhPreview.ownedZeny.toLocaleString()} / {enhPreview.zenyCost.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {enhPreview.reason && (
                    <div className="text-center text-[11px] font-semibold text-red-600">{enhPreview.reason}</div>
                  )}

                  <button
                    type="button"
                    disabled={!enhPreview.canUpgrade || busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        const res = await enhanceGear(activeTarget);
                        setResultMsg({ text: res.logText, ok: res.success });
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="w-full rounded bg-emerald-600 py-2 text-xs font-bold text-white shadow disabled:bg-slate-600 disabled:text-slate-300 active:scale-95"
                  >
                    {enhPreview.isMax ? 'ระดับสูงสุดแล้ว' : `ตี Enhance +${enhPreview.targetLevel}`}
                  </button>
                </div>
              )}

              {tab === 'refine' && refPreview && (
                <div className="space-y-2">
                  <div className="ro-inset space-y-1 p-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-100">
                        เป้าหมาย: Refine +{refPreview.currentLevel} → +{refPreview.targetLevel}
                      </span>
                      <span className="text-[10px] text-sky-300">
                        Save Point: +{refPreview.savePointFloor}
                      </span>
                    </div>

                    {/* บังคับแสดง % ความเสี่ยงชัดเจนทุกครั้ง */}
                    <div className="grid grid-cols-3 gap-1 rounded bg-blue-950/40 p-1.5 text-center text-[10px]">
                      <div>
                        <div className="text-slate-400">โอกาสสำเร็จ</div>
                        <div className="font-mono text-xs font-bold text-emerald-600">{refPreview.successPct}%</div>
                      </div>
                      <div>
                        <div className="text-slate-400">โอกาสล้มเหลว</div>
                        <div className="font-mono text-xs font-bold text-amber-200">{refPreview.failPct}%</div>
                      </div>
                      <div>
                        <div className="text-slate-400">โอกาสระดับลด</div>
                        <div className={`font-mono text-xs font-bold ${refPreview.dropPct > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                          {refPreview.dropPct}%
                        </div>
                      </div>
                    </div>

                    <div className={`text-center text-[10px] font-semibold ${refPreview.isSafeFromDrop ? 'text-emerald-600' : 'text-red-600'}`}>
                      {refPreview.isSafeFromDrop
                        ? '🛡️ ปลอดภัย: ระดับไม่ลด'
                        : `⚠️ หากพลาดและระดับลด จะลดเหลือ +${refPreview.dropToLevel}`}
                    </div>
                  </div>

                  {renderStatPreview(refPreview.beforeBonuses, refPreview.afterBonuses, refPreview.isMax)}

                  <div className="ro-inset space-y-1 p-2 text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-slate-300">{MATERIALS[refPreview.oreId].icon} {refPreview.oreName}</span>
                      <span className={`font-mono font-bold ${refPreview.ownedOre >= refPreview.oreCount ? 'text-emerald-600' : 'text-red-600'}`}>
                        {refPreview.ownedOre} / {refPreview.oreCount}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-300">🪙 ค่า Zeny</span>
                      <span className={`font-mono font-bold ${refPreview.ownedZeny >= refPreview.zenyCost ? 'text-emerald-600' : 'text-red-600'}`}>
                        {refPreview.ownedZeny.toLocaleString()} / {refPreview.zenyCost.toLocaleString()}
                      </span>
                    </div>
                    <label className="flex cursor-pointer items-center justify-between border-t border-slate-600/40 pt-1">
                      <span className="flex items-center gap-1.5 text-slate-200">
                        <input
                          type="checkbox"
                          checked={useProtection}
                          onChange={(e) => setUseProtection(e.target.checked)}
                          className="h-3.5 w-3.5"
                        />
                        <span>📜 ใช้ใบ Protection (กันระดับลด)</span>
                      </span>
                      <span className={`font-mono font-bold ${refPreview.protectionOwned > 0 ? 'text-sky-300' : 'text-slate-400'}`}>
                        มี {refPreview.protectionOwned} ใบ
                      </span>
                    </label>
                  </div>

                  {refPreview.reason && (
                    <div className="text-center text-[11px] font-semibold text-red-600">{refPreview.reason}</div>
                  )}

                  <button
                    type="button"
                    disabled={!refPreview.canUpgrade || busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        const res = await refineGear(activeTarget, useProtection);
                        setResultMsg({ text: res.logText, ok: res.outcome === 'success' });
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="w-full rounded bg-emerald-600 py-2 text-xs font-bold text-white shadow disabled:bg-slate-600 disabled:text-slate-300 active:scale-95"
                  >
                    {refPreview.isMax ? 'ระดับสูงสุดแล้ว' : `ตี Refine +${refPreview.targetLevel}`}
                  </button>
                </div>
              )}

              {resultMsg && (
                <div
                  className={`rounded px-2 py-1.5 text-center text-[11px] font-bold ${
                    resultMsg.ok ? 'bg-emerald-600/15 text-emerald-700' : 'bg-red-600/15 text-red-700'
                  }`}
                >
                  {resultMsg.text}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
