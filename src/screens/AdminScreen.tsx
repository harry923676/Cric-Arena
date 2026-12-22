import { useState } from 'react';
import { deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { Database, Shield, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { db } from '../lib/firebase';
import { seedStarterShowcase } from '../lib/seedData';

export function AdminScreen() {
  const { isAdmin, matches, teams, players, tournaments, reports, posts, showToast } = useApp();
  const [seeding, setSeeding] = useState(false);

  if (!isAdmin) {
    return (
      <div className="glass-panel rounded-[22px] p-12 text-center">
        <Shield className="mx-auto h-10 w-10 text-slate-400" />
        <h1 className="mt-3 font-display text-xl font-bold">Admin access required</h1>
        <p className="mt-1 text-sm text-slate-500">
          This moderation and platform console is restricted to verified Cric-Arena administrators.
        </p>
      </div>
    );
  }

  const handleSeed = async () => {
    setSeeding(true);
    try {
      const res = await seedStarterShowcase();
      showToast(res.message, res.seeded ? 'success' : 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Seed failed.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const resolveReport = async (id: string, status: 'resolved' | 'dismissed') => {
    await updateDoc(doc(db, 'reports', id), { status, moderatorNote: `Reviewed by admin` });
    showToast(`Report marked ${status}.`, 'success');
  };

  const deletePost = async (id: string) => {
    await deleteDoc(doc(db, 'posts', id));
    showToast('Post removed.', 'info');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">Admin Console</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Moderation queue, community oversight, and sample tournament seeding.
          </p>
        </div>
        <button
          type="button"
          disabled={seeding}
          onClick={handleSeed}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white"
        >
          <Database className="h-4 w-4" />
          {seeding ? 'Loading...' : 'Load Starter Showcase'}
        </button>
      </div>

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

      {/* Moderation Queue */}
      <div className="glass-panel rounded-[22px] p-6">
        <h2 className="font-display text-base font-bold">Content Reports Queue</h2>
        <div className="mt-4 divide-y divide-slate-100 dark:divide-white/5">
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
        <div className="mt-4 divide-y divide-slate-100 dark:divide-white/5">
          {posts.slice(0, 10).map((p) => (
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
          ))}
        </div>
      </div>
    </div>
  );
}
