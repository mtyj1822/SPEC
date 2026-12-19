import { useCallback, useEffect, useState } from 'react';
import { useGame } from '../../store/gameStore';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { formatFloor } from '../../data/floors';

type BoardTab = 'floor' | 'level' | 'zeny';

interface LeaderboardRow {
  user_id: string;
  display_name: string;
  highest_cleared_floor: number;
  hero_level: number;
  zeny: number;
}

const TAB_CONFIG: { id: BoardTab; label: string; icon: string }[] = [
  { id: 'floor', label: 'ลำดับด่าน', icon: '🏔️' },
  { id: 'level', label: 'เลเวล', icon: '⭐' },
  { id: 'zeny', label: 'จำนวนเงิน (Zold)', icon: '🪙' },
];

function formatMetric(tab: BoardTab, row: LeaderboardRow): string {
  if (tab === 'floor') {
    return row.highest_cleared_floor > 0 ? `ด่าน ${formatFloor(row.highest_cleared_floor)}` : 'ยังไม่ผ่าน';
  }
  if (tab === 'level') return `Lv.${row.hero_level}`;
  return `${Number(row.zeny ?? 0).toLocaleString()} Zold`;
}

function rankBadge(rank: number): string {
  if (rank === 1) return '🥇';
  if (rank === 2) return '🥈';
  if (rank === 3) return '🥉';
  return `#${rank}`;
}

