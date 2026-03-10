import { useState, useEffect, useCallback, useRef } from 'react';
import {
  LogIn, LogOut, UserPlus, UserCheck, UserX, FileText,
  DollarSign, CheckCircle, XCircle, Clock, AlertTriangle,
  RefreshCw, Search, Download, Shield, Activity,
  Calendar, X, ChevronLeft, ChevronRight, Wifi,
  MonitorCheck, Users, Banknote, Globe,
} from 'lucide-react';

const API = 'http://localhost:8000/api/v1';
function authHdrs() {
  return { Authorization: `Bearer ${localStorage.getItem('peoplestack_token')}` };
}

// ── Relative time ─────────────────────────────────────────────────────────────
function relTime(iso) {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60)  return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 172800) return 'yesterday';
  return new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric' });
}
function fullTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

// ── Action config ─────────────────────────────────────────────────────────────
const ACTIONS = {
  login:               { label: 'Login',              icon: LogIn,       grad: 'from-emerald-500 to-teal-500',   dot: 'bg-emerald-400', border: 'border-l-emerald-400', badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' },
  login_failed:        { label: 'Login Failed',        icon: AlertTriangle, grad: 'from-red-500 to-rose-500',    dot: 'bg-red-400',     border: 'border-l-red-400',     badge: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' },
  logout:              { label: 'Logout',              icon: LogOut,      grad: 'from-slate-400 to-slate-500',   dot: 'bg-slate-400',   border: 'border-l-slate-300',   badge: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300' },
  employee_created:    { label: 'Employee Created',    icon: UserPlus,    grad: 'from-blue-500 to-indigo-500',   dot: 'bg-blue-400',    border: 'border-l-blue-400',    badge: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' },
  employee_updated:    { label: 'Employee Updated',    icon: UserCheck,   grad: 'from-indigo-500 to-violet-500', dot: 'bg-indigo-400',  border: 'border-l-indigo-400',  badge: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300' },
  employee_terminated: { label: 'Terminated',          icon: UserX,       grad: 'from-rose-500 to-pink-500',     dot: 'bg-rose-400',    border: 'border-l-rose-400',    badge: 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300' },
  leave_applied:       { label: 'Leave Applied',       icon: Clock,       grad: 'from-amber-500 to-orange-500',  dot: 'bg-amber-400',   border: 'border-l-amber-400',   badge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' },
  leave_approved:      { label: 'Leave Approved',      icon: CheckCircle, grad: 'from-green-500 to-emerald-500', dot: 'bg-green-400',   border: 'border-l-green-400',   badge: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300' },
  leave_rejected:      { label: 'Leave Rejected',      icon: XCircle,     grad: 'from-red-500 to-rose-500',      dot: 'bg-red-400',     border: 'border-l-red-400',     badge: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' },
  leave_cancelled:     { label: 'Leave Cancelled',     icon: XCircle,     grad: 'from-orange-500 to-amber-500',  dot: 'bg-orange-400',  border: 'border-l-orange-400',  badge: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300' },
  payslip_generated:   { label: 'Payslip Generated',   icon: FileText,    grad: 'from-violet-500 to-purple-500', dot: 'bg-violet-400',  border: 'border-l-violet-400',  badge: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300' },
  payslip_paid:        { label: 'Payslip Paid',        icon: DollarSign,  grad: 'from-teal-500 to-cyan-500',     dot: 'bg-teal-400',    border: 'border-l-teal-400',    badge: 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300' },
};
const DEFAULT_ACTION = { label: 'Action', icon: Activity, grad: 'from-gray-400 to-gray-500', dot: 'bg-gray-400', border: 'border-l-gray-300', badge: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300' };
const A = k => ACTIONS[k] || DEFAULT_ACTION;

// ── Avatar ────────────────────────────────────────────────────────────────────
const AVATAR_COLORS = ['from-blue-500 to-indigo-600','from-violet-500 to-purple-600','from-teal-500 to-cyan-600','from-orange-500 to-amber-600','from-rose-500 to-pink-600','from-emerald-500 to-green-600'];
function actorColor(name) {
  if (!name) return AVATAR_COLORS[0];
  let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) & 0xffffffff;
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}
function initials(name) {
  if (!name) return '?';
  const parts = name.trim().split(' ');
  return parts.length >= 2 ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase() : name.slice(0, 2).toUpperCase();
}
function ActorAvatar({ name, size = 32 }) {
  const color = actorColor(name);
  return (
    <div
      className={`rounded-full bg-gradient-to-br ${color} flex items-center justify-center text-white font-bold`}
      style={{ width: size, height: size, minWidth: size, fontSize: size * 0.35 }}>
      {initials(name)}
    </div>
  );
}

// ── Build sentence ────────────────────────────────────────────────────────────
function sentence(log) {
  const d = log.details || {};
  const t = log.target_name;
  switch (log.action) {
    case 'login':           return <>signed in {d.role ? <span className="text-gray-400 dark:text-gray-500">as {d.role.replace('_',' ')}</span> : ''}</>;
    case 'login_failed':    return <>failed login attempt {d.email ? <span className="text-gray-400 dark:text-gray-500">for {d.email}</span> : ''}</>;
    case 'logout':          return <>signed out</>;
    case 'employee_created':return <>created employee <span className="font-semibold text-gray-900 dark:text-white">{t}</span></>;
    case 'employee_updated':return <>updated profile of <span className="font-semibold text-gray-900 dark:text-white">{t}</span>{d.fields_changed?.length ? <span className="text-gray-400 dark:text-gray-500"> ({d.fields_changed.join(', ')})</span> : ''}</>;
    case 'employee_terminated': return <>terminated <span className="font-semibold text-gray-900 dark:text-white">{t}</span></>;
    case 'leave_applied':   return <>applied for <span className="font-semibold text-gray-900 dark:text-white">{d.leave_type}</span> leave <span className="text-gray-400 dark:text-gray-500">({d.days}d · {d.from} → {d.to})</span></>;
    case 'leave_approved':  return <>approved <span className="font-semibold text-gray-900 dark:text-white">{d.leave_type}</span> leave for <span className="font-semibold text-gray-900 dark:text-white">{t}</span> <span className="text-gray-400 dark:text-gray-500">({d.days}d)</span></>;
    case 'leave_rejected':  return <>rejected <span className="font-semibold text-gray-900 dark:text-white">{d.leave_type}</span> leave for <span className="font-semibold text-gray-900 dark:text-white">{t}</span></>;
    case 'leave_cancelled': return <>cancelled their <span className="font-semibold text-gray-900 dark:text-white">{d.leave_type}</span> leave</>;
    case 'payslip_generated': return <>generated payslip for <span className="font-semibold text-gray-900 dark:text-white">{t}</span> <span className="text-gray-400 dark:text-gray-500">({d.month}/{d.year} · ${d.net?.toLocaleString()})</span></>;
    case 'payslip_paid':    return <>marked payslip paid for <span className="font-semibold text-gray-900 dark:text-white">{t}</span> <span className="text-gray-400 dark:text-gray-500">({d.month}/{d.year} · ${d.net_pay?.toLocaleString()})</span></>;
    default:                return <>{log.action.replace(/_/g,' ')} {t ? <>on <span className="font-semibold text-gray-900 dark:text-white">{t}</span></> : ''}</>;
  }
}

// ── Skeleton rows ─────────────────────────────────────────────────────────────
function Skeleton() {
  return (
    <div className="space-y-3">
      {[...Array(8)].map((_, i) => (
        <div key={i} className="flex items-center gap-3 p-4 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 animate-pulse">
          <div className="w-9 h-9 rounded-full bg-gray-200 dark:bg-gray-700" />
          <div className="flex-1 space-y-2">
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/3" />
            <div className="h-3 bg-gray-100 dark:bg-gray-700/60 rounded w-2/3" />
          </div>
          <div className="h-3 bg-gray-100 dark:bg-gray-700/60 rounded w-16" />
        </div>
      ))}
    </div>
  );
}

// ── Detail panel ──────────────────────────────────────────────────────────────
function DetailPanel({ log, onClose }) {
  if (!log) return null;
  const meta = A(log.action);
  const Icon = meta.icon;
  const d = log.details || {};

  return (
    <div className="fixed inset-0 z-50 flex justify-end" onClick={onClose}>
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" />
      <div
        className="relative w-full max-w-md bg-white dark:bg-gray-900 h-full shadow-2xl flex flex-col overflow-hidden"
        onClick={e => e.stopPropagation()}
        style={{ animation: 'slideInRight .2s ease-out' }}
      >
        {/* Top gradient strip */}
        <div className={`h-1.5 w-full bg-gradient-to-r ${meta.grad}`} />

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${meta.grad} flex items-center justify-center shadow-md`}>
              <Icon className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-bold text-gray-900 dark:text-white text-sm">{meta.label}</p>
              <p className="text-xs text-gray-400 dark:text-gray-500 capitalize">{log.resource_type}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">

          {/* Actor */}
          {log.actor_name && (
            <section>
              <p className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-3">Actor</p>
              <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                <ActorAvatar name={log.actor_name} size={40} />
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white text-sm">{log.actor_name}</p>
                  <p className="text-xs text-gray-400 dark:text-gray-500">{log.actor_email}</p>
                </div>
              </div>
            </section>
          )}

          {/* Target */}
          {log.target_name && (
            <section>
              <p className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-3">Affected</p>
              <div className="flex items-center gap-3 p-4 bg-gray-50 dark:bg-gray-800 rounded-xl">
                <ActorAvatar name={log.target_name} size={40} />
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white text-sm">{log.target_name}</p>
                  {log.target_id && <p className="text-xs text-gray-400 font-mono">{String(log.target_id).slice(0,8)}…</p>}
                </div>
              </div>
            </section>
          )}

          {/* Timestamp + IP */}
          <section>
            <p className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-3">Event Info</p>
            <div className="space-y-2">
              <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
                <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-2"><Calendar className="w-3.5 h-3.5" /> Timestamp</span>
                <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">{fullTime(log.created_at)}</span>
              </div>
              {log.ip_address && (
                <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
                  <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-2"><Globe className="w-3.5 h-3.5" /> IP Address</span>
                  <span className="text-xs font-mono font-semibold text-gray-800 dark:text-gray-200">{log.ip_address}</span>
                </div>
              )}
              <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
                <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-2"><Shield className="w-3.5 h-3.5" /> Event ID</span>
                <span className="text-xs font-mono text-gray-400">{String(log.id).slice(0,8)}…</span>
              </div>
            </div>
          </section>

          {/* Details */}
          {Object.keys(d).length > 0 && (
            <section>
              <p className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-3">Details</p>
              <div className="space-y-2">
                {Object.entries(d).map(([k, v]) => (
                  <div key={k} className="flex items-start justify-between gap-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
                    <span className="text-xs text-gray-500 dark:text-gray-400 capitalize">{k.replace(/_/g, ' ')}</span>
                    <span className="text-xs font-semibold text-gray-800 dark:text-gray-200 text-right break-all">
                      {Array.isArray(v) ? v.join(', ') || '—' : String(v ?? '—')}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Feed row ──────────────────────────────────────────────────────────────────
function FeedRow({ log, onSelect, onFilterAction }) {
  const meta = A(log.action);
  const Icon = meta.icon;
  const actor = log.actor_name || log.actor_email || 'System';

  return (
    <div
      onClick={() => onSelect(log)}
      className={`group flex items-center gap-4 px-5 py-3.5 bg-white dark:bg-gray-800/80 hover:bg-gray-50 dark:hover:bg-gray-800 border-l-[3px] ${meta.border} cursor-pointer transition-all duration-100`}
    >
      {/* Actor avatar */}
      <ActorAvatar name={actor} size={34} />

      {/* Main content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-semibold text-gray-900 dark:text-white truncate">{actor}</span>
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${meta.badge}`}
            onClick={e => { e.stopPropagation(); onFilterAction(log.action); }}>
            <Icon className="w-2.5 h-2.5" />
            {meta.label}
          </span>
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 leading-relaxed truncate">
          {sentence(log)}
        </p>
      </div>

      {/* Time + chevron */}
      <div className="flex items-center gap-3">
        <span className="text-xs text-gray-400 dark:text-gray-500 tabular-nums whitespace-nowrap" title={fullTime(log.created_at)}>
          {relTime(log.created_at)}
        </span>
        <ChevronRight className="w-4 h-4 text-gray-300 dark:text-gray-600 group-hover:text-gray-500 dark:group-hover:text-gray-400 transition-colors" />
      </div>
    </div>
  );
}

// ── Date separator ────────────────────────────────────────────────────────────
function DateSep({ label, count }) {
  return (
    <div className="flex items-center gap-3 px-5 py-2 bg-gray-50/80 dark:bg-gray-900/60 sticky top-0 z-10 backdrop-blur-sm">
      <Calendar className="w-3.5 h-3.5 text-gray-400" />
      <span className="text-xs font-bold text-gray-500 dark:text-gray-400">{label}</span>
      <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
      <span className="text-[10px] font-semibold text-gray-400 dark:text-gray-600 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded-full">{count} events</span>
    </div>
  );
}

function groupByDate(logs) {
  const groups = new Map();
  for (const log of logs) {
    const d = log.created_at ? new Date(log.created_at) : null;
    const now = new Date();
    let key;
    if (!d) { key = 'Unknown'; }
    else {
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const yd    = new Date(today); yd.setDate(yd.getDate() - 1);
      const logD  = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      if (+logD === +today) key = 'Today';
      else if (+logD === +yd) key = 'Yesterday';
      else key = d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    }
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(log);
  }
  return groups;
}

// ── Quick preset chip ─────────────────────────────────────────────────────────
function Chip({ label, active, onClick }) {
  return (
    <button onClick={onClick}
      className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
        active
          ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/30'
          : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
      }`}>
      {label}
    </button>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
const PAGE_SIZE = 50;

export default function AuditLogsPage() {
  const [logs, setLogs]       = useState([]);
  const [total, setTotal]     = useState(0);
  const [stats, setStats]     = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [resourceFilter, setResourceFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate]     = useState('');
  const [page, setPage]         = useState(0);
  const [selected, setSelected] = useState(null);
  const [preset, setPreset]     = useState('');
  const [live, setLive]         = useState(false);
  const liveRef = useRef(null);

  const load = useCallback(async (opts = {}) => {
    const p = opts.page ?? page;
    setLoading(true);
    try {
      const params = new URLSearchParams({ skip: p * PAGE_SIZE, limit: PAGE_SIZE });
      if (search)         params.set('search', search);
      if (actionFilter)   params.set('action', actionFilter);
      if (resourceFilter) params.set('resource_type', resourceFilter);
      if (fromDate)       params.set('from_date', fromDate);
      if (toDate)         params.set('to_date', toDate);

      const [lr, sr] = await Promise.all([
        fetch(`${API}/audit-logs?${params}`, { headers: authHdrs() }),
        fetch(`${API}/audit-logs/stats`,      { headers: authHdrs() }),
      ]);
      const ld = await lr.json();
      const sd = await sr.json();
      setLogs(ld.items || []);
      setTotal(ld.total || 0);
      setStats(sd);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [page, search, actionFilter, resourceFilter, fromDate, toDate]);

  useEffect(() => { load({ page }); }, [page]);

  // Live refresh every 15 s
  useEffect(() => {
    if (!live) { clearInterval(liveRef.current); return; }
    liveRef.current = setInterval(() => load({ page: 0 }), 15000);
    return () => clearInterval(liveRef.current);
  }, [live, load]);

  // Preset shortcuts
  function applyPreset(p) {
    setPreset(p);
    const now = new Date();
    if (p === 'today') {
      setFromDate(now.toISOString().slice(0, 10));
      setToDate(now.toISOString().slice(0, 10));
    } else if (p === '7d') {
      const from = new Date(now); from.setDate(from.getDate() - 6);
      setFromDate(from.toISOString().slice(0, 10));
      setToDate(now.toISOString().slice(0, 10));
    } else if (p === '30d') {
      const from = new Date(now); from.setDate(from.getDate() - 29);
      setFromDate(from.toISOString().slice(0, 10));
      setToDate(now.toISOString().slice(0, 10));
    } else {
      setFromDate(''); setToDate('');
    }
  }
  // Trigger load when preset-driven dates change
  useEffect(() => {
    if (preset) { setPage(0); setTimeout(() => load({ page: 0 }), 0); }
  }, [fromDate, toDate]);

  function clearFilters() {
    setSearch(''); setActionFilter(''); setResourceFilter('');
    setFromDate(''); setToDate(''); setPreset('');
    setPage(0);
    setTimeout(() => load({ page: 0 }), 0);
  }

  function applyAndSearch() { setPage(0); load({ page: 0 }); }

  function handleExport() {
    const rows = [['Time', 'Action', 'Actor', 'Actor Email', 'Target', 'Resource', 'IP', 'Details']];
    logs.forEach(l => rows.push([
      fullTime(l.created_at), l.action, l.actor_name || '', l.actor_email || '',
      l.target_name || '', l.resource_type, l.ip_address || '',
      l.details ? JSON.stringify(l.details) : '',
    ]));
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    Object.assign(document.createElement('a'), { href: url, download: `audit_logs_${Date.now()}.csv` }).click();
    URL.revokeObjectURL(url);
  }

  const grouped = groupByDate(logs);
  const hasFilters = search || actionFilter || resourceFilter || fromDate || toDate;

  // Derived KPIs
  const totalEvents  = Object.values(stats).reduce((a, b) => a + b, 0);
  const totalLogins  = stats.login || 0;
  const failedLogins = stats.login_failed || 0;
  const leaveActions = (stats.leave_approved || 0) + (stats.leave_rejected || 0);
  const payEvents    = (stats.payslip_generated || 0) + (stats.payslip_paid || 0);

  return (
    <>
      <style>{`
        @keyframes slideInRight { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
      `}</style>

      <div className="space-y-5">

        {/* ── Hero banner ── */}
        <div className="bg-gradient-to-br from-slate-700 to-gray-800 dark:from-slate-800 dark:to-gray-900 rounded-2xl overflow-hidden shadow-xl px-8 pt-8 pb-6">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center">
                  <Shield className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-2xl font-bold text-white">Audit Logs</h1>
                    {live && (
                      <span className="flex items-center gap-1.5 bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        LIVE
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-white/70 mt-0.5">{totalEvents.toLocaleString()} total events · {total.toLocaleString()} matching</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setLive(l => !l)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                    live ? 'bg-emerald-500/20 border-emerald-400/30 text-emerald-300' : 'bg-white/10 border-white/20 text-white/80 hover:bg-white/20'
                  }`}>
                  <Wifi className="w-3.5 h-3.5" />
                  {live ? 'Live On' : 'Live Off'}
                </button>
                <button onClick={handleExport}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/10 border border-white/20 text-white/80 text-xs font-semibold hover:bg-white/20 transition-colors">
                  <Download className="w-3.5 h-3.5" />
                  Export
                </button>
                <button onClick={() => load({ page })}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors">
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>
            </div>

            {/* KPI cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
              {[
                { label: 'Total Logins',   value: totalLogins,  icon: LogIn,         sub: 'Successful sign-ins' },
                { label: 'Failed Logins',  value: failedLogins, icon: AlertTriangle, sub: 'Blocked attempts' },
                { label: 'Leave Actions',  value: leaveActions, icon: Clock,         sub: 'Approved + rejected' },
                { label: 'Payroll Events', value: payEvents,    icon: Banknote,      sub: 'Generated + paid' },
              ].map(({ label, value, icon: Icon, sub }) => (
                <div key={label} className="bg-white/10 border border-white/20 backdrop-blur-sm rounded-2xl p-5">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm font-medium text-white/70">{label}</p>
                    <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center">
                      <Icon className="w-5 h-5 text-white/80" />
                    </div>
                  </div>
                  <p className="text-3xl font-bold tracking-tight text-white">{value}</p>
                  <p className="text-xs text-white/50 mt-1">{sub}</p>
                </div>
              ))}
            </div>
        </div>

        {/* ── Filters bar ── */}
        <div className="bg-white dark:bg-gray-900 px-8 py-3 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">

            {/* Search */}
            <div className="relative flex-1 min-w-48">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && applyAndSearch()}
                placeholder="Search actor, target, details…"
                className="w-full pl-8 pr-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-400 dark:focus:ring-indigo-500"
              />
            </div>

            {/* Action dropdown */}
            <select value={actionFilter} onChange={e => setActionFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-400">
              <option value="">All Actions</option>
              {Object.entries(ACTIONS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>

            {/* Resource dropdown */}
            <select value={resourceFilter} onChange={e => setResourceFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-400">
              <option value="">All Resources</option>
              <option value="auth">Auth</option>
              <option value="employee">Employee</option>
              <option value="leave">Leave</option>
              <option value="payslip">Payslip</option>
            </select>

            {/* Preset chips */}
            <div className="flex items-center gap-1.5 border-l border-gray-200 dark:border-gray-700 pl-3">
              <Chip label="Today"   active={preset === 'today'} onClick={() => applyPreset(preset === 'today' ? '' : 'today')} />
              <Chip label="7 days"  active={preset === '7d'}    onClick={() => applyPreset(preset === '7d' ? '' : '7d')} />
              <Chip label="30 days" active={preset === '30d'}   onClick={() => applyPreset(preset === '30d' ? '' : '30d')} />
            </div>

            {/* Custom dates */}
            <input type="date" value={fromDate} onChange={e => { setFromDate(e.target.value); setPreset('custom'); }}
              className="px-2 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-xs text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            <span className="text-gray-400 text-xs">→</span>
            <input type="date" value={toDate} onChange={e => { setToDate(e.target.value); setPreset('custom'); }}
              className="px-2 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-xs text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-indigo-400" />

            <button onClick={applyAndSearch}
              className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors">
              Apply
            </button>

            {hasFilters && (
              <button onClick={clearFilters}
                className="flex items-center gap-1 px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 text-xs text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                <X className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
          </div>
        </div>

        {/* ── Feed ── */}
        <div className="flex-1 overflow-y-auto bg-gray-50 dark:bg-gray-950">
          <div>
            {loading ? (
              <div className="p-8"><Skeleton /></div>
            ) : logs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-32 gap-4">
                <div className="w-20 h-20 rounded-3xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                  <MonitorCheck className="w-10 h-10 text-gray-300 dark:text-gray-600" />
                </div>
                <p className="font-semibold text-gray-500 dark:text-gray-400">No events found</p>
                <p className="text-sm text-gray-400 dark:text-gray-600 text-center max-w-sm">
                  {hasFilters
                    ? 'Try removing filters to see more results.'
                    : 'Events will appear here as users log in, manage leaves, payroll, and employees.'}
                </p>
                {hasFilters && (
                  <button onClick={clearFilters} className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors">
                    Clear Filters
                  </button>
                )}
              </div>
            ) : (
              <div className="bg-white dark:bg-gray-800/50 border-y border-gray-100 dark:border-gray-800 overflow-hidden mt-0 shadow-sm">
                {[...grouped.entries()].map(([date, dateLogs]) => (
                  <div key={date}>
                    <DateSep label={date} count={dateLogs.length} />
                    {dateLogs.map(log => (
                      <FeedRow
                        key={log.id}
                        log={log}
                        onSelect={setSelected}
                        onFilterAction={action => { setActionFilter(action); applyAndSearch(); }}
                      />
                    ))}
                  </div>
                ))}

                {/* Pagination footer */}
                {total > PAGE_SIZE && (
                  <div className="flex items-center justify-between px-5 py-4 bg-gray-50 dark:bg-gray-900/50 border-t border-gray-100 dark:border-gray-800">
                    <p className="text-xs text-gray-400 dark:text-gray-500">
                      {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, total)} of {total.toLocaleString()} events
                    </p>
                    <div className="flex items-center gap-2">
                      <button disabled={page === 0} onClick={() => setPage(p => p - 1)}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium disabled:opacity-40 hover:bg-white dark:hover:bg-gray-800 transition-colors dark:text-gray-300">
                        <ChevronLeft className="w-3.5 h-3.5" /> Prev
                      </button>
                      <span className="text-xs font-semibold text-gray-600 dark:text-gray-300 px-2">
                        {page + 1} / {Math.ceil(total / PAGE_SIZE)}
                      </span>
                      <button disabled={(page + 1) * PAGE_SIZE >= total} onClick={() => setPage(p => p + 1)}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium disabled:opacity-40 hover:bg-white dark:hover:bg-gray-800 transition-colors dark:text-gray-300">
                        Next <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Detail side panel */}
      {selected && <DetailPanel log={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
