import { useState } from 'react';
import { BALANCE } from '../data/balance';
import { applyCustomData, exportCustomData, resetCustomData, type CustomGameData } from '../data/dataRegistry';
import { FLOOR_SCALE } from '../data/monsters';
import { saveProjectConfig } from './adminSave';

const EDITABLE_BALANCE_KEYS: Array<{ key: keyof typeof BALANCE; label: string; step?: number }> = [
  { key: 'potionDropRate', label: 'เรทดรอป Red Potion รวม (0-1)', step: 0.01 },
  { key: 'bluePotionDropRate', label: 'เรทดรอป Blue Potion รวม (0-1)', step: 0.01 },
  { key: 'expBase', label: 'ฐาน EXP เลเวล (expBase)', step: 1 },
  { key: 'expPower', label: 'ความชัน EXP เลเวล (expPower)', step: 0.05 },
  { key: 'jobExpRatio', label: 'สัดส่วน Job EXP ต่อ EXP (0-1)', step: 0.05 },
  { key: 'bossHpMult', label: 'ตัวคูณ HP บอส', step: 0.1 },
  { key: 'bossAtkMult', label: 'ตัวคูณ ATK บอส', step: 0.05 },
  { key: 'bossExpMult', label: 'ตัวคูณ EXP บอส', step: 0.5 },
  { key: 'bossZenyMult', label: 'ตัวคูณ Zold บอส', step: 0.5 },
  { key: 'floorQuotaBase', label: 'โควตาฆ่าชั้น 1-1', step: 5 },
  { key: 'floorQuotaStep', label: 'เพิ่มโควตาต่อชั้น', step: 5 },
  { key: 'maxBagSlots', label: 'จำนวนช่องกระเป๋าสูงสุด', step: 1 },
  { key: 'offlineRate', label: 'อัตราฟาร์มออฟไลน์ (1.0 = 100%)', step: 0.1 },
  { key: 'offlineFreeCapSeconds', label: 'เพดานออฟไลน์ฟรี (วินาที)', step: 60 },
  { key: 'offlinePassCapSeconds', label: 'เพดานออฟไลน์ Pass (วินาที)', step: 60 },
  { key: 'autosaveInterval', label: 'ระยะเวลา Autosave (วินาที)', step: 5 },
];

