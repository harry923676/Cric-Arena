import { useState } from 'react';
import { deleteDoc, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { Edit3, Trash2, Upload, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { db } from '../../lib/firebase';
import { AVAILABLE_BANNER_LOGOS, TeamBadge } from '../../components/TeamBadge';
import type { TeamDoc } from '../../types';

export function AdminTeamsTab() {
  const { teams, players, matches, showToast } = useApp();
  const [editing, setEditing] = useState<TeamDoc | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [shortCode, setShortCode] = useState('');
  const [city, setCity] = useState('');
  const [captainName, setCaptainName] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#1E3A8A');
  const [secondaryColor, setSecondaryColor] = useState('#38BDF8');
  const [logoDataUrl, setLogoDataUrl] = useState('');
  const [propagateLabels, setPropagateLabels] = useState(true);

  const startEdit = (t: TeamDoc) => {
    setEditing(t);
    setName(t.name);
    setShortCode(t.shortCode);
    setCity(t.city || '');
    setCaptainName(t.captainName || '');
    setPrimaryColor(t.primaryColor || '#1E3A8A');
    setSecondaryColor(t.secondaryColor || '#38BDF8');
    setLogoDataUrl(t.logoDataUrl || '');
    setPropagateLabels(true);
  };

  const handleUpload = (file: File | undefined) => {
    if (!file) return;
    if (file.size > 120000) {
      showToast('Please choose an image under 120 KB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setLogoDataUrl(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const cleanName = name.trim();
    const cleanCode = shortCode.trim().toUpperCase().slice(0, 6);
    if (cleanName.length < 2 || cleanCode.length < 2) {
      showToast('Team name and short code must be at least 2 characters.', 'error');
      return;
    }

    setSaving(true);
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'teams', editing.id), {
        name: cleanName.slice(0, 64),
        shortCode: cleanCode,
        city: city.trim().slice(0, 64),
        captainName: captainName.trim().slice(0, 64),
        primaryColor: primaryColor.slice(0, 20),
        secondaryColor: secondaryColor.slice(0, 20),
        logoDataUrl: logoDataUrl.trim().slice(0, 180000),
      });

      if (propagateLabels && (cleanName !== editing.name || cleanCode !== editing.shortCode)) {
        for (const p of players) {
          if (p.teamId === editing.id) {
            batch.update(doc(db, 'players', p.id), { teamName: cleanName.slice(0, 64) });
          }
        }
        for (const m of matches) {
          const isA = m.teamAId === editing.id;
          const isB = m.teamBId === editing.id;
          if (!isA && !isB) continue;
          const nextAName = isA ? cleanName : m.teamAName || m.teamAShort || 'Team A';
          const nextBName = isB ? cleanName : m.teamBName || m.teamBShort || 'Team B';
          batch.update(doc(db, 'matches', m.id), {
            ...(isA ? { teamAName: cleanName.slice(0, 64), teamAShort: cleanCode } : {}),
            ...(isB ? { teamBName: cleanName.slice(0, 64), teamBShort: cleanCode } : {}),
            title: `${nextAName} vs ${nextBName}`.slice(0, 100),
            updatedAt: serverTimestamp(),
          });
        }
      }

      await batch.commit();
      showToast(`Saved ${cleanName}.`, 'success');
      setEditing(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save team.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'teams', id));
      setConfirmDeleteId(null);
      if (editing?.id === id) setEditing(null);
      showToast('Team deleted.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete team.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      {editing && (
        <form onSubmit={handleSave} className="glass-panel rounded-[22px] p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-900/8 pb-3 dark:border-white/10">
            <div className="flex items-center gap-3">
              <TeamBadge
                team={{ ...editing, name, shortCode, primaryColor, logoDataUrl }}
                size="md"
              />
              <div>
                <h3 className="font-display text-base font-bold">Edit Team · {editing.name}</h3>
                <p className="text-xs text-slate-500">Update name, captain, colors, or logo</p>
              </div>
            </div>
            <button type="button" onClick={() => setEditing(null)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/10" aria-label="Close editor">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-xs text-slate-500">
              Team Name
              <input required value={name} onChange={(e) => setName(e.target.value)} maxLength={64} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500">
              Short Code (2–6 chars)
              <input required value={shortCode} onChange={(e) => setShortCode(e.target.value.toUpperCase())} maxLength={6} className="glass-input mt-1 w-full rounded-xl px-3 py-2 font-mono text-sm uppercase text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500">
              Captain Name
              <input value={captainName} onChange={(e) => setCaptainName(e.target.value)} maxLength={64} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500">
              City
              <input value={city} onChange={(e) => setCity(e.target.value)} maxLength={64} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500">
              Primary Color
              <input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="mt-1 h-10 w-full cursor-pointer rounded-xl border border-slate-200 bg-transparent p-1 dark:border-white/15" />
            </label>
            <label className="text-xs text-slate-500">
              Secondary Color
              <input type="color" value={secondaryColor} onChange={(e) => setSecondaryColor(e.target.value)} className="mt-1 h-10 w-full cursor-pointer rounded-xl border border-slate-200 bg-transparent p-1 dark:border-white/15" />
            </label>
          </div>

          <div className="space-y-2 border-t border-slate-900/8 pt-3 dark:border-white/10">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">Team Logo</p>
            <div className="flex flex-wrap items-center gap-2">
              {AVAILABLE_BANNER_LOGOS.map((item) => (
                <button
                  key={item.url}
                  type="button"
                  onClick={() => setLogoDataUrl(item.url)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-2 py-1 text-xs transition ${
                    logoDataUrl === item.url
                      ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-[#39FF88] dark:bg-[#39FF88]/10 dark:text-[#39FF88]'
                      : 'border-slate-200 dark:border-white/15'
                  }`}
                >
                  <img src={item.url} alt={item.label} className="h-6 w-6 rounded-md object-contain" />
                  <span className="whitespace-nowrap">{item.label.replace(' Crest', '').replace(' Emblem', '')}</span>
                </button>
              ))}
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-900/5 dark:border-white/15 dark:hover:bg-white/10">
                <Upload className="h-3.5 w-3.5" />
                Upload PNG/JPG
                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload(e.target.files?.[0])} />
              </label>
            </div>
            <input
              value={logoDataUrl}
              onChange={(e) => setLogoDataUrl(e.target.value)}
              placeholder="/assets/logos/kusha.png or image URL"
              className="glass-input w-full rounded-xl px-3 py-2 font-mono text-xs text-slate-900 dark:text-white"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={propagateLabels} onChange={(e) => setPropagateLabels(e.target.checked)} className="h-4 w-4 rounded accent-blue-600" />
            Also update cached team names on players and match titles when renamed
          </label>

          <div className="flex justify-end gap-2 border-t border-slate-900/8 pt-3 dark:border-white/10">
            <button type="button" onClick={() => setEditing(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold dark:border-white/15">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white">
              {saving ? 'Saving...' : 'Save Team'}
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {teams.map((t) => {
          const squadCount = players.filter((p) => p.teamId === t.id).length;
          return (
            <div key={t.id} className="glass-card flex items-center justify-between gap-3 rounded-[20px] p-4">
              <div className="flex min-w-0 items-center gap-3">
                <TeamBadge team={t} size="lg" />
                <div className="min-w-0">
                  <p className="truncate font-display text-base font-bold text-slate-900 dark:text-white">{t.name}</p>
                  <p className="truncate text-xs text-slate-500">
                    {t.shortCode} · {squadCount} players
                  </p>
                  {t.captainName && (
                    <p className="truncate text-xs text-slate-500">Capt: {t.captainName}</p>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => startEdit(t)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-900/5 dark:border-white/15 dark:hover:bg-white/10"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </button>
                {confirmDeleteId === t.id ? (
                  <button
                    type="button"
                    onClick={() => handleDelete(t.id)}
                    className="rounded-lg bg-rose-600 px-2 py-1.5 text-xs font-semibold text-white"
                  >
                    Yes
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(t.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                    aria-label={`Delete ${t.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
