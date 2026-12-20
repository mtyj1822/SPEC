import { useEffect, useState } from 'react';
import { saveProjectConfig } from './adminSave';
import { EQUIPMENT } from '../data/equipment';
import { MATERIAL_IDS, MATERIALS } from '../data/materials';
import {
  BOSS_NAMES,
  BOSSES,
  MONSTER_HABITAT,
  MONSTER_ORDER,
  MONSTERS,
  type MonsterCustomDrop,
  type MonsterDropRates,
  type MonsterKind,
} from '../data/monsters';

export function MonstersTab({ onNotify }: { onNotify: (msg: string) => void }) {
  const [mode, setMode] = useState<'monster' | 'boss'>('monster');
  const [kind, setKind] = useState<MonsterKind>('S');
  const [search, setSearch] = useState('');

  const [name, setName] = useState('');
  const [habitat, setHabitat] = useState('');
  const [hp, setHp] = useState(45);
  const [atk, setAtk] = useState(7);
  const [def, setDef] = useState(0);
  const [flee, setFlee] = useState(0);
  const [interval, setInterval] = useState(2);
  const [exp, setExp] = useState(9);
  const [zeny, setZeny] = useState(3);
  const [dropRates, setDropRates] = useState<MonsterDropRates>({});
  const [customDrops, setCustomDrops] = useState<MonsterCustomDrop[]>([]);
  const [newDropId, setNewDropId] = useState<string>(MATERIAL_IDS[0]);
  const [newDropPct, setNewDropPct] = useState<number>(5);

  useEffect(() => {
    const src = mode === 'boss' ? BOSSES[kind] : MONSTERS[kind];
    setName(src.name);
    setHabitat(MONSTER_HABITAT[kind] ?? '');
    setHp(src.hp);
    setAtk(src.atk);
    setDef(src.def);
    setFlee(src.flee);
    setInterval(src.interval);
    setExp(src.exp);
    setZeny(src.zeny);
    setDropRates({ ...(src.dropRates ?? {}) });
    setCustomDrops([...(src.customDrops ?? [])]);
  }, [kind, mode]);

  const filtered = MONSTER_ORDER.filter((k) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const m = mode === 'boss' ? BOSSES[k] : MONSTERS[k];
    return k.toLowerCase().includes(q) || m.name.toLowerCase().includes(q);
  });

  const handleSave = async () => {
    const target = mode === 'boss' ? BOSSES[kind] : MONSTERS[kind];
    target.name = name.trim() || target.name;
    target.hp = Math.max(1, Number(hp) || 1);
    target.atk = Math.max(0, Number(atk) || 0);
    target.def = Math.max(0, Number(def) || 0);
    target.flee = Math.max(0, Number(flee) || 0);
    target.interval = Math.max(0.2, Number(interval) || 1);
    target.exp = Math.max(0, Number(exp) || 0);
    target.zeny = Math.max(0, Number(zeny) || 0);
    target.dropRates = { ...dropRates };
    target.customDrops = [...customDrops];
    if (mode === 'boss') {
      BOSS_NAMES[kind] = target.name;
    } else if (habitat.trim()) {
      MONSTER_HABITAT[kind] = habitat.trim();
    }
    const res = await saveProjectConfig();
    onNotify(
      res.savedToDisk
        ? `บันทึกลงไฟล์แล้ว: ${mode === 'boss' ? 'Boss' : 'Monster'} "${target.name}"`
        : `บันทึกในเบราว์เซอร์แล้ว (เขียนไฟล์ไม่สำเร็จ: ${res.error ?? 'ต้องรันผ่าน start-admin.bat'})`,
    );
  };

  const addCustomDrop = () => {
    const rate = Math.max(0, Math.min(1, (Number(newDropPct) || 0) / 100));
    if (rate <= 0) return;
    setCustomDrops((prev) => [...prev, { itemId: newDropId, rate }]);
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="rounded-lg border border-slate-800 bg-slate-900 p-4 lg:col-span-4">
        <div className="mb-3 flex gap-2">
          <button
            type="button"
            onClick={() => setMode('monster')}
            className={`flex-1 rounded py-1.5 text-xs font-bold ${mode === 'monster' ? 'bg-amber-500 text-black' : 'bg-slate-800 text-slate-300'}`}
          >
            มอนสเตอร์ปกติ
          </button>
          <button
            type="button"
            onClick={() => setMode('boss')}
            className={`flex-1 rounded py-1.5 text-xs font-bold ${mode === 'boss' ? 'bg-amber-500 text-black' : 'bg-slate-800 text-slate-300'}`}
          >
            บอส (Boss)
          </button>
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ค้นหามอนสเตอร์..."
          className="mb-2 w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
        />
        <div className="max-h-[460px] space-y-1 overflow-y-auto pr-1">
          {filtered.map((k) => {
            const m = mode === 'boss' ? BOSSES[k] : MONSTERS[k];
            return (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`flex w-full items-center justify-between rounded border px-2.5 py-1.5 text-left text-xs ${
                  kind === k ? 'border-amber-400 bg-amber-950/40 text-amber-200' : 'border-slate-800 bg-slate-950/60 text-slate-200 hover:bg-slate-800'
                }`}
              >
                <span className="truncate font-semibold">{m.name}</span>
                <span className="ml-2 shrink-0 text-[10px] text-slate-400">{k}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-4 rounded-lg border border-slate-800 bg-slate-900 p-4 lg:col-span-8">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <h2 className="text-sm font-bold text-amber-300">
            👾 แก้ไข {mode === 'boss' ? 'Boss' : 'Monster'}: {name} ({kind})
          </h2>
          <button
            type="button"
            onClick={() => void handleSave()}
            className="rounded bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
          >
            💾 บันทึกลงไฟล์
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
          <label className="space-y-1">
            <span className="text-slate-400">ชื่อ</span>
            <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-100" />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">ถิ่นที่อยู่ (Habitat)</span>
            <input value={habitat} onChange={(e) => setHabitat(e.target.value)} disabled={mode === 'boss'} className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-100 disabled:opacity-50" />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">HP</span>
            <input type="number" value={hp} onChange={(e) => setHp(Number(e.target.value))} className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-100" />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">ATK</span>
            <input type="number" value={atk} onChange={(e) => setAtk(Number(e.target.value))} className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-100" />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">DEF</span>
            <input type="number" value={def} onChange={(e) => setDef(Number(e.target.value))} className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-100" />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">FLEE</span>
            <input type="number" value={flee} onChange={(e) => setFlee(Number(e.target.value))} className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-100" />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">ความเร็วโจมตี (วินาที)</span>
            <input type="number" step="0.1" value={interval} onChange={(e) => setInterval(Number(e.target.value))} className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-100" />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-emerald-300">EXP ที่ได้รับ</span>
            <input type="number" value={exp} onChange={(e) => setExp(Number(e.target.value))} className="w-full rounded border border-emerald-700/60 bg-slate-950 px-2 py-1.5 text-emerald-200" />
          </label>
          <label className="space-y-1">
            <span className="font-semibold text-amber-300">Zold ที่ได้รับ</span>
            <input type="number" value={zeny} onChange={(e) => setZeny(Number(e.target.value))} className="w-full rounded border border-amber-700/60 bg-slate-950 px-2 py-1.5 text-amber-200" />
          </label>
        </div>

        <div className="rounded border border-slate-800 bg-slate-950/60 p-3 text-xs">
          <div className="mb-2 font-bold text-sky-300">🎁 เรทดรอปพื้นฐาน (%) — เว้นว่างเพื่อใช้ค่ากลางจาก BALANCE</div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="space-y-1">
              <span className="text-slate-400">Red Potion (%)</span>
              <input
                type="number"
                step="0.5"
                placeholder="ค่าเริ่มต้น"
                value={dropRates.redPotion !== undefined ? Number((dropRates.redPotion * 100).toFixed(2)) : ''}
                onChange={(e) => setDropRates((r) => ({ ...r, redPotion: e.target.value === '' ? undefined : Number(e.target.value) / 100 }))}
                className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-100"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">Blue Potion (%)</span>
              <input
                type="number"
                step="0.5"
                placeholder="ค่าเริ่มต้น"
                value={dropRates.bluePotion !== undefined ? Number((dropRates.bluePotion * 100).toFixed(2)) : ''}
                onChange={(e) => setDropRates((r) => ({ ...r, bluePotion: e.target.value === '' ? undefined : Number(e.target.value) / 100 }))}
                className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-100"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400">ใบ Protection บอส (%)</span>
              <input
                type="number"
                step="0.5"
                placeholder="7"
                value={dropRates.bossProtection !== undefined ? Number((dropRates.bossProtection * 100).toFixed(2)) : ''}
                onChange={(e) => setDropRates((r) => ({ ...r, bossProtection: e.target.value === '' ? undefined : Number(e.target.value) / 100 }))}
                className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-100"
              />
            </label>
          </div>
        </div>

        <div className="rounded border border-slate-800 bg-slate-950/60 p-3 text-xs">
          <div className="mb-2 font-bold text-amber-300">📦 ดรอปเฉพาะตัว (Custom Drops)</div>
          <div className="mb-2 flex flex-wrap gap-2">
            <select
              value={newDropId}
              onChange={(e) => setNewDropId(e.target.value)}
              className="min-w-[200px] flex-1 rounded border border-slate-700 bg-slate-900 px-2 py-1.5 text-slate-100"
            >
              {MATERIAL_IDS.map((id) => (
                <option key={id} value={id}>
                  {MATERIALS[id].icon} {MATERIALS[id].name} ({id})
                </option>
              ))}
            </select>
            <input
              type="number"
              step="0.5"
              value={newDropPct}
              onChange={(e) => setNewDropPct(Number(e.target.value))}
              className="w-24 rounded border border-slate-700 bg-slate-900 px-2 py-1.5 text-slate-100"
              placeholder="%"
            />
            <button type="button" onClick={addCustomDrop} className="rounded bg-sky-600 px-3 py-1.5 font-bold text-white hover:bg-sky-500">
              + เพิ่มดรอป
            </button>
          </div>
          {customDrops.length === 0 ? (
            <div className="text-slate-500">ยังไม่มีดรอปเฉพาะตัว</div>
          ) : (
            <div className="space-y-1">
              {customDrops.map((cd, idx) => (
                <div key={`${cd.itemId}-${idx}`} className="flex items-center justify-between rounded border border-slate-800 bg-slate-900 px-2.5 py-1.5">
                  <span>
                    {MATERIALS[cd.itemId as keyof typeof MATERIALS]?.icon ?? EQUIPMENT[cd.itemId]?.icon ?? '📦'}{' '}
                    {MATERIALS[cd.itemId as keyof typeof MATERIALS]?.name ?? EQUIPMENT[cd.itemId]?.name ?? cd.itemId}
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-emerald-300">{(cd.rate * 100).toFixed(2)}%</span>
                    <button
                      type="button"
                      onClick={() => setCustomDrops((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-red-400 hover:text-red-300"
                    >
                      ลบ
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
