import { useEffect, useState } from 'react';
import { doc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { CalendarClock, Database, FileCheck2, Image as ImageIcon, RefreshCw, Save, Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { db } from '../../lib/firebase';
import { seedStarterShowcase } from '../../lib/seedData';
import {
  syncDcpl2026CompletedScorecards,
  syncDcpl2026Logos,
  syncDcpl2026PostponedMatches,
} from '../../lib/importDcpl2026';
import { AVAILABLE_BANNER_LOGOS, TournamentBadge } from '../../components/TeamBadge';
import type { MatchFormat, TournamentDoc, TournamentStructure } from '../../types';

export function AdminTournamentTab() {
  const { tournaments, matches, showToast } = useApp();
  const [selectedId, setSelectedId] = useState(tournaments[0]?.id || '');
  const active = tournaments.find((t) => t.id === selectedId) || tournaments[0] || null;

  const [name, setName] = useState('');
  const [status, setStatus] = useState<TournamentDoc['status']>('live');
  const [format, setFormat] = useState<MatchFormat>('Custom');
  const [structure, setStructure] = useState<TournamentStructure>('League');
  const [oversPerSide, setOversPerSide] = useState(15);
  const [powerplayOvers, setPowerplayOvers] = useState(4);
  const [maxOversPerBowler, setMaxOversPerBowler] = useState(3);
  const [city, setCity] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [venuesText, setVenuesText] = useState('');
  const [umpiresText, setUmpiresText] = useState('');
  const [description, setDescription] = useState('');
  const [logoDataUrl, setLogoDataUrl] = useState('');

  const [saving, setSaving] = useState(false);
  const [syncingRules, setSyncingRules] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  useEffect(() => {
    if (!active) return;
    if (active.id !== selectedId) setSelectedId(active.id);
    setName(active.name);
    setStatus(active.status);
    setFormat(active.format);
    setStructure(active.structure);
    const ov = active.oversPerSide || 15;
    setOversPerSide(ov);
    setPowerplayOvers(active.powerplayOvers ?? Math.min(6, Math.floor(ov / 3)));
    setMaxOversPerBowler(active.maxOversPerBowler ?? Math.ceil(ov / 5));
    setCity(active.city || '');
    setStartDate(active.startDate || '');
    setEndDate(active.endDate || '');
    setVenuesText((active.venues || []).join(', '));
    setUmpiresText((active.umpires || []).join(', '));
    setDescription(active.description || '');
    setLogoDataUrl(active.logoDataUrl || '');
  }, [active?.id]); // eslint-disable-line react-hooks/exhaustive-deps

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
    if (!active) return;
    const cleanName = name.trim();
    if (cleanName.length < 2) {
      showToast('Tournament name must be at least 2 characters.', 'error');
      return;
    }
    const cleanOvers = Math.max(1, Math.min(450, Number(oversPerSide) || 15));
    const cleanPP = Math.max(0, Math.min(20, Number(powerplayOvers) || 0));
    const cleanBowlerMax = Math.max(0, Math.min(90, Number(maxOversPerBowler) || 0));
    setSaving(true);
    try {
      await updateDoc(doc(db, 'tournaments', active.id), {
        name: cleanName.slice(0, 80),
        status,
        format,
        structure,
        oversPerSide: cleanOvers,
        powerplayOvers: cleanPP,
        maxOversPerBowler: cleanBowlerMax,
        city: city.trim().slice(0, 64),
        startDate: startDate.trim().slice(0, 32),
        endDate: endDate.trim().slice(0, 32),
        venues: venuesText.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 16),
        umpires: umpiresText.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 20),
        description: description.trim().slice(0, 500),
        logoDataUrl: logoDataUrl.trim().slice(0, 180000),
      });
      showToast(`Updated ${cleanName} rules and details.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save tournament.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const upcomingCount = active
    ? matches.filter((m) => m.tournamentId === active.id && m.status === 'upcoming').length
    : 0;

  const handleSyncRulesToUpcoming = async () => {
    if (!active) return;
    const targets = matches.filter((m) => m.tournamentId === active.id && m.status === 'upcoming');
    if (targets.length === 0) {
      showToast('No upcoming matches found for this tournament.', 'info');
      return;
    }
    const cleanOvers = Math.max(1, Math.min(450, Number(oversPerSide) || 15));
    const cleanPP = Math.max(0, Math.min(20, Number(powerplayOvers) || 0));
    const cleanBowlerMax = Math.max(0, Math.min(90, Number(maxOversPerBowler) || 0));
    setSyncingRules(true);
    try {
      const batch = writeBatch(db);
      for (const m of targets) {
        batch.update(doc(db, 'matches', m.id), {
          oversLimit: cleanOvers,
          powerplayOvers: cleanPP,
          maxOversPerBowler: cleanBowlerMax,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      showToast(
        `Synced ${cleanOvers} ov / ${cleanPP} PP / ${cleanBowlerMax > 0 ? `${cleanBowlerMax} ov/bowler` : 'no bowler cap'} to ${targets.length} upcoming match${targets.length === 1 ? '' : 'es'}.`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to sync tournament rules.', 'error');
    } finally {
      setSyncingRules(false);
    }
  };

  const runAction = async (key: string, fn: () => Promise<{ message: string; updated?: boolean; seeded?: boolean }>) => {
    setBusyAction(key);
    try {
      const res = await fn();
      showToast(res.message, res.updated || res.seeded ? 'success' : 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed.', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Quick Sync & Maintenance Controls */}
      <div className="glass-panel rounded-[22px] p-5">
        <h3 className="font-display text-base font-bold">Quick Sync &amp; Data Tools</h3>
        <p className="mt-1 text-xs text-slate-500">
          One-click updates to push official DCPL-2026 logos, completed official scorecards, schedule postponements, or starter showcase data to Firestore.
        </p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => runAction('logos', syncDcpl2026Logos)}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            {busyAction === 'logos' ? 'Syncing...' : 'Sync 7 DCPL Logos'}
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => runAction('scorecards', syncDcpl2026CompletedScorecards)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
          >
            <FileCheck2 className="h-3.5 w-3.5" />
            {busyAction === 'scorecards' ? 'Syncing...' : 'Sync 10 Scorecards & Players'}
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => runAction('postpone', syncDcpl2026PostponedMatches)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold hover:bg-slate-900/5 dark:border-white/15 dark:hover:bg-white/10"
          >
            <CalendarClock className="h-3.5 w-3.5" />
            {busyAction === 'postpone' ? 'Updating...' : 'Apply 25 Dec Postponement'}
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => runAction('seed', seedStarterShowcase)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold hover:bg-slate-900/5 dark:border-white/15 dark:hover:bg-white/10"
          >
            <Database className="h-3.5 w-3.5" />
            {busyAction === 'seed' ? 'Loading...' : 'Load Starter Showcase'}
          </button>
        </div>
      </div>

      {/* Tournament Details Form */}
      {!active ? (
        <div className="glass-panel rounded-[22px] p-10 text-center text-sm text-slate-500">
          No tournaments found yet.
        </div>
      ) : (
        <form onSubmit={handleSave} className="glass-panel rounded-[22px] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-900/8 pb-3 dark:border-white/10">
            <div className="flex items-center gap-3">
              <TournamentBadge tournament={{ ...active, name, logoDataUrl }} size="md" />
              <select
                value={active.id}
                onChange={(e) => setSelectedId(e.target.value)}
                className="glass-input rounded-xl px-3 py-1.5 text-sm font-semibold outline-none"
              >
                {tournaments.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={syncingRules || upcomingCount === 0}
                onClick={handleSyncRulesToUpcoming}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-600/40 bg-blue-500/10 px-3.5 py-2 text-xs font-semibold text-blue-700 disabled:opacity-50 dark:border-[#39FF88]/40 dark:bg-[#39FF88]/10 dark:text-[#39FF88]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncingRules ? 'animate-spin' : ''}`} />
                {syncingRules ? 'Syncing...' : `Sync Rules to Upcoming (${upcomingCount})`}
              </button>
              <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white">
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Saving...' : 'Save Tournament'}
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-xs text-slate-500">
              Tournament Name
              <input required value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500">
              Status
              <select value={status} onChange={(e) => setStatus(e.target.value as TournamentDoc['status'])} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white">
                <option value="upcoming">Upcoming</option>
                <option value="live">Live</option>
                <option value="completed">Completed</option>
              </select>
            </label>
            <label className="text-xs text-slate-500">
              City
              <input value={city} onChange={(e) => setCity(e.target.value)} maxLength={64} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500">
              Format
              <select value={format} onChange={(e) => setFormat(e.target.value as MatchFormat)} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white">
                {(['Custom', 'T20', 'T10', 'ODI', 'Box Cricket', 'Test'] as MatchFormat[]).map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </label>
            <label className="text-xs text-slate-500">
              Structure
              <select value={structure} onChange={(e) => setStructure(e.target.value as TournamentStructure)} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white">
                {(['League', 'Round-Robin', 'Knockout', 'Custom'] as TournamentStructure[]).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="text-xs text-slate-500">
              Overs per Inning
              <input type="number" min={1} max={450} value={oversPerSide} onChange={(e) => setOversPerSide(Number(e.target.value))} className="glass-input mt-1 w-full rounded-xl px-3 py-2 font-mono text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500">
              Powerplay Overs
              <input type="number" min={0} max={20} value={powerplayOvers} onChange={(e) => setPowerplayOvers(Number(e.target.value))} className="glass-input mt-1 w-full rounded-xl px-3 py-2 font-mono text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500">
              Max Overs per Bowler (0 = none)
              <input type="number" min={0} max={90} value={maxOversPerBowler} onChange={(e) => setMaxOversPerBowler(Number(e.target.value))} className="glass-input mt-1 w-full rounded-xl px-3 py-2 font-mono text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500">
              Start Date
              <input value={startDate} onChange={(e) => setStartDate(e.target.value)} maxLength={32} className="glass-input mt-1 w-full rounded-xl px-3 py-2 font-mono text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500">
              End Date
              <input value={endDate} onChange={(e) => setEndDate(e.target.value)} maxLength={32} className="glass-input mt-1 w-full rounded-xl px-3 py-2 font-mono text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500">
              Venues (comma separated)
              <input value={venuesText} onChange={(e) => setVenuesText(e.target.value)} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500 sm:col-span-2 lg:col-span-3">
              Umpires / Officials (comma separated)
              <input value={umpiresText} onChange={(e) => setUmpiresText(e.target.value)} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white" />
            </label>
            <label className="text-xs text-slate-500 sm:col-span-2 lg:col-span-3">
              Description
              <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} className="glass-input mt-1 w-full rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white" />
            </label>
          </div>

          <div className="space-y-2 border-t border-slate-900/8 pt-3 dark:border-white/10">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">Tournament Logo</p>
            <div className="flex flex-wrap items-center gap-2">
              {AVAILABLE_BANNER_LOGOS.filter((l) => l.url.includes('dcpl')).map((item) => (
                <button
                  key={item.url}
                  type="button"
                  onClick={() => setLogoDataUrl(item.url)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs ${
                    logoDataUrl === item.url
                      ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-[#39FF88] dark:bg-[#39FF88]/10 dark:text-[#39FF88]'
                      : 'border-slate-200 dark:border-white/15'
                  }`}
                >
                  <img src={item.url} alt={item.label} className="h-6 w-6 rounded-md object-contain" />
                  <span>{item.label}</span>
                </button>
              ))}
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-900/5 dark:border-white/15 dark:hover:bg-white/10">
                <Upload className="h-3.5 w-3.5" />
                Upload Custom Logo
                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload(e.target.files?.[0])} />
              </label>
            </div>
            <input
              value={logoDataUrl}
              onChange={(e) => setLogoDataUrl(e.target.value)}
              placeholder="/assets/logos/dcpl-2026.png or image URL"
              className="glass-input w-full rounded-xl px-3 py-2 font-mono text-xs text-slate-900 dark:text-white"
            />
          </div>
        </form>
      )}
    </div>
  );
}
