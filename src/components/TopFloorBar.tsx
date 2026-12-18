import { useState } from 'react';
import { useGame } from '../store/gameStore';
import { BALANCE } from '../data/balance';
import { formatFloor, getMapInfo, parseFloor } from '../data/floors';

export function TopFloorBar() {
  const floor = useGame((s) => s.progress.currentFloor);
  const highest = useGame((s) => s.progress.highestClearedFloor);
  const kills = useGame((s) => s.view.kills);
  const total = useGame((s) => s.view.total);
  const bossActive = useGame((s) => s.view.bossActive);
  const challengeBoss = useGame((s) => s.challengeBoss);
  const selectFloor = useGame((s) => s.selectFloor);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'stages' | 'maps'>('stages');
  const [selectedChapter, setSelectedChapter] = useState(1);
  const [mapPage, setMapPage] = useState(0);

  const MAPS_PER_PAGE = 10;
  const ready = !bossActive && kills >= total;
  const maxUnlocked = Math.min(BALANCE.m1MaxFloor, highest + 1);
  const totalChapters = Math.ceil(BALANCE.m1MaxFloor / BALANCE.stagesPerChapter);
  const totalMapPages = Math.max(1, Math.ceil(totalChapters / MAPS_PER_PAGE));
  const maxUnlockedChapter = parseFloor(maxUnlocked).chapter;

  const openPicker = () => {
    const ch = parseFloor(floor).chapter;
    setSelectedChapter(ch);
    setMapPage(Math.floor((ch - 1) / MAPS_PER_PAGE));
    setViewMode('stages');
    setPickerOpen(true);
  };

  const pickFloor = (f: number) => {
    selectFloor(f);
    setPickerOpen(false);
  };

  const chapterStart = (selectedChapter - 1) * BALANCE.stagesPerChapter + 1;
  const chapterEnd = Math.min(BALANCE.m1MaxFloor, selectedChapter * BALANCE.stagesPerChapter);
  const activeMap = getMapInfo(selectedChapter);

  return (
    <>
      {/* แถบบน: ปุ่มเลขชั้น */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 p-2">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={openPicker}
            className="pointer-events-auto ro-window ro-skin whitespace-nowrap px-3 py-1 text-xl font-bold leading-none shadow transition-transform active:scale-95"
          >
            {formatFloor(floor)}
          </button>
        </div>

        {/* ปุ่มท้าทายบอส: ตรงกลางด้านบนเหนือตัวละครและมอนสเตอร์ */}
        {(ready || bossActive) && (
          <div className="mt-2 flex justify-center">
            <button
              type="button"
              disabled={!ready}
              onClick={challengeBoss}
              className={`pointer-events-auto shrink-0 rounded border px-3 py-1 text-xs font-bold shadow transition-transform active:scale-95 ${
                bossActive
                  ? 'border-red-300 bg-red-700 text-white'
                  : 'animate-pulse border-[#ffe9a8] bg-gradient-to-b from-[#ffb84d] to-[#d95b00] text-white'
              }`}
            >
              {bossActive ? '👑 กำลังสู้บอส' : '🔥 ท้าทายบอส!'}
            </button>
          </div>
        )}
      </div>

      {/* มุมล่างซ้ายของฉาก Phaser: แสดงเฉพาะ X/Y */}
      <div className="pointer-events-none absolute bottom-2 left-2 z-10 rounded border border-[#1d2a55] bg-[#18224a]/85 px-2 py-0.5 text-xs font-bold text-white shadow">
        {kills}/{total}
      </div>

      {/* หน้าต่างเลือก Map และด่าน (รองรับหลาย Map ในอนาคต) */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setPickerOpen(false)}
        >
          <div
            className="ro-window ro-skin w-full max-w-[360px] overflow-hidden shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ro-title flex items-center justify-between py-1.5">
              <span>{viewMode === 'maps' ? 'เลือกแผนที่ (Map)' : `Map ${selectedChapter}: ${activeMap.name}`}</span>
              <span className="font-normal opacity-90">สูงสุด: {formatFloor(maxUnlocked)}</span>
            </div>

            {viewMode === 'maps' ? (
              <div className="p-2.5 text-xs">
                {totalMapPages > 1 && (
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={mapPage <= 0}
                      onClick={() => setMapPage((p) => Math.max(0, p - 1))}
                      className="ro-menu-btn px-2.5 py-1 font-bold disabled:opacity-40"
                    >
                      ◀
                    </button>
                    <span className="font-bold text-[#26325a]">
                      Map {mapPage * MAPS_PER_PAGE + 1}–{Math.min(totalChapters, (mapPage + 1) * MAPS_PER_PAGE)} ({mapPage + 1}/{totalMapPages})
                    </span>
                    <button
                      type="button"
                      disabled={mapPage >= totalMapPages - 1}
                      onClick={() => setMapPage((p) => Math.min(totalMapPages - 1, p + 1))}
                      className="ro-menu-btn px-2.5 py-1 font-bold disabled:opacity-40"
                    >
                      ▶
                    </button>
                  </div>
                )}
                <div className="max-h-[52vh] space-y-1.5 overflow-y-auto">
                  {Array.from(
                    { length: Math.min(MAPS_PER_PAGE, totalChapters - mapPage * MAPS_PER_PAGE) },
                    (_, i) => {
                      const ch = mapPage * MAPS_PER_PAGE + i + 1;
                      const info = getMapInfo(ch);
                      const start = (ch - 1) * BALANCE.stagesPerChapter + 1;
                      const end = Math.min(BALANCE.m1MaxFloor, ch * BALANCE.stagesPerChapter);
                      const unlocked = ch <= maxUnlockedChapter;
                      const cleared = highest >= end;
                      const isCurrentMap = parseFloor(floor).chapter === ch;
                      return (
                        <button
                          key={ch}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => {
                            setSelectedChapter(ch);
                            setViewMode('stages');
                          }}
                          className={`ro-menu-btn flex w-full items-center justify-between px-3 py-2 text-left transition-transform ${
                            isCurrentMap ? 'active' : ''
                          } ${unlocked ? 'active:scale-[0.99]' : 'cursor-not-allowed opacity-40'}`}
                        >
                          <div>
                            <div className="text-sm font-bold leading-tight">
                              Map {ch} · {info.name}
                            </div>
                            <div className="text-[10px] text-[#4a5a85]">
                              ด่าน {formatFloor(start)} – {formatFloor(end)} · {info.theme}
                            </div>
                          </div>
                          <span className="shrink-0 text-[11px] font-bold">
                            {!unlocked ? '🔒' : cleared ? '✓' : '▸'}
                          </span>
                        </button>
                      );
                    },
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-2 p-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setMapPage(Math.floor((selectedChapter - 1) / MAPS_PER_PAGE));
                      setViewMode('maps');
                    }}
                    className="ro-menu-btn px-2.5 py-1 font-semibold active:scale-95"
                  >
                    ← เลือก Map อื่น
                  </button>
                  {floor !== maxUnlocked && (
                    <button
                      type="button"
                      onClick={() => pickFloor(maxUnlocked)}
                      className="ro-menu-btn active px-2.5 py-1 font-semibold active:scale-95"
                    >
                      ไปด่านสูงสุด ({formatFloor(maxUnlocked)})
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-5 gap-1.5 text-sm">
                  {Array.from({ length: chapterEnd - chapterStart + 1 }, (_, idx) => {
                    const f = chapterStart + idx;
                    const unlocked = f <= maxUnlocked;
                    const current = f === floor;
                    return (
                      <button
                        key={f}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => pickFloor(f)}
                        className={`ro-menu-btn py-2 text-center font-bold transition-transform ${
                          current ? 'active' : ''
                        } ${unlocked ? 'active:scale-95' : 'cursor-not-allowed opacity-40'}`}
                      >
                        {formatFloor(f)}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex justify-end border-t border-[#a9b8dd] px-2.5 py-2">
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="ro-menu-btn px-3 py-1 text-xs font-semibold active:scale-95"
              >
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
