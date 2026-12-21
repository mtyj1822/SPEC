import { useMemo, useState } from 'react';
import { useGame } from '../store/gameStore';
import { CharacterPreview } from './CharacterPreview';
import { ItemIcon } from './ItemIcon';
import { BALANCE } from '../data/balance';
import { AFFIX_DEFS } from '../data/affixes';
import {
  ATTACK_TYPE_LABEL,
  BONUS_LABELS,
  EQUIP_SLOTS,
  EQUIPMENT,
  getInstanceBonuses,
  RARITY_INFO,
  SLOT_INFO,
  type EquipBonuses,
  type EquipInstance,
  type EquipSlot,
  type Rarity,
} from '../data/equipment';
import { MATERIAL_IDS, MATERIALS, type MaterialId } from '../data/materials';
import { getUsedBagSlots } from '../game/battleEngine';

type Selection =
  | { kind: 'equipped'; slot: EquipSlot; inst: EquipInstance }
  | { kind: 'bag'; index: number; inst: EquipInstance }
  | { kind: 'material'; id: MaterialId }
  | null;

type BagFilter = 'all' | 'equip' | 'material';

const RARITY_CARD_BG: Record<Rarity, string> = {
  common: 'border-slate-400 bg-slate-800/80',
  uncommon: 'border-sky-400 bg-sky-950/75',
  rare: 'border-amber-400 bg-amber-950/70',
};

const RARITY_ORDER: Rarity[] = ['common', 'uncommon', 'rare'];

function formatBonusVal(key: keyof EquipBonuses, val: number): string {
  if (key === 'maxHpPct') return `${Math.round(val * 100)}%`;
  if (key === 'critDmg') return `×${val.toFixed(2)}`;
  const meta = BONUS_LABELS.find((b) => b.key === key);
  return `${Number(val.toFixed(1))}${meta?.suffix ?? ''}`;
}

