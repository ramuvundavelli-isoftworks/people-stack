import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../hooks/useAuth.jsx';
import { employeeApi } from '../api/client.js';
import {
  Users, GitBranch, Mail, Phone, Calendar, ChevronDown, ChevronRight,
  X, Building2, Award, Search, MapPin, Briefcase, TrendingUp,
  UserCheck, Clock, Shield, ArrowRight, RefreshCw,
} from 'lucide-react';

// ── Dept colors ───────────────────────────────────────────────────────────────
const DEPT_COLORS = {
  Engineering:  { grad: 'from-violet-500 to-purple-600',   heroGrad: 'from-violet-600 to-purple-700 dark:from-violet-700 dark:to-purple-800',   heroBorder: 'border-violet-700 dark:border-violet-800',   light: 'bg-violet-50 dark:bg-violet-900/20',   text: 'text-violet-700 dark:text-violet-300' },
  HR:           { grad: 'from-pink-500 to-rose-600',       heroGrad: 'from-pink-500 to-rose-600 dark:from-pink-700 dark:to-rose-800',           heroBorder: 'border-pink-600 dark:border-pink-800',       light: 'bg-pink-50 dark:bg-pink-900/20',       text: 'text-pink-700 dark:text-pink-300' },
  Finance:      { grad: 'from-emerald-500 to-green-600',   heroGrad: 'from-emerald-600 to-green-700 dark:from-emerald-700 dark:to-green-800',   heroBorder: 'border-emerald-700 dark:border-emerald-800', light: 'bg-emerald-50 dark:bg-emerald-900/20', text: 'text-emerald-700 dark:text-emerald-300' },
  Marketing:    { grad: 'from-orange-500 to-amber-500',    heroGrad: 'from-orange-500 to-amber-600 dark:from-orange-700 dark:to-amber-800',     heroBorder: 'border-orange-600 dark:border-orange-800',   light: 'bg-orange-50 dark:bg-orange-900/20',   text: 'text-orange-700 dark:text-orange-300' },
  Sales:        { grad: 'from-blue-500 to-cyan-600',       heroGrad: 'from-blue-600 to-cyan-700 dark:from-blue-700 dark:to-cyan-800',           heroBorder: 'border-blue-700 dark:border-blue-800',       light: 'bg-blue-50 dark:bg-blue-900/20',       text: 'text-blue-700 dark:text-blue-300' },
  Design:       { grad: 'from-fuchsia-500 to-purple-600',  heroGrad: 'from-fuchsia-500 to-purple-700 dark:from-fuchsia-700 dark:to-purple-800', heroBorder: 'border-fuchsia-600 dark:border-fuchsia-800', light: 'bg-fuchsia-50 dark:bg-fuchsia-900/20', text: 'text-fuchsia-700 dark:text-fuchsia-300' },
  Product:      { grad: 'from-indigo-500 to-blue-600',     heroGrad: 'from-indigo-600 to-blue-700 dark:from-indigo-700 dark:to-blue-800',       heroBorder: 'border-indigo-700 dark:border-indigo-800',   light: 'bg-indigo-50 dark:bg-indigo-900/20',   text: 'text-indigo-700 dark:text-indigo-300' },
  Operations:   { grad: 'from-teal-500 to-cyan-600',       heroGrad: 'from-teal-500 to-cyan-600 dark:from-teal-700 dark:to-cyan-800',           heroBorder: 'border-teal-600 dark:border-teal-800',       light: 'bg-teal-50 dark:bg-teal-900/20',       text: 'text-teal-700 dark:text-teal-300' },
  Analytics:    { grad: 'from-cyan-500 to-blue-500',       heroGrad: 'from-cyan-600 to-blue-600 dark:from-cyan-700 dark:to-blue-800',           heroBorder: 'border-cyan-700 dark:border-cyan-800',       light: 'bg-cyan-50 dark:bg-cyan-900/20',       text: 'text-cyan-700 dark:text-cyan-300' },
  default:      { grad: 'from-slate-500 to-gray-600',      heroGrad: 'from-slate-700 to-gray-800 dark:from-slate-800 dark:to-gray-900',         heroBorder: 'border-slate-700 dark:border-slate-800',     light: 'bg-slate-50 dark:bg-slate-800',        text: 'text-slate-600 dark:text-slate-300' },
};

