import { useState } from 'react';
import { useGame } from '../store/gameStore';

export function AuthGate() {
  const authUser = useGame((s) => s.authUser);
  const authLoading = useGame((s) => s.authLoading);
  const cloudSyncStatus = useGame((s) => s.cloudSyncStatus);
  const cloudSyncError = useGame((s) => s.cloudSyncError);
  const retryLoadCloudSave = useGame((s) => s.retryLoadCloudSave);
  const signOut = useGame((s) => s.signOut);
  const signInWithEmail = useGame((s) => s.signInWithEmail);
  const signUpWithEmail = useGame((s) => s.signUpWithEmail);

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; isErr: boolean } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setMsg({ text: 'กรุณากรอกอีเมลและรหัสผ่าน', isErr: true });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const err =
        mode === 'login'
          ? await signInWithEmail(email.trim(), password)
          : await signUpWithEmail(email.trim(), password);
      if (err) {
        setMsg({ text: err, isErr: true });
      } else if (mode === 'register') {
        setMsg({ text: 'สมัครสมาชิกสำเร็จ! กำลังเข้าสู่เกม...', isErr: false });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex h-[100dvh] w-full max-w-[480px] flex-col items-center justify-center bg-[#080d1a] p-4 select-none">
      <div className="ro-window ro-skin w-full max-w-[360px] overflow-hidden shadow-2xl">
        <div className="ro-title flex items-center justify-between py-2 text-xs">
          <span>⚔️ MIDGARD FLOOR — ONLINE</span>
          <span className="text-[10px] text-emerald-300">● Server</span>
        </div>

        <div className="space-y-3 p-4 text-xs">
          <div className="text-center">
            <div className="text-base font-bold text-amber-200">ยินดีต้อนรับนักผจญภัย</div>
            <div className="mt-0.5 text-[11px] text-slate-300">
              ข้อมูลตัวละครและไอเทมทั้งหมดบันทึกบนเซิร์ฟเวอร์
            </div>
          </div>

          {authLoading ? (
            <div className="ro-inset py-6 text-center text-xs font-semibold text-sky-300">
              กำลังเชื่อมต่อเซิร์ฟเวอร์และโหลดข้อมูล...
            </div>
          ) : authUser && cloudSyncStatus === 'error' ? (
            <div className="space-y-2.5">
              <div className="rounded bg-red-900/50 p-2.5 text-center text-[11px] text-red-200">
                <div className="font-bold">โหลดข้อมูลเซฟจากเซิร์ฟเวอร์ไม่สำเร็จ</div>
                <div className="mt-1 break-words text-[10px] text-red-300">
                  {cloudSyncError ?? 'กรุณาลองใหม่อีกครั้ง'}
                </div>
                <div className="mt-1 text-[10px] text-slate-300">
                  เพื่อป้องกันเซฟทับข้อมูลเดิม เกมจะยังไม่เริ่มจนกว่าจะโหลดเซฟสำเร็จ
                </div>
              </div>
              <button
                type="button"
                onClick={() => void retryLoadCloudSave()}
                className="w-full rounded bg-emerald-600 py-2 text-xs font-bold text-white shadow active:scale-95"
              >
                ลองโหลดเซฟใหม่
              </button>
              <button
                type="button"
                onClick={() => void signOut()}
                className="w-full rounded bg-slate-700 py-1.5 text-[11px] font-semibold text-slate-200 active:scale-95"
              >
                ออกจากระบบ ({authUser.email ?? authUser.id})
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-2.5">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => { setMode('login'); setMsg(null); }}
                  className={`ro-menu-btn py-1.5 text-xs font-bold ${mode === 'login' ? 'active' : ''}`}
                >
                  เข้าสู่ระบบ
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('register'); setMsg(null); }}
                  className={`ro-menu-btn py-1.5 text-xs font-bold ${mode === 'register' ? 'active' : ''}`}
                >
                  สมัครสมาชิกใหม่
                </button>
              </div>

              <div className="space-y-1.5">
                <div>
                  <label className="mb-0.5 block text-[10px] font-semibold text-slate-300">อีเมล</label>
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="adventurer@example.com"
                    className="w-full rounded border border-slate-500 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-0.5 block text-[10px] font-semibold text-slate-300">รหัสผ่าน</label>
                  <input
                    type="password"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="อย่างน้อย 6 ตัวอักษร"
                    className="w-full rounded border border-slate-500 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                </div>
              </div>

              {msg && (
                <div className={`rounded px-2 py-1.5 text-center text-[11px] font-semibold ${msg.isErr ? 'bg-red-900/50 text-red-300' : 'bg-emerald-900/50 text-emerald-300'}`}>
                  {msg.text}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded bg-emerald-600 py-2 text-xs font-bold text-white shadow active:scale-95 disabled:opacity-50"
              >
                {busy ? 'กำลังดำเนินการ...' : mode === 'login' ? 'เข้าสู่โลก Midgard' : 'สร้างบัญชี & เริ่มผจญภัย'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
