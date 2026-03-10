import { useState, useEffect } from 'react';
import { CalendarDays, Plus, Trash2, RefreshCw, Sun, Building, Star, ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.jsx';

const API = 'http://localhost:8000/api/v1';
const hdrs = () => ({ Authorization: `Bearer ${localStorage.getItem('peoplestack_token')}`, 'Content-Type': 'application/json' });

const TYPE_CONFIG = {
  public:   { label: 'Public',   color: 'from-blue-500 to-indigo-600',   light: 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300',   dot: 'bg-blue-500',   icon: Sun },
  company:  { label: 'Company',  color: 'from-violet-500 to-purple-600', light: 'bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-300', dot: 'bg-violet-500', icon: Building },
  optional: { label: 'Optional', color: 'from-amber-500 to-orange-500',  light: 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300',  dot: 'bg-amber-500',  icon: Star },
};

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}
function getFirstDay(year, month) {
  return new Date(year, month, 1).getDay();
}

export default function HolidayCalendarPage() {
  const { isAdmin } = useAuth();
  const today = new Date();
  const [year, setYear]         = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [showAdd, setShowAdd]   = useState(false);
  const [form, setForm]         = useState({ name: '', date: '', type: 'public', description: '' });
  const [saving, setSaving]     = useState(false);

  useEffect(() => { load(); }, [year]);

  async function load() {
    setLoading(true);
    try {
      const r = await fetch(`${API}/holidays?year=${year}`, { headers: hdrs() });
      setHolidays(await r.json());
    } catch (e) { console.error(e); } finally { setLoading(false); }
  }

  async function addHoliday() {
    setSaving(true);
    try {
      await fetch(`${API}/holidays`, { method: 'POST', headers: hdrs(), body: JSON.stringify(form) });
      setShowAdd(false); setForm({ name: '', date: '', type: 'public', description: '' }); load();
    } catch (e) { console.error(e); } finally { setSaving(false); }
  }

  async function deleteHoliday(id) {
    if (!confirm('Delete this holiday?')) return;
    await fetch(`${API}/holidays/${id}`, { method: 'DELETE', headers: hdrs() });
    load();
  }

  const holidaysByDate = holidays.reduce((acc, h) => {
    acc[h.date] = h; return acc;
  }, {});

  const monthHolidays = holidays.filter(h => {
    const d = new Date(h.date);
    return d.getFullYear() === year && d.getMonth() === viewMonth;
  });

  // Upcoming (next 3 from today)
  const todayStr = today.toISOString().slice(0, 10);
  const upcoming = [...holidays].filter(h => h.date >= todayStr).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);

  const daysInMonth = getDaysInMonth(year, viewMonth);
  const firstDay    = getFirstDay(year, viewMonth);
  const totalCells  = Math.ceil((firstDay + daysInMonth) / 7) * 7;

  return (
    <div className="space-y-5">
      {/* Hero */}
      <div className="bg-gradient-to-br from-blue-600 to-indigo-700 dark:from-blue-700 dark:to-indigo-800 rounded-2xl relative overflow-hidden shadow-xl px-8 pt-8 pb-6">
        <div className="absolute -right-10 -top-10 w-56 h-56 rounded-full bg-white/10" />
        <div className="absolute right-12 bottom-0 w-32 h-32 rounded-full bg-white/10" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/30 flex items-center justify-center">
              <CalendarDays className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Holiday Calendar</h1>
              <p className="text-white/70 text-sm mt-0.5">{holidays.length} holidays · {year}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isAdmin && (
              <button onClick={() => setShowAdd(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-indigo-700 text-sm font-bold hover:bg-indigo-50 transition-colors shadow">
                <Plus className="w-4 h-4" /> Add Holiday
              </button>
            )}
            <button onClick={load} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/10 border border-white/20 text-white text-sm font-semibold hover:bg-white/20 transition-colors">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* KPI cards */}
        <div className="relative z-10 grid grid-cols-3 gap-4 mt-6">
          {Object.entries(TYPE_CONFIG).map(([type, cfg]) => {
            const count = holidays.filter(h => h.type === type).length;
            const Icon = cfg.icon;
            return (
              <div key={type} className="bg-white/10 border border-white/20 rounded-2xl px-4 py-3">
                <div className="flex items-center gap-2 mb-1">
                  <Icon className="w-4 h-4 text-white/70" />
                  <p className="text-xs text-white/70 font-medium">{cfg.label}</p>
                </div>
                <p className="text-2xl font-bold text-white">{count}</p>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Calendar */}
        <div className="lg:col-span-2 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden">
          {/* Month nav */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800">
            <div className="flex items-center gap-3">
              <button onClick={() => { if (viewMonth === 0) { setViewMonth(11); setYear(y => y - 1); } else setViewMonth(m => m - 1); }}
                className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                <ChevronLeft className="w-4 h-4 text-gray-500" />
              </button>
              <h2 className="text-sm font-bold text-gray-900 dark:text-white w-36 text-center">{MONTHS[viewMonth]} {year}</h2>
              <button onClick={() => { if (viewMonth === 11) { setViewMonth(0); setYear(y => y + 1); } else setViewMonth(m => m + 1); }}
                className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                <ChevronRight className="w-4 h-4 text-gray-500" />
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setYear(y => y - 1)} className="px-3 py-1.5 text-xs font-semibold text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors">{year - 1}</button>
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-3 py-1.5 rounded-lg">{year}</span>
              <button onClick={() => setYear(y => y + 1)} className="px-3 py-1.5 text-xs font-semibold text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors">{year + 1}</button>
            </div>
          </div>

          <div className="p-4">
            {/* Day headers */}
            <div className="grid grid-cols-7 mb-2">
              {DAYS.map(d => (
                <div key={d} className="text-center text-[11px] font-bold text-gray-400 dark:text-gray-500 py-1">{d}</div>
              ))}
            </div>
            {/* Cells */}
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: totalCells }).map((_, i) => {
                const dayNum = i - firstDay + 1;
                if (dayNum < 1 || dayNum > daysInMonth) return <div key={i} />;
                const dateStr = `${year}-${String(viewMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                const holiday = holidaysByDate[dateStr];
                const isToday = dateStr === todayStr;
                const isWeekend = (i % 7 === 0 || i % 7 === 6);
                const cfg = holiday ? TYPE_CONFIG[holiday.type] : null;
                return (
                  <div key={i} title={holiday?.name || ''}
                    className={`relative aspect-square flex flex-col items-center justify-center rounded-xl text-xs font-semibold transition-all cursor-default
                      ${isToday ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/30' :
                        holiday ? `bg-gradient-to-br ${cfg.color} text-white shadow-sm` :
                        isWeekend ? 'text-gray-300 dark:text-gray-600' :
                        'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'}`}>
                    {dayNum}
                    {holiday && !isToday && <span className="absolute bottom-1 w-1 h-1 rounded-full bg-white/60" />}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Month holidays list */}
          {monthHolidays.length > 0 && (
            <div className="px-4 pb-4 space-y-2 border-t border-gray-100 dark:border-gray-800 pt-4">
              <p className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-2">This Month</p>
              {monthHolidays.map(h => {
                const cfg = TYPE_CONFIG[h.type] || TYPE_CONFIG.public;
                const Icon = cfg.icon;
                return (
                  <div key={h.id} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700">
                    <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${cfg.color} flex items-center justify-center`}>
                      <Icon className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">{h.name}</p>
                      <p className="text-xs text-gray-400">{new Date(h.date + 'T00:00:00').toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${cfg.light}`}>{cfg.label}</span>
                    {isAdmin && (
                      <button onClick={() => deleteHoliday(h.id)} className="p-1 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-gray-300 hover:text-red-500 transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Sidebar: upcoming + full list */}
        <div className="space-y-5">
          {/* Upcoming */}
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-5">
            <p className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-3">Upcoming Holidays</p>
            {upcoming.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-6">No upcoming holidays</p>
            ) : upcoming.map(h => {
              const cfg = TYPE_CONFIG[h.type] || TYPE_CONFIG.public;
              const d = new Date(h.date + 'T00:00:00');
              const diff = Math.ceil((d - today) / (1000 * 60 * 60 * 24));
              return (
                <div key={h.id} className="flex items-center gap-3 py-2.5 border-b border-gray-50 dark:border-gray-800 last:border-0">
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${cfg.dot}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{h.name}</p>
                    <p className="text-xs text-gray-400">{d.toLocaleDateString('en', { month: 'short', day: 'numeric' })}</p>
                  </div>
                  <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-2 py-0.5 rounded-full whitespace-nowrap">
                    {diff === 0 ? 'Today' : diff === 1 ? 'Tomorrow' : `${diff}d`}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Full year list */}
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-5">
            <p className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-3">All {year} Holidays</p>
            {loading ? (
              <div className="space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="h-10 bg-gray-100 dark:bg-gray-800 rounded-xl animate-pulse" />)}</div>
            ) : holidays.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-6">No holidays added yet</p>
            ) : holidays.map(h => {
              const cfg = TYPE_CONFIG[h.type] || TYPE_CONFIG.public;
              return (
                <div key={h.id} className="flex items-center gap-2.5 py-2 border-b border-gray-50 dark:border-gray-800 last:border-0">
                  <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${cfg.dot}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-gray-800 dark:text-gray-200 truncate">{h.name}</p>
                    <p className="text-[10px] text-gray-400">{new Date(h.date + 'T00:00:00').toLocaleDateString('en', { month: 'short', day: 'numeric' })}</p>
                  </div>
                  {isAdmin && (
                    <button onClick={() => deleteHoliday(h.id)} className="p-1 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-gray-300 hover:text-red-500 transition-colors flex-shrink-0">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Add Holiday Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setShowAdd(false)}>
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <div className="relative w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="h-1.5 bg-gradient-to-r from-blue-500 to-indigo-600" />
            <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800">
              <h2 className="font-bold text-gray-900 dark:text-white">Add Holiday</h2>
            </div>
            <div className="p-6 space-y-4">
              {[
                { label: 'Name', key: 'name', type: 'text', placeholder: 'e.g. New Year\'s Day' },
                { label: 'Date', key: 'date', type: 'date', placeholder: '' },
                { label: 'Description', key: 'description', type: 'text', placeholder: 'Optional' },
              ].map(f => (
                <div key={f.key}>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">{f.label}</label>
                  <input type={f.type} value={form[f.key]} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                    placeholder={f.placeholder}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-400" />
                </div>
              ))}
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Type</label>
                <select value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-400">
                  <option value="public">Public Holiday</option>
                  <option value="company">Company Holiday</option>
                  <option value="optional">Optional Holiday</option>
                </select>
              </div>
            </div>
            <div className="px-6 pb-6 flex gap-3">
              <button onClick={() => setShowAdd(false)} className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
              <button onClick={addHoliday} disabled={saving || !form.name || !form.date}
                className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-bold hover:opacity-90 transition-all disabled:opacity-60">
                {saving ? 'Adding…' : 'Add Holiday'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
