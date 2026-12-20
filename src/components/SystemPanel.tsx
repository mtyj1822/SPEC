import { useEffect, useState } from 'react';
import { useGame } from '../store/gameStore';
import { formatFloor } from '../data/floors';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { APP_VERSION, RELEASE_NOTES } from '../data/changelog';

export function SystemPanel() {
  const lastSavedAt = useGame((s) => s.lastSavedAt);
  const saveFailed = useGame((s) => s.saveFailed);
  const saveNow = useGame((s) => s.saveNow);
  const reset = useGame((s) => s.resetEverything);
  const deaths = useGame((s) => s.battle.deaths);
  const currentFloor = useGame((s) => s.progress.currentFloor);
  const highest = useGame((s) => s.progress.highestClearedFloor);
  const monthlyPass = useGame((s) => Boolean(s.settings.monthlyPass));
  const setSetting = useGame((s) => s.setSetting);
  const setOfflinePickerOpen = useGame((s) => s.setOfflinePickerOpen);
  const setDashboardOpen = useGame((s) => s.setDashboardOpen);
  const debug = useGame((s) => s.debug);
  const authUser = useGame((s) => s.authUser);
  const isAdmin = useGame((s) => s.isAdmin);
  const serverMonthlyPass = useGame((s) => s.serverMonthlyPass);
  const cloudSyncStatus = useGame((s) => s.cloudSyncStatus);
  const cloudSyncError = useGame((s) => s.cloudSyncError);
  const signInWithEmail = useGame((s) => s.signInWithEmail);
  const signUpWithEmail = useGame((s) => s.signUpWithEmail);
  const signOut = useGame((s) => s.signOut);
  const syncCloudNow = useGame((s) => s.syncCloudNow);

  const [confirm, setConfirm] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMsg, setAuthMsg] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState('นักผจญภัย');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const canUseDevTools = import.meta.env.DEV || isAdmin;

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !authUser) return;
    let active = true;
    supabase
      .from('profiles')
      .select('display_name')
      .eq('user_id', authUser.id)
      .maybeSingle()
      .then(({ data }) => {
        if (active && data?.display_name) setDisplayName(data.display_name);
      });
    return () => { active = false; };
  }, [authUser]);

  const handleSaveDisplayName = async () => {
    if (!supabase || !authUser) return;
    const trimmed = displayName.trim();
    if (!trimmed) {
      setProfileMsg({ text: 'กรุณากรอกชื่อแสดงผล', ok: false });
      return;
    }
    setProfileSaving(true);
    setProfileMsg(null);
    const { error } = await supabase
      .from('profiles')
      .upsert(
        { user_id: authUser.id, display_name: trimmed, updated_at: new Date().toISOString() },
        { onConflict: 'user_id' },
      );
    setProfileSaving(false);
    if (error) {
      setProfileMsg({ text: `บันทึกไม่สำเร็จ: ${error.message}`, ok: false });
    } else {
      setDisplayName(trimmed);
      setProfileMsg({ text: 'บันทึกชื่อแสดงผลแล้ว', ok: true });
    }
  };

  return (
    <div className="space-y-2 text-xs">
      {/* บัญชี & Cloud Save (M4 Supabase) */}
      <div className="ro-inset space-y-1.5 p-2">
        <div className="flex items-center justify-between">
          <span className="font-bold text-amber-200">☁️ บัญชี & Cloud Save</span>
          {authUser && (
            <span className="text-[10px] text-emerald-300">
              {cloudSyncStatus === 'syncing' ? 'กำลังซิงค์...' : cloudSyncStatus === 'synced' ? 'ซิงค์แล้ว' : cloudSyncStatus === 'error' ? 'ซิงค์พลาด' : ''}
            </span>
          )}
        </div>
        {!isSupabaseConfigured ? (
          <div className="text-[10px] text-slate-400">
            โหมดออฟไลน์ในเครื่อง (ใส่ <code className="text-amber-200">VITE_SUPABASE_URL</code> และ <code className="text-amber-200">VITE_SUPABASE_ANON_KEY</code> ใน <code className="text-amber-200">.env.local</code> เพื่อเปิด Cloud Save)
          </div>
        ) : authUser ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="truncate text-slate-200">{authUser.email ?? authUser.id}</span>
              <span className="shrink-0 rounded bg-sky-900/80 px-1.5 py-0.5 text-[9px] font-bold text-sky-300">
                {serverMonthlyPass ? 'Monthly Pass (8h)' : 'Free (1h)'}
              </span>
            </div>
            <div className="space-y-1 border-t border-slate-700/60 pt-1.5">
              <div className="text-[10px] text-slate-300">ชื่อแสดงผล (Leaderboard)</div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  maxLength={24}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="ชื่อนักผจญภัย"
                  className="min-w-0 flex-1 rounded border border-slate-500 bg-white px-2 py-1 text-[11px] text-slate-900"
                />
                <button
                  type="button"
                  disabled={profileSaving}
                  onClick={() => void handleSaveDisplayName()}
                  className="shrink-0 rounded bg-amber-500 px-2.5 py-1 text-[10px] font-bold text-black active:scale-95 disabled:opacity-50"
                >
                  {profileSaving ? 'กำลังบันทึก...' : 'บันทึกชื่อ'}
                </button>
              </div>
              {profileMsg && (
                <div className={`text-[10px] ${profileMsg.ok ? 'text-emerald-300' : 'text-red-400'}`}>
                  {profileMsg.text}
                </div>
              )}
            </div>
            {cloudSyncError && <div className="text-[10px] text-red-400">{cloudSyncError}</div>}
            <div className="flex gap-1.5">
              <button type="button" onClick={() => void syncCloudNow()} className="ro-menu-btn px-2.5 py-1 text-[10px] font-semibold">
                บันทึกขึ้นเซิร์ฟเวอร์
              </button>
              <button type="button" onClick={() => void signOut()} className="rounded bg-slate-700 px-2.5 py-1 text-[10px] font-semibold text-white">
                ออกจากระบบ
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-1.5">
            <div className="grid grid-cols-2 gap-1">
              <input
                type="email"
                placeholder="อีเมล"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rounded border border-slate-500 bg-white px-1.5 py-1 text-[10px] text-slate-900"
              />
              <input
                type="password"
                placeholder="รหัสผ่าน"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="rounded border border-slate-500 bg-white px-1.5 py-1 text-[10px] text-slate-900"
              />
            </div>
            {authMsg && <div className="text-[10px] text-amber-200">{authMsg}</div>}
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={async () => {
                  const err = await signInWithEmail(email, password);
                  setAuthMsg(err ?? 'เข้าสู่ระบบสำเร็จ');
                }}
                className="rounded bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white"
              >
                เข้าสู่ระบบ
              </button>
              <button
                type="button"
                onClick={async () => {
                  const err = await signUpWithEmail(email, password);
                  setAuthMsg(err ?? 'สมัครสมาชิกสำเร็จ (เช็กอีเมลยืนยัน)');
                }}
                className="ro-menu-btn px-2.5 py-1 text-[10px] font-semibold"
              >
                สมัครสมาชิก
              </button>
            </div>
          </div>
        )}
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="leading-tight">
          <div>เซฟเกม (อัตโนมัติทุก 10 วินาที)</div>
          <div className={`text-[10px] ${saveFailed ? 'text-red-400' : 'text-slate-300'}`}>
            {saveFailed
              ? authUser
                ? `ซิงค์เซิร์ฟเวอร์ล้มเหลว${cloudSyncError ? `: ${cloudSyncError}` : ''}`
                : 'เซฟล้มเหลว! พื้นที่เก็บข้อมูลเต็มหรือถูกปิด'
              : lastSavedAt
                ? `เซฟล่าสุด ${new Date(lastSavedAt).toLocaleTimeString('th-TH')}`
                : 'ยังไม่ได้เซฟในรอบนี้'}
          </div>
        </div>
        <button onClick={saveNow} className="shrink-0 rounded bg-emerald-600 px-3 py-1 font-semibold active:scale-95">เซฟเลย</button>
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="leading-tight">
          <div>ฟาร์มออฟไลน์</div>
          <div className="text-[10px] text-slate-300">
            ฟาร์มชั้นปัจจุบัน: {formatFloor(currentFloor)} ({monthlyPass ? 'เพดาน 8 ชม.' : 'เพดาน 1 ชม.'})
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOfflinePickerOpen(true)}
          className="shrink-0 rounded bg-emerald-600 px-3 py-1 font-semibold text-white active:scale-95"
        >
          ฟาร์มออฟไลน์
        </button>
      </div>
      {canUseDevTools && (
        <div className="flex items-center justify-between gap-2">
          <div className="leading-tight">
            <div>Monthly Pass (สวิตช์ทดสอบ DEV)</div>
            <div className="text-[10px] text-slate-300">ขยายเพดานออฟไลน์จาก 1 ชม. เป็น 8 ชม.</div>
          </div>
          <button
            type="button"
            onClick={() => setSetting('monthlyPass', !monthlyPass)}
            className={`shrink-0 rounded px-3 py-1 font-semibold ${monthlyPass ? 'bg-emerald-500 text-black' : 'bg-slate-600 text-slate-200'}`}
          >
            {monthlyPass ? 'ON' : 'OFF'}
          </button>
        </div>
      )}
      <div className="text-[10px] text-slate-300">ชั้นสูงสุดที่ผ่าน: {highest > 0 ? formatFloor(highest) : '-'} · ตายรอบนี้: {deaths} ครั้ง</div>
      {canUseDevTools && (
        <div className="border-t border-slate-600 pt-2">
          <div className="mb-1.5 font-bold text-amber-200">🛠️ จำลองสำหรับทดสอบ (QA)</div>
          <div className="grid grid-cols-2 gap-1.5">
            <button type="button" onClick={() => debug('quota')} className="ro-menu-btn px-2 py-1 text-[11px] font-semibold active:scale-95">
              🎯 ตีครบโควตา
            </button>
            <button type="button" onClick={() => debug('unlockAll')} className="ro-menu-btn px-2 py-1 text-[11px] font-semibold active:scale-95">
              🔓 ปลดล็อกทุกชั้น
            </button>
            <button type="button" onClick={() => debug('points10')} className="ro-menu-btn px-2 py-1 text-[11px] font-semibold active:scale-95">
              ➕ แต้มสเตตัส +10
            </button>
            <button type="button" onClick={() => debug('points50')} className="ro-menu-btn px-2 py-1 text-[11px] font-semibold active:scale-95">
              ➕ แต้มสเตตัส +50
            </button>
            <button type="button" onClick={() => debug('resetStats')} className="ro-menu-btn px-2 py-1 text-[11px] font-semibold active:scale-95">
              🔄 รีเซ็ตสเตตัส
            </button>
            <button type="button" onClick={() => debug('level5')} className="ro-menu-btn px-2 py-1 text-[11px] font-semibold active:scale-95">
              ⭐ เลเวล +5
            </button>
            <button type="button" onClick={() => debug('resources')} className="ro-menu-btn px-2 py-1 text-[11px] font-semibold active:scale-95">
              💰 +5,000 Zold / +20 ยา
            </button>
            <button type="button" onClick={() => debug('healFull')} className="ro-menu-btn px-2 py-1 text-[11px] font-semibold active:scale-95">
              💚 ฟื้น HP/MP เต็ม
            </button>
            <button type="button" onClick={() => debug('offline30m')} className="ro-menu-btn px-2 py-1 text-[11px] font-semibold active:scale-95">
              🌙 จำลองออฟไลน์ 30 นาที
            </button>
            <button type="button" onClick={() => debug('starterGear')} className="ro-menu-btn px-2 py-1 text-[11px] font-semibold active:scale-95">
              🎒 เสกอุปกรณ์ 8 ชิ้น
            </button>
            <button type="button" onClick={() => setDashboardOpen(true)} className="ro-menu-btn col-span-2 px-2 py-1.5 text-[11px] font-bold active:scale-95">
              🛠️ Dashboard จัดการมอนสเตอร์ & ไอเทม
            </button>
          </div>
        </div>
      )}

      <div className="ro-inset space-y-1.5 p-2">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="font-bold text-slate-100">ℹ️ เกี่ยวกับเกม (About)</div>
            <div className="text-[10px] text-slate-300">
              เวอร์ชันล่าสุด: <span className="font-mono font-bold text-amber-300">v{APP_VERSION}</span>
              {RELEASE_NOTES[0]?.date ? ` (${RELEASE_NOTES[0].date})` : ''}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowAbout((v) => !v)}
            className="ro-menu-btn shrink-0 px-2.5 py-1 text-[11px] font-semibold active:scale-95"
          >
            {showAbout ? 'ซ่อนรายละเอียด' : 'ดูอัปเดต & สิ่งที่ควรตรวจ'}
          </button>
        </div>

        {showAbout && (
          <div className="space-y-2 border-t border-slate-700/70 pt-2 text-[11px]">
            {RELEASE_NOTES.map((note, idx) => (
              <div key={note.version} className="space-y-1 rounded bg-slate-900/60 p-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-amber-200">
                    v{note.version} {idx === 0 ? '· ล่าสุด' : ''}
                  </span>
                  <span className="text-[10px] text-slate-400">{note.date}</span>
                </div>
                <div className="font-semibold text-slate-100">{note.title}</div>
                <div>
                  <div className="font-semibold text-sky-300">แก้และเพิ่มอะไร:</div>
                  <ul className="list-disc space-y-0.5 pl-4 text-slate-300">
                    {note.changes.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="font-semibold text-emerald-300">สิ่งที่ควรตรวจสอบ:</div>
                  <ul className="list-disc space-y-0.5 pl-4 text-slate-300">
                    {note.checkItems.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-slate-600 pt-2">
        {!confirm ? (
          <button onClick={() => setConfirm(true)} className="rounded bg-red-700 px-3 py-1 font-semibold active:scale-95">เริ่มเกมใหม่</button>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-red-300">ยืนยัน? (สำรองเซฟเดิมไว้ให้)</span>
            <button onClick={() => { reset(); setConfirm(false); }} className="rounded bg-red-600 px-3 py-1 font-semibold">ยืนยัน</button>
            <button onClick={() => setConfirm(false)} className="rounded bg-slate-600 px-3 py-1">ยกเลิก</button>
          </div>
        )}
      </div>
    </div>
  );
}
