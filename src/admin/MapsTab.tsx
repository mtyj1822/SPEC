import { useEffect, useState } from 'react';
import { BALANCE } from '../data/balance';
import {
  CUSTOM_FLOOR_BOSSES,
  CUSTOM_FLOOR_POOLS,
  CUSTOM_MAP_POOLS,
  formatFloor,
  getFloorBossKind,
  getFloorPool,
  getMapInfo,
} from '../data/floors';
import { BOSSES, MONSTER_ORDER, MONSTERS, type MonsterKind } from '../data/monsters';
import { saveProjectConfig } from './adminSave';

const TOTAL_MAPS = BALANCE.m1MaxFloor / BALANCE.stagesPerChapter;

export function MapsTab({ onNotify }: { onNotify: (msg: string) => void }) {
  const [chapter, setChapter] = useState(1);
  // 0 = ทั้ง Map (1-1..1-10), 1..10 = เจาะจงด่านย่อย
  const [stage, setStage] = useState<number>(0);
  const [pool, setPool] = useState<MonsterKind[]>([]);
  const [stageBoss, setStageBoss] = useState<MonsterKind | ''>('');
  const [search, setSearch] = useState('');

  const floorNum = (chapter - 1) * BALANCE.stagesPerChapter + (stage === 0 ? 1 : stage);
  const isStageMode = stage > 0;
  const hasStagePoolOverride = isStageMode && Boolean(CUSTOM_FLOOR_POOLS[floorNum]?.length);
  const hasMapPoolOverride = Boolean(CUSTOM_MAP_POOLS[chapter]?.length);

  useEffect(() => {
    const f = (chapter - 1) * BALANCE.stagesPerChapter + (stage === 0 ? 1 : stage);
    if (stage === 0) {
      if (CUSTOM_MAP_POOLS[chapter]?.length) {
        setPool([...CUSTOM_MAP_POOLS[chapter]]);
      } else {
        const savedFloor1 = CUSTOM_FLOOR_POOLS[f];
        if (savedFloor1) delete CUSTOM_FLOOR_POOLS[f];
        setPool([...getFloorPool(f)]);
        if (savedFloor1) CUSTOM_FLOOR_POOLS[f] = savedFloor1;
      }
      setStageBoss('');
    } else {
      setPool([...getFloorPool(f)]);
      setStageBoss(CUSTOM_FLOOR_BOSSES[f] ?? '');
    }
  }, [chapter, stage]);

  const mapInfo = getMapInfo(floorNum);
  const defaultBossKind = getFloorBossKind(floorNum);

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
      onNotify('ต้องมีมอนสเตอร์อย่างน้อย 1 ตัว');
      return;
    }
    setPool((prev) => prev.filter((x) => x !== k));
  };

  const handleSave = async () => {
    if (pool.length === 0) return;
    if (isStageMode) {
      CUSTOM_FLOOR_POOLS[floorNum] = [...pool];
      if (stageBoss) CUSTOM_FLOOR_BOSSES[floorNum] = stageBoss;
      else delete CUSTOM_FLOOR_BOSSES[floorNum];
    } else {
      CUSTOM_MAP_POOLS[chapter] = [...pool];
    }
    const res = await saveProjectConfig();
    const scopeLabel = isStageMode ? `ด่าน ${formatFloor(floorNum)}` : `Map ${chapter} (ทั้ง Map)`;
    onNotify(
      res.savedToDisk
        ? `บันทึกลงไฟล์แล้ว: ${scopeLabel}`
        : `บันทึกในเบราว์เซอร์แล้ว (เขียนไฟล์ไม่สำเร็จ: ${res.error ?? 'ต้องรันผ่าน start-admin.bat'})`,
    );
  };

  const handleReset = async () => {
    if (isStageMode) {
      delete CUSTOM_FLOOR_POOLS[floorNum];
      delete CUSTOM_FLOOR_BOSSES[floorNum];
      await saveProjectConfig();
      setPool([...getFloorPool(floorNum)]);
      setStageBoss('');
      onNotify(`ล้างค่าเฉพาะด่าน ${formatFloor(floorNum)} แล้ว (กลับไปใช้ค่าของ Map ${chapter})`);
    } else {
      delete CUSTOM_MAP_POOLS[chapter];
      await saveProjectConfig();
      setPool([...getFloorPool((chapter - 1) * BALANCE.stagesPerChapter + 1)]);
      onNotify(`รีเซ็ต Map ${chapter} เป็นค่าเริ่มต้นและบันทึกลงไฟล์แล้ว`);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="rounded-lg border border-slate-800 bg-slate-900 p-4 lg:col-span-5">
        <div className="mb-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-amber-300">🗺️ เลือก Map & ด่านย่อย</h2>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <select
              value={chapter}
              onChange={(e) => setChapter(Number(e.target.value))}
              className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
            >
              {Array.from({ length: TOTAL_MAPS }, (_, i) => i + 1).map((ch) => {
                const info = getMapInfo((ch - 1) * BALANCE.stagesPerChapter + 1);
                return (
                  <option key={ch} value={ch}>
                    Map {ch}: {info.name} ({ch}-1..{ch}-10)
                  </option>
                );
              })}
            </select>

            <select
              value={stage}
              onChange={(e) => setStage(Number(e.target.value))}
              className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
            >
              <option value={0}>📌 ทั้ง Map {chapter} ({chapter}-1..{chapter}-10)</option>
              {Array.from({ length: BALANCE.stagesPerChapter }, (_, i) => i + 1).map((st) => {
                const f = (chapter - 1) * BALANCE.stagesPerChapter + st;
                const hasCustom = Boolean(CUSTOM_FLOOR_POOLS[f]?.length || CUSTOM_FLOOR_BOSSES[f]);
                return (
                  <option key={st} value={st}>
                    ด่าน {chapter}-{st} {hasCustom ? '★ (กำหนดเอง)' : ''}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        <div className="mb-3 rounded border border-slate-800 bg-slate-950/70 p-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-100">
              {isStageMode ? `ด่าน ${formatFloor(floorNum)} · ${mapInfo.name}` : `${mapInfo.name} (ทั้ง Map)`}
            </span>
            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-sky-300">
              {isStageMode
                ? hasStagePoolOverride
                  ? 'ใช้ค่าเฉพาะด่าน'
                  : hasMapPoolOverride
                    ? 'สืบทอดจาก Map'
                    : 'ค่าเริ่มต้น Tier'
                : hasMapPoolOverride
                  ? 'กำหนดเองทั้ง Map'
                  : 'ค่าเริ่มต้น Tier'}
            </span>
          </div>
          <div className="mt-1 text-slate-400">
            มอนสเตอร์ที่เกิด: {pool.length} ชนิด · ค่าพลังสเกลตามเลขชั้น {floorNum} อัตโนมัติ
          </div>
        </div>

        {isStageMode && (
          <div className="mb-3 space-y-1 text-xs">
            <div className="font-semibold text-amber-200">👑 บอสประจำด่าน {formatFloor(floorNum)}</div>
            <select
              value={stageBoss}
              onChange={(e) => setStageBoss(e.target.value as MonsterKind | '')}
              className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
            >
              <option value="">ใช้บอสเริ่มต้น ({BOSSES[defaultBossKind]?.name ?? defaultBossKind})</option>
              {MONSTER_ORDER.map((k) => (
                <option key={k} value={k}>
                  {BOSSES[k].name} ({k})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="mb-2 text-xs font-semibold text-slate-300">มอนสเตอร์ที่เกิดใน{isStageMode ? `ด่าน ${formatFloor(floorNum)}` : ` Map ${chapter}`} (คลิกเพื่อลบ)</div>
        <div className="flex flex-wrap gap-1.5">
          {pool.map((k) => {
            const m = MONSTERS[k];
            return (
              <button
                key={k}
                type="button"
                onClick={() => removeMonster(k)}
                className="flex items-center gap-1.5 rounded border border-emerald-700/60 bg-emerald-950/50 px-2.5 py-1 text-xs text-emerald-200 hover:border-red-500 hover:bg-red-950/50 hover:text-red-200"
                title="คลิกเพื่อนำออก"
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
            onClick={() => void handleSave()}
            className="flex-1 rounded bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-500"
          >
            💾 บันทึกลงไฟล์
          </button>
          <button
            type="button"
            onClick={() => void handleReset()}
            className="rounded border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-700"
          >
            {isStageMode ? 'ใช้ค่าจาก Map' : 'คืนค่าเดิม'}
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-slate-800 bg-slate-900 p-4 lg:col-span-7">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-sky-300">➕ เพิ่มมอนสเตอร์เข้า{isStageMode ? `ด่าน ${formatFloor(floorNum)}` : ` Map ${chapter}`}</h2>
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
                  {k} · Base HP {m.hp} · EXP {m.exp}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
