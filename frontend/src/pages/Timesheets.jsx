import { useState, useEffect } from 'react';
import { Clock, Plus, X, RefreshCw, CheckCircle, XCircle, ChevronLeft, ChevronRight, Send, AlertCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.jsx';

const API = 'http://localhost:8000/api/v1';
const hdrs = () => ({ Authorization: `Bearer ${localStorage.getItem('peoplestack_token')}`, 'Content-Type': 'application/json' });

const STATUS_CFG = {
  draft:     { label: 'Draft',     cls: 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400' },
  submitted: { label: 'Submitted', cls: 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300' },
  approved:  { label: 'Approved',  cls: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300' },
  rejected:  { label: 'Rejected',  cls: 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300' },
};

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function getWeekStart(d = new Date()) {
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff));
}

function weekDates(ws) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(ws);
    d.setDate(d.getDate() + i);
    return d.toISOString().slice(0, 10);
  });
}

function fmt(d) {
  return new Date(d + 'T00:00:00').toLocaleDateString('en', { month: 'short', day: 'numeric' });
}

const EMPTY_FORM = { entry_date: '', hours: '', project: '', task: '', description: '' };

export default function TimesheetsPage() {
  const { isAdmin } = useAuth();
  const [entries, setEntries]   = useState([]);
  const [stats, setStats]       = useState({});
  const [loading, setLoading]   = useState(true);
  const [weekOffset, setWeekOffset] = useState(0);
  const [showAdd, setShowAdd]   = useState(false);
  const [form, setForm]         = useState(EMPTY_FORM);
  const [saving, setSaving]     = useState(false);
  const [error, setError]       = useState('');

  const baseWeek = getWeekStart(new Date());
  const currentWeekStart = new Date(baseWeek);
  currentWeekStart.setDate(currentWeekStart.getDate() + weekOffset * 7);
  const wsStr = currentWeekStart.toISOString().slice(0, 10);
  const dates = weekDates(wsStr);

  useEffect(() => { load(); loadStats(); }, [weekOffset]);

  async function load() {
    setLoading(true);
    try {
      const r = await fetch(`${API}/timesheets?week=${wsStr}`, { headers: hdrs() });
      setEntries(await r.json());
    } catch (e) { console.error(e); } finally { setLoading(false); }
  }

  async function loadStats() {
    try {
      const r = await fetch(`${API}/timesheets/stats`, { headers: hdrs() });
      setStats(await r.json());
    } catch (e) { console.error(e); }
  }

  async function addEntry() {
    if (!form.entry_date || !form.hours) { setError('Date and hours are required'); return; }
    setSaving(true); setError('');
    try {
      await fetch(`${API}/timesheets`, { method: 'POST', headers: hdrs(), body: JSON.stringify({ ...form, hours: +form.hours }) });
      setShowAdd(false); setForm(EMPTY_FORM); load(); loadStats();
    } catch (e) { setError('Failed to save'); } finally { setSaving(false); }
  }

  async function submitWeek() {
    if (!confirm('Submit all draft entries for this week?')) return;
    await fetch(`${API}/timesheets/week/submit`, { method: 'PATCH', headers: hdrs(), body: JSON.stringify({ week_start: wsStr }) });
    load();
  }

  async function approveEntry(id, action) {
    await fetch(`${API}/timesheets/${id}/approve`, { method: 'PATCH', headers: hdrs(), body: JSON.stringify({ action }) });
    load();
  }

  async function del(id) {
    await fetch(`${API}/timesheets/${id}`, { method: 'DELETE', headers: hdrs() });
    load(); loadStats();
  }

  // Build day → entries map
  const dayMap = dates.reduce((acc, d) => {
    acc[d] = entries.filter(e => e.entry_date === d);
    return acc;
  }, {});

  const weekTotal = entries.reduce((s, e) => s + (e.hours || 0), 0);
  const hasDraft = entries.some(e => e.status === 'draft');

  return (
    <div className="space-y-5">
      {/* Hero */}
      <div className="bg-gradient-to-br from-indigo-600 to-blue-700 dark:from-indigo-700 dark:to-blue-800 rounded-2xl relative overflow-hidden shadow-xl px-8 pt-8 pb-6">
        <div className="absolute -right-10 -top-10 w-56 h-56 rounded-full bg-white/10" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/30 flex items-center justify-center">
              <Clock className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Timesheets</h1>
              <p className="text-white/70 text-sm mt-0.5">Log and track your working hours</p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-start">
            {hasDraft && (
              <button onClick={submitWeek}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 border border-white/20 text-white text-sm font-bold hover:bg-white/20 transition-colors">
                <Send className="w-4 h-4" /> Submit Week
              </button>
            )}
            <button onClick={() => setShowAdd(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-indigo-700 text-sm font-bold hover:bg-indigo-50 transition-colors shadow">
              <Plus className="w-4 h-4" /> Log Hours
            </button>
          </div>
        </div>
        <div className="relative z-10 grid grid-cols-3 gap-3 mt-6">
          {[
            { label: 'This Week',       value: `${weekTotal.toFixed(1)}h` },
            { label: 'Total Hours',     value: `${(stats.total_hours ?? 0).toFixed(0)}h` },
            { label: 'Pending Approval',value: stats.pending_approval ?? 0 },
          ].map(({ label, value }) => (
            <div key={label} className="bg-white/10 border border-white/20 rounded-2xl px-4 py-3">
              <p className="text-xs text-white/70 font-medium mb-1">{label}</p>
              <p className="text-2xl font-bold text-white">{value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Week navigator */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <button onClick={() => setWeekOffset(o => o - 1)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
              <ChevronLeft className="w-4 h-4 text-gray-500" />
            </button>
            <span className="text-sm font-bold text-gray-900 dark:text-white">
              Week of {fmt(dates[0])} — {fmt(dates[6])}
            </span>
            <button onClick={() => setWeekOffset(o => o + 1)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
              <ChevronRight className="w-4 h-4 text-gray-500" />
            </button>
            {weekOffset !== 0 && (
              <button onClick={() => setWeekOffset(0)} className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-semibold">Today</button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400">{weekTotal.toFixed(1)} / 40h</span>
            <button onClick={load} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
              <RefreshCw className={`w-3.5 h-3.5 text-gray-400 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Day columns */}
        <div className="grid grid-cols-7 gap-2">
          {dates.map((date, i) => {
            const dayEntries = dayMap[date] || [];
            const dayHours = dayEntries.reduce((s, e) => s + (e.hours || 0), 0);
            const isToday = date === new Date().toISOString().slice(0, 10);
            const isWeekend = i >= 5;
            return (
              <div key={date} className={`rounded-xl border p-2 min-h-24 ${isToday ? 'border-indigo-400 bg-indigo-50/50 dark:bg-indigo-900/10' : isWeekend ? 'border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/20' : 'border-gray-100 dark:border-gray-800'}`}>
                <div className="text-center mb-2">
                  <p className={`text-[10px] font-bold uppercase ${isToday ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-400'}`}>{DAYS[i]}</p>
                  <p className={`text-xs font-bold ${isToday ? 'text-indigo-700 dark:text-indigo-300' : 'text-gray-600 dark:text-gray-400'}`}>{fmt(date)}</p>
                  {dayHours > 0 && <p className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400">{dayHours.toFixed(1)}h</p>}
                </div>
                <div className="space-y-1">
                  {dayEntries.map(e => {
                    const sc = STATUS_CFG[e.status] || STATUS_CFG.draft;
                    return (
                      <div key={e.id} className="group relative bg-white dark:bg-gray-800 rounded-lg p-1.5 border border-gray-100 dark:border-gray-700 cursor-default">
                        <p className="text-[10px] font-bold text-gray-700 dark:text-gray-200 truncate">{e.hours}h</p>
                        {e.project && <p className="text-[9px] text-gray-400 truncate">{e.project}</p>}
                        <span className={`text-[8px] font-bold px-1 py-0.5 rounded ${sc.cls}`}>{sc.label}</span>
                        <div className="absolute top-0 right-0 hidden group-hover:flex items-center gap-0.5 bg-white dark:bg-gray-800 rounded-lg p-0.5 shadow">
                          {isAdmin && e.status === 'submitted' && (
                            <>
                              <button onClick={() => approveEntry(e.id, 'approve')} className="p-0.5 hover:text-emerald-500"><CheckCircle className="w-3 h-3 text-gray-400 hover:text-emerald-500" /></button>
                              <button onClick={() => approveEntry(e.id, 'reject')} className="p-0.5"><XCircle className="w-3 h-3 text-gray-400 hover:text-red-500" /></button>
                            </>
                          )}
                          <button onClick={() => del(e.id)} className="p-0.5"><X className="w-3 h-3 text-gray-400 hover:text-red-500" /></button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* All entries table (admin) */}
      {isAdmin && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-800">
            <p className="font-bold text-sm text-gray-900 dark:text-white">All Submissions This Week</p>
          </div>
          {entries.filter(e => e.status === 'submitted').length === 0 ? (
            <div className="text-center py-10 text-sm text-gray-400">No pending approvals</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-gray-800">
                    {['Employee', 'Date', 'Hours', 'Project', 'Status', ''].map(h => (
                      <th key={h} className="text-left px-5 py-3 text-[11px] font-bold text-gray-400 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {entries.filter(e => e.status === 'submitted').map(e => {
                    const sc = STATUS_CFG[e.status] || STATUS_CFG.draft;
                    return (
                      <tr key={e.id} className="border-b border-gray-50 dark:border-gray-800/50 last:border-0 hover:bg-gray-50/50 dark:hover:bg-gray-800/30">
                        <td className="px-5 py-3 text-xs font-medium text-gray-700 dark:text-gray-300">{e.employee_name || '—'}</td>
                        <td className="px-5 py-3 text-xs text-gray-500">{e.entry_date}</td>
                        <td className="px-5 py-3 font-bold text-gray-900 dark:text-white">{e.hours}h</td>
                        <td className="px-5 py-3 text-xs text-gray-500">{e.project || '—'}</td>
                        <td className="px-5 py-3">
                          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${sc.cls}`}>{sc.label}</span>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-1">
                            <button onClick={() => approveEntry(e.id, 'approve')} className="p-1.5 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-900/20 text-gray-300 hover:text-emerald-600 transition-colors" title="Approve"><CheckCircle className="w-4 h-4" /></button>
                            <button onClick={() => approveEntry(e.id, 'reject')} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-gray-300 hover:text-red-500 transition-colors" title="Reject"><XCircle className="w-4 h-4" /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Add Entry Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setShowAdd(false)}>
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <div className="relative w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="h-1.5 bg-gradient-to-r from-indigo-500 to-blue-600" />
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
              <h2 className="font-bold text-gray-900 dark:text-white">Log Hours</h2>
              <button onClick={() => setShowAdd(false)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><X className="w-4 h-4 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4">
              {error && <div className="flex gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-sm text-red-700 dark:text-red-300"><AlertCircle className="w-4 h-4 flex-shrink-0" />{error}</div>}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Date *</label>
                  <input type="date" value={form.entry_date} onChange={e => setForm(p => ({ ...p, entry_date: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-400" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Hours *</label>
                  <input type="number" step="0.5" min="0.5" max="24" value={form.hours} onChange={e => setForm(p => ({ ...p, hours: e.target.value }))}
                    placeholder="e.g. 8"
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-400" />
                </div>
              </div>
              {[
                { label: 'Project', key: 'project', placeholder: 'Project name' },
                { label: 'Task', key: 'task', placeholder: 'Task description' },
              ].map(f => (
                <div key={f.key}>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">{f.label}</label>
                  <input type="text" value={form[f.key]} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                    placeholder={f.placeholder}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-400" />
                </div>
              ))}
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Notes</label>
                <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} rows={2}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-400 resize-none" />
              </div>
            </div>
            <div className="px-6 pb-6 flex gap-3">
              <button onClick={() => setShowAdd(false)} className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
              <button onClick={addEntry} disabled={saving}
                className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-sm font-bold hover:opacity-90 disabled:opacity-60 transition-all">
                {saving ? 'Saving…' : 'Log Hours'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