export function ConfigTab({ onNotify }: { onNotify: (msg: string) => void }) {
  const [bal, setBal] = useState(() => ({ ...BALANCE }));
  const [fScale, setFScale] = useState(() => ({ ...FLOOR_SCALE }));
  const [jsonText, setJsonText] = useState('');

  const handleExportAll = () => {
    const payload = {
      customData: exportCustomData(),
      balanceOverrides: bal,
    };
    setJsonText(JSON.stringify(payload, null, 2));
    onNotify('สร้าง JSON Config แล้ว สามารถคัดลอกหรือดาวน์โหลดได้');
  };

  const handleDownloadJson = () => {
    const payload = { customData: exportCustomData(), balanceOverrides: bal };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `midgard-config-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('ดาวน์โหลดไฟล์ Config JSON แล้ว');
  };

  const handleSaveBalance = async () => {
    Object.assign(FLOOR_SCALE, fScale);
    const res = await saveProjectConfig(bal);
    onNotify(
      res.savedToDisk
        ? 'บันทึกค่า BALANCE และ FLOOR_SCALE ลงไฟล์ src/data/gameConfig.json แล้ว'
        : `บันทึกในเบราว์เซอร์แล้ว (เขียนไฟล์ไม่สำเร็จ: ${res.error ?? 'ต้องรันผ่าน start-admin.bat'})`,
    );
  };

  const handleImportJson = async () => {
    try {
      const parsed = JSON.parse(jsonText) as { customData?: CustomGameData; balanceOverrides?: Partial<typeof BALANCE> } & CustomGameData;
      const custom = parsed.customData ?? parsed;
      applyCustomData(custom);
      if (parsed.balanceOverrides) {
        setBal((prev) => ({ ...prev, ...parsed.balanceOverrides }));
      }
      const res = await saveProjectConfig(parsed.balanceOverrides);
      onNotify(
        res.savedToDisk
          ? 'นำเข้า JSON และบันทึกลงไฟล์ src/data/gameConfig.json แล้ว'
          : 'นำเข้า JSON ลงเบราว์เซอร์แล้ว',
      );
    } catch {
      onNotify('JSON ไม่ถูกต้อง กรุณาตรวจสอบรูปแบบอีกครั้ง');
    }
  };

  const handleResetAll = async () => {
    resetCustomData();
    setBal({ ...BALANCE });
    setFScale({ ...FLOOR_SCALE });
    setJsonText('');
    const res = await saveProjectConfig({ ...BALANCE });
    onNotify(
      res.savedToDisk
        ? 'รีเซ็ตทั้งหมดเป็นค่าเริ่มต้นและบันทึกลงไฟล์แล้ว'
        : 'รีเซ็ตค่าในเบราว์เซอร์แล้ว',
    );
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-800 bg-slate-900 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
          <div>
            <h2 className="text-sm font-bold text-amber-300">⚙️ ตั้งค่าสมดุลรวม (Global BALANCE Config)</h2>
            <p className="text-[11px] text-slate-400">
              ทุกค่าที่แก้ไขจะถูกบันทึกลงไฟล์ <code className="text-sky-300">src/data/gameConfig.json</code> ในเครื่องทันที พร้อมเอาขึ้น Git ได้เลย
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleSaveBalance()}
            className="rounded bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
          >
            💾 บันทึก BALANCE ลงไฟล์
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
          {EDITABLE_BALANCE_KEYS.map(({ key, label, step }) => (
            <label key={String(key)} className="space-y-1">
              <span className="text-[11px] text-slate-300">{label}</span>
              <input
                type="number"
                step={step ?? 1}
                value={Number(bal[key])}
                onChange={(e) => setBal((prev) => ({ ...prev, [key]: Number(e.target.value) }))}
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100"
              />
            </label>
          ))}
        </div>

        <div className="mt-4 border-t border-slate-800 pt-3">
          <div className="mb-2 text-xs font-bold text-sky-300">📈 อัตราเติบโตมอนสเตอร์ต่อชั้น (FLOOR_SCALE)</div>
          <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3 lg:grid-cols-6">
            {([
              ['hp', 'HP / ชั้น (สัดส่วน)', 0.01],
              ['atk', 'ATK / ชั้น (สัดส่วน)', 0.005],
              ['def', 'DEF + / ชั้น', 0.1],
              ['flee', 'FLEE + / ชั้น', 0.5],
              ['exp', 'EXP / ชั้น (สัดส่วน)', 0.01],
              ['zeny', 'Zold / ชั้น (สัดส่วน)', 0.01],
            ] as [keyof typeof FLOOR_SCALE, string, number][]).map(([k, label, step]) => (
              <label key={k} className="space-y-1">
                <span className="text-[11px] text-slate-300">{label}</span>
                <input
                  type="number"
                  step={step}
                  value={fScale[k]}
                  onChange={(e) => setFScale((prev) => ({ ...prev, [k]: Number(e.target.value) }))}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100"
                />
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-slate-800 bg-slate-900 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-emerald-300">📦 Import / Export ข้อมูลทั้งหมด</h2>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={handleExportAll} className="rounded bg-slate-800 px-3 py-1.5 text-xs font-semibold hover:bg-slate-700">
              แสดง JSON ทั้งหมด
            </button>
            <button type="button" onClick={handleDownloadJson} className="rounded bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500">
              ⬇️ ดาวน์โหลด JSON
            </button>
            <button type="button" onClick={() => void handleImportJson()} className="rounded bg-amber-500 px-3 py-1.5 text-xs font-bold text-black hover:bg-amber-400">
              ⬆️ นำเข้า JSON
            </button>
            <button type="button" onClick={() => void handleResetAll()} className="rounded border border-red-800 bg-red-950/60 px-3 py-1.5 text-xs font-bold text-red-300 hover:bg-red-900/60">
              🔄 รีเซ็ต Custom Data ทั้งหมด
            </button>
          </div>
        </div>
        <textarea
          value={jsonText}
          onChange={(e) => setJsonText(e.target.value)}
          rows={10}
          placeholder="กด 'แสดง JSON ทั้งหมด' เพื่อดูหรือวาง JSON Config ที่ต้องการนำเข้า..."
          className="w-full rounded border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-slate-200"
        />
      </div>
    </div>
  );
}
