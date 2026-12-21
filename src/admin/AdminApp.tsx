import { useState } from 'react';
import '../data/dataRegistry';
import { MapsTab } from './MapsTab';
import { MonstersTab } from './MonstersTab';
import { ItemsTab } from './ItemsTab';
import { ConfigTab } from './ConfigTab';
import { SpriteToolTab } from './SpriteToolTab';

type AdminTab = 'maps' | 'monsters' | 'items' | 'sprites' | 'config';

export function AdminApp() {
  const [tab, setTab] = useState<AdminTab>('maps');
  const [notice, setNotice] = useState<string>('');

  const notify = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 3000);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <h1 className="text-base font-bold text-amber-300">🛠️ Midgard Floor — Local Admin Data Manager</h1>
            <p className="text-xs text-slate-400">
              แก้ไขข้อมูล Map, Monster, Drop Rate, EXP, Item และ Config แล้วบันทึกลงไฟล์ <code className="text-sky-300">src/data/gameConfig.json</code> ในเครื่องทันที
            </p>
          </div>
          <a
            href="./index.html"
            className="rounded border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
          >
            🎮 เปิดหน้าเกม
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            {([
              ['maps', '🗺️ จัดการ Map'],
              ['monsters', '👾 จัดการ Monster & Drop'],
              ['items', '⚔️ จัดการ Item'],
              ['sprites', '🎨 แปลงสไปรต์ (512×256)'],
              ['config', '⚙️ Config & Export/Import'],
            ] as [AdminTab, string][]).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`rounded-md px-3.5 py-2 text-xs font-bold transition ${
                  tab === id
                    ? 'bg-amber-500 text-black shadow'
                    : 'border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {notice && (
            <div className="rounded border border-emerald-700 bg-emerald-950/80 px-3 py-1.5 text-xs font-semibold text-emerald-200">
              ✓ {notice}
            </div>
          )}
        </div>

        {tab === 'maps' && <MapsTab onNotify={notify} />}
        {tab === 'monsters' && <MonstersTab onNotify={notify} />}
        {tab === 'items' && <ItemsTab onNotify={notify} />}
        {tab === 'sprites' && <SpriteToolTab onNotify={notify} />}
        {tab === 'config' && <ConfigTab onNotify={notify} />}
      </main>
    </div>
  );
}
