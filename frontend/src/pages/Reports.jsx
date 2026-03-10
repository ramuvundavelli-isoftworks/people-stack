import { useState, useEffect } from 'react';
import { BarChart2, Users, CalendarDays, Clock, Banknote, TrendingUp, TrendingDown, Download, RefreshCw, UserCheck, AlertTriangle, Target } from 'lucide-react';

const API = 'http://localhost:8000/api/v1';
const hdrs = () => ({ Authorization: `Bearer ${localStorage.getItem('peoplestack_token')}` });

function Bar({ pct, color = 'bg-indigo-500', height = 'h-2' }) {
  return (
    <div className={`w-full bg-gray-100 dark:bg-gray-800 rounded-full ${height} overflow-hidden`}>
      <div className={`${height} ${color} rounded-full transition-all duration-700`} style={{ width: `${Math.min(pct, 100)}%` }} />
    </div>
  );
}

function StatCard({ label, value, sub, icon: Icon, grad, trend }) {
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
        {sub && <p className="text-xs text-white/70 mt-1 flex items-center gap-1">
          {trend === 'up' && <TrendingUp className="w-3 h-3" />}
          {trend === 'down' && <TrendingDown className="w-3 h-3" />}
          {sub}
        </p>}
      </div>
    </div>
  );
}

