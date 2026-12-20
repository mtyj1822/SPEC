import { useEffect, useState } from 'react';
import { useGame } from '../../store/gameStore';
import { BALANCE } from '../../data/balance';
import {
  BONUS_LABELS,
  EQUIP_SLOTS,
  EQUIPMENT,
  type AttackType,
  type EquipBonuses,
  type EquipmentDef,
  type EquipSlot,
  type Rarity,
} from '../../data/equipment';
import { CUSTOM_MAP_POOLS, formatMonsterHabitat, getFloorPool, getMapInfo } from '../../data/floors';
import { getFloorEnhanceMaterial, getFloorOreTier, MATERIAL_IDS, MATERIALS } from '../../data/materials';
import { BOSS_NAMES, BOSSES, MONSTER_ORDER, MONSTERS, type MonsterCustomDrop, type MonsterDropRates, type MonsterKind } from '../../data/monsters';
import { applyCustomData, exportCustomData, resetCustomData, saveCustomData } from '../../data/dataRegistry';

type DashTab = 'monsters' | 'items' | 'maps';

const TOTAL_MAPS = BALANCE.m1MaxFloor / BALANCE.stagesPerChapter;

function getMonsterZoneFloor(kind: MonsterKind): number {
  const tmMatch = kind.match(/^tm_[a-z]+_t(\d+)$/);
  if (tmMatch) return (Number(tmMatch[1]) - 1) * 100 + 1;
  if (['S', 'H', 'W', 'M', 'B', 'G'].includes(kind)) return 1;
  if (['SC', 'MU', 'AN'].includes(kind)) return 101;
  if (['YE', 'IS', 'ID'].includes(kind)) return 201;
  if (['IM', 'LK', 'PH'].includes(kind)) return 301;
  return 401;
}

