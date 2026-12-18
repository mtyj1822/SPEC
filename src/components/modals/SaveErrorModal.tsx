import { useGame } from '../../store/gameStore';

export function SaveErrorModal() {
  const blocked = useGame((s) => s.saveBlocked);
  const newGame = useGame((s) => s.newGame);
  if (!blocked) return null;

  const download = () => {
    const url = URL.createObjectURL(new Blob([blocked.raw], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'midgard-floor-save-backup.json'; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="ro-window ro-skin w-full max-w-sm overflow-hidden text-sm">
        <div className="ro-title">โหลดเซฟไม่ได้</div>
        <div className="p-3">
        <p className="break-words">{blocked.reason}</p>
        <p className="mt-2 text-xs text-slate-400">เกมจะไม่เขียนทับเซฟเดิมจนกว่าคุณจะเลือก การเริ่มใหม่จะสำรองเซฟเดิมไว้ในเบราว์เซอร์ก่อนเสมอ</p>
        <div className="mt-3 flex flex-col gap-2">
          {blocked.raw && <button onClick={download} className="ro-menu-btn py-1.5">ดาวน์โหลดเซฟเดิมเก็บไว้</button>}
          <button onClick={newGame} className="ro-menu-btn active py-1.5 font-semibold">เริ่มเกมใหม่ (สำรองเซฟเดิม)</button>
        </div>
        </div>
      </div>
    </div>
  );
}
