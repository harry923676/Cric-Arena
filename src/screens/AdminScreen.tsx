import { useEffect, useState } from 'react';
import { collection, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { Download, Film, Plus, Shield, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BOOTSTRAPPED_ADMIN_EMAIL, db } from '../lib/firebase';
import { AdminMatchesTab } from './admin/AdminMatchesTab';
import { AdminPlayersTab } from './admin/AdminPlayersTab';
import { AdminTeamsTab } from './admin/AdminTeamsTab';
import { AdminScorecardsTab } from './admin/AdminScorecardsTab';
import { AdminTournamentTab } from './admin/AdminTournamentTab';

type AdminTabId = 'matches' | 'players' | 'teams' | 'scorecards' | 'tournament' | 'reports' | 'promo';

interface AdminEntry {
  uid: string;
  email?: string;
  note?: string;
}

const ADMIN_TABS: Array<{ id: AdminTabId; label: string }> = [
  { id: 'matches', label: 'Matches' },
  { id: 'players', label: 'Players' },
  { id: 'teams', label: 'Teams' },
  { id: 'scorecards', label: 'Scorecards' },
  { id: 'tournament', label: 'Tournament' },
  { id: 'reports', label: 'Reports & Admins' },
  { id: 'promo', label: '4K Promo Video' },
];

export function AdminScreen() {
  const { user, isAdmin, matches, teams, players, tournaments, reports, posts, showToast } = useApp();
  const [activeTab, setActiveTab] = useState<AdminTabId>('matches');
  const [admins, setAdmins] = useState<AdminEntry[]>([]);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminNote, setNewAdminNote] = useState('');
  const [savingAdmin, setSavingAdmin] = useState(false);

  useEffect(() => {
    if (!isAdmin) return;
    const unsub = onSnapshot(
      collection(db, 'admins'),
      (snap) => {
        setAdmins(
          snap.docs.map((d) => ({
            uid: d.id,
            email: typeof d.data().email === 'string' ? d.data().email : undefined,
            note: typeof d.data().note === 'string' ? d.data().note : undefined,
          }))
        );
      },
      () => {
        // ignore if empty or permission race
      }
    );
    return unsub;
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="glass-panel rounded-[22px] p-12 text-center">
        <Shield className="mx-auto h-10 w-10 text-slate-400" />
        <h1 className="mt-3 font-display text-xl font-bold">Admin access required</h1>
        <p className="mt-1 text-sm text-slate-500">
          This management console is restricted to verified Cric-Arena administrators.
        </p>
      </div>
    );
  }

  const resolveReport = async (id: string, status: 'resolved' | 'dismissed') => {
    await updateDoc(doc(db, 'reports', id), { status, moderatorNote: 'Reviewed by admin' });
    showToast(`Report marked ${status}.`, 'success');
  };

  const deletePost = async (id: string) => {
    await deleteDoc(doc(db, 'posts', id));
    showToast('Post removed.', 'info');
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    const uid = newAdminUid.trim();
    if (!/^[a-zA-Z0-9_-]{4,128}$/.test(uid)) {
      showToast('Enter a valid Firebase User ID (letters, numbers, - or _).', 'error');
      return;
    }
    setSavingAdmin(true);
    try {
      await setDoc(doc(db, 'admins', uid), {
        note: newAdminNote.trim().slice(0, 80),
        grantedBy: user?.uid || 'admin',
        createdAt: serverTimestamp(),
      });
      setNewAdminUid('');
      setNewAdminNote('');
      showToast('Admin access granted.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to add admin.', 'error');
    } finally {
      setSavingAdmin(false);
    }
  };

  const handleRemoveAdmin = async (uid: string) => {
    try {
      await deleteDoc(doc(db, 'admins', uid));
      showToast('Admin access revoked.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to revoke admin.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Admin Console</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage match schedules, player corrections, team logos, official scorecards, tournaments, and administrators.
          </p>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Signed in as {user?.email || 'Admin'}
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Matches', value: matches.length },
          { label: 'Tournaments', value: tournaments.length },
          { label: 'Teams / Players', value: `${teams.length} / ${players.length}` },
          { label: 'Open Reports', value: reports.filter((r) => r.status === 'open').length },
        ].map((c) => (
          <div key={c.label} className="glass-panel rounded-[22px] p-5">
            <p className="text-xs text-slate-500">{c.label}</p>
            <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{c.value}</p>
          </div>
        ))}
      </div>

      {/* Segmented Admin Sub-Navigation */}
      <div className="overflow-x-auto pb-1">
        <div className="glass-segmented inline-flex items-center gap-1 rounded-2xl p-1">
          {ADMIN_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`whitespace-nowrap shrink-0 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                activeTab === tab.id
                  ? 'glass-segmented-active text-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Active Workspace Section */}
      {activeTab === 'matches' && <AdminMatchesTab />}
      {activeTab === 'players' && <AdminPlayersTab />}
      {activeTab === 'teams' && <AdminTeamsTab />}
      {activeTab === 'scorecards' && <AdminScorecardsTab />}
      {activeTab === 'tournament' && <AdminTournamentTab />}

      {activeTab === 'reports' && (
        <div className="space-y-6">
          {/* Additional Administrators */}
          <div className="glass-panel rounded-[22px] p-6">
            <h2 className="font-display text-base font-bold">Administrators</h2>
            <p className="mt-1 text-xs text-slate-500">
              Primary owner: <span className="font-mono text-slate-700 dark:text-slate-200">{BOOTSTRAPPED_ADMIN_EMAIL}</span>
            </p>
            <form onSubmit={handleAddAdmin} className="mt-4 grid gap-3 sm:grid-cols-3">
              <input
                value={newAdminUid}
                onChange={(e) => setNewAdminUid(e.target.value)}
                placeholder="Firebase User ID (UID)"
                className="glass-input rounded-xl px-3 py-2 font-mono text-xs outline-none"
              />
              <input
                value={newAdminNote}
                onChange={(e) => setNewAdminNote(e.target.value)}
                placeholder="Name or note (optional)"
                maxLength={80}
                className="glass-input rounded-xl px-3 py-2 text-sm outline-none"
              />
              <button
                type="submit"
                disabled={savingAdmin}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                {savingAdmin ? 'Granting...' : 'Grant Admin'}
              </button>
            </form>
            <div className="mt-4 divide-y divide-slate-900/6 dark:divide-white/6">
              {admins.length === 0 ? (
                <p className="py-4 text-xs text-slate-500">No additional admins added yet.</p>
              ) : (
                admins.map((a) => (
                  <div key={a.uid} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate font-mono text-xs font-semibold text-slate-800 dark:text-slate-100">{a.uid}</p>
                      {(a.note || a.email) && (
                        <p className="truncate text-xs text-slate-500">{[a.note, a.email].filter(Boolean).join(' · ')}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveAdmin(a.uid)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                      aria-label={`Revoke admin ${a.uid}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Moderation Queue */}
          <div className="glass-panel rounded-[22px] p-6">
            <h2 className="font-display text-base font-bold">Content Reports Queue</h2>
            <div className="mt-4 divide-y divide-slate-900/6 dark:divide-white/6">
              {reports.length === 0 ? (
                <p className="py-6 text-sm text-slate-500">No moderation reports submitted.</p>
              ) : (
                reports.map((r) => (
                  <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p className="text-xs font-semibold capitalize text-rose-500">{r.status} · {r.targetType}</p>
                      <p className="text-sm">{r.reason}</p>
                    </div>
                    {r.status === 'open' && (
                      <div className="flex gap-2">
                        <button type="button" onClick={() => resolveReport(r.id, 'resolved')} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white">Resolve</button>
                        <button type="button" onClick={() => resolveReport(r.id, 'dismissed')} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold dark:border-white/15">Dismiss</button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent Community Posts */}
          <div className="glass-panel rounded-[22px] p-6">
            <h2 className="font-display text-base font-bold">Recent Community Posts</h2>
            <div className="mt-4 divide-y divide-slate-900/6 dark:divide-white/6">
              {posts.length === 0 ? (
                <p className="py-6 text-sm text-slate-500">No community posts yet.</p>
              ) : (
                posts.slice(0, 15).map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold">{p.authorName}</p>
                      <p className="truncate text-xs text-slate-500">{p.caption}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deletePost(p.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                      aria-label="Delete post"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
      {activeTab === 'promo' && <AdminPromoVideoPanel />}
    </div>
  );
}

function AdminPromoVideoPanel() {
  const { user, showToast } = useApp();
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorText, setErrorText] = useState('');

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    async function loadPromoVideo() {
      if (!user) return;
      setLoading(true);
      setErrorText('');
      try {
        const idToken = await user.getIdToken();
        const res = await fetch('/api/admin/promo-video', {
          headers: { Authorization: `Bearer ${idToken}` },
        });
        if (!res.ok) {
          throw new Error(res.status === 403 ? 'Administrator access required.' : `Failed to load (${res.status})`);
        }
        const blob = await res.blob();
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setVideoUrl(objectUrl);
      } catch (err) {
        if (!active) return;
        setErrorText(err instanceof Error ? err.message : 'Unable to load 4K promotional video.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadPromoVideo();

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [user]);

  const handleDownload = () => {
    if (!videoUrl) {
      showToast('Video is still loading.', 'info');
      return;
    }
    const link = document.createElement('a');
    link.href = videoUrl;
    link.download = 'cric-arena-promo-4k.mp4';
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <div className="glass-panel rounded-[22px] p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-[#39FF88]">
            <Film className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Cric-Arena 4K Promotional Video
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Admin Only · 3840 × 2160 UHD · 30 seconds · 30 fps · H.264 / AAC
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDownload}
          disabled={loading || !videoUrl}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white whitespace-nowrap transition hover:bg-blue-700 disabled:opacity-60 dark:bg-[#39FF88] dark:text-[#070E1A] dark:hover:bg-[#2ee578]"
        >
          <Download className="h-4 w-4 shrink-0" />
          <span>{loading ? 'Loading MP4...' : 'Download 4K MP4 (16 MB)'}</span>
        </button>
      </div>

      {loading ? (
        <div className="flex aspect-video w-full items-center justify-center rounded-2xl bg-[#070E1A] text-sm font-medium text-slate-300">
          Loading 4K promotional video...
        </div>
      ) : errorText ? (
        <div className="flex aspect-video w-full flex-col items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-center">
          <p className="text-sm font-semibold text-rose-500">{errorText}</p>
        </div>
      ) : videoUrl ? (
        <video
          controls
          playsInline
          preload="metadata"
          src={videoUrl}
          className="aspect-video w-full rounded-2xl bg-[#070E1A]"
        />
      ) : null}
    </div>
  );
}