export function AdminDashboardModal() {
  const open = useGame((s) => s.dashboardOpen);
  const setOpen = useGame((s) => s.setDashboardOpen);
  const refreshView = useGame((s) => s.refreshView);

  const [tab, setTab] = useState<DashTab>('monsters');
  const [notice, setNotice] = useState('');

  // --- Monster / Boss editor state ---
  const [entityMode, setEntityMode] = useState<'monster' | 'boss'>('monster');
  const [monKind, setMonKind] = useState<MonsterKind>('S');
  const [monName, setMonName] = useState('');
  const [monHp, setMonHp] = useState(45);
  const [monAtk, setMonAtk] = useState(7);
  const [monDef, setMonDef] = useState(0);
  const [monFlee, setMonFlee] = useState(0);
  const [monInterval, setMonInterval] = useState(2.0);
  const [monExp, setMonExp] = useState(9);
  const [monZeny, setMonZeny] = useState(3);
  const [dropRates, setDropRates] = useState<MonsterDropRates>({});
  const [customDrops, setCustomDrops] = useState<MonsterCustomDrop[]>([]);
  const [newDropId, setNewDropId] = useState<string>('wpn_wood_sword');
  const [newDropRate, setNewDropRate] = useState<number>(5);

  // --- Item editor state ---
  const [itemId, setItemId] = useState<string>('wpn_wood_sword');
  const [isNewItem, setIsNewItem] = useState(false);
  const [itemName, setItemName] = useState('');
  const [itemIcon, setItemIcon] = useState('🗡️');
  const [itemSlot, setItemSlot] = useState<EquipSlot>('weapon');
  const [itemAttackType, setItemAttackType] = useState<AttackType>('melee');
  const [itemRarity, setItemRarity] = useState<Rarity>('common');
  const [itemSellPrice, setItemSellPrice] = useState(15);
  const [itemDisabled, setItemDisabled] = useState(false);
  const [itemBonuses, setItemBonuses] = useState<EquipBonuses>({});

  // --- Map editor state ---
  const [mapChapter, setMapChapter] = useState<number>(1);
  const [mapMonsters, setMapMonsters] = useState<MonsterKind[]>([]);
  const [jsonText, setJsonText] = useState('');

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 2500);
  };

  useEffect(() => {
    if (!open) return;
    const src = entityMode === 'boss' ? BOSSES[monKind] : MONSTERS[monKind];
    setMonName(src.name);
    setMonHp(src.hp);
    setMonAtk(src.atk);
    setMonDef(src.def);
    setMonFlee(src.flee);
    setMonInterval(src.interval);
    setMonExp(src.exp);
    setMonZeny(src.zeny);
    setDropRates({ ...(src.dropRates ?? {}) });
    setCustomDrops([...(src.customDrops ?? [])]);
  }, [open, monKind, entityMode]);

  useEffect(() => {
    if (!open || isNewItem) return;
    const def = EQUIPMENT[itemId];
    if (!def) return;
    setItemName(def.name);
    setItemIcon(def.icon);
    setItemSlot(def.slot);
    setItemAttackType(def.attackType ?? 'melee');
    setItemRarity(def.rarity);
    setItemSellPrice(def.sellPrice);
    setItemDisabled(Boolean(def.disabled));
    setItemBonuses({ ...def.bonuses });
  }, [open, itemId, isNewItem]);

  useEffect(() => {
    if (!open) return;
    const startFloor = (mapChapter - 1) * BALANCE.stagesPerChapter + 1;
    const unique = Array.from(new Set(getFloorPool(startFloor)));
    setMapMonsters(unique);
  }, [open, mapChapter]);

  if (!open) return null;

  const saveMonster = () => {
    const targetTable = entityMode === 'boss' ? BOSSES : MONSTERS;
    const cur = targetTable[monKind];
    const nextName = monName.trim() || cur.name;
    targetTable[monKind] = {
      id: cur.id,
      kind: monKind,
      name: nextName,
      hp: Math.max(1, Number(monHp) || 1),
      atk: Math.max(0, Number(monAtk) || 0),
      def: Math.max(0, Number(monDef) || 0),
      flee: Math.max(0, Number(monFlee) || 0),
      interval: Math.max(0.4, Number(monInterval) || 1),
      exp: Math.max(0, Number(monExp) || 0),
      zeny: Math.max(0, Number(monZeny) || 0),
      dropRates,
      customDrops,
    };
    if (entityMode === 'boss') BOSS_NAMES[monKind] = nextName;
    saveCustomData();
    refreshView();
    flash(`บันทึก${entityMode === 'boss' ? 'บอส' : 'มอนสเตอร์'} [${cur.id}] "${nextName}" แล้ว`);
  };

  const startCreateItem = () => {
    setIsNewItem(true);
    setItemId(`custom_${Date.now().toString(36)}`);
    setItemName('ไอเทมใหม่');
    setItemIcon('⚔️');
    setItemSlot('weapon');
    setItemAttackType('melee');
    setItemRarity('uncommon');
    setItemSellPrice(50);
    setItemDisabled(false);
    setItemBonuses({ atk: 10 });
  };

  const saveItem = () => {
    const cleanId = itemId.trim() || `custom_${Date.now().toString(36)}`;
    const cleanBonuses: EquipBonuses = {};
    for (const [k, v] of Object.entries(itemBonuses) as [keyof EquipBonuses, number | undefined][]) {
      if (typeof v === 'number' && Number.isFinite(v) && v !== 0) cleanBonuses[k] = v;
    }
    const def: EquipmentDef = {
      id: cleanId,
      name: itemName.trim() || cleanId,
      icon: itemIcon.trim() || '🎒',
      slot: itemSlot,
      ...(itemSlot === 'weapon' ? { attackType: itemAttackType } : {}),
      rarity: itemRarity,
      sellPrice: Math.max(0, Number(itemSellPrice) || 0),
      bonuses: cleanBonuses,
      ...(itemDisabled ? { disabled: true } : {}),
    };
    EQUIPMENT[cleanId] = def;
    setIsNewItem(false);
    setItemId(cleanId);
    saveCustomData();
    refreshView();
    flash(`บันทึกไอเทม "${def.name}" แล้ว`);
  };

  const saveMapPool = () => {
    if (mapMonsters.length === 0) {
      flash('กรุณาเลือกมอนสเตอร์อย่างน้อย 1 ตัว');
      return;
    }
    CUSTOM_MAP_POOLS[mapChapter] = [...mapMonsters];
    saveCustomData();
    refreshView();
    flash(`บันทึกมอนสเตอร์ประจำ Map ${mapChapter} แล้ว`);
  };

  const allDropChoices = [
    ...Object.values(EQUIPMENT).map((e) => ({ id: e.id, label: `${e.icon} ${e.name}` })),
    ...MATERIAL_IDS.map((mid) => ({ id: mid, label: `${MATERIALS[mid].icon} ${MATERIALS[mid].name}` })),
  ];

  const bonusKeys: Array<{ key: keyof EquipBonuses; label: string }> = [
    ...BONUS_LABELS.map((b) => ({ key: b.key, label: b.label })),
    { key: 'maxHpPct', label: 'Max HP % (ทศนิยม เช่น 0.05 = 5%)' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3"
      onClick={() => setOpen(false)}
    >
      <div
        className="ro-window ro-skin flex max-h-[90vh] w-full max-w-[430px] flex-col overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ro-title flex items-center justify-between py-1.5">
          <span>🛠️ Dashboard จัดการข้อมูลเกม</span>
          <button type="button" onClick={() => setOpen(false)} className="text-[11px] opacity-90 hover:opacity-100">
            ✕
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1 border-b border-[#a9b8dd] p-2">
          <button
            type="button"
            onClick={() => setTab('monsters')}
            className={`ro-menu-btn py-1 text-[11px] font-bold ${tab === 'monsters' ? 'active' : ''}`}
          >
            👾 มอนสเตอร์
          </button>
          <button
            type="button"
            onClick={() => setTab('items')}
            className={`ro-menu-btn py-1 text-[11px] font-bold ${tab === 'items' ? 'active' : ''}`}
          >
            🎒 ไอเทม
          </button>
          <button
            type="button"
            onClick={() => setTab('maps')}
            className={`ro-menu-btn py-1 text-[11px] font-bold ${tab === 'maps' ? 'active' : ''}`}
          >
            🗺️ แมพ & JSON
          </button>
        </div>

        {notice && (
          <div className="bg-emerald-600 px-3 py-1 text-center text-[11px] font-bold text-white">
            {notice}
          </div>
        )}

        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3 text-xs">
          {/* TAB 1: MONSTERS & BOSSES */}
          {tab === 'monsters' && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setEntityMode('monster')}
                  className={`ro-menu-btn py-1 text-[11px] font-bold ${entityMode === 'monster' ? 'active' : ''}`}
                >
                  👾 มอนสเตอร์ (m00001..)
                </button>
                <button
                  type="button"
                  onClick={() => setEntityMode('boss')}
                  className={`ro-menu-btn py-1 text-[11px] font-bold ${entityMode === 'boss' ? 'active' : ''}`}
                >
                  👑 บอส (b00001..)
                </button>
              </div>

              <select
                value={monKind}
                onChange={(e) => setMonKind(e.target.value as MonsterKind)}
                className="w-full rounded border border-slate-500 bg-white px-2 py-1 text-xs font-bold text-slate-900"
              >
                {MONSTER_ORDER.map((k) => {
                  const row = entityMode === 'boss' ? BOSSES[k] : MONSTERS[k];
                  return (
                    <option key={k} value={k}>
                      [{row.id}] {row.name}
                    </option>
                  );
                })}
              </select>

              <div className="space-y-1 text-[11px]">
                <label className="block space-y-0.5">
                  <span className="text-slate-300">
                    {entityMode === 'boss' ? `ชื่อบอส (${BOSSES[monKind].id})` : `ชื่อมอนสเตอร์ (${MONSTERS[monKind].id})`}
                  </span>
                  <input value={monName} onChange={(e) => setMonName(e.target.value)} className="w-full rounded border border-slate-500 bg-white px-2 py-1 text-slate-900" />
                </label>
                <div className="rounded bg-blue-950/35 px-2 py-1 text-[10px] text-slate-300">
                  📍 แหล่งที่อยู่ (อ้างอิงจากแมพจริง): <b className="text-sky-300">{formatMonsterHabitat(monKind)}</b>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5 text-[10px]">
                {[
                  ['HP', monHp, setMonHp],
                  ['ATK', monAtk, setMonAtk],
                  ['DEF', monDef, setMonDef],
                  ['FLEE', monFlee, setMonFlee],
                  ['ตี(วิ)', monInterval, setMonInterval],
                  ['EXP', monExp, setMonExp],
                  ['Zold', monZeny, setMonZeny],
                ].map(([label, val, setter]) => (
                  <label key={String(label)} className="space-y-0.5">
                    <span className="text-slate-300">{String(label)}</span>
                    <input
                      type="number"
                      step="any"
                      value={val as number}
                      onChange={(e) => (setter as (v: number) => void)(Number(e.target.value))}
                      className="w-full rounded border border-slate-500 bg-white px-1.5 py-1 font-mono text-slate-900"
                    />
                  </label>
                ))}
              </div>

              {/* ของดรอปพื้นฐาน + ของดรอปเฉพาะตัว */}
              <div className="ro-inset space-y-1.5 p-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-sky-300">📦 ปรับของดรอปพื้นฐาน (% · ใส่ 0 เพื่อปิด)</span>
                  <button
                    type="button"
                    onClick={() => setDropRates({})}
                    className="text-[10px] font-semibold text-amber-200 underline"
                  >
                    คืนค่าเริ่มต้น
                  </button>
                </div>
                {(() => {
                  const zoneFloor = getMonsterZoneFloor(monKind);
                  const enhId = getFloorEnhanceMaterial(zoneFloor);
                  const oreTier = getFloorOreTier(zoneFloor);
                  const fields: Array<{ key: keyof MonsterDropRates; label: string; def: number }> =
                    entityMode === 'boss'
                      ? [
                          { key: 'redPotion', label: '🧪 Red Potion %', def: BALANCE.potionDropRate },
                          { key: 'bluePotion', label: '💧 Blue Potion %', def: BALANCE.bluePotionDropRate },
                          { key: 'bossEquipment', label: '👑 อุปกรณ์บอส %', def: BALANCE.bossEquipDropRate },
                          { key: 'enhanceMat', label: `${MATERIALS[enhId].icon} วัสดุ T${MATERIALS[enhId].tier} %`, def: 1 },
                          { key: 'ore', label: `🔶 Ori/Eru T${oreTier} %`, def: 1 },
                          { key: 'bossProtection', label: '📜 ใบกันลด %', def: 0.15 },
                        ]
                      : [
                          { key: 'redPotion', label: '🧪 Red Potion %', def: BALANCE.potionDropRate },
                          { key: 'bluePotion', label: '💧 Blue Potion %', def: BALANCE.bluePotionDropRate },
                          { key: 'equipment', label: '🎒 อุปกรณ์ %', def: BALANCE.equipDropRate },
                          { key: 'enhanceMat', label: `${MATERIALS[enhId].icon} วัสดุ T${MATERIALS[enhId].tier} %`, def: 0.25 },
                          { key: 'ore', label: `🔶 Ori/Eru T${oreTier} %`, def: 0.12 },
                        ];
                  return (
                    <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                      {fields.map((f) => {
                        const pctVal = Number((((dropRates[f.key] ?? f.def) * 100)).toFixed(1));
                        return (
                          <div key={f.key} className="flex items-center justify-between gap-1 rounded bg-blue-950/35 px-1.5 py-1">
                            <span className="truncate text-slate-200">{f.label}</span>
                            <input
                              type="number"
                              min={0}
                              max={100}
                              step="0.5"
                              value={pctVal}
                              onChange={(e) => {
                                const pct = Math.min(100, Math.max(0, Number(e.target.value) || 0));
                                setDropRates((prev) => ({ ...prev, [f.key]: pct / 100 }));
                              }}
                              className="w-12 shrink-0 rounded border border-slate-500 bg-white px-1 py-0.5 text-right font-mono text-[10px] text-slate-900"
                            />
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}

                <div className="border-t border-slate-600/50 pt-1.5 text-[11px] font-bold text-slate-200">
                  🎁 ของดรอปเฉพาะตัวเพิ่มเติม (Custom Drops)
                </div>
                {customDrops.length === 0 ? (
                  <div className="text-[10px] text-slate-400">ยังไม่มีของดรอปเฉพาะตัวเพิ่มเติม</div>
                ) : (
                  <div className="space-y-1">
                    {customDrops.map((cd, idx) => (
                      <div key={`${cd.itemId}-${idx}`} className="flex items-center justify-between rounded bg-blue-950/40 px-2 py-1 text-[11px]">
                        <span className="truncate text-slate-100">
                          {allDropChoices.find((c) => c.id === cd.itemId)?.label ?? cd.itemId} ·{' '}
                          <b className="text-amber-200">{Number((cd.rate * 100).toFixed(1))}%</b>
                        </span>
                        <button
                          type="button"
                          onClick={() => setCustomDrops((prev) => prev.filter((_, i) => i !== idx))}
                          className="ml-2 rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white"
                        >
                          ลบ
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-1 pt-1">
                  <select
                    value={newDropId}
                    onChange={(e) => setNewDropId(e.target.value)}
                    className="min-w-0 flex-1 rounded border border-slate-500 bg-white px-1.5 py-1 text-[10px] text-slate-900"
                  >
                    {allDropChoices.map((c) => (
                      <option key={c.id} value={c.id}>{c.label}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={0.1}
                    max={100}
                    step="0.5"
                    value={newDropRate}
                    onChange={(e) => setNewDropRate(Number(e.target.value))}
                    className="w-14 rounded border border-slate-500 bg-white px-1.5 py-1 text-center font-mono text-[10px] text-slate-900"
                    title="โอกาสดรอป (%)"
                  />
                  <span className="self-center text-[10px] text-slate-300">%</span>
                  <button
                    type="button"
                    onClick={() => {
                      const rate = Math.min(1, Math.max(0.001, (Number(newDropRate) || 1) / 100));
                      setCustomDrops((prev) => [...prev, { itemId: newDropId, rate }]);
                    }}
                    className="rounded bg-emerald-600 px-2 py-1 text-[10px] font-bold text-white"
                  >
                    +เพิ่ม
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={saveMonster}
                className="w-full rounded bg-emerald-600 py-2 text-xs font-bold text-white active:scale-95"
              >
                บันทึกมอนสเตอร์
              </button>
            </div>
          )}

          {/* TAB 2: ITEMS */}
          {tab === 'items' && (
            <div className="space-y-2">
              <div className="flex gap-1.5">
                <select
                  value={isNewItem ? '__new__' : itemId}
                  onChange={(e) => {
                    if (e.target.value === '__new__') startCreateItem();
                    else { setIsNewItem(false); setItemId(e.target.value); }
                  }}
                  className="min-w-0 flex-1 rounded border border-slate-500 bg-white px-2 py-1 text-xs font-bold text-slate-900"
                >
                  {Object.values(EQUIPMENT).map((eq) => (
                    <option key={eq.id} value={eq.id}>
                      {eq.icon} {eq.name} {eq.disabled ? '(ปิดใช้งาน)' : ''}
                    </option>
                  ))}
                  {isNewItem && <option value="__new__">+ ไอเทมใหม่...</option>}
                </select>
                <button
                  type="button"
                  onClick={startCreateItem}
                  className="shrink-0 rounded bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-black active:scale-95"
                >
                  + เพิ่มใหม่
                </button>
              </div>

              <div className="grid grid-cols-4 gap-1.5 text-[11px]">
                <label className="col-span-3 space-y-0.5">
                  <span className="text-slate-300">ชื่อไอเทม</span>
                  <input value={itemName} onChange={(e) => setItemName(e.target.value)} className="w-full rounded border border-slate-500 bg-white px-2 py-1 text-slate-900" />
                </label>
                <label className="space-y-0.5">
                  <span className="text-slate-300">ไอคอน</span>
                  <input value={itemIcon} onChange={(e) => setItemIcon(e.target.value)} className="w-full rounded border border-slate-500 bg-white px-2 py-1 text-center text-slate-900" />
                </label>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                <label className="space-y-0.5">
                  <span className="text-slate-300">ช่อง</span>
                  <select value={itemSlot} onChange={(e) => setItemSlot(e.target.value as EquipSlot)} className="w-full rounded border border-slate-500 bg-white px-1.5 py-1 text-slate-900">
                    {EQUIP_SLOTS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </label>
                <label className="space-y-0.5">
                  <span className="text-slate-300">ระดับ</span>
                  <select value={itemRarity} onChange={(e) => setItemRarity(e.target.value as Rarity)} className="w-full rounded border border-slate-500 bg-white px-1.5 py-1 text-slate-900">
                    <option value="common">ธรรมดา (ขาว)</option>
                    <option value="uncommon">ดี (ฟ้า)</option>
                    <option value="rare">หายาก (ทอง)</option>
                  </select>
                </label>
                <label className="space-y-0.5">
                  <span className="text-slate-300">ราคาขาย</span>
                  <input type="number" value={itemSellPrice} onChange={(e) => setItemSellPrice(Number(e.target.value))} className="w-full rounded border border-slate-500 bg-white px-1.5 py-1 font-mono text-slate-900" />
                </label>
              </div>

              {itemSlot === 'weapon' && (
                <label className="block space-y-0.5 text-[11px]">
                  <span className="text-slate-300">ประเภทการตีปกติ (เฉพาะอาวุธ)</span>
                  <select value={itemAttackType} onChange={(e) => setItemAttackType(e.target.value as AttackType)} className="w-full rounded border border-slate-500 bg-white px-2 py-1 text-slate-900">
                    <option value="melee">melee (ประชิด · ATK)</option>
                    <option value="ranged">ranged (ยิงไกล · RATK)</option>
                    <option value="magic">magic (เวท · MATK)</option>
                  </select>
                </label>
              )}

              <div className="ro-inset space-y-1 p-2">
                <div className="text-[11px] font-bold text-slate-200">Option / ค่าพลังโบนัส</div>
                <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                  {bonusKeys.map((b) => (
                    <label key={b.key} className="space-y-0.5">
                      <span className="block truncate text-slate-300">{b.label}</span>
                      <input
                        type="number"
                        step="any"
                        value={itemBonuses[b.key] ?? ''}
                        placeholder="0"
                        onChange={(e) => {
                          const raw = e.target.value;
                          setItemBonuses((prev) => ({
                            ...prev,
                            [b.key]: raw === '' ? undefined : Number(raw),
                          }));
                        }}
                        className="w-full rounded border border-slate-500 bg-white px-1.5 py-0.5 font-mono text-slate-900"
                      />
                    </label>
                  ))}
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-[11px] text-slate-200">
                <input type="checkbox" checked={itemDisabled} onChange={(e) => setItemDisabled(e.target.checked)} />
                <span>ปิดใช้งานไอเทมนี้ (ไม่สุ่มดรอปใหม่ แต่ไม่ทำลายเซฟผู้เล่นที่มีอยู่)</span>
              </label>

              <button
                type="button"
                onClick={saveItem}
                className="w-full rounded bg-emerald-600 py-2 text-xs font-bold text-white active:scale-95"
              >
                บันทึกไอเทม
              </button>
            </div>
          )}

          {/* TAB 3: MAPS & JSON */}
          {tab === 'maps' && (
            <div className="space-y-2.5">
              <div className="ro-inset space-y-2 p-2">
                <div className="text-[11px] font-bold text-slate-200">🗺️ กำหนดมอนสเตอร์ในแต่ละ Map</div>
                <select
                  value={mapChapter}
                  onChange={(e) => setMapChapter(Number(e.target.value))}
                  className="w-full rounded border border-slate-500 bg-white px-2 py-1 text-xs font-bold text-slate-900"
                >
                  {Array.from({ length: TOTAL_MAPS }, (_, i) => i + 1).map((ch) => (
                    <option key={ch} value={ch}>
                      Map {ch} · {getMapInfo(ch).name}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-1 text-[10px]">
                  {MONSTER_ORDER.map((k) => {
                    const checked = mapMonsters.includes(k);
                    return (
                      <label key={k} className="flex cursor-pointer items-center gap-1.5 rounded bg-blue-950/30 px-1.5 py-1">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) setMapMonsters((prev) => [...prev, k]);
                            else setMapMonsters((prev) => prev.filter((x) => x !== k));
                          }}
                        />
                        <span className="truncate text-slate-100">[{MONSTERS[k].id}] {MONSTERS[k].name}</span>
                      </label>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={saveMapPool}
                  className="w-full rounded bg-emerald-600 py-1.5 text-xs font-bold text-white active:scale-95"
                >
                  บันทึกมอนสเตอร์ประจำ Map {mapChapter}
                </button>
              </div>

              <div className="ro-inset space-y-1.5 p-2">
                <div className="text-[11px] font-bold text-slate-200">📦 Export / Import JSON</div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const json = JSON.stringify(exportCustomData(), null, 2);
                      setJsonText(json);
                      flash('สร้าง JSON ปัจจุบันแล้ว');
                    }}
                    className="ro-menu-btn flex-1 py-1 text-[11px] font-bold"
                  >
                    ดึง JSON ปัจจุบัน
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        const parsed = JSON.parse(jsonText);
                        applyCustomData(parsed);
                        saveCustomData();
                        refreshView();
                        flash('นำเข้า JSON สำเร็จ!');
                      } catch {
                        flash('JSON ไม่ถูกต้อง');
                      }
                    }}
                    className="rounded bg-amber-500 px-3 py-1 text-[11px] font-bold text-black"
                  >
                    นำเข้า JSON
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={jsonText}
                  onChange={(e) => setJsonText(e.target.value)}
                  placeholder="วาง JSON ที่นี่เพื่อ Import หรือกด 'ดึง JSON ปัจจุบัน' เพื่อสำรอง..."
                  className="w-full rounded border border-slate-500 bg-white p-1.5 font-mono text-[10px] text-slate-900"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  resetCustomData();
                  refreshView();
                  flash('รีเซ็ตข้อมูลมอนสเตอร์/ไอเทมกลับเป็นค่าเริ่มต้นแล้ว');
                }}
                className="w-full rounded bg-red-700 py-1.5 text-xs font-bold text-white active:scale-95"
              >
                🔄 รีเซ็ตข้อมูลทั้งหมดกลับเป็นค่าเริ่มต้น
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