export function BagPanel() {
  const hero = useGame((s) => s.hero);
  const potionCd = useGame((s) => s.view.potionCd);
  const bluePotionCd = useGame((s) => s.view.bluePotionCd);
  const equipItem = useGame((s) => s.equipItem);
  const unequipItem = useGame((s) => s.unequipItem);
  const sellItem = useGame((s) => s.sellItem);
  const sellByRarity = useGame((s) => s.sellByRarity);
  const salvageItem = useGame((s) => s.salvageItem);
  const salvageByRarity = useGame((s) => s.salvageByRarity);
  const sellMaterial = useGame((s) => s.sellMaterial);
  const setBlacksmithOpen = useGame((s) => s.setBlacksmithOpen);
  const setCraftingOpen = useGame((s) => s.setCraftingOpen);

  const [selected, setSelected] = useState<Selection>(null);
  const [bagFullMsg, setBagFullMsg] = useState(false);
  const [filter, setFilter] = useState<BagFilter>('all');
  const [quickSellOpen, setQuickSellOpen] = useState(false);
  const [quickSalvageOpen, setQuickSalvageOpen] = useState(false);
  const [sellRarities, setSellRarities] = useState<Record<Rarity, boolean>>({
    common: true,
    uncommon: false,
    rare: false,
  });
  const [salvageRarities, setSalvageRarities] = useState<Record<Rarity, boolean>>({
    common: true,
    uncommon: false,
    rare: false,
  });

  const usedSlots = getUsedBagSlots(hero);
  const bagFull = usedSlots >= BALANCE.maxBagSlots;
  const ownedMaterials = MATERIAL_IDS.filter((id) => (hero.materials[id] ?? 0) > 0);
  const emptySlots = filter === 'all' ? Math.max(0, BALANCE.maxBagSlots - usedSlots) : 0;

  const quickSellPreview = useMemo(() => {
    const grouped = new Map<string, { itemId: string; name: string; icon: string; rarity: Rarity; price: number; count: number }>();
    let totalZeny = 0;
    let totalCount = 0;
    for (const inst of hero.inventory) {
      if (inst.enhanceLevel > 0 || inst.refineLevel > 0) continue;
      const def = EQUIPMENT[inst.itemId];
      if (!def || !sellRarities[def.rarity]) continue;
      totalCount++;
      totalZeny += def.sellPrice;
      const prev = grouped.get(def.id);
      if (prev) prev.count++;
      else grouped.set(def.id, { itemId: def.id, name: def.name, icon: def.icon, rarity: def.rarity, price: def.sellPrice, count: 1 });
    }
    return { items: Array.from(grouped.values()), totalZeny, totalCount };
  }, [hero.inventory, sellRarities]);

  const quickSalvagePreview = useMemo(() => {
    const grouped = new Map<string, { itemId: string; name: string; icon: string; rarity: Rarity; count: number }>();
    let totalCount = 0;
    let minT1 = 0;
    let minT2 = 0;
    let bonusT2Max = 0;
    for (const inst of hero.inventory) {
      if (inst.enhanceLevel > 0 || inst.refineLevel > 0) continue;
      const def = EQUIPMENT[inst.itemId];
      if (!def || !salvageRarities[def.rarity]) continue;
      totalCount++;
      if (def.rarity === 'common') {
        minT1 += BALANCE.salvageRewards.common.qty;
      } else if (def.rarity === 'uncommon') {
        minT1 += BALANCE.salvageRewards.uncommon.qty;
        bonusT2Max += BALANCE.salvageRewards.uncommon.bonusQty;
      } else {
        minT2 += BALANCE.salvageRewards.rare.qty;
      }
      const prev = grouped.get(def.id);
      if (prev) prev.count++;
      else grouped.set(def.id, { itemId: def.id, name: def.name, icon: def.icon, rarity: def.rarity, count: 1 });
    }
    return { items: Array.from(grouped.values()), totalCount, minT1, minT2, bonusT2Max };
  }, [hero.inventory, salvageRarities]);

  const renderQuickSalvageModal = () => {
    if (!quickSalvageOpen) return null;
    const selectedList = RARITY_ORDER.filter((r) => salvageRarities[r]);
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" onClick={() => setQuickSalvageOpen(false)}>
        <div className="ro-window ro-skin flex max-h-[85dvh] w-full max-w-[350px] flex-col overflow-hidden shadow-xl" onClick={(e) => e.stopPropagation()}>
          <div className="ro-title flex items-center justify-between py-1.5">
            <span>🔨 ย่อยด่วนอุปกรณ์</span>
            <button type="button" onClick={() => setQuickSalvageOpen(false)} className="rounded bg-black/30 px-1.5 text-xs font-bold text-white">✕</button>
          </div>
          <div className="space-y-2 p-3 text-xs">
            <div className="text-[11px] text-slate-300">เลือกระดับที่ต้องการย่อย (ไม่รวมชิ้นที่สวมใส่หรือตีบวกแล้ว):</div>
            <div className="grid grid-cols-3 gap-1.5">
              {RARITY_ORDER.map((r) => {
                const info = RARITY_INFO[r];
                const on = salvageRarities[r];
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setSalvageRarities((prev) => ({ ...prev, [r]: !prev[r] }))}
                    className={`rounded border px-1.5 py-1 text-[11px] font-bold transition ${
                      on ? 'border-teal-400 bg-teal-500/25 text-teal-200' : 'border-slate-600 bg-slate-800/70 text-slate-400'
                    }`}
                  >
                    {on ? '☑ ' : '☐ '}{info.label}
                  </button>
                );
              })}
            </div>

            <div className="ro-inset max-h-44 space-y-1 overflow-y-auto p-2">
              {quickSalvagePreview.items.length === 0 ? (
                <div className="py-4 text-center text-[11px] text-slate-400">ไม่มีไอเทมที่ตรงเงื่อนไข</div>
              ) : (
                quickSalvagePreview.items.map((item) => (
                  <div key={item.itemId} className="flex items-center justify-between gap-2 border-b border-slate-700/60 pb-1 text-[11px] last:border-b-0 last:pb-0">
                    <span className="min-w-0 flex-1 truncate text-slate-100">
                      {item.icon} {item.name} <b className="text-amber-200">×{item.count}</b>
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-teal-300">
                      {item.rarity === 'common' && `🦴×${item.count}`}
                      {item.rarity === 'uncommon' && `🦴×${item.count * 2} + 20% 🧬`}
                      {item.rarity === 'rare' && `🧬×${item.count * 2}`}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-1 border-t border-slate-600/70 pt-2 text-[11px]">
              <span className="text-slate-300">
                รวม <b className="text-white">{quickSalvagePreview.totalCount}</b> ชิ้น
              </span>
              <span className="font-mono font-bold text-teal-300">
                {quickSalvagePreview.minT1 > 0 && `🦴 T1 ×${quickSalvagePreview.minT1} `}
                {(quickSalvagePreview.minT2 > 0 || quickSalvagePreview.bonusT2Max > 0) &&
                  `🧬 T2 ×${quickSalvagePreview.minT2}${quickSalvagePreview.bonusT2Max > 0 ? `~${quickSalvagePreview.minT2 + quickSalvagePreview.bonusT2Max}` : ''}`}
                {quickSalvagePreview.totalCount === 0 && '—'}
              </span>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setQuickSalvageOpen(false)}
                className="ro-menu-btn px-3 py-1 text-[11px] font-semibold"
              >
                ปิด
              </button>
              <button
                type="button"
                disabled={quickSalvagePreview.totalCount === 0}
                onClick={() => {
                  salvageByRarity(selectedList);
                  setQuickSalvageOpen(false);
                }}
                className="rounded bg-teal-600 px-3 py-1 text-[11px] font-bold text-white active:scale-95 disabled:opacity-40"
              >
                ย่อยทั้งหมด ({quickSalvagePreview.totalCount} ชิ้น)
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderQuickSellModal = () => {
    if (!quickSellOpen) return null;
    const selectedList = RARITY_ORDER.filter((r) => sellRarities[r]);
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" onClick={() => setQuickSellOpen(false)}>
        <div className="ro-window ro-skin flex max-h-[85dvh] w-full max-w-[350px] flex-col overflow-hidden shadow-xl" onClick={(e) => e.stopPropagation()}>
          <div className="ro-title flex items-center justify-between py-1.5">
            <span>🪙 ขายด่วนอุปกรณ์</span>
            <button type="button" onClick={() => setQuickSellOpen(false)} className="rounded bg-black/30 px-1.5 text-xs font-bold text-white">✕</button>
          </div>
          <div className="space-y-2 p-3 text-xs">
            <div className="text-[11px] text-slate-300">เลือกระดับที่ต้องการขาย (ไม่รวมชิ้นที่ตีบวกแล้ว):</div>
            <div className="grid grid-cols-3 gap-1.5">
              {RARITY_ORDER.map((r) => {
                const info = RARITY_INFO[r];
                const on = sellRarities[r];
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setSellRarities((prev) => ({ ...prev, [r]: !prev[r] }))}
                    className={`rounded border px-1.5 py-1 text-[11px] font-bold transition ${
                      on ? 'border-amber-400 bg-amber-500/25 text-amber-200' : 'border-slate-600 bg-slate-800/70 text-slate-400'
                    }`}
                  >
                    {on ? '☑ ' : '☐ '}{info.label}
                  </button>
                );
              })}
            </div>

            <div className="ro-inset max-h-48 space-y-1 overflow-y-auto p-2">
              {quickSellPreview.items.length === 0 ? (
                <div className="py-4 text-center text-[11px] text-slate-400">ไม่มีไอเทมที่ตรงเงื่อนไข</div>
              ) : (
                quickSellPreview.items.map((item) => (
                  <div key={item.itemId} className="flex items-center justify-between gap-2 border-b border-slate-700/60 pb-1 text-[11px] last:border-b-0 last:pb-0">
                    <span className="min-w-0 flex-1 truncate text-slate-100">
                      {item.icon} {item.name} <b className="text-amber-200">×{item.count}</b>
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-slate-300">{item.price} Z/ชิ้น</span>
                    <span className="shrink-0 font-mono font-bold text-amber-300">+{ (item.price * item.count).toLocaleString() } Z</span>
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center justify-between border-t border-slate-600/70 pt-2">
              <span className="text-[11px] text-slate-300">
                รวม <b className="text-white">{quickSellPreview.totalCount}</b> ชิ้น
              </span>
              <span className="font-mono text-sm font-bold text-amber-300">
                +{quickSellPreview.totalZeny.toLocaleString()} Zold
              </span>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setQuickSellOpen(false)}
                className="ro-menu-btn px-3 py-1 text-[11px] font-semibold"
              >
                ปิด
              </button>
              <button
                type="button"
                disabled={quickSellPreview.totalCount === 0}
                onClick={() => {
                  sellByRarity(selectedList);
                  setQuickSellOpen(false);
                }}
                className="rounded bg-amber-500 px-3 py-1 text-[11px] font-bold text-black active:scale-95 disabled:opacity-40"
              >
                ขายทั้งหมด (+{quickSellPreview.totalZeny.toLocaleString()} Z)
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderModal = () => {
    if (!selected) return null;
    if (selected.kind === 'material') {
      const m = MATERIALS[selected.id];
      const qty = hero.materials[selected.id] ?? 0;
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setSelected(null)}>
          <div className="ro-window ro-skin w-full max-w-[320px] overflow-hidden shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="ro-title flex items-center justify-between py-1.5">
              <span>{m.icon} {m.name}</span>
              <span className="text-[10px] font-bold text-amber-200">×{qty}</span>
            </div>
            <div className="space-y-2 p-3 text-xs">
              <div className="ro-inset p-2 text-[11px] text-slate-200">{m.desc}</div>
              <div className="flex justify-between text-[11px] text-slate-300">
                <span>ราคาขาย</span>
                <span className="font-mono font-bold text-amber-300">{m.sellPrice} Zold/ชิ้น</span>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-slate-600/60 pt-2">
                <button type="button" onClick={() => setSelected(null)} className="ro-menu-btn px-2.5 py-1 text-[11px] font-semibold">
                  ปิด
                </button>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={qty <= 0}
                    onClick={() => {
                      sellMaterial(selected.id, 1);
                      if (qty <= 1) setSelected(null);
                    }}
                    className="rounded bg-amber-500 px-2 py-1 text-[11px] font-bold text-black active:scale-95 disabled:opacity-40"
                  >
                    ขาย 1 (+{m.sellPrice} Z)
                  </button>
                  {qty > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        sellMaterial(selected.id);
                        setSelected(null);
                      }}
                      className="rounded bg-amber-600 px-2 py-1 text-[11px] font-bold text-white active:scale-95"
                    >
                      ขายหมด (+{(qty * m.sellPrice).toLocaleString()} Z)
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    const inst = selected.inst;
    const def = EQUIPMENT[inst.itemId];
    const rarity = RARITY_INFO[def.rarity];
    const instBonuses = getInstanceBonuses(inst);
    const equippedSameInst = hero.equipped[def.slot];
    const equippedSameBonuses = equippedSameInst ? getInstanceBonuses(equippedSameInst) : null;
    const isBag = selected.kind === 'bag';

    const statKeys = ([...BONUS_LABELS.map((b) => b.key), 'maxHpPct'] as (keyof EquipBonuses)[]).filter((key) => {
      const v = instBonuses[key] ?? 0;
      const eqV = isBag && equippedSameBonuses ? (equippedSameBonuses[key] ?? 0) : 0;
      return v !== 0 || eqV !== 0;
    });

    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        onClick={() => { setSelected(null); setBagFullMsg(false); }}
      >
        <div
          className="ro-window ro-skin w-full max-w-[330px] overflow-hidden shadow-xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="ro-title flex items-center justify-between py-1.5">
            <span className="flex min-w-0 items-center gap-1.5 truncate">
              <ItemIcon itemId={def.id} size={20} />
              <span className="truncate">
                {def.name}
                {(inst.enhanceLevel > 0 || inst.refineLevel > 0) && (
                  <span className="ml-1 text-amber-200">
                    {inst.enhanceLevel > 0 ? `E+${inst.enhanceLevel}` : ''}
                    {inst.refineLevel > 0 ? ` R+${inst.refineLevel}` : ''}
                  </span>
                )}
              </span>
            </span>
            <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${rarity.badgeClass}`}>
              {rarity.label}
            </span>
          </div>

          <div className="space-y-2 p-3 text-xs">
            <div className="flex items-center justify-between text-[11px] text-slate-300">
              <span>ช่อง: <b className="text-slate-100">{SLOT_INFO[def.slot].label}</b></span>
              {def.attackType && (
                <span>ตีปกติ: <b className="text-sky-300">{ATTACK_TYPE_LABEL[def.attackType]}</b></span>
              )}
            </div>

            <div className="ro-inset space-y-1 p-2">
              {statKeys.length === 0 ? (
                <div className="text-center text-[11px] text-slate-400">ไม่มีโบนัสสเตตัส</div>
              ) : (
                statKeys.map((key) => {
                  const val = instBonuses[key] ?? 0;
                  const eqVal = isBag && equippedSameBonuses ? (equippedSameBonuses[key] ?? 0) : val;
                  const diff = Number((val - eqVal).toFixed(2));
                  const label = key === 'maxHpPct' ? 'Max HP %' : (BONUS_LABELS.find((b) => b.key === key)?.label ?? key);
                  return (
                    <div key={key} className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-300">{label}</span>
                      <span className="font-mono font-bold text-slate-100">
                        {val > 0 ? `+${formatBonusVal(key, val)}` : val < 0 ? formatBonusVal(key, val) : '0'}
                        {isBag && diff !== 0 && (
                          <span className={`ml-1.5 ${diff > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                            ({diff > 0 ? `+${formatBonusVal(key, diff)}` : formatBonusVal(key, diff)})
                          </span>
                        )}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            {inst.affixes && inst.affixes.length > 0 && (
              <div className="ro-inset space-y-0.5 p-2 text-[10px] text-sky-200">
                <div className="font-bold text-slate-300">ออฟชันสุ่ม (3 Affixes)</div>
                {inst.affixes.map((a, idx) => {
                  const meta = AFFIX_DEFS[a.id];
                  return (
                    <div key={idx} className="flex justify-between">
                      <span>• {meta.label}</span>
                      <span className="font-mono font-bold text-amber-200">+{a.value}{meta.unit === '%' ? '%' : ''}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {isBag && equippedSameInst && (
              <div className="text-[10px] text-slate-400">
                เทียบกับที่ใส่อยู่: {EQUIPMENT[equippedSameInst.itemId].icon} {EQUIPMENT[equippedSameInst.itemId].name}
              </div>
            )}

            {bagFullMsg && (
              <div className="rounded bg-red-600/15 px-2 py-1 text-center text-[11px] font-semibold text-red-600">
                กระเป๋าเต็ม ({usedSlots}/{BALANCE.maxBagSlots}) กรุณาขายของก่อนถอด
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-[#a9b8dd] pt-2">
              <button
                type="button"
                onClick={() => { setSelected(null); setBagFullMsg(false); }}
                className="ro-menu-btn px-2.5 py-1 text-[11px] font-semibold active:scale-95"
              >
                ปิด
              </button>

              {isBag ? (
                <div className="flex flex-wrap justify-end gap-1">
                  <button
                    type="button"
                    disabled={inst.enhanceLevel > 0 || inst.refineLevel > 0}
                    title={inst.enhanceLevel > 0 || inst.refineLevel > 0 ? 'ห้ามย่อยอุปกรณ์ที่ตีบวกแล้ว' : 'ย่อยเป็นวัสดุมอนสเตอร์'}
                    onClick={() => {
                      salvageItem(selected.index);
                      setSelected(null);
                    }}
                    className="rounded bg-teal-600 px-2 py-1 text-[11px] font-bold text-white active:scale-95 disabled:opacity-40"
                  >
                    🔨 ย่อย
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sellItem(selected.index);
                      setSelected(null);
                    }}
                    className="rounded bg-amber-500 px-2 py-1 text-[11px] font-bold text-black active:scale-95"
                  >
                    ขาย (+{def.sellPrice} Z)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      equipItem(selected.index);
                      setSelected(null);
                    }}
                    className="rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white active:scale-95"
                  >
                    สวมใส่
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (unequipItem(selected.slot)) {
                      setSelected(null);
                      setBagFullMsg(false);
                    } else {
                      setBagFullMsg(true);
                    }
                  }}
                  className="rounded bg-slate-600 px-3 py-1 text-[11px] font-bold text-white active:scale-95"
                >
                  ถอด
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-2 text-xs">
      {/* Zeny + Red/Blue Potion */}
      <div className="grid grid-cols-3 gap-1">
        <div className="flex items-center justify-between rounded border border-amber-400/40 bg-blue-950/60 px-1.5 py-1">
          <span className="text-[10px] text-slate-300">🪙</span>
          <span className="truncate font-mono text-[11px] font-bold text-yellow-300">{hero.zeny.toLocaleString()}</span>
        </div>
        <div className="flex items-center justify-between rounded border border-slate-600/70 bg-blue-950/50 px-1.5 py-1">
          <span className="text-[10px] font-semibold text-pink-300">🧪 Red</span>
          <span className="font-mono text-[11px] font-bold">
            ×{hero.potions}{potionCd > 0 ? `(${potionCd.toFixed(0)}s)` : ''}
          </span>
        </div>
        <div className="flex items-center justify-between rounded border border-slate-600/70 bg-blue-950/50 px-1.5 py-1">
          <span className="text-[10px] font-semibold text-sky-300">💧 Blue</span>
          <span className="font-mono text-[11px] font-bold">
            ×{hero.bluePotions}{bluePotionCd > 0 ? `(${bluePotionCd.toFixed(0)}s)` : ''}
          </span>
        </div>
      </div>

      {/* ช่องสวมใส่อุปกรณ์ 7 ช่อง */}
      <div>
        <div className="mb-1 flex items-center justify-between gap-1">
          <span className="text-[11px] font-bold text-slate-300">🛡️ อุปกรณ์สวมใส่ (7 ช่อง)</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setCraftingOpen(true)}
              className="ro-menu-btn px-1.5 py-0.5 text-[10px] font-bold active:scale-95"
            >
              🔨 คราฟต์
            </button>
            <button
              type="button"
              onClick={() => setBlacksmithOpen(true)}
              className="ro-menu-btn px-1.5 py-0.5 text-[10px] font-bold active:scale-95"
            >
              ⚒️ โรงตีเหล็ก
            </button>
          </div>
        </div>
        <div className="mb-1.5 flex items-center gap-2 rounded border border-slate-700/80 bg-blue-950/40 p-2">
          <CharacterPreview equipped={hero.equipped} size={88} />
          <div className="min-w-0 flex-1 space-y-1 text-[11px]">
            <div className="font-bold text-amber-200">
              Lv.{hero.level} · Job Lv.{hero.jobLevel}
            </div>
            <div className="text-[10px] text-slate-300">
              สวมใส่แล้ว:{' '}
              <span className="font-bold text-emerald-300">
                {EQUIP_SLOTS.filter((s) => hero.equipped[s] !== null).length}/{EQUIP_SLOTS.length}
              </span>{' '}
              ช่อง
            </div>
            <div className="truncate text-[10px] text-slate-400">
              {hero.equipped.weapon
                ? `อาวุธ: ${EQUIPMENT[hero.equipped.weapon.itemId]?.name ?? ''}`
                : 'ยังไม่สวมอาวุธ'}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-1">
          {EQUIP_SLOTS.map((slot) => {
            const inst = hero.equipped[slot];
            const def = inst ? EQUIPMENT[inst.itemId] : null;
            const slotMeta = SLOT_INFO[slot];
            const slotEnh = hero.slotEnhanceLevels?.[slot] ?? 0;
            return (
              <button
                key={slot}
                type="button"
                disabled={!def || !inst}
                onClick={() => def && inst && setSelected({ kind: 'equipped', slot, inst })}
                className={`relative flex min-w-0 flex-col items-center justify-center rounded border-2 px-1 py-1.5 text-center transition active:scale-95 ${
                  def ? RARITY_CARD_BG[def.rarity] : 'border-dashed border-slate-600/70 bg-blue-950/30 opacity-75'
                }`}
              >
                {inst && inst.refineLevel > 0 && (
                  <span className="absolute right-0.5 top-0.5 rounded bg-amber-500/90 px-1 text-[8px] font-bold leading-tight text-black">
                    R+{inst.refineLevel}
                  </span>
                )}
                {slotEnh > 0 && (
                  <span className="absolute bottom-0.5 right-0.5 rounded bg-sky-500/90 px-1 text-[8px] font-bold leading-tight text-black">
                    E+{slotEnh}
                  </span>
                )}
                <div className="flex h-6 items-center justify-center leading-none">
                  {def ? <ItemIcon itemId={def.id} size={24} /> : <span className="text-base">{slotMeta.icon}</span>}
                </div>
                <div className="mt-1 w-full truncate text-[10px] font-bold text-slate-100">
                  {def ? def.name : slotMeta.label}
                </div>
                <div className="text-[9px] text-slate-400">{def ? slotMeta.label : 'ว่าง'}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* กระเป๋ารวม (อุปกรณ์ + วัตถุดิบ/แร่) + ตัวกรองหมวด + ปุ่มย่อยด่วน/ขายด่วน */}
      <div>
        <div className="mb-1 flex items-center justify-between gap-1 text-[11px]">
          <span className={`font-bold ${bagFull ? 'text-red-400' : 'text-slate-300'}`}>
            🎒 กระเป๋า ({usedSlots}/{BALANCE.maxBagSlots})
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setQuickSalvageOpen(true)}
              className="rounded bg-teal-600 px-1.5 py-0.5 text-[10px] font-bold text-white active:scale-95"
            >
              🔨 ย่อยด่วน
            </button>
            <button
              type="button"
              onClick={() => setQuickSellOpen(true)}
              className="rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-black active:scale-95"
            >
              🪙 ขายด่วน
            </button>
          </div>
        </div>

        {/* ตัวกรองหมวดหมู่ */}
        <div className="mb-1.5 grid grid-cols-3 gap-1">
          {([
            ['all', `ทั้งหมด (${usedSlots})`],
            ['equip', `อุปกรณ์ (${hero.inventory.length})`],
            ['material', `วัตถุดิบ/แร่ (${ownedMaterials.length})`],
          ] as [BagFilter, string][]).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded border px-1 py-0.5 text-[10px] font-semibold transition ${
                filter === key
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                  : 'border-slate-600/70 bg-blue-950/40 text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-5 gap-1">
          {(filter === 'all' || filter === 'equip') &&
            hero.inventory.map((inst, idx) => {
              const def = EQUIPMENT[inst.itemId];
              if (!def) return null;
              return (
                <button
                  key={`${inst.uid}-${idx}`}
                  type="button"
                  onClick={() => { setBagFullMsg(false); setSelected({ kind: 'bag', index: idx, inst }); }}
                  className={`relative flex h-11 min-w-0 flex-col items-center justify-center rounded border-2 px-0.5 text-center active:scale-95 ${RARITY_CARD_BG[def.rarity]}`}
                >
                  {inst.refineLevel > 0 && (
                    <span className="absolute right-0.5 top-0.5 rounded bg-amber-500/90 px-1 text-[8px] font-bold leading-tight text-black">
                      R+{inst.refineLevel}
                    </span>
                  )}
                  {inst.enhanceLevel > 0 && (
                    <span className="absolute bottom-0.5 right-0.5 rounded bg-sky-500/90 px-1 text-[8px] font-bold leading-tight text-black">
                      E+{inst.enhanceLevel}
                    </span>
                  )}
                  <ItemIcon itemId={def.id} size={22} />
                  <span className="mt-0.5 w-full truncate text-[9px] font-semibold text-slate-100">{def.name}</span>
                </button>
              );
            })}

          {(filter === 'all' || filter === 'material') &&
            ownedMaterials.map((id) => {
              const m = MATERIALS[id];
              const qty = hero.materials[id] ?? 0;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSelected({ kind: 'material', id })}
                  className="relative flex h-11 min-w-0 flex-col items-center justify-center rounded border-2 border-teal-500/70 bg-teal-950/50 px-0.5 text-center active:scale-95"
                >
                  <span className="absolute right-0.5 top-0 text-[8px] font-bold text-amber-200">×{qty}</span>
                  <span className="text-sm leading-none">{m.icon}</span>
                  <span className="mt-0.5 w-full truncate text-[9px] font-semibold text-slate-100">{m.name}</span>
                </button>
              );
            })}

          {Array.from({ length: emptySlots }, (_, idx) => (
            <div
              key={`empty-${idx}`}
              className="flex h-11 items-center justify-center rounded border border-slate-700/70 bg-blue-950/30 text-[10px] text-slate-500"
            >
              ·
            </div>
          ))}
        </div>

        {filter !== 'all' && ((filter === 'equip' && hero.inventory.length === 0) || (filter === 'material' && ownedMaterials.length === 0)) && (
          <div className="mt-1 rounded border border-slate-700/60 bg-blue-950/30 px-2 py-2 text-center text-[10px] text-slate-400">
            ไม่มีไอเทมในหมวดนี้
          </div>
        )}
      </div>

      {renderModal()}
      {renderQuickSalvageModal()}
      {renderQuickSellModal()}
    </div>
  );
}