export default function ReportsPage() {
  const [dash, setDash]         = useState(null);
  const [employees, setEmployees] = useState([]);
  const [leaveData, setLeave]   = useState([]);
  const [payroll, setPayroll]   = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => { loadAll(); }, []);

  async function loadAll() {
    setLoading(true);
    try {
      const [dr, er, lr, pr, ar] = await Promise.all([
        fetch(`${API}/dashboard`, { headers: hdrs() }),
        fetch(`${API}/employees?limit=500`, { headers: hdrs() }),
        fetch(`${API}/leave?limit=500`, { headers: hdrs() }),
        fetch(`${API}/payroll/payslips?limit=500`, { headers: hdrs() }),
        fetch(`${API}/attendance?limit=500`, { headers: hdrs() }),
      ]);
      const [d, e, l, p, a] = await Promise.all([dr.json(), er.json(), lr.json(), pr.json(), ar.json()]);
      setDash(d);
      setEmployees(Array.isArray(e) ? e : (e?.employees || e?.items || []));
      setLeave(Array.isArray(l) ? l : (l?.items || []));
      setPayroll(Array.isArray(p) ? p : (p?.items || []));
      setAttendance(Array.isArray(a) ? a : (a?.items || []));
    } catch (e) { console.error(e); } finally { setLoading(false); }
  }

  // ── Derived analytics ─────────────────────────────────────────────────────
  const deptMap = employees.reduce((acc, e) => {
    const d = e.department?.name || 'Other';
    acc[d] = (acc[d] || 0) + 1;
    return acc;
  }, {});
  const deptEntries = Object.entries(deptMap).sort((a, b) => b[1] - a[1]);
  const maxDept = Math.max(...deptEntries.map(([, v]) => v), 1);

  const leaveByType = leaveData.reduce((acc, l) => {
    acc[l.leave_type] = (acc[l.leave_type] || 0) + 1; return acc;
  }, {});
  const leaveByStatus = leaveData.reduce((acc, l) => {
    acc[l.status] = (acc[l.status] || 0) + 1; return acc;
  }, {});

  const payslipsByMonth = payroll.reduce((acc, p) => {
    const k = `${p.year}-${String(p.month).padStart(2,'0')}`;
    if (!acc[k]) acc[k] = { net: 0, count: 0 };
    acc[k].net += p.net_pay || 0; acc[k].count++;
    return acc;
  }, {});
  const recentPayroll = Object.entries(payslipsByMonth).sort((a,b) => b[0].localeCompare(a[0])).slice(0, 6).reverse();
  const maxPayroll = Math.max(...recentPayroll.map(([, v]) => v.net), 1);

  const statusColors = {
    active: 'bg-emerald-500', inactive: 'bg-gray-400', on_leave: 'bg-amber-500', terminated: 'bg-red-500',
  };
  const empByStatus = employees.reduce((acc, e) => { acc[e.status] = (acc[e.status] || 0) + 1; return acc; }, {});

  const roleMap = employees.reduce((acc, e) => { acc[e.role] = (acc[e.role] || 0) + 1; return acc; }, {});

  const LEAVE_COLORS = { annual: 'bg-blue-500', sick: 'bg-red-500', wfh: 'bg-violet-500', casual: 'bg-amber-500' };
  const LEAVE_STATUS_COLORS = { approved: 'bg-emerald-500', pending: 'bg-amber-500', rejected: 'bg-red-500', cancelled: 'bg-gray-400' };

  function exportCSV() {
    const rows = [['Department', 'Headcount']];
    deptEntries.forEach(([d, c]) => rows.push([d, c]));
    const csv = rows.map(r => r.join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    Object.assign(document.createElement('a'), { href: url, download: `hr_report_${Date.now()}.csv` }).click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      {/* Hero */}
      <div className="bg-gradient-to-br from-gray-800 to-gray-900 dark:from-gray-900 dark:to-black rounded-2xl relative overflow-hidden shadow-xl px-8 pt-8 pb-6">
        <div className="absolute -right-10 -top-10 w-56 h-56 rounded-full bg-white/5" />
        <div className="relative z-10 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center">
              <BarChart2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">HR Reports & Analytics</h1>
              <p className="text-white/60 text-sm mt-0.5">Organization-wide insights and metrics</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={exportCSV} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/10 border border-white/20 text-white text-xs font-semibold hover:bg-white/20 transition-colors">
              <Download className="w-3.5 h-3.5" /> Export
            </button>
            <button onClick={loadAll} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white text-gray-800 text-xs font-semibold hover:bg-gray-100 transition-colors">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
          </div>
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Employees"  value={dash?.total_employees ?? employees.length} sub="Active workforce"     icon={Users}       grad="from-blue-500 to-indigo-600"   />
        <StatCard label="Present Today"    value={dash?.present_today ?? 0}                  sub={`${dash?.attendance_rate ?? 0}% rate`} icon={UserCheck}   grad="from-emerald-500 to-teal-500"  trend="up" />
        <StatCard label="Pending Leaves"   value={dash?.pending_leaves ?? 0}                 sub="Awaiting approval"  icon={CalendarDays} grad="from-amber-500 to-orange-500"  />
        <StatCard label="Monthly Payroll"  value={`$${((dash?.monthly_payroll ?? 0) / 1000).toFixed(0)}K`} sub="Gross payroll"  icon={Banknote}    grad="from-violet-500 to-purple-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Headcount by Department */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white text-sm">Headcount by Department</h3>
              <p className="text-xs text-gray-400 mt-0.5">{employees.length} total employees</p>
            </div>
            <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center">
              <Users className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
          <div className="space-y-3">
            {deptEntries.slice(0, 8).map(([dept, count]) => (
              <div key={dept}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-medium text-gray-700 dark:text-gray-300 truncate">{dept}</span>
                  <span className="text-xs font-bold text-gray-900 dark:text-white ml-2">{count}</span>
                </div>
                <Bar pct={(count / maxDept) * 100} color="bg-gradient-to-r from-blue-500 to-indigo-500" height="h-2" />
              </div>
            ))}
          </div>
        </div>

        {/* Payroll Trend */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white text-sm">Payroll Trend</h3>
              <p className="text-xs text-gray-400 mt-0.5">Last 6 months net payroll</p>
            </div>
            <div className="w-8 h-8 rounded-xl bg-violet-50 dark:bg-violet-900/20 flex items-center justify-center">
              <Banknote className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            </div>
          </div>
          {recentPayroll.length === 0 ? (
            <div className="flex items-center justify-center h-32 text-sm text-gray-400">No payroll data</div>
          ) : (
            <div className="flex items-end gap-2 h-40">
              {recentPayroll.map(([month, data]) => {
                const pct = (data.net / maxPayroll) * 100;
                return (
                  <div key={month} className="flex-1 flex flex-col items-center gap-1">
                    <span className="text-[10px] text-gray-500 font-semibold">${(data.net / 1000).toFixed(0)}K</span>
                    <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-t-lg relative" style={{ height: `${Math.max(pct, 5)}%`, minHeight: 8 }}>
                      <div className="absolute inset-0 bg-gradient-to-t from-violet-600 to-purple-400 rounded-t-lg" />
                    </div>
                    <span className="text-[10px] text-gray-400 font-medium">{month.slice(5)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Leave Breakdown */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white text-sm">Leave Breakdown</h3>
              <p className="text-xs text-gray-400 mt-0.5">{leaveData.length} total requests</p>
            </div>
            <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center">
              <CalendarDays className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">By Type</p>
              <div className="space-y-2">
                {Object.entries(leaveByType).map(([type, count]) => (
                  <div key={type}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-gray-600 dark:text-gray-400 capitalize">{type}</span>
                      <span className="font-bold text-gray-800 dark:text-gray-200">{count}</span>
                    </div>
                    <Bar pct={(count / leaveData.length) * 100} color={LEAVE_COLORS[type] || 'bg-gray-500'} height="h-1.5" />
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">By Status</p>
              <div className="space-y-2">
                {Object.entries(leaveByStatus).map(([status, count]) => (
                  <div key={status}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-gray-600 dark:text-gray-400 capitalize">{status}</span>
                      <span className="font-bold text-gray-800 dark:text-gray-200">{count}</span>
                    </div>
                    <Bar pct={(count / leaveData.length) * 100} color={LEAVE_STATUS_COLORS[status] || 'bg-gray-500'} height="h-1.5" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Employee Status & Role */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white text-sm">Workforce Composition</h3>
              <p className="text-xs text-gray-400 mt-0.5">Status and role distribution</p>
            </div>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center">
              <Target className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">By Status</p>
              <div className="space-y-2">
                {Object.entries(empByStatus).map(([status, count]) => (
                  <div key={status} className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${statusColors[status] || 'bg-gray-400'}`} />
                    <span className="text-xs text-gray-600 dark:text-gray-400 flex-1 capitalize">{status.replace('_', ' ')}</span>
                    <span className="text-xs font-bold text-gray-800 dark:text-gray-200">{count}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">By Role</p>
              <div className="space-y-2">
                {Object.entries(roleMap).map(([role, count]) => (
                  <div key={role} className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-indigo-400" />
                    <span className="text-xs text-gray-600 dark:text-gray-400 flex-1 capitalize">{role.replace('_', ' ')}</span>
                    <span className="text-xs font-bold text-gray-800 dark:text-gray-200">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Attendance rate bar */}
          <div className="mt-5 pt-4 border-t border-gray-100 dark:border-gray-800">
            <div className="flex justify-between text-xs mb-2">
              <span className="font-semibold text-gray-700 dark:text-gray-300">Today's Attendance Rate</span>
              <span className="font-bold text-gray-900 dark:text-white">{dash?.attendance_rate ?? 0}%</span>
            </div>
            <Bar pct={dash?.attendance_rate ?? 0} color="bg-gradient-to-r from-emerald-500 to-teal-500" height="h-3" />
          </div>
        </div>
      </div>
    </div>
  );
}
