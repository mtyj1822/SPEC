import { useEffect, useRef, useState } from 'react';
import { LAYER_TEMPLATE } from '../data/characterLayers';

const PREVIEW_POSES = [
  { id: 'front', label: 'หน้าตรง (6)', frame: 6 },
  { id: 'idle', label: 'ยืนหันขวา (0)', frame: 0 },
  { id: 'walk', label: 'เดิน (9)', frame: 9 },
  { id: 'slash', label: 'ฟัน (18)', frame: 18 },
  { id: 'shoot', label: 'ยิงธนู (26)', frame: 26 },
  { id: 'spell', label: 'ร่ายเวท (30)', frame: 30 },
] as const;

const PREVIEW_BASE_LAYERS = [
  'body.png',
  'pants_cloth.png',
  'boots.png',
  'armor_leather.png',
  'hair.png',
];

export function SpriteToolTab({ onNotify }: { onNotify: (msg: string) => void }) {
  const [srcInfo, setSrcInfo] = useState<{ name: string; w: number; h: number; bytes: number } | null>(null);
  const [srcImg, setSrcImg] = useState<HTMLImageElement | null>(null);
  const [outDataUrl, setOutDataUrl] = useState<string>('');
  const [outBytes, setOutBytes] = useState<number>(0);
  const [removeWhiteBg, setRemoveWhiteBg] = useState(false);
  const [whiteThreshold, setWhiteThreshold] = useState(240);
  const [outFilename, setOutFilename] = useState('weapon_bow_fire.png');
  const [poseFrame, setPoseFrame] = useState<number>(26);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    const clean = file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
    if (clean) setOutFilename(`${clean}.png`);
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setSrcInfo({ name: file.name, w: img.naturalWidth, h: img.naturalHeight, bytes: file.size });
      setSrcImg(img);
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      onNotify('ไม่สามารถอ่านไฟล์รูปภาพนี้ได้');
    };
    img.src = url;
  };

  useEffect(() => {
    if (!srcImg) {
      setOutDataUrl('');
      setOutBytes(0);
      return;
    }
    const targetW = 512;
    const targetH = 256;
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, targetW, targetH);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(srcImg, 0, 0, targetW, targetH);

    if (removeWhiteBg) {
      const id = ctx.getImageData(0, 0, targetW, targetH);
      const d = id.data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i] >= whiteThreshold && d[i + 1] >= whiteThreshold && d[i + 2] >= whiteThreshold) {
          d[i + 3] = 0;
        }
      }
      ctx.putImageData(id, 0, 0);
    }

    const url = canvas.toDataURL('image/png');
    setOutDataUrl(url);
    const base64Len = url.length - 'data:image/png;base64,'.length;
    setOutBytes(Math.round((base64Len * 3) / 4));
  }, [srcImg, removeWhiteBg, whiteThreshold]);

  const handleDownload = () => {
    if (!outDataUrl) return;
    const safeName = outFilename.endsWith('.png') ? outFilename : `${outFilename}.png`;
    const a = document.createElement('a');
    a.href = outDataUrl;
    a.download = safeName;
    a.click();
    onNotify(`ดาวน์โหลด ${safeName} (512×256) แล้ว`);
  };

  const handleSaveToLayers = async () => {
    if (!outDataUrl) return;
    const safeName = (outFilename.endsWith('.png') ? outFilename : `${outFilename}.png`).trim();
    if (!/^[a-zA-Z0-9_-]+\.png$/.test(safeName)) {
      onNotify('ชื่อไฟล์ต้องใช้ตัวอักษรภาษาอังกฤษ ตัวเลข _ หรือ - และลงท้ายด้วย .png');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/__admin/save-layer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: safeName, dataUrl: outDataUrl }),
      });
      const json = (await res.json()) as { ok?: boolean; path?: string; error?: string };
      if (!res.ok || !json.ok) {
        onNotify(`บันทึกไม่สำเร็จ: ${json.error ?? `HTTP ${res.status}`}`);
      } else {
        onNotify(`บันทึกแล้ว: ${json.path}`);
      }
    } catch {
      onNotify('ต้องเปิดผ่าน start-admin.bat เพื่อบันทึกลงโฟลเดอร์โปรเจกต์โดยตรง');
    } finally {
      setSaving(false);
    }
  };

  const col = poseFrame % 8;
  const row = Math.floor(poseFrame / 8);
  const previewScale = 3; // 64*3 = 192px

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="space-y-4 rounded-lg border border-slate-800 bg-slate-900 p-4 lg:col-span-7">
        <div>
          <h2 className="text-sm font-bold text-amber-300">🎨 แปลงไฟล์สไปรต์เป็นแม่แบบ `512×256` (64×64 · 8×4 เฟรม)</h2>
          <p className="text-xs text-slate-400">
            ลากรูปที่ได้จาก AI (เช่น `1024×512`) มาวางเพื่อย่อเป็น `512×256` แบบพิกเซลคมชัด (Nearest Neighbor) พร้อมลบพื้นหลังขาวและเซฟเข้าโฟลเดอร์เกมทันที
          </p>
        </div>

        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files?.[0];
            if (f) handleFile(f);
          }}
          onClick={() => fileRef.current?.click()}
          className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-700 bg-slate-950/70 px-4 py-8 text-center transition hover:border-amber-400"
        >
          <div className="text-2xl">📥</div>
          <div className="mt-1 text-xs font-bold text-slate-200">
            {srcInfo ? `ไฟล์ต้นฉบับ: ${srcInfo.name}` : 'คลิกเลือกไฟล์ หรือลาก PNG/JPG มาวางที่นี่'}
          </div>
          {srcInfo && (
            <div className="mt-1 text-[11px] text-slate-400">
              ขนาดเดิม: <span className="text-amber-300">{srcInfo.w}×{srcInfo.h}</span> · {(srcInfo.bytes / 1024).toFixed(1)} KB
              {outBytes > 0 && (
                <>
                  {' '}→ หลังแปลง: <span className="text-emerald-300">512×256</span> · {(outBytes / 1024).toFixed(1)} KB
                </>
              )}
            </div>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
            }}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 rounded border border-slate-800 bg-slate-950/60 p-3 text-xs sm:grid-cols-2">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={removeWhiteBg} onChange={(e) => setRemoveWhiteBg(e.target.checked)} />
            <span>ลบพื้นหลังสีขาวให้โปร่งใส (ถ้า AI ทำพื้นขาวมา)</span>
          </label>
          <label className="flex items-center gap-2">
            <span className="shrink-0 text-slate-400">ความไวสีขาว ({whiteThreshold}):</span>
            <input
              type="range"
              min={200}
              max={255}
              disabled={!removeWhiteBg}
              value={whiteThreshold}
              onChange={(e) => setWhiteThreshold(Number(e.target.value))}
              className="flex-1"
            />
          </label>
        </div>

        {outDataUrl && (
          <div className="space-y-3">
            <div className="overflow-auto rounded border border-slate-700 bg-[repeating-conic-gradient(#1e293b_0%_25%,#0f172a_0%_50%)] bg-[length:16px_16px] p-2">
              <img
                src={outDataUrl}
                alt="512x256 output preview"
                className="mx-auto block w-full max-w-[512px]"
                style={{ imageRendering: 'pixelated' }}
              />
            </div>

            <div className="flex flex-wrap items-end gap-2">
              <label className="min-w-[180px] flex-1 space-y-1 text-xs">
                <span className="text-slate-400">ชื่อไฟล์ที่จะบันทึกใน `public/assets/layers/`</span>
                <input
                  type="text"
                  value={outFilename}
                  onChange={(e) => setOutFilename(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-slate-100"
                />
              </label>
              <button
                type="button"
                onClick={handleDownload}
                className="rounded border border-sky-700 bg-sky-900/60 px-3 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-800"
              >
                ⬇️ ดาวน์โหลด PNG
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveToLayers()}
                className="rounded bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                {saving ? 'กำลังบันทึก...' : '💾 บันทึกเข้าโฟลเดอร์เกม'}
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-3 rounded-lg border border-slate-800 bg-slate-900 p-4 lg:col-span-5">
        <h2 className="text-sm font-bold text-sky-300">👀 พรีวิวทับตัวละครจริง</h2>
        <div className="flex flex-wrap gap-1.5">
          {PREVIEW_POSES.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPoseFrame(p.frame)}
              className={`rounded px-2 py-1 text-[11px] font-semibold ${
                poseFrame === p.frame ? 'bg-amber-500 text-black' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-center rounded-lg border border-slate-800 bg-slate-950 py-6">
          <div className="relative" style={{ width: 64 * previewScale, height: 64 * previewScale }}>
            {PREVIEW_BASE_LAYERS.map((file) => (
              <div
                key={file}
                className="pointer-events-none absolute inset-0"
                style={{
                  backgroundImage: `url(${LAYER_TEMPLATE.basePath}/${file})`,
                  backgroundSize: `${512 * previewScale}px ${256 * previewScale}px`,
                  backgroundPosition: `${-col * 64 * previewScale}px ${-row * 64 * previewScale}px`,
                  imageRendering: 'pixelated',
                }}
              />
            ))}
            {outDataUrl && (
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  backgroundImage: `url(${outDataUrl})`,
                  backgroundSize: `${512 * previewScale}px ${256 * previewScale}px`,
                  backgroundPosition: `${-col * 64 * previewScale}px ${-row * 64 * previewScale}px`,
                  imageRendering: 'pixelated',
                }}
              />
            )}
          </div>
        </div>
        <div className="text-[11px] text-slate-400">
          หลังจากกด <b className="text-emerald-300">บันทึกเข้าโฟลเดอร์เกม</b> แล้ว อย่าลืมเพิ่มชื่อไฟล์และเงื่อนไขใน{' '}
          <code className="text-sky-300">src/data/characterLayers.ts</code> เพื่อให้ตัวเกมเรียกใช้เลเยอร์ใหม่ครับ
        </div>
      </div>
    </div>
  );
}
