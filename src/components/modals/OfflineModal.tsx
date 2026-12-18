import { useEffect, useState } from 'react';
import { useGame } from '../../store/gameStore';
import { BALANCE } from '../../data/balance';
import { formatFloor } from '../../data/floors';
import { EQUIPMENT } from '../../data/equipment';
import { MATERIALS, type MaterialId } from '../../data/materials';
import { formatDurationTh, getAverageClearSeconds } from '../../utils/offlineCalculator';

export function OfflineModal() {
  const offlinePickerOpen = useGame((s) => s.offlinePickerOpen);
  const offlineSession = useGame((s) => s.offlineSession);
  const pendingReward = useGame((s) => s.pendingOfflineReward);
  const currentFloor = useGame((s) => s.progress.currentFloor);
  const records = useGame((s) => s.progress.floorRecords);
  const heroLevel = useGame((s) => s.hero.level);
  const heroJobLevel = useGame((s) => s.hero.jobLevel);
  const monthlyPass = useGame((s) => Boolean(s.settings.monthlyPass));
  const setOfflinePickerOpen = useGame((s) => s.setOfflinePickerOpen);
  const startOfflineFarm = useGame((s) => s.startOfflineFarm);
  const wakeFromOfflineFarm = useGame((s) => s.wakeFromOfflineFarm);
  const claimOfflineReward = useGame((s) => s.claimOfflineReward);

  const [nowMs, setNowMs] = useState(Date.now());

  useEffect(() => {
    if (!offlineSession) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [offlineSession]);

  // 1. หน้าต่าง Welcome Back (รับรางวัลได้ครั้งเดียว)
  if (pendingReward) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
        <div className="ro-window ro-skin w-full max-w-[360px] overflow-hidden shadow-xl">
          <div className="ro-title flex items-center justify-between py-1.5">
            <span>🌙 Welcome Back!</span>
            <span className="font-normal opacity-90">ชั้น {formatFloor(pendingReward.floor)}</span>
          </div>
          <div className="space-y-2 p-3 text-xs">
            <div className="rounded border border-slate-600 bg-blue-950/40 px-2.5 py-2">
              <div className="flex justify-between">
                <span className="text-slate-300">เวลาที่ฟาร์มออฟไลน์</span>
                <span className="font-bold text-slate-100">
                  {formatDurationTh(pendingReward.seconds)}
                  {pendingReward.capped ? ' (เต็มเพดาน)' : ''}
                </span>
              </div>
              <div className="mt-1 flex justify-between">
                <span className="text-slate-300">จำนวนมอนที่กำจัด</span>
                <span className="font-mono font-bold text-amber-200">{pendingReward.kills.toLocaleString()} ตัว</span>
              </div>
            </div>

            <div className="ro-inset space-y-1.5 p-2.5">
              <div className="flex justify-between">
                <span className="text-slate-300">⭐ EXP ที่ได้รับ</span>
                <span className="font-mono font-bold text-emerald-300">+{pendingReward.exp.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">📈 เลเวล / แต้มสเตตัส</span>
                <span className="font-bold text-amber-200">
                  {pendingReward.levelsGained > 0
                    ? `Lv.${heroLevel} → Lv.${pendingReward.newLevel} (+${pendingReward.statPointsGained} แต้ม)`
                    : 'เลเวลคงเดิม'}
                </span>
              </div>
              {(pendingReward.jobExp > 0 || pendingReward.jobLevelsGained > 0) && (
                <div className="flex justify-between">
                  <span className="text-slate-300">🌳 Job EXP / แต้มสกิล</span>
                  <span className="font-bold text-emerald-300">
                    +{pendingReward.jobExp.toLocaleString()}
                    {pendingReward.jobLevelsGained > 0
                      ? ` (Job ${heroJobLevel}→${pendingReward.newJobLevel}, +${pendingReward.skillPointsGained})`
                      : ''}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-300">🪙 Zeny</span>
                <span className="font-mono font-bold text-amber-200">+{pendingReward.zeny.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">🧪 Red Potion</span>
                <span className="font-mono font-bold text-pink-300">+{pendingReward.redPotion.toLocaleString()} ขวด</span>
              </div>
              {pendingReward.bluePotion > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-300">💧 Blue Potion</span>
                  <span className="font-mono font-bold text-sky-300">+{pendingReward.bluePotion.toLocaleString()} ขวด</span>
                </div>
              )}
              {pendingReward.equipmentDrops.length > 0 && (
                <div className="border-t border-slate-600/50 pt-1">
                  <div className="flex justify-between">
                    <span className="text-slate-300">🎒 อุปกรณ์ที่ดรอป</span>
                    <span className="font-mono font-bold text-sky-300">+{pendingReward.equipmentDrops.length} ชิ้น</span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {pendingReward.equipmentDrops.slice(0, 6).map((id, i) => (
                      <span key={`${id}-${i}`} className="rounded bg-blue-950/60 px-1.5 py-0.5 text-[10px] text-slate-200">
                        {EQUIPMENT[id].icon} {EQUIPMENT[id].name}
                      </span>
                    ))}
                    {pendingReward.equipmentDrops.length > 6 && (
                      <span className="px-1 text-[10px] text-slate-400">+{pendingReward.equipmentDrops.length - 6} อื่นๆ</span>
                    )}
                  </div>
                </div>
              )}
              {Object.keys(pendingReward.materialDrops).length > 0 && (
                <div className="border-t border-slate-600/50 pt-1">
                  <div className="text-slate-300">💎 วัตถุดิบ / แร่ตีบวก</div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {(Object.entries(pendingReward.materialDrops) as [MaterialId, number][]).map(([mid, qty]) => (
                      <span key={mid} className="rounded bg-blue-950/60 px-1.5 py-0.5 text-[10px] text-slate-200">
                        {MATERIALS[mid].icon} {MATERIALS[mid].name} ×{qty}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="text-center text-[10px] text-slate-300">ได้รางวัลเต็ม 100% · ไม่หักยา · ไม่มีตาย</div>

            <button
              type="button"
              onClick={claimOfflineReward}
              className="w-full rounded bg-emerald-600 py-2 text-sm font-bold text-white shadow active:scale-95"
            >
              รับรางวัลทั้งหมด
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. หน้าพักระหว่างฟาร์มออฟไลน์
  if (offlineSession) {
    const elapsedSec = Math.max(0, Math.floor((nowMs - offlineSession.startedAt) / 1000));
    const capSec = monthlyPass ? BALANCE.offlinePassCapSeconds : BALANCE.offlineFreeCapSeconds;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
        <div className="ro-window ro-skin w-full max-w-[340px] overflow-hidden shadow-xl">
          <div className="ro-title py-1.5">🌙 กำลังฟาร์มออฟไลน์</div>
          <div className="space-y-3 p-4 text-center text-xs">
            <div className="text-sm font-bold text-slate-100">กำลังพักฟาร์มที่ชั้น {formatFloor(offlineSession.floor)}</div>
            <div className="ro-inset py-2.5 font-mono text-lg font-bold text-amber-200">
              {formatDurationTh(Math.min(elapsedSec, capSec))}
            </div>
            <div className="text-[11px] text-slate-300">
              เพดานสูงสุด: {monthlyPass ? '8 ชั่วโมง (Monthly Pass)' : '1 ชั่วโมง (ฟรี)'}
            </div>
            <button
              type="button"
              onClick={wakeFromOfflineFarm}
              className="w-full rounded bg-emerald-600 py-2 text-sm font-bold text-white shadow active:scale-95"
            >
              หยุดพักและรับรางวัล
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3. หน้ายืนยันฟาร์มออฟไลน์ (ใช้ชั้นที่กำลังเล่นอยู่)
  if (!offlinePickerOpen) return null;

  const activeRec = records[currentFloor];
  const avgSec = getAverageClearSeconds(activeRec);
  const runsPerHour = avgSec > 0 ? (3600 / avgSec) * BALANCE.offlineRate : 0;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4"
      onClick={() => setOfflinePickerOpen(false)}
    >
      <div
        className="ro-window ro-skin w-full max-w-[340px] overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ro-title flex items-center justify-between py-1.5">
          <span>🌙 ฟาร์มออฟไลน์</span>
          <span className="font-normal opacity-90">{monthlyPass ? 'เพดาน 8 ชม.' : 'เพดาน 1 ชม.'}</span>
        </div>

        <div className="space-y-2.5 p-3 text-xs">
          {avgSec <= 0 ? (
            <div className="py-3 text-center text-slate-300">
              ต้องเคลียร์บอสชั้น <b className="text-amber-200">{formatFloor(currentFloor)}</b> อย่างน้อย 1 ครั้งก่อนจึงจะฟาร์มออฟไลน์ชั้นนี้ได้
            </div>
          ) : (
            <div className="ro-inset space-y-1 p-2.5 text-[11px]">
              <div className="font-bold text-amber-200">ฟาร์มชั้นปัจจุบัน: {formatFloor(currentFloor)}</div>
              <div className="flex justify-between text-slate-300">
                <span>เวลาเคลียร์เฉลี่ย</span>
                <span className="font-mono text-slate-100">{Math.round(avgSec)} วิ/รอบ</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>EXP / ชม.</span>
                <span className="font-mono text-emerald-300">+{Math.floor(runsPerHour * activeRec.exp).toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Zeny / ชม.</span>
                <span className="font-mono text-amber-200">+{Math.floor(runsPerHour * activeRec.zeny).toLocaleString()}</span>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-[#a9b8dd] pt-2">
            <button
              type="button"
              onClick={() => setOfflinePickerOpen(false)}
              className="ro-menu-btn px-3 py-1 font-semibold active:scale-95"
            >
              ยกเลิก
            </button>
            {avgSec > 0 && (
              <button
                type="button"
                onClick={() => startOfflineFarm(currentFloor)}
                className="rounded bg-emerald-600 px-3 py-1 font-bold text-white active:scale-95"
              >
                เริ่มฟาร์มออฟไลน์
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
