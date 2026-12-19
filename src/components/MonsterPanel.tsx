import { useMemo, useState } from 'react';
import { useGame } from '../store/gameStore';
import { BALANCE } from '../data/balance';
import { formatMonsterHabitat, getFloorPool, getMapInfo, parseFloor } from '../data/floors';
import { EQUIPMENT } from '../data/equipment';
import { getFloorEnhanceMaterial, getFloorOreTier, MATERIALS, type MaterialId } from '../data/materials';
import { BOSSES, MONSTERS, MONSTER_ORDER, type MonsterKind } from '../data/monsters';

const TOTAL_MAPS = BALANCE.m1MaxFloor / BALANCE.stagesPerChapter; // 50

function getMapMonsterKinds(chapter: number): MonsterKind[] {
  const seen = new Set<MonsterKind>();
  const startFloor = (chapter - 1) * BALANCE.stagesPerChapter + 1;
  for (let s = 0; s < BALANCE.stagesPerChapter; s++) {
    for (const k of getFloorPool(startFloor + s)) seen.add(k);
  }
  return MONSTER_ORDER.filter((k) => seen.has(k));
}

export function MonsterPanel() {
  const monsterKills = useGame((s) => s.progress.monsterKills);
  const currentFloor = useGame((s) => s.progress.currentFloor);
  const currentChapter = parseFloor(currentFloor).chapter;

  // 'all' หรือเลข Map (1..50) ค่าเริ่มต้นคือ Map ปัจจุบัน
  const [selectedMap, setSelectedMap] = useState<number | 'all'>(currentChapter);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const totalKills = MONSTER_ORDER.reduce((sum, k) => sum + (monsterKills[k] ?? 0), 0);
  const currentPool = useMemo(() => new Set(getFloorPool(currentFloor)), [currentFloor]);

  const visibleKinds = useMemo(() => {
    if (selectedMap === 'all') return MONSTER_ORDER;
    return getMapMonsterKinds(selectedMap);
  }, [selectedMap]);

  const activeMapInfo = selectedMap === 'all' ? null : getMapInfo(selectedMap);

  const toggleExpand = (k: MonsterKind) => {
    setExpanded((prev) => ({ ...prev, [k]: !prev[k] }));
  };

  return (
    <div className="space-y-2 text-xs">
      {/* ยอดสังหารรวม */}
      <div className="flex items-center justify-between rounded border border-slate-600 bg-blue-950/40 px-2.5 py-1.5">
        <span className="font-semibold text-slate-300">สังหารสะสมทั้งหมด</span>
        <span className="font-mono text-sm font-bold text-amber-200">{totalKills.toLocaleString()} ตัว</span>
      </div>

      {/* Dropdown เลือกดูตาม Map */}
      <div className="relative">
        <button
          type="button"
          onClick={() => setDropdownOpen((o) => !o)}
          className="ro-menu-btn flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left font-bold active:scale-[0.99]"
        >
          <span className="truncate">
            {selectedMap === 'all'
              ? `📋 แสดงทั้งหมด (${MONSTER_ORDER.length} ชนิด)`
              : `${selectedMap === currentChapter ? '📍 ' : '🗺️ '}Map ${selectedMap} · ${activeMapInfo?.name}`}
          </span>
          <span className="shrink-0 text-[10px] text-slate-400">{dropdownOpen ? '▲' : '▼'}</span>
        </button>

        {dropdownOpen && (
          <div className="ro-window ro-skin absolute left-0 right-0 top-full z-20 mt-1 max-h-56 overflow-y-auto p-1 shadow-xl">
            <button
              type="button"
              onClick={() => { setSelectedMap('all'); setDropdownOpen(false); }}
              className={`flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-[11px] font-bold ${
                selectedMap === 'all' ? 'bg-amber-400/30 text-amber-200' : 'hover:bg-blue-950/30 text-slate-100'
              }`}
            >
              <span>📋 แสดงทั้งหมด ({MONSTER_ORDER.length} ชนิด)</span>
            </button>

            {Array.from({ length: TOTAL_MAPS }, (_, i) => i + 1).map((ch) => {
              const info = getMapInfo(ch);
              const isCur = ch === currentChapter;
              const isSel = selectedMap === ch;
              return (
                <button
                  key={ch}
                  type="button"
                  onClick={() => { setSelectedMap(ch); setDropdownOpen(false); }}
                  className={`flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left text-[11px] ${
                    isSel ? 'bg-amber-400/30 font-bold text-amber-200' : 'hover:bg-blue-950/30 text-slate-100'
                  }`}
                >
                  <span className="truncate">
                    {isCur ? '📍 ' : ''}Map {ch} · {info.name}
                  </span>
                  <span className="shrink-0 text-[9px] text-slate-400">
                    {ch}-1..{ch}-10
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* รายการมอนสเตอร์ */}
      <div className="space-y-1.5">
        {visibleKinds.map((k) => {
          const m = MONSTERS[k];
          const b = BOSSES[k];
          const killed = monsterKills[k] ?? 0;
          const repFloor = selectedMap === 'all'
            ? currentFloor
            : (selectedMap - 1) * BALANCE.stagesPerChapter + 1;
          const enhId = getFloorEnhanceMaterial(repFloor);
          const oreTier = getFloorOreTier(repFloor);
          const oriId = `ore_ori_t${oreTier}` as const;
          const eruId = `ore_eru_t${oreTier}` as const;
          const isOpen = Boolean(expanded[k]);

          return (
            <div key={k} className="ro-inset space-y-1 p-2">
              <button
                type="button"
                onClick={() => toggleExpand(k)}
                className="flex w-full items-start justify-between gap-2 text-left"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded bg-slate-600/25 px-1 font-mono text-[9px] text-slate-300">{m.id}</span>
                    <span className="truncate font-bold text-slate-100">{m.name}</span>
                    {currentPool.has(k) && (
                      <span className="rounded bg-emerald-600/20 px-1 text-[9px] font-bold text-emerald-600">
                        ด่านนี้
                      </span>
                    )}
                  </div>
                  <div className="truncate text-[10px] text-slate-400">
                    {formatMonsterHabitat(k)} · 👑 {b.name} ({b.id})
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-0.5">
                  <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-200">
                    {killed.toLocaleString()} ตัว
                  </span>
                  <span className="text-[9px] text-slate-400">{isOpen ? '▲ ซ่อนดรอป' : '▼ ดูดรอป'}</span>
                </div>
              </button>

              <div className="grid grid-cols-4 gap-x-2 gap-y-0.5 border-t border-slate-700/60 pt-1 text-[10px] text-slate-300">
                <span>HP <b className="font-mono text-slate-100">{m.hp}</b></span>
                <span>ATK <b className="font-mono text-slate-100">{m.atk}</b></span>
                <span>DEF <b className="font-mono text-slate-100">{m.def}</b></span>
                <span>FLEE <b className="font-mono text-slate-100">{m.flee}</b></span>
                <span>ตีทุก <b className="font-mono text-slate-100">{m.interval}s</b></span>
                <span>EXP <b className="font-mono text-emerald-300">{m.exp}</b></span>
                <span>Zold <b className="font-mono text-amber-200">{m.zeny}</b></span>
              </div>

              {isOpen && (
                <div className="space-y-1 border-t border-slate-700/60 pt-1.5 text-[10px]">
                  <div className="font-bold text-sky-300">🎁 ของดรอป</div>
                  <div className="flex flex-wrap gap-1">
                    {(m.dropRates?.redPotion ?? BALANCE.potionDropRate) > 0 && (
                      <span className="rounded bg-blue-950/60 px-1.5 py-0.5 text-slate-200">
                        🧪 Red Potion ({Number(((m.dropRates?.redPotion ?? BALANCE.potionDropRate) * 100).toFixed(1))}%)
                      </span>
                    )}
                    {(m.dropRates?.bluePotion ?? BALANCE.bluePotionDropRate) > 0 && (
                      <span className="rounded bg-blue-950/60 px-1.5 py-0.5 text-slate-200">
                        💧 Blue Potion ({Number(((m.dropRates?.bluePotion ?? BALANCE.bluePotionDropRate) * 100).toFixed(1))}%)
                      </span>
                    )}
                    {((m.dropRates?.equipment ?? BALANCE.equipDropRate) > 0 || (m.dropRates?.bossEquipment ?? BALANCE.bossEquipDropRate) > 0) && (
                      <span className="rounded bg-blue-950/60 px-1.5 py-0.5 text-slate-200">
                        🎒 อุปกรณ์ ({Number(((m.dropRates?.equipment ?? BALANCE.equipDropRate) * 100).toFixed(1))}% · บอส {Number(((m.dropRates?.bossEquipment ?? BALANCE.bossEquipDropRate) * 100).toFixed(1))}%)
                      </span>
                    )}
                    {(m.dropRates?.enhanceMat ?? 0.25) > 0 && (
                      <span className="rounded bg-blue-950/60 px-1.5 py-0.5 text-slate-200">
                        {MATERIALS[enhId].icon} {MATERIALS[enhId].name} ({Number(((m.dropRates?.enhanceMat ?? 0.25) * 100).toFixed(1))}%)
                      </span>
                    )}
                    {(m.dropRates?.ore ?? 0.12) > 0 && (
                      <span className="rounded bg-blue-950/60 px-1.5 py-0.5 text-slate-200">
                        {MATERIALS[oriId].icon} Ori T{oreTier} / {MATERIALS[eruId].icon} Eru T{oreTier} ({Number(((m.dropRates?.ore ?? 0.12) * 100).toFixed(1))}%)
                      </span>
                    )}
                    {(b.dropRates?.bossProtection ?? 0.15) > 0 && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-semibold text-amber-200">
                        👑 บอส: {MATERIALS.mat_protection.icon} ใบ Protection ({Number(((b.dropRates?.bossProtection ?? 0.15) * 100).toFixed(1))}%)
                      </span>
                    )}
                    {[...(m.customDrops ?? []).map((cd) => ({ ...cd, isBoss: false })), ...(b.customDrops ?? []).map((cd) => ({ ...cd, isBoss: true }))].map((cd, idx) => {
                      const label =
                        cd.itemId in EQUIPMENT
                          ? `${EQUIPMENT[cd.itemId].icon} ${EQUIPMENT[cd.itemId].name}`
                          : cd.itemId in MATERIALS
                            ? `${MATERIALS[cd.itemId as MaterialId].icon} ${MATERIALS[cd.itemId as MaterialId].name}`
                            : cd.itemId;
                      return (
                        <span key={`${cd.itemId}-${idx}`} className="rounded bg-emerald-600/20 px-1.5 py-0.5 font-semibold text-emerald-700">
                          {cd.isBoss ? '👑 ' : '⭐ '}{label} ({Number((cd.rate * 100).toFixed(1))}%)
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
