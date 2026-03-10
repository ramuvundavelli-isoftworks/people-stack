import { useState, useEffect, useCallback } from 'react';
import {
  UserPlus, UserMinus, CheckCircle2, Circle, Clock,
  Plus, X, RefreshCw, Users, Briefcase, Monitor, Package,
  BookOpen, DollarSign, Database, Settings, Search,
  CalendarDays, Check, AlertCircle, ChevronDown, ArrowLeft,
  ClipboardList, Sparkles, TrendingUp, ChevronRight,
  AlertTriangle, UserX,
} from 'lucide-react';

const API = 'http://localhost:8000/api/v1';
const hdrs = () => ({ Authorization: `Bearer ${localStorage.getItem('peoplestack_token')}`, 'Content-Type': 'application/json' });
const getUser = () => { try { return JSON.parse(localStorage.getItem('peoplestack_user') || '{}'); } catch { return {}; } };

// ── Category config ───────────────────────────────────────────────────────────
const CAT = {
  HR:        { icon: Users,       grad: 'from-blue-500 to-indigo-600',   light: 'bg-blue-50 dark:bg-blue-900/20',     text: 'text-blue-700 dark:text-blue-300' },
  IT:        { icon: Monitor,     grad: 'from-violet-500 to-purple-600', light: 'bg-violet-50 dark:bg-violet-900/20', text: 'text-violet-700 dark:text-violet-300' },
  Equipment: { icon: Package,     grad: 'from-orange-500 to-amber-500',  light: 'bg-orange-50 dark:bg-orange-900/20', text: 'text-orange-700 dark:text-orange-300' },
  Training:  { icon: BookOpen,    grad: 'from-emerald-500 to-teal-500',  light: 'bg-emerald-50 dark:bg-emerald-900/20', text: 'text-emerald-700 dark:text-emerald-300' },
  Finance:   { icon: DollarSign,  grad: 'from-teal-500 to-cyan-500',    light: 'bg-teal-50 dark:bg-teal-900/20',     text: 'text-teal-700 dark:text-teal-300' },
  Knowledge: { icon: Database,    grad: 'from-indigo-500 to-blue-500',   light: 'bg-indigo-50 dark:bg-indigo-900/20', text: 'text-indigo-700 dark:text-indigo-300' },
  Admin:     { icon: Settings,    grad: 'from-slate-400 to-gray-500',    light: 'bg-slate-50 dark:bg-slate-800',      text: 'text-slate-600 dark:text-slate-300' },
};
const cat = k => CAT[k] || CAT.Admin;

// ── Progress ring ─────────────────────────────────────────────────────────────
function Ring({ pct, size = 56, stroke = 5, color = '#6366f1', textCls = 'text-sm font-bold text-gray-800 dark:text-white' }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-white/20" />
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={`${circ * pct / 100} ${circ}`} strokeLinecap="round"
          style={{ transition: 'stroke-dasharray .6s ease' }} />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className={textCls}>{pct}%</span>
      </div>
    </div>
  );
}

// ── KPI gradient card ─────────────────────────────────────────────────────────
function KpiCard({ label, value, sub, icon: Icon, grad, onClick }) {
  return (
    <div onClick={onClick}
      className={`relative rounded-2xl p-5 text-white overflow-hidden shadow-lg bg-gradient-to-br ${grad} ${onClick ? 'cursor-pointer hover:scale-[1.02] transition-transform' : ''}`}>
      <div className="absolute -right-4 -top-4 w-24 h-24 rounded-full bg-white/10" />
      <div className="absolute -right-2 -bottom-6 w-16 h-16 rounded-full bg-white/10" />
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-medium text-white/80">{label}</p>
          <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
            <Icon className="w-5 h-5 text-white" />
          </div>
        </div>
        <p className="text-3xl font-bold tracking-tight">{value}</p>
        {sub && <p className="text-xs text-white/70 mt-1">{sub}</p>}
      </div>
    </div>
  );
}

