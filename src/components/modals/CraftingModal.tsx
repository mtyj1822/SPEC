import { useMemo, useState } from 'react';
import { useGame } from '../../store/gameStore';
import { AFFIX_DEFS, type EquipTier } from '../../data/affixes';
import { CRAFT_RECIPE_LIST, EQUIP_SLOTS, EQUIPMENT, SLOT_INFO, type EquipInstance, type EquipSlot } from '../../data/equipment';
import { MATERIALS } from '../../data/materials';
import { ItemIcon } from '../ItemIcon';

const TIERS: EquipTier[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export function CraftingModal() {
  const open = useGame((s) => s.craftingOpen);
  const setOpen = useGame((s) => s.setCraftingOpen);
  const hero = useGame((s) => s.hero);
  const craftGear = useGame((s) => s.craftGear);

  const [slot, setSlot] = useState<EquipSlot>('weapon');
  const [tier, setTier] = useState<EquipTier>(1);
  const [craftedResult, setCraftedResult] = useState<{ ok: boolean; msg: string; item?: EquipInstance } | null>(null);

  const recipes = useMemo(
    () => CRAFT_RECIPE_LIST.filter((r) => r.slot === slot && r.tier === tier),
    [slot, tier],
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3"
      onClick={() => setOpen(false)}
    >
      <div
        className="ro-window ro-skin flex max-h-[88dvh] w-full max-w-[390px] flex-col overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ro-title flex items-center justify-between py-1.5">
          <span>🔨 โรงคราฟต์อุปกรณ์ (210 สูตร)</span>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] text-amber-200">🪙 {hero.zeny.toLocaleString()} Zold</span>
            <button type="button" onClick={() => setOpen(false)} className="text-[11px] opacity-90 hover:opacity-100">
              ✕
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-2.5 text-xs">
          {/* เลือกช่อง */}
          <div className="grid grid-cols-4 gap-1">
            {EQUIP_SLOTS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => { setSlot(s); setCraftedResult(null); }}
                className={`ro-menu-btn truncate px-1 py-1 text-[10px] font-bold ${slot === s ? 'active' : ''}`}
              >
                {SLOT_INFO[s].icon} {SLOT_INFO[s].label}
              </button>
            ))}
          </div>

          {/* เลือก Tier */}
          <div className="grid grid-cols-5 gap-1">
            {TIERS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => { setTier(t); setCraftedResult(null); }}
                className={`rounded border py-1 text-[10px] font-bold transition ${
                  tier === t
                    ? 'border-amber-400 bg-amber-500/25 text-amber-200'
                    : 'border-slate-600 bg-slate-800/70 text-slate-300'
                }`}
              >
                T{t}
              </button>
            ))}
          </div>

          {/* รายการ 3 สาย (Heavy / Light / Robe) */}
          <div className="space-y-2">
            {recipes.map((r) => {
              const def = EQUIPMENT[r.resultItemId];
              const pMat = MATERIALS[r.primaryMatId];
              const sMat = MATERIALS[r.secondaryMatId];
              const ownedPrimary = hero.materials[r.primaryMatId] ?? 0;
              const ownedSecondary = hero.materials[r.secondaryMatId] ?? 0;
              const ownedPrev = r.requiredPrevItemId
                ? hero.inventory.filter((it) => it.itemId === r.requiredPrevItemId).length
                : 0;
              const prevName = r.requiredPrevItemId ? (EQUIPMENT[r.requiredPrevItemId]?.name ?? r.requiredPrevItemId) : '';

              const canCraft =
                ownedPrimary >= r.primaryMatQty &&
                ownedSecondary >= r.secondaryMatQty &&
                hero.zeny >= r.zoldCost &&
                ownedPrev >= r.requiredPrevCount;

              return (
                <div key={r.recipeId} className="ro-inset space-y-1.5 p-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 truncate text-[11px] font-bold text-slate-100">
                        {def && <ItemIcon itemId={def.id} size={22} />}
                        <span className="truncate">{r.name}</span>
                        <span className="shrink-0 rounded bg-sky-900/80 px-1 text-[9px] text-sky-200">{r.path}</span>
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Base ×{r.baseMult} · {r.refineRule} · สุ่ม 3 Affix
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canCraft}
                      onClick={() => {
                        const res = craftGear(r.recipeId);
                        if (res.ok && res.item) {
                          setCraftedResult({ ok: true, msg: `คราฟต์ ${r.name} สำเร็จ!`, item: res.item });
                        } else {
                          setCraftedResult({ ok: false, msg: res.reason ?? 'คราฟต์ไม่สำเร็จ' });
                        }
                      }}
                      className="shrink-0 rounded bg-emerald-600 px-2.5 py-1.5 text-[10px] font-bold text-white active:scale-95 disabled:bg-slate-600 disabled:opacity-50"
                    >
                      คราฟต์
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px]">
                    <div className="flex justify-between">
                      <span className="truncate text-slate-300">{pMat.icon} {pMat.name}</span>
                      <span className={`font-mono font-bold ${ownedPrimary >= r.primaryMatQty ? 'text-emerald-400' : 'text-red-400'}`}>
                        {ownedPrimary}/{r.primaryMatQty}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="truncate text-slate-300">{sMat.icon} {sMat.name}</span>
                      <span className={`font-mono font-bold ${ownedSecondary >= r.secondaryMatQty ? 'text-emerald-400' : 'text-red-400'}`}>
                        {ownedSecondary}/{r.secondaryMatQty}
                      </span>
                    </div>
                    {r.requiredPrevCount > 0 && (
                      <div className="flex justify-between">
                        <span className="truncate text-slate-300">📦 {prevName}</span>
                        <span className={`font-mono font-bold ${ownedPrev >= r.requiredPrevCount ? 'text-emerald-400' : 'text-red-400'}`}>
                          {ownedPrev}/{r.requiredPrevCount}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-slate-300">🪙 Zold</span>
                      <span className={`font-mono font-bold ${hero.zeny >= r.zoldCost ? 'text-emerald-400' : 'text-red-400'}`}>
                        {r.zoldCost.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {craftedResult && (
            <div
              className={`rounded border p-2 text-[11px] ${
                craftedResult.ok
                  ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                  : 'border-red-500 bg-red-900/40 text-red-200'
              }`}
            >
              <div className="font-bold">{craftedResult.ok ? '✨ ' : '⚠️ '}{craftedResult.msg}</div>
              {craftedResult.item?.affixes && (
                <div className="mt-1 space-y-0.5 text-[10px] text-sky-200">
                  {craftedResult.item.affixes.map((a, idx) => {
                    const meta = AFFIX_DEFS[a.id];
                    return (
                      <div key={idx}>
                        • {meta.label}: +{a.value}{meta.unit === '%' ? '%' : ''}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
