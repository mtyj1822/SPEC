import { useEffect, useState } from 'react';
import { BALANCE } from '../data/balance';
import { saveCustomData } from '../data/dataRegistry';
import { CUSTOM_MAP_POOLS, getFloorPool, getMapInfo } from '../data/floors';
import { MONSTER_ORDER, MONSTERS, type MonsterKind } from '../data/monsters';

const TOTAL_MAPS = BALANCE.m1MaxFloor / BALANCE.stagesPerChapter;

export function MapsTab({ onNotify }: { onNotify: (msg: string) => void }) {
  const [chapter, setChapter] = useState(1);
  const [pool, setPool] = useState<MonsterKind[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    setPool([...getFloorPool((chapter - 1) * BALANCE.stagesPerChapter + 1)]);
  }, [chapter]);

  const mapInfo = getMapInfo((chapter - 1) * BALANCE.stagesPerChapter + 1);
  const filteredMonsters = MONSTER_ORDER.filter((k) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const m = MONSTERS[k];
    return k.toLowerCase().includes(q) || m.name.toLowerCase().includes(q);
  });

  const addMonster = (k: MonsterKind) => {
    if (pool.includes(k)) return;
    setPool((prev) => [...prev, k]);
  };

  const removeMonster = (k: MonsterKind) => {
    if (pool.length <= 1) {
      onNotify('ต้องมีมอนสเตอร์อย่างน้อย 1 ตัวใน Map');
      return;
    }
    setPool((prev) => prev.filter((x) => x !== k));
  };

  const handleSave = () => {
    if (pool.length === 0) return;
    CUSTOM_MAP_POOLS[chapter] = [...pool];
    saveCustomData();
    onNotify(`บันทึก Map ${chapter} (${mapInfo.name}) แล้ว`);
  };

  const handleResetMap = () => {
    delete CUSTOM_MAP_POOLS[chapter];
    saveCustomData();
    setPool([...getFloorPool((chapter - 1) * BALANCE.stagesPerChapter + 1)]);
    onNotify(`รีเซ็ต Map ${chapter} เป็นค่าเริ่มต้นแล้ว`);
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="rounded-lg border border-slate-800 bg-slate-900 p-4 lg:col-span-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-amber-300">🗺️ เลือก Map (1–{TOTAL_MAPS})</h2>
          <select
            value={chapter}
            onChange={(e) => setChapter(Number(e.target.value))}
            className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
          >
            {Array.from({ length: TOTAL_MAPS }, (_, i) => i + 1).map((ch) => {
              const info = getMapInfo((ch - 1) * BALANCE.stagesPerChapter + 1);
              return (
                <option key={ch} value={ch}>
                  Map {ch}: {info.name} (ชั้น {ch}-1..{ch}-10)
                </option>
              );
            })}
          </select>
        </div>

        <div className="mb-3 rounded border border-slate-800 bg-slate-950/70 p-3 text-xs">
          <div className="font-bold text-slate-100">{mapInfo.name}</div>
          <div className="mt-0.5 text-slate-400">
            ธีม: <span className="text-sky-300">{mapInfo.theme}</span> · มอนสเตอร์ใน Map: {pool.length} ตัว
          </div>
        </div>

        <div className="mb-2 text-xs font-semibold text-slate-300">มอนสเตอร์ที่เกิดใน Map นี้ (คลิกเพื่อลบ)</div>
        <div className="flex flex-wrap gap-1.5">
          {pool.map((k) => {
            const m = MONSTERS[k];
            return (
              <button
                key={k}
                type="button"
                onClick={() => removeMonster(k)}
                className="flex items-center gap-1.5 rounded border border-emerald-700/60 bg-emerald-950/50 px-2.5 py-1 text-xs text-emerald-200 hover:border-red-500 hover:bg-red-950/50 hover:text-red-200"
                title="คลิกเพื่อนำออกจาก Map"
              >
                <span>{m?.name ?? k}</span>
                <span className="text-[10px] opacity-70">✕</span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={handleSave}
            className="flex-1 rounded bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-500"
          >
            💾 บันทึก Map นี้
          </button>
          <button
            type="button"
            onClick={handleResetMap}
            className="rounded border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
          >
            คืนค่าเดิม
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-slate-800 bg-slate-900 p-4 lg:col-span-7">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-sky-300">➕ เพิ่มมอนสเตอร์เข้า Map</h2>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหาชื่อ หรือ ID..."
            className="w-56 rounded border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-slate-100"
          />
        </div>
        <div className="grid max-h-[460px] grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3">
          {filteredMonsters.map((k) => {
            const m = MONSTERS[k];
            const inPool = pool.includes(k);
            return (
              <button
                key={k}
                type="button"
                disabled={inPool}
                onClick={() => addMonster(k)}
                className={`rounded border px-2.5 py-2 text-left text-xs transition ${
                  inPool
                    ? 'border-emerald-700/50 bg-emerald-950/30 text-emerald-300 opacity-60'
                    : 'border-slate-800 bg-slate-950/70 text-slate-200 hover:border-sky-500 hover:bg-slate-800'
                }`}
              >
                <div className="truncate font-semibold">{m.name}</div>
                <div className="text-[10px] text-slate-400">
                  {k} · HP {m.hp} · EXP {m.exp}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