// ── Process card ──────────────────────────────────────────────────────────────
function ProcessCard({ proc, onClick }) {
  const isOn = proc.process_type === 'onboarding';
  const grad  = isOn ? 'from-indigo-600 to-blue-500' : 'from-rose-500 to-pink-600';
  const ringColor = isOn ? '#a5b4fc' : '#fda4af';
  const done  = proc.status === 'completed';

  return (
    <div onClick={onClick}
      className="group bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200 cursor-pointer overflow-hidden flex flex-col">

      {/* Gradient header */}
      <div className={`bg-gradient-to-r ${grad} px-5 pt-5 pb-8 relative overflow-hidden`}>
        <div className="absolute -right-4 -top-4 w-20 h-20 rounded-full bg-white/10" />
        <div className="flex items-start justify-between">
          <div>
            <div className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold mb-2 ${done ? 'bg-green-400/30 text-green-100' : 'bg-white/20 text-white'}`}>
              {done ? <Check className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
              {done ? 'Completed' : isOn ? 'Onboarding' : 'Offboarding'}
            </div>
            <p className="text-white font-bold text-base leading-tight">{proc.employee_name}</p>
            <p className="text-white/70 text-xs mt-0.5">{proc.employee_title || proc.employee_dept || '—'}</p>
          </div>
          <Ring pct={proc.progress} size={52} stroke={5} color={ringColor} textCls="text-xs font-bold text-white" />
        </div>
      </div>

      {/* Avatar overlap */}
      <div className="px-5 -mt-5 mb-3 relative z-10">
        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${grad} flex items-center justify-center text-white font-bold text-sm shadow-lg border-2 border-white dark:border-gray-800`}>
          {proc.employee_initials || '?'}
        </div>
      </div>

      {/* Body */}
      <div className="px-5 pb-4 flex-1 flex flex-col gap-3">
        {/* Progress bar */}
        <div>
          <div className="flex justify-between text-xs mb-1.5">
            <span className="text-gray-500 dark:text-gray-400 font-medium">{proc.task_done} of {proc.task_total} tasks</span>
            <span className={`font-bold ${proc.progress === 100 ? 'text-emerald-500' : 'text-gray-700 dark:text-gray-300'}`}>{proc.progress}%</span>
          </div>
          <div className="h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
            <div className={`h-full rounded-full bg-gradient-to-r ${grad} transition-all duration-700`}
              style={{ width: `${proc.progress}%` }} />
          </div>
        </div>

        {/* Date */}
        {(proc.start_date || proc.last_working_day) && (
          <div className="flex items-center gap-1.5 text-xs text-gray-400 dark:text-gray-500">
            <CalendarDays className="w-3.5 h-3.5" />
            {isOn ? `Joined ${proc.start_date}` : `Last day: ${proc.last_working_day}`}
          </div>
        )}

        {/* Dept */}
        <div className="mt-auto pt-2 border-t border-gray-50 dark:border-gray-700/50 flex items-center justify-between">
          <span className="text-xs text-gray-400 dark:text-gray-500">{proc.employee_dept || 'No dept'}</span>
          <ChevronRight className="w-4 h-4 text-gray-300 dark:text-gray-600 group-hover:text-indigo-500 transition-colors" />
        </div>
      </div>
    </div>
  );
}