function deptName(d) { if (!d) return null; if (typeof d === 'string') return d; return d.name || d.label || null; }
function getDC(d)     { return DEPT_COLORS[deptName(d)] || DEPT_COLORS.default; }
function initials(n = '') { return n.trim().split(' ').filter(Boolean).map(p => p[0]).join('').toUpperCase().slice(0, 2) || '?'; }

function tenure(dateStr) {
  if (!dateStr) return null;
  const diff = Date.now() - new Date(dateStr).getTime();
  const yrs = Math.floor(diff / (1000 * 60 * 60 * 24 * 365));
  const mos = Math.floor((diff % (1000 * 60 * 60 * 24 * 365)) / (1000 * 60 * 60 * 24 * 30));
  if (yrs > 0) return `${yrs}y ${mos}m`;
  return `${mos}m`;
}

// ── Avatar ────────────────────────────────────────────────────────────────────
function Avatar({ name, dept, size = 40, className = '' }) {
  const dc = getDC(dept);
  return (
    <div className={`bg-gradient-to-br ${dc.grad} rounded-xl flex items-center justify-center text-white font-bold shadow-md ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.35 }}>
      {initials(name)}
    </div>
  );
}

// ── KPI gradient card ─────────────────────────────────────────────────────────
function KpiCard({ label, value, icon: Icon, grad, sub }) {
  return (
    <div className={`relative rounded-2xl p-5 text-white overflow-hidden shadow-lg bg-gradient-to-br ${grad}`}>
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

// ── Member card ───────────────────────────────────────────────────────────────
function MemberCard({ emp, reports, onClick, isSelected }) {
  const dc = getDC(emp.department);
  const dept = deptName(emp.department);
  const isActive = emp.status === 'active';
  const ten = tenure(emp.date_of_joining);

  return (
    <div onClick={onClick}
      className={`group bg-white dark:bg-gray-800 rounded-2xl border overflow-hidden cursor-pointer transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 flex flex-col ${
        isSelected
          ? 'border-indigo-400 ring-2 ring-indigo-200 dark:ring-indigo-800 shadow-md'
          : 'border-gray-100 dark:border-gray-700 hover:border-gray-200 dark:hover:border-gray-600'
      }`}>
      {/* Gradient header */}
      <div className={`h-20 bg-gradient-to-r ${dc.grad} relative`}>
        <div className="absolute inset-0 bg-black/10" />
        {/* Status dot */}
        <div className={`absolute top-3 right-3 w-2.5 h-2.5 rounded-full ring-2 ring-white shadow-sm ${isActive ? 'bg-emerald-400' : 'bg-amber-400'}`} />
        {/* Report count badge */}
        {reports > 0 && (
          <div className="absolute bottom-3 right-3 bg-white/20 backdrop-blur-sm text-white text-[10px] font-bold px-2 py-0.5 rounded-full border border-white/30">
            {reports} {reports === 1 ? 'report' : 'reports'}
          </div>
        )}
      </div>

      {/* Body */}
      <div className="px-4 pb-4 flex-1 flex flex-col">
        {/* Avatar overlap */}
        <div className="relative z-10 -mt-6 mb-3">
          <Avatar name={emp.full_name} dept={emp.department} size={48}
            className={`ring-2 ring-white dark:ring-gray-800`} />
        </div>

        <p className="font-bold text-gray-900 dark:text-white text-sm leading-tight truncate">{emp.full_name}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 truncate">{emp.job_title || '—'}</p>

        {dept && (
          <span className={`mt-2 self-start inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${dc.light} ${dc.text}`}>
            {dept}
          </span>
        )}

        <div className="mt-3 space-y-1.5 flex-1">
          <div className="flex items-center gap-1.5 text-xs text-gray-400 dark:text-gray-500">
            <Mail className="w-3 h-3" />
            <span className="truncate">{emp.email}</span>
          </div>
          {emp.work_location && (
            <div className="flex items-center gap-1.5 text-xs text-gray-400 dark:text-gray-500">
              <MapPin className="w-3 h-3" />
              <span className="capitalize">{emp.work_location.replace('_', ' ')}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-3 pt-3 border-t border-gray-50 dark:border-gray-700/50 flex items-center justify-between">
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isActive ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400' : 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400'}`}>
            {isActive ? 'Active' : 'On Leave'}
          </span>
          {ten && (
            <span className="text-[10px] text-gray-400 dark:text-gray-500 flex items-center gap-0.5">
              <Clock className="w-3 h-3" />{ten}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Tree node ─────────────────────────────────────────────────────────────────
function TreeNode({ emp, allEmployees, depth, expanded, onToggle, onSelect, selectedId }) {
  const dc = getDC(emp.department);
  const reports = allEmployees.filter(e => e.manager_id === emp.id);
  const isExpanded = !!expanded[emp.id];
  const isSelected = selectedId === emp.id;
  const isActive = emp.status === 'active';

  return (
    <div className={depth > 0 ? 'ml-8 relative' : ''}>
      {depth > 0 && (
        <>
          <div className="absolute left-[-20px] top-5 w-5 border-t-2 border-dashed border-gray-200 dark:border-gray-700" />
          <div className="absolute left-[-20px] top-0 bottom-0 w-0 border-l-2 border-dashed border-gray-200 dark:border-gray-700" style={{ bottom: '50%' }} />
        </>
      )}

      <div
        onClick={() => onSelect(emp)}
        className={`group flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all duration-150 mb-2 ${
          isSelected
            ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-900/20 shadow-sm'
            : 'border-gray-100 dark:border-gray-700/60 hover:border-gray-200 dark:hover:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800/40'
        }`}>
        {/* Expand toggle */}
        <div className="w-5 h-5">
          {reports.length > 0 && (
            <button onClick={e => { e.stopPropagation(); onToggle(emp.id); }}
              className="w-5 h-5 flex items-center justify-center rounded-md text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-colors">
              {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>

        <Avatar name={emp.full_name} dept={emp.department} size={36} />

        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm text-gray-900 dark:text-white truncate">{emp.full_name}</p>
          <p className="text-xs text-gray-400 dark:text-gray-500 truncate">{emp.job_title || deptName(emp.department) || '—'}</p>
        </div>

        <div className="flex items-center gap-2">
          {reports.length > 0 && (
            <span className="text-[10px] font-semibold text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded-full">
              {reports.length} {reports.length === 1 ? 'report' : 'reports'}
            </span>
          )}
          <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-emerald-400' : 'bg-amber-400'}`} />
          <ChevronRight className="w-3.5 h-3.5 text-gray-300 dark:text-gray-600 group-hover:text-indigo-400 transition-colors" />
        </div>
      </div>

      {reports.length > 0 && isExpanded && (
        <div className="relative">
          {reports.map(r => (
            <TreeNode key={r.id} emp={r} allEmployees={allEmployees} depth={depth + 1}
              expanded={expanded} onToggle={onToggle} onSelect={onSelect} selectedId={selectedId} />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Detail slide panel ────────────────────────────────────────────────────────
function DetailPanel({ emp, allEmployees, onClose }) {
  const dc   = getDC(emp.department);
  const mgr  = emp.manager_id ? allEmployees.find(e => e.id === emp.manager_id) : null;
  const reps = allEmployees.filter(e => e.manager_id === emp.id);
  const dept = deptName(emp.department);
  const ten  = tenure(emp.date_of_joining);
  const isActive = emp.status === 'active';

  const info = [
    { icon: Mail,     label: 'Email',    value: emp.email },
    { icon: Phone,    label: 'Phone',    value: emp.phone },
    { icon: MapPin,   label: 'Location', value: emp.work_location?.replace('_', ' ') },
    { icon: Briefcase,label: 'Type',     value: emp.employment_type?.replace('_', ' ') },
    { icon: Calendar, label: 'Joined',   value: emp.date_of_joining ? new Date(emp.date_of_joining).toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' }) : null },
    { icon: Clock,    label: 'Tenure',   value: ten },
    { icon: Award,    label: 'ID',       value: emp.employee_code },
    { icon: Shield,   label: 'Role',     value: emp.role?.replace('_', ' ') },
  ].filter(r => r.value);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" onClick={onClose}>
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" />
      <div className="relative w-full max-w-sm bg-white dark:bg-gray-900 h-full shadow-2xl flex flex-col overflow-hidden"
        onClick={e => e.stopPropagation()}
        style={{ animation: 'slideInRight .2s ease-out' }}>
        <style>{`@keyframes slideInRight { from { transform: translateX(100%); } to { transform: translateX(0); } }`}</style>

        {/* Gradient strip */}
        <div className={`h-1.5 bg-gradient-to-r ${dc.grad}`} />

        {/* Header with gradient bg */}
        <div className={`bg-gradient-to-br ${dc.grad} px-6 pt-5 pb-10 relative`}>
          <div className="absolute -right-4 -top-4 w-24 h-24 rounded-full bg-white/10" />
          <button onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
          <div className={`w-2.5 h-2.5 rounded-full absolute top-4 left-4 ${isActive ? 'bg-emerald-400' : 'bg-amber-400'} ring-2 ring-white/50`} />
        </div>

        {/* Avatar overlap + name */}
        <div className="px-6 -mt-7">
          <Avatar name={emp.full_name} dept={emp.department} size={56}
            className="ring-4 ring-white dark:ring-gray-900 mb-3 shadow-xl" />
          <h2 className="text-lg font-bold text-gray-900 dark:text-white leading-tight">{emp.full_name}</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">{emp.job_title || '—'}</p>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            {dept && (
              <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${dc.light} ${dc.text}`}>{dept}</span>
            )}
            <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${isActive ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400' : 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400'}`}>
              {isActive ? 'Active' : 'On Leave'}
            </span>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">

          {/* Info grid */}
          <div className="space-y-2">
            {info.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                <div className="w-7 h-7 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                  <Icon className="w-3.5 h-3.5 text-gray-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-gray-400 dark:text-gray-500 uppercase font-semibold tracking-wide">{label}</p>
                  <p className="text-sm text-gray-800 dark:text-gray-200 font-medium capitalize truncate">{value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Reports to */}
          {mgr && (
            <div>
              <p className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-2">Reports To</p>
              <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700">
                <Avatar name={mgr.full_name} dept={mgr.department} size={36} />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-gray-900 dark:text-white truncate">{mgr.full_name}</p>
                  <p className="text-xs text-gray-400 dark:text-gray-500 truncate">{mgr.job_title}</p>
                </div>
              </div>
            </div>
          )}

          {/* Direct reports */}
          {reps.length > 0 && (
            <div>
              <p className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-2">
                {reps.length} Direct {reps.length === 1 ? 'Report' : 'Reports'}
              </p>
              <div className="space-y-1.5">
                {reps.map(r => (
                  <div key={r.id} className="flex items-center gap-2.5 p-2.5 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700">
                    <Avatar name={r.full_name} dept={r.department} size={28} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-gray-800 dark:text-gray-200 truncate">{r.full_name}</p>
                      <p className="text-[10px] text-gray-400 dark:text-gray-500 truncate">{r.job_title || '—'}</p>
                    </div>
                    <div className={`w-1.5 h-1.5 rounded-full ${r.status === 'active' ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export function TeamManagementPage() {
  const { user } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [selected, setSelected]   = useState(null);
  const [view, setView]           = useState('grid');
  const [expanded, setExpanded]   = useState({});
  const [search, setSearch]       = useState('');
  const [statusF, setStatusF]     = useState('');

  useEffect(() => {
    employeeApi.list({ limit: 500 })
      .then(d => setEmployees(Array.isArray(d) ? d : (d?.employees || d?.items || [])))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const me = useMemo(() =>
    employees.find(e => e.email === user?.email || e.id === user?.id) || null,
    [employees, user]
  );

  const manager = useMemo(() =>
    me?.manager_id ? employees.find(e => e.id === me.manager_id) : null,
    [employees, me]
  );

  const directReports = useMemo(() =>
    employees.filter(e => e.manager_id === me?.id),
    [employees, me]
  );

  function countSubteam(id) {
    return employees.filter(e => e.manager_id === id).reduce((acc, e) => acc + 1 + countSubteam(e.id), 0);
  }

  const totalTeam   = me ? countSubteam(me.id) : 0;
  const activeCount = directReports.filter(e => e.status === 'active').length;
  const leaveCount  = directReports.filter(e => e.status !== 'active').length;

  const filtered = directReports.filter(e => {
    const q = search.toLowerCase();
    const matchQ = !q || (e.full_name || '').toLowerCase().includes(q) || (e.job_title || '').toLowerCase().includes(q) || (deptName(e.department) || '').toLowerCase().includes(q);
    const matchS = !statusF || (statusF === 'active' ? e.status === 'active' : e.status !== 'active');
    return matchQ && matchS;
  });

  const toggle = id => setExpanded(p => ({ ...p, [id]: !p[id] }));
  const dc = getDC(me?.department);

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="flex flex-col items-center gap-3">
        <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin" />
        <p className="text-sm text-gray-400">Loading team…</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">

      {/* ── Hero ── */}
      <div className={`bg-gradient-to-br ${dc.heroGrad} border-b ${dc.heroBorder} px-8 pt-8 pb-6 rounded-2xl relative overflow-hidden shadow-xl`}>
        <div className="absolute -right-12 -top-12 w-64 h-64 rounded-full bg-white/10" />
        <div className="absolute -right-4 bottom-0 w-40 h-40 rounded-full bg-white/10" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center gap-6">
          {/* My card */}
          <div className="flex items-center gap-5 flex-1 min-w-0">
            <div className={`w-20 h-20 rounded-2xl bg-white/15 border border-white/30 flex items-center justify-center text-white font-bold text-2xl shadow-xl backdrop-blur-sm`}>
              {initials(me?.full_name || user?.name || '')}
            </div>
            <div className="min-w-0">
              <p className="text-white/70 text-xs font-semibold uppercase tracking-widest mb-1">My Team</p>
              <h1 className="text-2xl font-bold text-white truncate">{me?.full_name || user?.name || 'You'}</h1>
              <p className="text-white/70 text-sm truncate">{me?.job_title || '—'}</p>
              {me?.department && (
                <span className="inline-flex mt-2 items-center gap-1 text-xs font-semibold bg-white/15 text-white px-2.5 py-0.5 rounded-full backdrop-blur-sm">
                  {deptName(me.department)}
                </span>
              )}
            </div>
          </div>

          {/* KPI cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 lg:w-auto">
            {[
              { label: 'Direct Reports', value: directReports.length, icon: Users,      sub: 'report to you' },
              { label: 'Total Team',     value: totalTeam,            icon: GitBranch,  sub: 'inc. sub-teams' },
              { label: 'Active Now',     value: activeCount,          icon: UserCheck,  sub: 'team members' },
              { label: 'On Leave',       value: leaveCount,           icon: Clock,      sub: 'right now' },
            ].map(({ label, value, icon: Icon, sub }) => (
              <div key={label} className="bg-white/10 border border-white/20 backdrop-blur-sm rounded-2xl px-4 py-3">
                <div className="flex items-center gap-2 mb-2">
                  <Icon className="w-4 h-4 text-white/60" />
                  <p className="text-xs text-white/70 font-medium">{label}</p>
                </div>
                <p className="text-2xl font-bold text-white">{value}</p>
                <p className="text-[10px] text-white/50 mt-0.5">{sub}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Reports-to strip */}
        {manager && (
          <div className="relative z-10 mt-5 pt-4 border-t border-white/20 flex items-center gap-3">
            <p className="text-xs text-white/60 font-semibold uppercase tracking-widest">Reports to</p>
            <div className="flex items-center gap-2.5 bg-white/10 border border-white/20 backdrop-blur-sm rounded-xl px-3 py-2">
              <Avatar name={manager.full_name} dept={manager.department} size={28} />
              <div>
                <p className="text-sm font-semibold text-white">{manager.full_name}</p>
                <p className="text-[10px] text-white/60">{manager.job_title}</p>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-white/50 ml-1" />
            </div>
          </div>
        )}
      </div>

      {/* ── Toolbar ── */}
      <div className="bg-white dark:bg-gray-900 px-8 py-3 shadow-sm">
        <div className="flex items-center gap-3 flex-wrap">
          {/* View tabs */}
          <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl">
            {[
              { id: 'grid',      label: 'Cards',     Icon: Users      },
              { id: 'hierarchy', label: 'Team Tree',  Icon: GitBranch  },
            ].map(t => (
              <button key={t.id} onClick={() => setView(t.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                  view === t.id
                    ? 'bg-white dark:bg-gray-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                }`}>
                <t.Icon className="w-4 h-4" />
                {t.label}
              </button>
            ))}
          </div>

          {/* Status filter */}
          <select value={statusF} onChange={e => setStatusF(e.target.value)}
            className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-400">
            <option value="">All Members</option>
            <option value="active">Active Only</option>
            <option value="leave">On Leave</option>
          </select>

          {/* Search */}
          <div className="relative flex-1 min-w-40 max-w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name, role, dept…"
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-400" />
          </div>

          <p className="text-xs text-gray-400 dark:text-gray-500 ml-auto">
            {filtered.length} of {directReports.length} members
          </p>
        </div>
      </div>

      {/* ── Content ── */}
      <div className="space-y-5">
        {directReports.length === 0 ? (
          <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
            <div className="w-20 h-20 rounded-3xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-sm flex items-center justify-center">
              <Users className="w-10 h-10 text-gray-300 dark:text-gray-600" />
            </div>
            <p className="font-semibold text-gray-500 dark:text-gray-400">No direct reports assigned</p>
            <p className="text-sm text-gray-400 dark:text-gray-500">Your team members will appear here once assigned in the system.</p>
          </div>
        ) : view === 'grid' ? (
          filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3">
              <Search className="w-10 h-10 text-gray-300 dark:text-gray-600" />
              <p className="text-gray-500 dark:text-gray-400 font-medium">No members match your search</p>
              <button onClick={() => { setSearch(''); setStatusF(''); }}
                className="text-sm text-indigo-600 dark:text-indigo-400 hover:underline">Clear filters</button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-5">
              {filtered.map(emp => (
                <MemberCard key={emp.id} emp={emp}
                  reports={employees.filter(e => e.manager_id === emp.id).length}
                  isSelected={selected?.id === emp.id}
                  onClick={() => setSelected(p => p?.id === emp.id ? null : emp)} />
              ))}
            </div>
          )
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm p-6 max-w-3xl">
            <div className="flex items-center gap-2 mb-5 pb-4">
              <GitBranch className="w-4 h-4 text-indigo-500" />
              <p className="font-semibold text-sm text-gray-900 dark:text-white">Team Hierarchy</p>
              <span className="text-xs text-gray-400 dark:text-gray-500 ml-auto">{totalTeam} total members</span>
            </div>
            {directReports.length === 0 ? (
              <div className="text-center py-10 text-gray-400">
                <GitBranch className="w-12 h-12 mx-auto mb-3 opacity-20" />
                <p>No team hierarchy to display</p>
              </div>
            ) : (
              <div className="space-y-1">
                {directReports.map(emp => (
                  <TreeNode key={emp.id} emp={emp} allEmployees={employees} depth={0}
                    expanded={expanded} onToggle={toggle}
                    onSelect={e => setSelected(p => p?.id === e.id ? null : e)}
                    selectedId={selected?.id} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Slide-in detail panel */}
      {selected && <DetailPanel emp={selected} allEmployees={employees} onClose={() => setSelected(null)} />}
    </div>
  );
}
