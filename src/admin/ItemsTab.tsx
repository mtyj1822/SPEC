import { useEffect, useState } from 'react';
import { saveProjectConfig } from './adminSave';
import {
  BONUS_LABELS,
  EQUIP_SLOTS,
  EQUIPMENT,
  SLOT_INFO,
  type AttackType,
  type EquipBonuses,
  type EquipmentDef,
  type EquipSlot,
  type Rarity,
} from '../data/equipment';

export function ItemsTab({ onNotify }: { onNotify: (msg: string) => void }) {
  const [itemIds, setItemIds] = useState<string[]>(() => Object.keys(EQUIPMENT));
  const [selectedId, setSelectedId] = useState<string>(() => Object.keys(EQUIPMENT)[0] ?? '');
  const [isNew, setIsNew] = useState(false);
  const [search, setSearch] = useState('');

  const [idInput, setIdInput] = useState('');
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('🗡️');
  const [slot, setSlot] = useState<EquipSlot>('weapon');
  const [attackType, setAttackType] = useState<AttackType>('melee');
  const [rarity, setRarity] = useState<Rarity>('common');
  const [sellPrice, setSellPrice] = useState(15);
  const [disabled, setDisabled] = useState(false);
  const [bonuses, setBonuses] = useState<EquipBonuses>({});

  useEffect(() => {
    if (isNew || !selectedId) return;
    const def = EQUIPMENT[selectedId];
    if (!def) return;
    setIdInput(def.id);
    setName(def.name);
    setIcon(def.icon);
    setSlot(def.slot);
    setAttackType(def.attackType ?? 'melee');
    setRarity(def.rarity);
    setSellPrice(def.sellPrice);
    setDisabled(Boolean(def.disabled));
    setBonuses({ ...(def.bonuses ?? {}) });
  }, [selectedId, isNew]);

  const startNewItem = () => {
    setIsNew(true);
    setIdInput(`custom_item_${Date.now().toString().slice(-4)}`);
    setName('ไอเทมใหม่');
    setIcon('⚔️');
    setSlot('weapon');
    setAttackType('melee');
    setRarity('uncommon');
    setSellPrice(50);
    setDisabled(false);
    setBonuses({ atk: 10 });
  };

  const handleSave = async () => {
    const cleanId = idInput.trim();
    if (!cleanId) {
      onNotify('กรุณาระบุ Item ID');
      return;
    }
    const next: EquipmentDef = {
      id: cleanId,
      name: name.trim() || cleanId,
      icon: icon.trim() || '📦',
      slot,
      ...(slot === 'weapon' ? { attackType } : {}),
      rarity,
      sellPrice: Math.max(0, Number(sellPrice) || 0),
      disabled,
      bonuses: Object.fromEntries(
        Object.entries(bonuses).filter(([, v]) => typeof v === 'number' && Number.isFinite(v) && v !== 0),
      ) as EquipBonuses,
    };
    EQUIPMENT[cleanId] = next;
    const res = await saveProjectConfig();
    setItemIds(Object.keys(EQUIPMENT));
    setIsNew(false);
    setSelectedId(cleanId);
    onNotify(
      res.savedToDisk
        ? `บันทึกลงไฟล์แล้ว: "${next.name}" (${cleanId})`
        : `บันทึกในเบราว์เซอร์แล้ว (เขียนไฟล์ไม่สำเร็จ: ${res.error ?? 'ต้องรันผ่าน start-admin.bat'})`,
    );
  };

  const handleDelete = async () => {
    if (isNew || !selectedId || !(selectedId in EQUIPMENT)) return;
    const removedName = EQUIPMENT[selectedId].name;
    delete EQUIPMENT[selectedId];
    const res = await saveProjectConfig();
    const nextIds = Object.keys(EQUIPMENT);
    setItemIds(nextIds);
    setSelectedId(nextIds[0] ?? '');
    onNotify(
      res.savedToDisk
        ? `ลบไอเทม "${removedName}" และบันทึกลงไฟล์แล้ว`
        : `ลบไอเทม "${removedName}" ในเบราว์เซอร์แล้ว`,
    );
  };

  const filtered = itemIds.filter((id) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const d = EQUIPMENT[id];
    return id.toLowerCase().includes(q) || d?.name.toLowerCase().includes(q);
  });

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="rounded-lg border border-slate-800 bg-slate-900 p-4 lg:col-span-4">
        <div className="mb-2 flex gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหาไอเทม..."
            className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
          />
          <button
            type="button"
            onClick={startNewItem}
            className="shrink-0 rounded bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-500"
          >
            + เพิ่มใหม่
          </button>
        </div>
        <div className="max-h-[480px] space-y-1 overflow-y-auto pr-1">
          {filtered.map((id) => {
            const d = EQUIPMENT[id];
            if (!d) return null;
            return (
              <button
                key={id}
                type="button"
                onClick={() => { setIsNew(false); setSelectedId(id); }}
                className={`flex w-full items-center justify-between rounded border px-2.5 py-1.5 text-left text-xs ${
                  !isNew && selectedId === id
                    ? 'border-amber-400 bg-amber-950/40 text-amber-200'
                    : 'border-slate-800 bg-slate-950/60 text-slate-200 hover:bg-slate-800'
                }`}
              >
                <span className={`truncate font-semibold ${d.disabled ? 'line-through opacity-50' : ''}`}>
                  {d.icon} {d.name}
                </span>
                <span className="ml-2 shrink-0 text-[10px] text-slate-400">{SLOT_INFO[d.slot]?.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-4 rounded-lg border border-slate-800 bg-slate-900 p-4 lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
          <h2 className="text-sm font-bold text-amber-300">
            {isNew ? '✨ เพิ่มอุปกรณ์ใหม่' : `⚔️ แก้ไขอุปกรณ์: ${name} (${idInput})`}
          </h2>
          <div className="flex gap-2">
            {!isNew && (
              <button
                type="button"
                onClick={() => void handleDelete()}
                className="rounded border border-red-800 bg-red-950/60 px-3 py-1.5 text-xs font-bold text-red-300 hover:bg-red-900/60"
              >
                🗑️ ลบไอเทมนี้
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleSave()}
              className="rounded bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
            >
              💾 บันทึกลงไฟล์
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
          <label className="space-y-1">
            <span className="text-slate-400">Item ID</span>
            <input
              value={idInput}
              disabled={!isNew}
              onChange={(e) => setIdInput(e.target.value)}
              className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-100 disabled:opacity-60"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">ชื่อไอเทม</span>
            <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-100" />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">ไอคอน (Emoji)</span>
            <input value={icon} onChange={(e) => setIcon(e.target.value)} className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-100" />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">ช่องสวมใส่</span>
            <select value={slot} onChange={(e) => setSlot(e.target.value as EquipSlot)} className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-100">
              {EQUIP_SLOTS.map((s) => (
                <option key={s} value={s}>{SLOT_INFO[s].icon} {SLOT_INFO[s].label}</option>
              ))}
            </select>
          </label>
          {slot === 'weapon' && (
            <label className="space-y-1">
              <span className="text-slate-400">ประเภทการตี</span>
              <select value={attackType} onChange={(e) => setAttackType(e.target.value as AttackType)} className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-100">
                <option value="melee">ประชิด (melee)</option>
                <option value="ranged">ระยะไกล (ranged)</option>
                <option value="magic">เวทมนตร์ (magic)</option>
              </select>
            </label>
          )}
          <label className="space-y-1">
            <span className="text-slate-400">ความหายาก</span>
            <select value={rarity} onChange={(e) => setRarity(e.target.value as Rarity)} className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-100">
              <option value="common">Common (ปกติ)</option>
              <option value="uncommon">Uncommon (ดี)</option>
              <option value="rare">Rare (หายาก)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">ราคาขาย (Zold)</span>
            <input type="number" value={sellPrice} onChange={(e) => setSellPrice(Number(e.target.value))} className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-100" />
          </label>
          <label className="flex items-center gap-2 pt-5">
            <input type="checkbox" checked={disabled} onChange={(e) => setDisabled(e.target.checked)} />
            <span className="text-slate-300">ปิดการใช้งานชั่วคราว (Disabled)</span>
          </label>
        </div>

        <div className="rounded border border-slate-800 bg-slate-950/60 p-3">
          <div className="mb-2 text-xs font-bold text-sky-300">📊 ค่าสถานะโบนัส (Bonuses)</div>
          <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4">
            {BONUS_LABELS.map(({ key: k, label }) => (
              <label key={k} className="space-y-1">
                <span className="text-[11px] text-slate-400">{label} ({k})</span>
                <input
                  type="number"
                  step="any"
                  value={bonuses[k] ?? 0}
                  onChange={(e) => setBonuses((prev) => ({ ...prev, [k]: Number(e.target.value) }))}
                  className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-100"
                />
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