export function LeaderboardModal() {
  const open = useGame((s) => s.leaderboardOpen);
  const setOpen = useGame((s) => s.setLeaderboardOpen);
  const authUser = useGame((s) => s.authUser);
  const syncCloudNow = useGame((s) => s.syncCloudNow);
  const cloudSyncError = useGame((s) => s.cloudSyncError);

  const [tab, setTab] = useState<BoardTab>('floor');
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [myEntry, setMyEntry] = useState<{ rank: number; row: LeaderboardRow } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadBoard = useCallback(async (activeTab: BoardTab) => {
    if (!isSupabaseConfigured || !supabase) return;
    setLoading(true);
    setError(null);
    try {
      if (authUser) {
        await syncCloudNow();
      }
      let query = supabase
        .from('leaderboard_view')
        .select('user_id, display_name, highest_cleared_floor, hero_level, zeny');

      if (activeTab === 'floor') {
        query = query.order('highest_cleared_floor', { ascending: false }).order('hero_level', { ascending: false });
      } else if (activeTab === 'level') {
        query = query.order('hero_level', { ascending: false }).order('highest_cleared_floor', { ascending: false });
      } else {
        query = query.order('zeny', { ascending: false });
      }

      const { data, error: qErr } = await query.limit(50);
      if (qErr) {
        setError(qErr.message);
        setRows([]);
        setMyEntry(null);
        return;
      }

      const list = (data ?? []) as LeaderboardRow[];
      setRows(list);

      if (authUser) {
        const idx = list.findIndex((r) => r.user_id === authUser.id);
        if (idx >= 0) {
          setMyEntry({ rank: idx + 1, row: list[idx] });
        } else {
          const { data: me } = await supabase
            .from('leaderboard_view')
            .select('user_id, display_name, highest_cleared_floor, hero_level, zeny')
            .eq('user_id', authUser.id)
            .maybeSingle();

          if (me) {
            const col = activeTab === 'floor' ? 'highest_cleared_floor' : activeTab === 'level' ? 'hero_level' : 'zeny';
            const val = Number((me as LeaderboardRow)[col] ?? 0);
            const { count } = await supabase
              .from('leaderboard_view')
              .select('user_id', { count: 'exact', head: true })
              .gt(col, val);
            setMyEntry({ rank: (count ?? 50) + 1, row: me as LeaderboardRow });
          } else {
            setMyEntry(null);
          }
        }
      } else {
        setMyEntry(null);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'โหลดข้อมูลล้มเหลว');
    } finally {
      setLoading(false);
    }
  }, [authUser, syncCloudNow]);

  useEffect(() => {
    if (open) void loadBoard(tab);
  }, [open, tab, loadBoard]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3"
      onClick={() => setOpen(false)}
    >
      <div
        className="ro-window ro-skin flex max-h-[86dvh] w-full max-w-[380px] flex-col overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ro-title flex items-center justify-between py-1.5">
          <span>🏆 อันดับผู้เล่น (Top 50)</span>
          <div className="flex items-center gap-2">
            {isSupabaseConfigured && authUser && (
              <button
                type="button"
                disabled={loading}
                onClick={() => void loadBoard(tab)}
                className="rounded bg-black/30 px-1.5 py-0.5 text-[10px] text-amber-200 hover:bg-black/50 disabled:opacity-50"
                title="รีเฟรช"
              >
                🔄
              </button>
            )}
            <button type="button" onClick={() => setOpen(false)} className="text-[11px] opacity-90 hover:opacity-100">
              ✕
            </button>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-2 p-2.5 text-xs">
          <div className="grid grid-cols-3 gap-1">
            {TAB_CONFIG.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`ro-menu-btn py-1.5 text-[11px] font-bold ${tab === t.id ? 'active' : ''}`}
              >
                {t.icon} {t.label}
              </button>
            ))}
          </div>

          {!isSupabaseConfigured || !authUser ? (
            <div className="ro-inset p-4 text-center text-[11px] text-slate-300">
              กรุณาเข้าสู่ระบบ (โหมดออนไลน์) เพื่อดูอันดับผู้เล่น
            </div>
          ) : (
            <>
              {cloudSyncError && (
                <div className="rounded border border-amber-500/60 bg-amber-950/50 px-2 py-1 text-[10px] text-amber-200">
                  ⚠️ ซิงค์ข้อมูลล่าสุดขึ้นเซิร์ฟเวอร์ไม่สำเร็จ: {cloudSyncError}
                </div>
              )}
              <div className="ro-inset min-h-0 flex-1 space-y-1 overflow-y-auto p-2">
                {loading && rows.length === 0 ? (
                  <div className="py-6 text-center text-[11px] text-slate-400">กำลังโหลดอันดับ...</div>
                ) : error ? (
                  <div className="py-6 text-center text-[11px] text-red-400">โหลดข้อมูลไม่สำเร็จ: {error}</div>
                ) : rows.length === 0 ? (
                  <div className="py-6 text-center text-[11px] text-slate-400">ยังไม่มีข้อมูลอันดับ</div>
                ) : (
                  rows.map((row, idx) => {
                    const rank = idx + 1;
                    const isMe = authUser?.id === row.user_id;
                    return (
                      <div
                        key={row.user_id}
                        className={`flex items-center justify-between gap-2 rounded border px-2 py-1 text-[11px] ${
                          isMe
                            ? 'border-amber-400 bg-amber-500/20 text-amber-100'
                            : 'border-slate-700/60 bg-slate-900/50 text-slate-200'
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-1.5">
                          <span className="w-7 shrink-0 text-center font-mono text-[11px] font-bold text-amber-300">
                            {rankBadge(rank)}
                          </span>
                          <span className="truncate font-semibold">
                            {row.display_name || 'นักผจญภัย'}
                            {isMe && <span className="ml-1 text-[9px] text-amber-300">(คุณ)</span>}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono text-[11px] font-bold text-sky-300">
                          {formatMetric(tab, row)}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>

              {myEntry && (
                <div className="flex items-center justify-between gap-2 rounded border border-amber-400/70 bg-amber-950/50 px-2.5 py-1.5 text-[11px]">
                  <div className="flex min-w-0 flex-1 items-center gap-1.5">
                    <span className="shrink-0 font-bold text-amber-300">อันดับของคุณ:</span>
                    <span className="shrink-0 font-mono font-bold text-white">#{myEntry.rank}</span>
                    <span className="truncate text-slate-200">{myEntry.row.display_name || 'นักผจญภัย'}</span>
                  </div>
                  <span className="shrink-0 font-mono font-bold text-amber-300">
                    {formatMetric(tab, myEntry.row)}
                  </span>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