// ── Task row ──────────────────────────────────────────────────────────────────
function TaskRow({ task, onToggle }) {
  const c = cat(task.category);
  const CatIcon = c.icon;
  return (
    <div className={`flex items-start gap-3 px-4 py-3 rounded-xl transition-colors ${task.is_completed ? 'opacity-50' : 'hover:bg-gray-50 dark:hover:bg-gray-700/30'}`}>
      <button onClick={() => onToggle(task)}
        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center mt-0.5 transition-all ${
          task.is_completed ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-gray-300 dark:border-gray-600 hover:border-indigo-400'
        }`}>
        {task.is_completed && <Check className="w-2.5 h-2.5" />}
      </button>
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium ${task.is_completed ? 'line-through text-gray-400 dark:text-gray-500' : 'text-gray-900 dark:text-white'}`}>
          {task.title}
          {task.is_required && !task.is_completed && (
            <span className="ml-2 text-[9px] font-bold text-orange-500 bg-orange-50 dark:bg-orange-900/20 px-1.5 py-0.5 rounded-full border border-orange-200 dark:border-orange-800 align-middle">REQ</span>
          )}
        </p>
        <div className="flex items-center gap-2 mt-1 flex-wrap">
          <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${c.light} ${c.text}`}>
            <CatIcon className="w-2.5 h-2.5" />{task.category}
          </span>
          {task.assignee_name && <span className="text-[10px] text-gray-400">→ {task.assignee_name}</span>}
          {task.due_date && <span className="text-[10px] text-gray-400 flex items-center gap-0.5"><CalendarDays className="w-2.5 h-2.5" />{task.due_date}</span>}
          {task.is_completed && task.completed_at && (
            <span className="text-[10px] text-emerald-500">✓ {new Date(task.completed_at).toLocaleDateString()}</span>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Category group ────────────────────────────────────────────────────────────
function CatGroup({ category, tasks, onToggle }) {
  const [open, setOpen] = useState(true);
  const c = cat(category);
  const CatIcon = c.icon;
  const done = tasks.filter(t => t.is_completed).length;
  const pct  = tasks.length ? Math.round(done / tasks.length * 100) : 0;

  return (
    <div className="border border-gray-100 dark:border-gray-700 rounded-2xl overflow-hidden">
      <button onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-3 px-4 py-3 bg-gray-50 dark:bg-gray-800/60 hover:bg-gray-100 dark:hover:bg-gray-700/60 transition-colors">
        <div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${c.grad} flex items-center justify-center`}>
          <CatIcon className="w-3.5 h-3.5 text-white" />
        </div>
        <span className="font-semibold text-sm text-gray-800 dark:text-gray-200 flex-1 text-left">{category}</span>
        <span className="text-xs text-gray-400">{done}/{tasks.length}</span>
        {done === tasks.length && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
        <div className="w-20 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden ml-2">
          <div className={`h-full rounded-full bg-gradient-to-r ${c.grad} transition-all duration-500`}
            style={{ width: `${pct}%` }} />
        </div>
        <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ml-1 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="divide-y divide-gray-50 dark:divide-gray-700/50 px-1">
          {tasks.map(t => <TaskRow key={t.id} task={t} onToggle={onToggle} />)}
        </div>
      )}
    </div>
  );
}

