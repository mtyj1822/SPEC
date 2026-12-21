import { useMemo, useState } from 'react';
import { useGame, type GearTarget } from '../../store/gameStore';
import { AFFIX_DEFS } from '../../data/affixes';
import { BONUS_LABELS, EQUIP_SLOTS, EQUIPMENT, SLOT_INFO, type EquipBonuses, type EquipInstance, type EquipSlot } from '../../data/equipment';
import { MATERIALS } from '../../data/materials';
import { getAffixTransferRule } from '../../data/upgrade';
import { getRefinePreview, getSlotEnhancePreview } from '../../utils/upgradeEngine';
import { ItemIcon } from '../ItemIcon';

type Tab = 'enhance' | 'refine' | 'transfer';

type ForgeResultState = {
  status: 'success' | 'fail_keep' | 'fail_drop';
  title: string;
  detail: string;
} | null;

const FORGE_DELAY_MS = 1400;
const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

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
  const enhanceSlot = useGame((s) => s.enhanceSlot);
  const refineGear = useGame((s) => s.refineGear);
  const transferGearAffix = useGame((s) => s.transferGearAffix);

  const [tab, setTab] = useState<Tab>('enhance');
  const [selectedSlot, setSelectedSlot] = useState<EquipSlot>('weapon');
  const [target, setTarget] = useState<GearTarget | null>({ kind: 'equipped', slot: 'weapon' });
  const [transferTargetIdx, setTransferTargetIdx] = useState<number | null>(null);
  const [transferDonorIdx, setTransferDonorIdx] = useState<number | null>(null);
  const [useProtection, setUseProtection] = useState(false);
  const [isForging, setIsForging] = useState(false);
  const [forgeResult, setForgeResult] = useState<ForgeResultState>(null);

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

  const slotEnhLv = hero.slotEnhanceLevels?.[selectedSlot] ?? 0;
  const enhPreview = getSlotEnhancePreview(selectedSlot, slotEnhLv, hero.equipped[selectedSlot], hero.level, hero.materials, hero.zeny);
  const refPreview = activeInst ? getRefinePreview(activeInst, useProtection, hero.materials, hero.zeny) : null;

  const bagTieredItems = hero.inventory
    .map((inst, index) => ({ inst, index, def: EQUIPMENT[inst.itemId] }))
    .filter((x) => Boolean(x.def?.tier));
  const tEntry = bagTieredItems.find((x) => x.index === transferTargetIdx) ?? bagTieredItems[0] ?? null;
  const donorCandidates = bagTieredItems.filter(
    (x) => tEntry && x.index !== tEntry.index && x.def?.tier === tEntry.def?.tier && (x.inst.affixes?.length ?? 0) > 0,
  );
  const dEntry = donorCandidates.find((x) => x.index === transferDonorIdx) ?? donorCandidates[0] ?? null;
  const transferRule = tEntry?.def?.tier ? getAffixTransferRule(tEntry.def.tier) : null;
  const ownedTransferMat = transferRule ? (hero.materials[transferRule.materialId] ?? 0) : 0;
  const canTransfer = Boolean(
    tEntry &&
      dEntry &&
      transferRule &&
      ownedTransferMat >= transferRule.materialCount &&
      hero.zeny >= transferRule.zoldCost,
  );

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
      onClick={() => { if (!isForging) setOpen(false); }}
    >
      <div
        className="ro-window ro-skin flex max-h-[88vh] w-full max-w-[390px] flex-col overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ro-title flex items-center justify-between py-1.5">
          <span>⚒️ โรงตีเหล็ก (Blacksmith)</span>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] text-amber-200">🪙 {hero.zeny.toLocaleString()}</span>
            <button
              type="button"
              disabled={isForging}
              onClick={() => setOpen(false)}
              className="text-[11px] opacity-90 hover:opacity-100 disabled:opacity-40"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-2.5 text-xs">
          {/* แท็บ Enhance (Slot-bound) / Refine / Affix Transfer */}
          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              disabled={isForging}
              onClick={() => { setTab('enhance'); setForgeResult(null); }}
              className={`ro-menu-btn py-1.5 text-[11px] font-bold disabled:opacity-60 ${tab === 'enhance' ? 'active' : ''}`}
            >
              🔨 Enhance (+{slotEnhLv})
            </button>
            <button
              type="button"
              disabled={isForging}
              onClick={() => { setTab('refine'); setForgeResult(null); }}
              className={`ro-menu-btn py-1.5 text-[11px] font-bold disabled:opacity-60 ${tab === 'refine' ? 'active' : ''}`}
            >
              ✨ Refine {activeInst ? `(+${activeInst.refineLevel})` : ''}
            </button>
            <button
              type="button"
              disabled={isForging}
              onClick={() => { setTab('transfer'); setForgeResult(null); }}
              className={`ro-menu-btn py-1.5 text-[11px] font-bold disabled:opacity-60 ${tab === 'transfer' ? 'active' : ''}`}
            >
              🔮 ย้ายออฟ
            </button>
          </div>

          {tab === 'enhance' && (
            <div className="space-y-2">
              <div className="grid grid-cols-4 gap-1">
                {EQUIP_SLOTS.map((s) => {
                  const lv = hero.slotEnhanceLevels?.[s] ?? 0;
                  return (
                    <button
                      key={s}
                      type="button"
                      disabled={isForging}
                      onClick={() => { setSelectedSlot(s); setForgeResult(null); }}
                      className={`rounded border px-1 py-1 text-center text-[10px] font-bold transition ${
                        selectedSlot === s
                          ? 'border-amber-400 bg-amber-950/60 text-amber-200'
                          : 'border-slate-600 bg-slate-800/75 text-slate-300'
                      }`}
                    >
                      <div>{SLOT_INFO[s].icon} {SLOT_INFO[s].label}</div>
                      <div className="font-mono text-[9px] text-sky-300">+{lv}</div>
                    </button>
                  );
                })}
              </div>

              <div className="ro-inset space-y-1 p-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-100">
                    ช่อง{SLOT_INFO[selectedSlot].label}: +{enhPreview.currentLevel} → +{enhPreview.targetLevel}
                  </span>
                  <span className="text-[10px] text-slate-400">เพดาน Lv.{enhPreview.maxAllowedLevel}/100</span>
                </div>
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
                  🛡️ Slot-bound: ระดับติดช่องถาวร (เปลี่ยนของไม่หาย)
                </div>
              </div>

              {hero.equipped[selectedSlot] && renderStatPreview(enhPreview.beforeBonuses, enhPreview.afterBonuses, enhPreview.isMax)}

              <div className="ro-inset space-y-1 p-2 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-300">{MATERIALS[enhPreview.materialId].icon} {enhPreview.materialName}</span>
                  <span className={`font-mono font-bold ${enhPreview.ownedMaterial >= enhPreview.materialCount ? 'text-emerald-600' : 'text-red-600'}`}>
                    {enhPreview.ownedMaterial} / {enhPreview.materialCount}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">🪙 ค่า Zold</span>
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
                disabled={!enhPreview.canUpgrade || isForging}
                onClick={async () => {
                  setIsForging(true);
                  setForgeResult(null);
                  try {
                    const [res] = await Promise.all([enhanceSlot(selectedSlot), delay(FORGE_DELAY_MS)]);
                    if (!res.executed) {
                      setForgeResult({ status: 'fail_keep', title: 'ไม่สามารถตีบวกได้', detail: res.logText });
                    } else if (res.success) {
                      setForgeResult({ status: 'success', title: `สำเร็จ! +${res.newLevel}`, detail: res.logText });
                    } else {
                      setForgeResult({ status: 'fail_keep', title: 'ล้มเหลว (ระดับคงเดิม)', detail: res.logText });
                    }
                  } finally {
                    setIsForging(false);
                  }
                }}
                className="w-full rounded bg-emerald-600 py-2 text-xs font-bold text-white shadow disabled:bg-slate-600 disabled:text-slate-300 active:scale-95"
              >
                {isForging
                  ? '⚒️ กำลังตีบวก...'
                  : enhPreview.isMax
                    ? 'ระดับสูงสุดแล้ว'
                    : `ตี Enhance ช่อง${SLOT_INFO[selectedSlot].label} +${enhPreview.targetLevel}`}
              </button>
            </div>
          )}

          {tab === 'refine' && (
            <>
              <div>
                <div className="mb-1 text-[11px] font-bold text-slate-300">เลือกอุปกรณ์ที่ต้องการ Refine</div>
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
                          disabled={isForging}
                          onClick={() => { setTarget(entry.target); setForgeResult(null); }}
                          className={`shrink-0 rounded border-2 px-2 py-1 text-left transition active:scale-95 disabled:opacity-60 ${
                            isSel ? 'border-amber-400 bg-amber-950/60' : 'border-slate-600 bg-slate-800/75'
                          }`}
                        >
                          <div className="flex items-center gap-1 text-[11px] font-bold text-slate-100">
                            <ItemIcon itemId={def.id} size={18} />
                            <span className="max-w-[92px] truncate">{def.name}</span>
                          </div>
                          <div className="flex items-center justify-between gap-1 text-[9px] text-slate-400">
                            <span>{entry.equipped ? `ใส่(${SLOT_INFO[def.slot].label})` : 'กระเป๋า'}</span>
                            <span className="font-mono font-bold text-sky-300">
                              R+{entry.inst.refineLevel}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              {activeInst && activeTarget && refPreview && (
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
                      <span className="text-slate-300">🪙 ค่า Zold</span>
                      <span className={`font-mono font-bold ${refPreview.ownedZeny >= refPreview.zenyCost ? 'text-emerald-600' : 'text-red-600'}`}>
                        {refPreview.ownedZeny.toLocaleString()} / {refPreview.zenyCost.toLocaleString()}
                      </span>
                    </div>
                    <label className={`flex items-center justify-between border-t border-slate-600/40 pt-1 ${refPreview.hasDropRisk ? 'cursor-pointer' : 'cursor-not-allowed opacity-65'}`}>
                      <span className="flex items-center gap-1.5 text-slate-200">
                        <input
                          type="checkbox"
                          disabled={!refPreview.hasDropRisk}
                          checked={refPreview.hasDropRisk && useProtection}
                          onChange={(e) => setUseProtection(e.target.checked)}
                          className="h-3.5 w-3.5"
                        />
                        <span>
                          {refPreview.hasDropRisk
                            ? '📜 ใช้ใบ Protection (กันระดับลด)'
                            : '📜 ใบ Protection (ขั้นนี้ปลอดภัย ไม่ต้องใช้)'}
                        </span>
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
                    disabled={!refPreview.canUpgrade || isForging}
                    onClick={async () => {
                      setIsForging(true);
                      setForgeResult(null);
                      try {
                        const [res] = await Promise.all([refineGear(activeTarget, refPreview.useProtection), delay(FORGE_DELAY_MS)]);
                        if (!res.executed) {
                          setForgeResult({ status: 'fail_keep', title: 'ไม่สามารถตีบวกได้', detail: res.logText });
                        } else if (res.outcome === 'success') {
                          setForgeResult({ status: 'success', title: `สำเร็จ! +${refPreview.targetLevel}`, detail: res.logText });
                        } else if (res.outcome === 'fail_drop') {
                          setForgeResult({ status: 'fail_drop', title: `ล้มเหลว! ลดเหลือ +${refPreview.dropToLevel}`, detail: res.logText });
                        } else {
                          setForgeResult({ status: 'fail_keep', title: 'ล้มเหลว (ระดับคงเดิม)', detail: res.logText });
                        }
                      } finally {
                        setIsForging(false);
                      }
                    }}
                    className="w-full rounded bg-emerald-600 py-2 text-xs font-bold text-white shadow disabled:bg-slate-600 disabled:text-slate-300 active:scale-95"
                  >
                    {isForging
                      ? '⚒️ กำลังตีบวก...'
                      : refPreview.isMax
                        ? 'ระดับสูงสุดแล้ว'
                        : `ตี Refine +${refPreview.targetLevel}`}
                  </button>
                </div>
              )}
            </>
          )}

          {tab === 'transfer' && (
            <div className="space-y-2">
              <div className="ro-inset p-2 text-[10px] text-slate-300">
                🔮 ต้องถอดทั้ง <b>Target</b> และ <b>Donor</b> ลงกระเป๋าก่อน · Tier ต้องตรงกัน · โอกาสสำเร็จ <b>50%</b> (Donor หายหลังกดย้าย)
              </div>

              {bagTieredItems.length === 0 ? (
                <div className="ro-inset p-3 text-center text-[11px] text-slate-400">
                  ไม่มีอุปกรณ์คราฟต์ (มี Tier) ในกระเป๋า
                </div>
              ) : (
                <>
                  <div>
                    <div className="mb-1 text-[10px] font-bold text-slate-300">1. เลือก Target (รับ Affix)</div>
                    <div className="flex gap-1.5 overflow-x-auto pb-1">
                      {bagTieredItems.map((x) => (
                        <button
                          key={`t-${x.inst.uid}`}
                          type="button"
                          disabled={isForging}
                          onClick={() => { setTransferTargetIdx(x.index); setForgeResult(null); }}
                          className={`shrink-0 rounded border-2 px-2 py-1 text-left ${
                            tEntry?.index === x.index ? 'border-amber-400 bg-amber-950/60' : 'border-slate-600 bg-slate-800/75'
                          }`}
                        >
                          <div className="flex items-center gap-1 text-[11px] font-bold text-slate-100">
                            <ItemIcon itemId={x.def.id} size={18} />
                            <span className="truncate">{x.def.name}</span>
                          </div>
                          <div className="text-[9px] text-sky-300">T{x.def.tier} · R+{x.inst.refineLevel}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 text-[10px] font-bold text-slate-300">2. เลือก Donor (ต้นทาง Affix T{tEntry?.def.tier})</div>
                    {donorCandidates.length === 0 ? (
                      <div className="ro-inset p-2 text-center text-[10px] text-slate-400">ไม่มี Donor Tier เดียวกันที่มี Affix</div>
                    ) : (
                      <div className="flex gap-1.5 overflow-x-auto pb-1">
                        {donorCandidates.map((x) => (
                          <button
                            key={`d-${x.inst.uid}`}
                            type="button"
                            disabled={isForging}
                            onClick={() => { setTransferDonorIdx(x.index); setForgeResult(null); }}
                            className={`shrink-0 rounded border-2 px-2 py-1 text-left ${
                              dEntry?.index === x.index ? 'border-teal-400 bg-teal-950/60' : 'border-slate-600 bg-slate-800/75'
                            }`}
                          >
                            <div className="flex items-center gap-1 text-[11px] font-bold text-slate-100">
                            <ItemIcon itemId={x.def.id} size={18} />
                            <span className="truncate">{x.def.name}</span>
                          </div>
                            <div className="text-[9px] text-teal-300">Affix {x.inst.affixes?.length ?? 0} แถว</div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {dEntry?.inst.affixes && (
                    <div className="ro-inset space-y-0.5 p-2 text-[10px] text-teal-200">
                      <div className="font-bold text-slate-200">Affix ที่จะย้ายจาก Donor:</div>
                      {dEntry.inst.affixes.map((a, i) => (
                        <div key={i}>• {AFFIX_DEFS[a.id].label}: +{a.value}{AFFIX_DEFS[a.id].unit === '%' ? '%' : ''}</div>
                      ))}
                    </div>
                  )}

                  {transferRule && (
                    <div className="ro-inset space-y-1 p-2 text-[11px]">
                      <div className="flex justify-between">
                        <span className="text-slate-300">{MATERIALS[transferRule.materialId].icon} {MATERIALS[transferRule.materialId].name}</span>
                        <span className={`font-mono font-bold ${ownedTransferMat >= transferRule.materialCount ? 'text-emerald-600' : 'text-red-600'}`}>
                          {ownedTransferMat} / {transferRule.materialCount}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-300">🪙 ค่า Zold</span>
                        <span className={`font-mono font-bold ${hero.zeny >= transferRule.zoldCost ? 'text-emerald-600' : 'text-red-600'}`}>
                          {hero.zeny.toLocaleString()} / {transferRule.zoldCost.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={!canTransfer || isForging}
                    onClick={async () => {
                      if (!tEntry || !dEntry) return;
                      setIsForging(true);
                      setForgeResult(null);
                      try {
                        const [res] = await Promise.all([transferGearAffix(tEntry.index, dEntry.index), delay(FORGE_DELAY_MS)]);
                        if (!res.ok) {
                          setForgeResult({ status: 'fail_keep', title: 'ไม่สามารถย้ายได้', detail: res.reason ?? res.logText });
                        } else if (res.success) {
                          setForgeResult({ status: 'success', title: 'ย้าย Affix สำเร็จ!', detail: res.logText });
                        } else {
                          setForgeResult({ status: 'fail_keep', title: 'ล้มเหลว (Target คงเดิม, Donor หาย)', detail: res.logText });
                        }
                      } finally {
                        setIsForging(false);
                      }
                    }}
                    className="w-full rounded bg-teal-600 py-2 text-xs font-bold text-white shadow disabled:bg-slate-600 disabled:text-slate-300 active:scale-95"
                  >
                    {isForging ? '🔮 กำลังถ่ายทอดออฟชัน...' : '🔮 ย้ายออฟชัน (50%)'}
                  </button>
                </>
              )}
            </div>
          )}

          {isForging && (
            <div className="forge-charge-anim flex items-center justify-center gap-2 rounded border-2 border-amber-400 bg-amber-950/50 px-3 py-2.5 text-center">
              <span className="forge-hammer-anim text-lg">🔨</span>
              <span className="text-xs font-bold text-amber-200">กำลังหลอมตีบวก...</span>
              <span className="text-sm text-amber-300">✨</span>
            </div>
          )}

          {!isForging && forgeResult && (
            <div
              className={`rounded border-2 px-2.5 py-2 text-center ${
                forgeResult.status === 'success'
                  ? 'forge-success-anim border-amber-400 bg-amber-500/20 text-amber-200'
                  : forgeResult.status === 'fail_drop'
                    ? 'forge-fail-drop-anim border-red-500 bg-red-900/40 text-red-200'
                    : 'forge-fail-keep-anim border-orange-400/70 bg-slate-700/60 text-orange-200'
              }`}
            >
              <div className="text-xs font-bold">
                {forgeResult.status === 'success' ? '✨ ' : forgeResult.status === 'fail_drop' ? '💥 ' : '💨 '}
                {forgeResult.title}
              </div>
              <div className="mt-0.5 text-[10px] opacity-90">{forgeResult.detail}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