// ── Detail view ───────────────────────────────────────────────────────────────
function DetailView({ proc: initProc, onBack, isAdmin, onRefresh }) {
  const [proc, setProc] = useState(initProc);
  const isOn  = proc.process_type === 'onboarding';
  const grad  = isOn ? 'from-indigo-600 to-blue-500' : 'from-rose-500 to-pink-600';
  const done  = proc.tasks.filter(t => t.is_completed).length;
  const reqDone = proc.tasks.filter(t => t.is_required && t.is_completed).length;
  const reqAll  = proc.tasks.filter(t => t.is_required).length;

  const grouped = proc.tasks.reduce((acc, t) => {
    (acc[t.category] = acc[t.category] || []).push(t); return acc;
  }, {});

  async function reload() {
    try {
      const r = await fetch(`${API}/onboarding/processes/${proc.id}`, { headers: hdrs() });
      setProc(await r.json());
    } catch {}
    onRefresh?.();
  }

  async function toggleTask(task) {
    await fetch(`${API}/onboarding/tasks/${task.id}?is_completed=${!task.is_completed}`, { method: 'PATCH', headers: hdrs() });
    reload();
  }

  async function markComplete() {
    await fetch(`${API}/onboarding/processes/${proc.id}?status=completed`, { method: 'PATCH', headers: hdrs() });
    reload();
  }

  return (
    <div className="flex flex-col min-h-0">
      {/* Back */}
      <button onClick={onBack} className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 mb-6 transition-colors w-fit">
        <ArrowLeft className="w-4 h-4" /> Back to list
      </button>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: hero + stats */}
        <div className="lg:col-span-1 space-y-4">
          {/* Hero */}
          <div className={`rounded-2xl bg-gradient-to-br ${grad} p-6 text-white relative overflow-hidden shadow-xl`}>
            <div className="absolute -right-6 -top-6 w-32 h-32 rounded-full bg-white/10" />
            <div className="absolute -right-2 -bottom-8 w-20 h-20 rounded-full bg-white/10" />
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${proc.status === 'completed' ? 'bg-green-400/30' : 'bg-white/20'}`}>
                  {proc.status === 'completed' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                  {proc.status === 'completed' ? 'Completed' : 'In Progress'}
                </div>
                {isAdmin && proc.status !== 'completed' && proc.progress === 100 && (
                  <button onClick={markComplete}
                    className="text-xs font-bold bg-white text-indigo-700 px-3 py-1 rounded-full hover:bg-white/90 transition-colors shadow">
                    Mark Done
                  </button>
                )}
              </div>

              {/* Avatar */}
              <div className="w-16 h-16 rounded-2xl bg-white/20 border-2 border-white/30 flex items-center justify-center text-2xl font-bold mb-3">
                {proc.employee_initials || '?'}
              </div>
              <p className="text-xl font-bold">{proc.employee_name}</p>
              <p className="text-white/70 text-sm mt-0.5">{proc.employee_title}</p>
              <p className="text-white/50 text-xs">{proc.employee_dept}</p>

              {/* Progress */}
              <div className="mt-5">
                <div className="flex justify-between text-xs text-white/70 mb-1.5">
                  <span>{done}/{proc.task_total} tasks</span>
                  <span className="font-bold text-white">{proc.progress}%</span>
                </div>
                <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                  <div className="h-full bg-white/80 rounded-full transition-all duration-700" style={{ width: `${proc.progress}%` }} />
                </div>
              </div>
            </div>
          </div>

          {/* Stat breakdown */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm p-4 space-y-3">
            <p className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">Progress Breakdown</p>
            {[
              { label: 'All Tasks',      done,     total: proc.task_total, color: isOn ? 'bg-indigo-500' : 'bg-rose-500' },
              { label: 'Required Tasks', done: reqDone, total: reqAll, color: 'bg-orange-500' },
              { label: 'Optional Tasks', done: done - reqDone, total: proc.task_total - reqAll, color: 'bg-slate-400' },
            ].map(row => (
              <div key={row.label}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-500 dark:text-gray-400">{row.label}</span>
                  <span className="font-semibold text-gray-700 dark:text-gray-300">{row.done}/{row.total}</span>
                </div>
                <div className="h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div className={`h-full ${row.color} rounded-full transition-all duration-500`}
                    style={{ width: `${row.total ? row.done / row.total * 100 : 0}%` }} />
                </div>
              </div>
            ))}
          </div>

          {/* Meta */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm p-4 space-y-2.5">
            <p className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">Details</p>
            {[
              { label: 'Type', value: isOn ? 'Onboarding' : 'Offboarding' },
              { label: isOn ? 'Start Date' : 'Last Working Day', value: isOn ? proc.start_date : proc.last_working_day },
              { label: 'Initiated By', value: proc.initiated_by_name },
              { label: 'Started', value: proc.created_at ? new Date(proc.created_at).toLocaleDateString() : '—' },
            ].filter(r => r.value).map(row => (
              <div key={row.label} className="flex justify-between items-center">
                <span className="text-xs text-gray-400 dark:text-gray-500">{row.label}</span>
                <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">{row.value}</span>
              </div>
            ))}
          </div>

          {/* Offboarding deactivation notice */}
          {!isOn && proc.status === 'completed' && (
            <div className="flex items-start gap-2 p-3 bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 rounded-xl">
              <UserX className="w-4 h-4 text-rose-500 mt-0.5" />
              <p className="text-xs text-rose-700 dark:text-rose-300">Employee account has been deactivated. They can no longer log in or appear in org charts.</p>
            </div>
          )}

          {/* Notes */}
          {proc.notes && (
            <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl">
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-300 mb-1">Notes</p>
              <p className="text-xs text-amber-600 dark:text-amber-400 leading-relaxed">{proc.notes}</p>
            </div>
          )}
        </div>

        {/* Right: checklist */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-bold text-gray-900 dark:text-white">Checklist</h3>
            <span className="text-sm text-gray-400 dark:text-gray-500">{done} / {proc.task_total} completed</span>
          </div>
          {Object.entries(grouped).map(([catKey, tasks]) => (
            <CatGroup key={catKey} category={catKey} tasks={tasks} onToggle={toggleTask} />
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Create modal ──────────────────────────────────────────────────────────────
function CreateModal({ type, employees, onClose, onCreated }) {
  const [empId, setEmpId]   = useState('');
  const [startDate, setSD]  = useState('');
  const [lastDay, setLD]    = useState('');
  const [notes, setNotes]   = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState('');
  const isOn = type === 'onboarding';
  const grad = isOn ? 'from-indigo-600 to-blue-500' : 'from-rose-500 to-pink-600';

  async function submit() {
    if (!empId) { setError('Select an employee'); return; }
    setSaving(true); setError('');
    try {
      const p = new URLSearchParams({ employee_id: empId, process_type: type });
      if (startDate) p.set('start_date', startDate);
      if (lastDay)   p.set('last_working_day', lastDay);
      if (notes)     p.set('notes', notes);
      const res = await fetch(`${API}/onboarding/processes?${p}`, { method: 'POST', headers: hdrs() });
      if (!res.ok) throw new Error((await res.json()).detail || 'Failed');
      onCreated(await res.json());
    } catch (e) { setError(e.message); } finally { setSaving(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <div className="relative w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className={`h-1.5 bg-gradient-to-r ${grad}`} />
        <div className="flex items-center justify-between px-6 py-5">
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${grad} flex items-center justify-center shadow-md`}>
              {isOn ? <UserPlus className="w-4 h-4 text-white" /> : <UserMinus className="w-4 h-4 text-white" />}
            </div>
            <div>
              <p className="font-bold text-sm text-gray-900 dark:text-white">Start {isOn ? 'Onboarding' : 'Offboarding'}</p>
              <p className="text-xs text-gray-400">Auto-creates {isOn ? 'onboarding' : 'offboarding'} checklist</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <X className="w-4 h-4 text-gray-400" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          {error && <div className="flex gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-sm text-red-700 dark:text-red-300"><AlertCircle className="w-4 h-4" />{error}</div>}
          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Employee *</label>
            <select value={empId} onChange={e => setEmpId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-400">
              <option value="">Select employee…</option>
              {employees.map(e => <option key={e.id} value={e.id}>{e.full_name} — {e.job_title || e.email}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">
              {isOn ? 'Start Date' : 'Last Working Day'}
            </label>
            <input type="date" value={isOn ? startDate : lastDay}
              onChange={e => isOn ? setSD(e.target.value) : setLD(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-400" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Notes</label>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3}
              placeholder="Any special instructions…"
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-400 resize-none" />
          </div>
        </div>
        <div className="px-6 pb-6 flex gap-3">
          <button onClick={onClose} className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
          <button onClick={submit} disabled={saving}
            className={`flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r ${grad} text-white text-sm font-bold shadow-md hover:opacity-90 transition-all disabled:opacity-60 flex items-center justify-center gap-2`}>
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : (isOn ? <UserPlus className="w-4 h-4" /> : <UserMinus className="w-4 h-4" />)}
            {saving ? 'Creating…' : `Start ${isOn ? 'Onboarding' : 'Offboarding'}`}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function OnboardingPage() {
  const user    = getUser();
  const isAdmin = ['hr_admin', 'super_admin', 'manager'].includes(user.role);

  const [tab, setTab]               = useState('onboarding');
  const [processes, setProcesses]   = useState([]);
  const [summary, setSummary]       = useState({});
  const [empList, setEmpList]       = useState([]);
  const [loading, setLoading]       = useState(true);
  const [selected, setSelected]     = useState(null);
  const [showCreate, setShowCreate] = useState(null);
  const [search, setSearch]         = useState('');
  const [statusFilter, setStatus]   = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams({ process_type: tab });
      if (statusFilter) p.set('status', statusFilter);
      const [pr, sr] = await Promise.all([
        fetch(`${API}/onboarding/processes?${p}`, { headers: hdrs() }),
        isAdmin ? fetch(`${API}/onboarding/summary`, { headers: hdrs() }) : Promise.resolve(null),
      ]);
      setProcesses(await pr.json().then(d => Array.isArray(d) ? d : []));
      if (sr) setSummary(await sr.json());
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [tab, statusFilter, isAdmin]);

  useEffect(() => { load(); }, [tab, statusFilter]);
  useEffect(() => {
    if (!isAdmin) return;
    fetch(`${API}/employees?limit=500`, { headers: hdrs() }).then(r => r.json()).then(d => setEmpList(Array.isArray(d) ? d : [])).catch(() => {});
  }, [isAdmin]);

  const filtered = processes.filter(p => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (p.employee_name || '').toLowerCase().includes(q) || (p.employee_dept || '').toLowerCase().includes(q);
  });

  const isOnTab = tab === 'onboarding';

  if (selected) {
    return (
      <div className="p-6 xl:p-8">
        <DetailView proc={selected} onBack={() => { setSelected(null); load(); }} isAdmin={isAdmin} onRefresh={load} />
      </div>
    );
  }

  return (
    <div className="space-y-5">

      {/* ── Hero banner ── */}
      <div className="bg-gradient-to-br from-indigo-600 to-blue-700 dark:from-indigo-700 dark:to-blue-800 rounded-2xl overflow-hidden shadow-xl px-8 pt-8 pb-6">
        <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center">
              <ClipboardList className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-white/70 text-xs font-semibold uppercase tracking-widest mb-1">HR Module</p>
              <h1 className="text-2xl font-bold text-white">Onboarding & Offboarding</h1>
              <p className="text-sm text-white/70 mt-0.5">Manage structured employee transitions</p>
            </div>
          </div>
          {isAdmin && (
            <div className="flex gap-2">
              <button onClick={() => setShowCreate('onboarding')}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-indigo-700 text-sm font-semibold hover:bg-indigo-50 transition-all shadow-sm">
                <UserPlus className="w-4 h-4" /> Onboard Employee
              </button>
              <button onClick={() => setShowCreate('offboarding')}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white text-sm font-semibold hover:bg-white/20 transition-all shadow-sm">
                <UserMinus className="w-4 h-4" /> Start Offboarding
              </button>
            </div>
          )}
        </div>

        {/* KPI cards */}
        {isAdmin && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Active Onboardings',  value: summary.active_onboarding ?? 0,     icon: UserPlus,     onClick: () => { setTab('onboarding'); setStatus('in_progress'); } },
              { label: 'Active Offboardings', value: summary.active_offboarding ?? 0,    icon: UserMinus,    onClick: () => { setTab('offboarding'); setStatus('in_progress'); } },
              { label: 'Onboardings Done',    value: summary.completed_onboarding ?? 0,  icon: CheckCircle2, onClick: () => { setTab('onboarding'); setStatus('completed'); } },
              { label: 'Offboardings Done',   value: summary.completed_offboarding ?? 0, icon: Sparkles,     onClick: () => { setTab('offboarding'); setStatus('completed'); } },
            ].map(({ label, value, icon: Icon, onClick }) => (
              <div key={label} onClick={onClick}
                className={`bg-white/10 border border-white/20 backdrop-blur-sm rounded-2xl p-5 ${onClick ? 'cursor-pointer hover:bg-white/20 transition-all' : ''}`}>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-medium text-white/70">{label}</p>
                  <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center">
                    <Icon className="w-5 h-5 text-white/80" />
                  </div>
                </div>
                <p className="text-3xl font-bold tracking-tight text-white">{value}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Toolbar ── */}
      <div className="bg-white dark:bg-gray-900 px-8 py-3 shadow-sm">
        <div className="flex items-center gap-3 flex-wrap">
          {/* Tabs */}
          <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl">
            {[
              { key: 'onboarding',  label: 'Onboarding',  Icon: UserPlus,  active: 'text-indigo-600 dark:text-indigo-400' },
              { key: 'offboarding', label: 'Offboarding', Icon: UserMinus, active: 'text-rose-600 dark:text-rose-400' },
            ].map(t => (
              <button key={t.key} onClick={() => { setTab(t.key); setSelected(null); }}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                  tab === t.key ? `bg-white dark:bg-gray-700 ${t.active} shadow-sm` : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                }`}>
                <t.Icon className="w-4 h-4" />
                {t.label}
              </button>
            ))}
          </div>

          {/* Status filter */}
          <select value={statusFilter} onChange={e => setStatus(e.target.value)}
            className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-400">
            <option value="">All Status</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          {/* Search */}
          <div className="relative flex-1 min-w-40 max-w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search employee…"
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-400" />
          </div>

          <button onClick={load} className="p-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ml-auto">
            <RefreshCw className={`w-4 h-4 text-gray-500 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* ── Grid ── */}
      <div className="space-y-5">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 overflow-hidden animate-pulse">
                <div className="h-28 bg-gray-200 dark:bg-gray-700" />
                <div className="p-5 space-y-3">
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-3/4" />
                  <div className="h-2 bg-gray-100 dark:bg-gray-700/60 rounded w-1/2" />
                  <div className="h-1.5 bg-gray-100 dark:bg-gray-700/60 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center min-h-[50vh] gap-5">
            <div className="w-24 h-24 rounded-3xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-center">
              {isOnTab ? <UserPlus className="w-12 h-12 text-indigo-300 dark:text-indigo-700" /> : <UserMinus className="w-12 h-12 text-rose-300 dark:text-rose-700" />}
            </div>
            <div className="text-center">
              <p className="font-bold text-gray-600 dark:text-gray-300 text-lg">No {isOnTab ? 'onboarding' : 'offboarding'} processes</p>
              <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
                {statusFilter ? `No "${statusFilter.replace('_', ' ')}" processes found.` : 'Get started by creating the first one.'}
              </p>
            </div>
            {isAdmin && (
              <button onClick={() => setShowCreate(tab)}
                className={`flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r ${isOnTab ? 'from-indigo-600 to-blue-600' : 'from-rose-500 to-pink-600'} text-white font-semibold shadow-md hover:opacity-90 transition-all`}>
                {isOnTab ? <UserPlus className="w-4 h-4" /> : <UserMinus className="w-4 h-4" />}
                Start {isOnTab ? 'Onboarding' : 'Offboarding'}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filtered.map(proc => (
              <ProcessCard key={proc.id} proc={proc} onClick={() => setSelected(proc)} />
            ))}
          </div>
        )}
      </div>

      {showCreate && (
        <CreateModal type={showCreate} employees={empList} onClose={() => setShowCreate(null)}
          onCreated={proc => { setShowCreate(null); setSelected(proc); load(); }} />
      )}
    </div>
  );
}
