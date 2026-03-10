import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';
import { dashboardApi, attendanceApi, announcementApi, employeeApi } from '../api/client.js';
import { Card, Btn, Badge, Spinner, Modal, Input, cn } from '../components/UI.jsx';
import { Bot, Calendar, Clock, TrendingUp, CheckCircle2, LogIn, LogOut, Target, Megaphone, Plus, Trash2, Users, Banknote, AlertCircle, Sparkles, ChevronRight, Activity, Cake, Award } from 'lucide-react';
import ReactECharts from 'echarts-for-react';

// ── Mini progress bar ─────────────────────────────────────────────────────────
function ProgressBar({ value, max, color = 'bg-blue-500', bg = 'bg-blue-100 dark:bg-blue-900/30', label, sublabel, pct }) {
  const percent = pct ?? Math.round((value / (max || 1)) * 100);
  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <span className="text-xs font-semibold text-gray-600 dark:text-gray-400">{label}</span>
        <span className="text-xs font-bold text-gray-900 dark:text-white">{sublabel ?? `${value}/${max}`}</span>
      </div>
      <div className={cn('w-full h-2 rounded-full overflow-hidden', bg)}>
        <div
          className={cn('h-full rounded-full transition-all duration-700', color)}
          style={{ width: `${Math.min(100, percent)}%` }}
        />
      </div>
    </div>
  );
}

// ── Stat card ─────────────────────────────────────────────────────────────────
function KpiCard({ label, value, sub, icon: Icon, grad, delta }) {
  return (
    <div className={cn('relative rounded-2xl p-5 text-white overflow-hidden shadow-lg', grad)}>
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
        {delta != null && (
          <div className="flex items-center gap-1 mt-2">
            <TrendingUp className="w-3 h-3 text-white/60" />
            <span className="text-[11px] text-white/70">{delta}</span>
          </div>
        )}
      </div>
    </div>
  );
}

// ── AI insight card ────────────────────────────────────────────────────────────
function AIInsightCard({ title, insights, color = 'blue' }) {
  const colorMap = {
    blue:   { bg: 'bg-blue-50 dark:bg-blue-900/20',   border: 'border-blue-200 dark:border-blue-800',   text: 'text-blue-700 dark:text-blue-300',   dot: 'bg-blue-500' },
    amber:  { bg: 'bg-amber-50 dark:bg-amber-900/20',  border: 'border-amber-200 dark:border-amber-800',  text: 'text-amber-700 dark:text-amber-300',  dot: 'bg-amber-500' },
    green:  { bg: 'bg-emerald-50 dark:bg-emerald-900/20', border: 'border-emerald-200 dark:border-emerald-800', text: 'text-emerald-700 dark:text-emerald-300', dot: 'bg-emerald-500' },
    purple: { bg: 'bg-violet-50 dark:bg-violet-900/20', border: 'border-violet-200 dark:border-violet-800', text: 'text-violet-700 dark:text-violet-300', dot: 'bg-violet-500' },
  };
  const c = colorMap[color];
  return (
    <div className={cn('rounded-xl p-4 border', c.bg, c.border)}>
      <p className={cn('text-xs font-bold uppercase tracking-wider mb-3', c.text)}>{title}</p>
      <ul className="space-y-2">
        {insights.map((item, i) => (
          <li key={i} className="flex items-start gap-2">
            <div className={cn('w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0', c.dot)} />
            <span className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed">{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── Avatar chip ───────────────────────────────────────────────────────────────
const AVATAR_GRADS = [
  'from-blue-500 to-indigo-600', 'from-violet-500 to-purple-600',
  'from-teal-500 to-cyan-600',   'from-orange-500 to-amber-600',
  'from-rose-500 to-pink-600',   'from-emerald-500 to-green-600',
];
function avatarGrad(name = '') {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) & 0xffffffff;
  return AVATAR_GRADS[Math.abs(h) % AVATAR_GRADS.length];
}

// ── Celebrations widget ───────────────────────────────────────────────────────
function CelebrationsWidget() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('http://localhost:8000/api/v1/dashboard/celebrations?days=7', {
      headers: { Authorization: `Bearer ${localStorage.getItem('peoplestack_token')}` },
    })
      .then(r => r.json())
      .then(d => setEvents(Array.isArray(d) ? d : []))
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  }, []);

  const birthdays    = events.filter(e => e.type === 'birthday');
  const anniversaries = events.filter(e => e.type === 'anniversary');

  function dayLabel(n) {
    if (n === 0) return { text: 'Today!',     cls: 'bg-pink-500 text-white' };
    if (n === 1) return { text: 'Tomorrow',   cls: 'bg-orange-400 text-white' };
    return               { text: `In ${n}d`,  cls: 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300' };
  }

  if (loading) {
    return (
      <Card className="p-5">
        <div className="flex items-center gap-2 mb-4">
          <Cake className="w-4 h-4 text-pink-500" />
          <h3 className="text-sm font-bold text-gray-800 dark:text-white">Celebrations</h3>
        </div>
        <div className="space-y-2">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-12 bg-gray-100 dark:bg-gray-800 rounded-xl animate-pulse" />
          ))}
        </div>
      </Card>
    );
  }

  const isEmpty = birthdays.length === 0 && anniversaries.length === 0;

  return (
    <Card className="p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-pink-500 to-rose-500 flex items-center justify-center shadow-sm">
            <Cake className="w-3.5 h-3.5 text-white" />
          </div>
          <h3 className="text-sm font-bold text-gray-800 dark:text-white">Celebrations</h3>
        </div>
        <span className="text-[10px] font-semibold text-gray-400 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded-full">
          Next 7 days
        </span>
      </div>

      {isEmpty ? (
        <div className="flex flex-col items-center justify-center py-8 gap-2">
          <div className="w-12 h-12 rounded-2xl bg-gray-50 dark:bg-gray-800 flex items-center justify-center">
            <Cake className="w-6 h-6 text-gray-200 dark:text-gray-700" />
          </div>
          <p className="text-xs text-gray-400 text-center">No birthdays or anniversaries<br />in the next 7 days</p>
        </div>
      ) : (
        <div className="space-y-4">

          {/* Birthdays */}
          {birthdays.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <Cake className="w-3 h-3 text-pink-500" />
                <p className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">
                  Birthdays
                </p>
              </div>
              <div className="space-y-2">
                {birthdays.map(ev => {
                  const { text, cls } = dayLabel(ev.days_until);
                  return (
                    <div key={`b-${ev.employee_id}`}
                      className="flex items-center gap-3 p-2.5 rounded-xl bg-pink-50/60 dark:bg-pink-900/10 border border-pink-100 dark:border-pink-800/30 hover:bg-pink-50 dark:hover:bg-pink-900/20 transition-colors">
                      {/* Avatar */}
                      <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${avatarGrad(ev.full_name)} flex items-center justify-center text-white text-xs font-bold flex-shrink-0 shadow-sm`}>
                        {ev.initials}
                      </div>
                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-900 dark:text-white truncate leading-tight">{ev.full_name}</p>
                        {ev.department && (
                          <p className="text-[10px] text-gray-400 dark:text-gray-500 truncate">{ev.department}</p>
                        )}
                      </div>
                      {/* Day badge */}
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 whitespace-nowrap ${cls}`}>
                        {text}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Anniversaries */}
          {anniversaries.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <Award className="w-3 h-3 text-amber-500" />
                <p className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">
                  Work Anniversaries
                </p>
              </div>
              <div className="space-y-2">
                {anniversaries.map(ev => {
                  const { text, cls } = dayLabel(ev.days_until);
                  return (
                    <div key={`a-${ev.employee_id}`}
                      className="flex items-center gap-3 p-2.5 rounded-xl bg-amber-50/60 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-800/30 hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-colors">
                      {/* Avatar */}
                      <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${avatarGrad(ev.full_name)} flex items-center justify-center text-white text-xs font-bold flex-shrink-0 shadow-sm`}>
                        {ev.initials}
                      </div>
                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-900 dark:text-white truncate leading-tight">{ev.full_name}</p>
                        <p className="text-[10px] text-gray-400 dark:text-gray-500 truncate">
                          {ev.department && `${ev.department} · `}
                          <span className="text-amber-600 dark:text-amber-400 font-semibold">{ev.extra} {ev.extra === 1 ? 'year' : 'years'}</span>
                        </p>
                      </div>
                      {/* Day badge */}
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 whitespace-nowrap ${cls}`}>
                        {text}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

export default function Dashboard() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [clockLoading, setClockLoading] = useState(false);
  const [announcements, setAnnouncements] = useState([]);
  const [showAnnModal, setShowAnnModal] = useState(false);
  const [annForm, setAnnForm] = useState({ title: '', content: '', priority: 'normal' });
  const [annSaving, setAnnSaving] = useState(false);
  const [empCount, setEmpCount] = useState(0);

  useEffect(() => {
    Promise.all([
      isAdmin ? dashboardApi.stats() : Promise.resolve(null),
      dashboardApi.mySummary(),
      announcementApi.list(5),
      isAdmin ? employeeApi.list() : Promise.resolve([]),
    ]).then(([s, me, anns, emps]) => {
      setStats(s); setSummary(me); setAnnouncements(anns);
      setEmpCount(emps?.length ?? 0);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  const handlePostAnnouncement = async e => {
    e.preventDefault();
    setAnnSaving(true);
    try {
      const created = await announcementApi.create(annForm);
      setAnnouncements(prev => [created, ...prev]);
      setShowAnnModal(false);
      setAnnForm({ title: '', content: '', priority: 'normal' });
    } catch (err) { alert(err.message); }
    finally { setAnnSaving(false); }
  };

  const handleDeleteAnn = async id => {
    try { await announcementApi.delete(id); setAnnouncements(prev => prev.filter(a => a.id !== id)); }
    catch (err) { alert(err.message); }
  };

  const handleClockIn = async (status = 'present') => {
    setClockLoading(true);
    try { await attendanceApi.clockIn(status); setSummary(await dashboardApi.mySummary()); }
    catch (err) { alert(err.message); }
    finally { setClockLoading(false); }
  };

  const handleClockOut = async () => {
    setClockLoading(true);
    try { await attendanceApi.clockOut(); setSummary(await dashboardApi.mySummary()); }
    catch (err) { alert(err.message); }
    finally { setClockLoading(false); }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Spinner /></div>;

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const att = summary?.today_attendance;
  const lb  = summary?.leave_balance;
  const clockedIn = att?.status && att.status !== 'not_clocked_in';

  // ── EChart: Attendance donut ────────────────────────────────────────────────
  const absent = stats ? Math.max(0, stats.total_employees - stats.present_today - stats.wfh_today - (stats.on_leave_today || 0)) : 0;
  const attendanceDonut = {
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    legend: { show: false },
    series: [{
      type: 'pie', radius: ['55%', '80%'], avoidLabelOverlap: false,
      itemStyle: { borderRadius: 6, borderColor: 'transparent', borderWidth: 2 },
      label: { show: false },
      emphasis: { label: { show: true, fontSize: 14, fontWeight: 'bold' } },
      data: [
        { value: stats?.present_today ?? 0, name: 'Present',  itemStyle: { color: '#10b981' } },
        { value: stats?.wfh_today ?? 0,     name: 'WFH',      itemStyle: { color: '#6366f1' } },
        { value: stats?.on_leave_today ?? 0, name: 'On Leave', itemStyle: { color: '#f59e0b' } },
        { value: absent,                     name: 'Absent',   itemStyle: { color: '#f87171' } },
      ].filter(d => d.value > 0),
    }],
  };

  // ── EChart: Dept headcount bar ──────────────────────────────────────────────
  const deptBar = {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { left: 8, right: 8, top: 8, bottom: 0, containLabel: true },
    xAxis: { type: 'category', data: ['Eng', 'Design', 'HR', 'Finance', 'Marketing', 'Analytics'], axisLine: { show: false }, axisTick: { show: false }, axisLabel: { fontSize: 10, color: '#94a3b8' } },
    yAxis: { type: 'value', splitLine: { lineStyle: { color: '#f1f5f9', type: 'dashed' } }, axisLabel: { fontSize: 10, color: '#94a3b8' } },
    series: [{
      type: 'bar', barMaxWidth: 28, borderRadius: [6, 6, 0, 0],
      data: [
        { value: 5, itemStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: '#6366f1' }, { offset: 1, color: '#818cf8' }] } } },
        { value: 2, itemStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: '#ec4899' }, { offset: 1, color: '#f472b6' }] } } },
        { value: 3, itemStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: '#8b5cf6' }, { offset: 1, color: '#a78bfa' }] } } },
        { value: 3, itemStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: '#10b981' }, { offset: 1, color: '#34d399' }] } } },
        { value: 2, itemStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: '#f59e0b' }, { offset: 1, color: '#fbbf24' }] } } },
        { value: 1, itemStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: '#06b6d4' }, { offset: 1, color: '#22d3ee' }] } } },
      ],
    }],
  };

  // ── EChart: Leave usage gauge ───────────────────────────────────────────────
  const attRate = stats ? Math.round(stats.attendance_rate) : 0;
  const attGauge = {
    series: [{
      type: 'gauge', startAngle: 200, endAngle: -20, min: 0, max: 100, splitNumber: 5,
      radius: '90%', center: ['50%', '60%'],
      axisLine: { lineStyle: { width: 12, color: [[attRate / 100, '#10b981'], [1, '#e2e8f0']] } },
      pointer: { show: false },
      axisTick: { show: false }, splitLine: { show: false }, axisLabel: { show: false },
      detail: { valueAnimation: true, formatter: '{value}%', color: '#10b981', fontSize: 22, fontWeight: 'bold', offsetCenter: [0, '10%'] },
      title: { show: true, offsetCenter: [0, '45%'], color: '#94a3b8', fontSize: 11 },
      data: [{ value: attRate, name: 'Attendance Rate' }],
    }],
  };

  // ── AI Insights (derived from real stats) ──────────────────────────────────
  const aiInsights = stats ? {
    workforce: [
      `${stats.attendance_rate}% attendance rate today — ${stats.attendance_rate >= 80 ? 'healthy levels' : 'below target, consider follow-up'}.`,
      `${stats.wfh_today} employees are working remotely (${Math.round((stats.wfh_today / stats.total_employees) * 100)}% of workforce).`,
      `${stats.on_leave_today || 0} employees on approved leave today.`,
    ],
    risk: [
      stats.pending_leaves > 5
        ? `${stats.pending_leaves} leave requests pending approval — action recommended to avoid SLA breach.`
        : `${stats.pending_leaves} pending leave requests — queue is manageable.`,
      absent > 3
        ? `${absent} unexplained absences detected — consider reaching out to affected employees.`
        : `Absence levels are nominal (${absent}).`,
    ],
    payroll: [
      `Monthly payroll estimate: $${stats.monthly_payroll ? Number(stats.monthly_payroll).toLocaleString() : 'N/A'}.`,
      `Active headcount: ${stats.total_employees} employees across 6 departments.`,
    ],
  } : null;

  return (
    <div className="space-y-5 fade-in">

      {/* ── Welcome banner ── */}
      <div className="relative rounded-2xl overflow-hidden shadow-xl shadow-blue-600/15">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700" />
        {/* Subtle grid pattern */}
        <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,1) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,1) 1px,transparent 1px)', backgroundSize: '40px 40px' }} />
        {/* Radial highlight */}
        <div className="absolute inset-0 opacity-25" style={{ backgroundImage: 'radial-gradient(ellipse at 75% 50%, white 0%, transparent 55%)' }} />
        <div className="absolute top-0 right-0 w-64 h-64 rounded-full bg-white/5 -translate-y-1/2 translate-x-1/2" />
        <div className="relative z-10 px-8 py-6 flex items-center justify-between gap-6 flex-wrap">
          <div>
            <p className="text-blue-200/80 text-[11px] font-semibold uppercase tracking-widest mb-1.5">{today}</p>
            <h2 className="text-2xl font-bold text-white mb-1 tracking-tight">
              {greeting}, {user?.name?.split(' ')[0]} 👋
            </h2>
            <p className="text-blue-100/70 text-sm">
              {isAdmin ? `${empCount} employees · ${stats?.attendance_rate ?? 0}% attendance today` : 'Have a productive day ahead!'}
            </p>
          </div>
          <div className="flex gap-2.5 flex-wrap">
            <button onClick={() => navigate('/chat')} className="flex items-center gap-2 bg-white text-blue-700 hover:bg-blue-50 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all shadow-sm">
              <Bot className="w-4 h-4" /> Ask Aria AI
            </button>
            <button onClick={() => navigate('/leave')} className="flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl px-4 py-2.5 text-sm font-medium text-white transition-all">
              <Calendar className="w-4 h-4" /> Apply Leave
            </button>
          </div>
        </div>
      </div>

      {/* ── Admin KPI cards ── */}
      {isAdmin && stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard label="Total Employees" value={stats.total_employees} sub="Active headcount" icon={Users} grad="bg-gradient-to-br from-blue-500 to-indigo-600" delta={`${stats.attendance_rate}% present`} />
          <KpiCard label="Present Today"   value={stats.present_today}   sub={`${stats.wfh_today} WFH`} icon={CheckCircle2} grad="bg-gradient-to-br from-emerald-500 to-teal-600" />
          <KpiCard label="Pending Leaves"  value={stats.pending_leaves}  sub="Awaiting approval" icon={AlertCircle} grad="bg-gradient-to-br from-amber-500 to-orange-500" />
          <KpiCard label="Monthly Payroll" value={`$${stats.monthly_payroll ? (stats.monthly_payroll / 1000).toFixed(0) + 'K' : '—'}`} sub="Gross estimate" icon={Banknote} grad="bg-gradient-to-br from-violet-500 to-purple-600" />
        </div>
      )}

      {/* ── Main 3-col row ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

        {/* Leave balance with progress bars */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-gray-800 dark:text-white">Leave Balance</h3>
            <button onClick={() => navigate('/leave')} className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5">View all <ChevronRight className="w-3 h-3" /></button>
          </div>
          <div className="space-y-4">
            <ProgressBar label="Annual Leave" value={lb?.remaining_annual ?? 12} max={12}  color="bg-emerald-500" bg="bg-emerald-100 dark:bg-emerald-900/30" sublabel={`${lb?.remaining_annual ?? 12} days left`} />
            <ProgressBar label="Sick Leave"   value={lb?.remaining_sick ?? 5}   max={5}   color="bg-amber-500"   bg="bg-amber-100 dark:bg-amber-900/30"   sublabel={`${lb?.remaining_sick ?? 5} days left`} />
            <ProgressBar label="WFH"          value={lb?.remaining_wfh ?? 15}   max={15}  color="bg-blue-500"    bg="bg-blue-100 dark:bg-blue-900/30"    sublabel={`${lb?.remaining_wfh ?? 15} days left`} />
          </div>
          {summary?.latest_payslip && (
            <div className="mt-5 pt-4 border-t border-gray-100 dark:border-gray-700">
              <p className="text-[10px] text-gray-400 uppercase tracking-wider mb-1">Latest Payslip</p>
              <div className="flex items-center justify-between">
                <p className="text-xl font-bold text-gray-900 dark:text-white">${summary.latest_payslip.net_pay.toLocaleString()}</p>
                <Badge label={summary.latest_payslip.status} variant="success" />
              </div>
              <p className="text-xs text-gray-400 mt-0.5">
                {new Date(summary.latest_payslip.year, summary.latest_payslip.month - 1).toLocaleString('default', { month: 'long', year: 'numeric' })}
              </p>
            </div>
          )}
        </Card>

        {/* Attendance clock */}
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-gray-800 dark:text-white">Today's Attendance</h3>
            <Clock className="w-4 h-4 text-gray-400" />
          </div>
          <div className="flex items-center justify-center mb-4">
            <div className={cn(
              'w-20 h-20 rounded-full flex flex-col items-center justify-center border-4 transition-all',
              clockedIn
                ? 'border-emerald-400 bg-emerald-50 dark:bg-emerald-900/20'
                : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50',
            )}>
              <Activity className={cn('w-6 h-6', clockedIn ? 'text-emerald-500' : 'text-gray-300 dark:text-gray-600')} />
              <span className={cn('text-[10px] font-bold mt-0.5', clockedIn ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-400')}>
                {clockedIn ? (att?.status === 'wfh' ? 'WFH' : 'IN OFFICE') : 'NOT IN'}
              </span>
            </div>
          </div>
          {!clockedIn ? (
            <div className="space-y-2">
              <Btn onClick={() => handleClockIn('present')} loading={clockLoading} className="w-full justify-center py-2.5">
                <LogIn className="w-4 h-4" /> Clock In — Office
              </Btn>
              <Btn variant="secondary" onClick={() => handleClockIn('wfh')} loading={clockLoading} className="w-full justify-center py-2.5">
                Clock In — WFH
              </Btn>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="text-center">
                <p className="text-xs text-gray-500 dark:text-gray-400">Clocked in</p>
                <p className="text-lg font-bold text-gray-900 dark:text-white">
                  {att?.clock_in ? new Date(att.clock_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'}
                </p>
              </div>
              {!att?.clock_out ? (
                <Btn variant="secondary" onClick={handleClockOut} loading={clockLoading} className="w-full justify-center">
                  <LogOut className="w-4 h-4" /> Clock Out
                </Btn>
              ) : (
                <div className="text-center">
                  <p className="text-xs text-gray-500 dark:text-gray-400">Clocked out</p>
                  <p className="text-lg font-bold text-gray-900 dark:text-white">
                    {new Date(att.clock_out).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              )}
            </div>
          )}
        </Card>

        {/* Attendance donut (admin) OR quick actions (employee) */}
        {isAdmin && stats ? (
          <Card className="p-5">
            <h3 className="text-sm font-bold text-gray-800 dark:text-white mb-1">Workforce Today</h3>
            <ReactECharts option={attendanceDonut} style={{ height: 160 }} opts={{ renderer: 'svg' }} />
            <div className="grid grid-cols-2 gap-2 mt-1">
              {[
                { label: 'Present',  value: stats.present_today,    color: 'bg-emerald-500' },
                { label: 'WFH',      value: stats.wfh_today,        color: 'bg-indigo-500' },
                { label: 'On Leave', value: stats.on_leave_today,    color: 'bg-amber-500' },
                { label: 'Absent',   value: absent,                  color: 'bg-red-400' },
              ].map(s => (
                <div key={s.label} className="flex items-center gap-2">
                  <div className={cn('w-2.5 h-2.5 rounded-full flex-shrink-0', s.color)} />
                  <span className="text-xs text-gray-500 dark:text-gray-400">{s.label}</span>
                  <span className="text-xs font-bold text-gray-900 dark:text-white ml-auto">{s.value}</span>
                </div>
              ))}
            </div>
          </Card>
        ) : (
          <Card className="p-5">
            <h3 className="text-sm font-bold text-gray-800 dark:text-white mb-4">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: Calendar, label: 'Apply Leave',   path: '/leave',       bg: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400' },
                { icon: Bot, label: 'Ask Aria',   path: '/chat',        bg: 'bg-violet-50 dark:bg-violet-900/20 text-violet-600 dark:text-violet-400' },
                { icon: Target, label: 'My Goals',  path: '/performance', bg: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400' },
                { icon: TrendingUp,  label: 'Policies',  path: '/policies',    bg: 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400' },
              ].map(a => (
                <button key={a.label} onClick={() => navigate(a.path)}
                  className="flex flex-col items-center gap-2 p-4 rounded-xl border border-gray-100 dark:border-gray-700 hover:shadow-md transition-all hover:-translate-y-0.5">
                  <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', a.bg)}>
                    <a.icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-medium text-gray-700 dark:text-gray-300">{a.label}</span>
                </button>
              ))}
            </div>
          </Card>
        )}
      </div>

      {/* ── Admin charts row ── */}
      {isAdmin && stats && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

          {/* Dept headcount bar */}
          <Card className="p-5 lg:col-span-2">
            <h3 className="text-sm font-bold text-gray-800 dark:text-white mb-4">Headcount by Department</h3>
            <ReactECharts option={deptBar} style={{ height: 180 }} opts={{ renderer: 'svg' }} />
          </Card>

          {/* Attendance rate gauge */}
          <Card className="p-5">
            <h3 className="text-sm font-bold text-gray-800 dark:text-white mb-1">Attendance Rate</h3>
            <ReactECharts option={attGauge} style={{ height: 180 }} opts={{ renderer: 'svg' }} />
            <div className="space-y-2 mt-1">
              <ProgressBar label="Present" value={stats.present_today} max={stats.total_employees} color="bg-emerald-500" bg="bg-emerald-100 dark:bg-emerald-900/30" />
              <ProgressBar label="WFH"     value={stats.wfh_today}     max={stats.total_employees} color="bg-indigo-500"  bg="bg-indigo-100 dark:bg-indigo-900/30" />
            </div>
          </Card>
        </div>
      )}

      {/* ── AI Analytics (super_admin only) ── */}
      {user?.role === 'super_admin' && aiInsights && (
        <Card className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">AI Analytics</h3>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300 font-semibold ml-auto">Super Admin</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <AIInsightCard title="Workforce Health" insights={aiInsights.workforce} color="blue" />
            <AIInsightCard title="Risk Alerts"      insights={aiInsights.risk}      color="amber" />
            <AIInsightCard title="Payroll Summary"  insights={aiInsights.payroll}   color="green" />
          </div>
        </Card>
      )}

      {/* ── Celebrations widget ── */}
      <CelebrationsWidget />

      {/* ── Bottom row: Quick actions (admin) + Announcements ── */}
      <div className={cn('grid gap-5', isAdmin ? 'grid-cols-1 lg:grid-cols-3' : 'grid-cols-1')}>

        {/* Quick actions — admin only */}
        {isAdmin && (
          <Card className="p-5">
            <h3 className="text-sm font-bold text-gray-800 dark:text-white mb-4">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: Calendar, label: 'Apply Leave',   path: '/leave',       bg: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600' },
                { icon: Bot, label: 'Ask Aria',  path: '/chat',        bg: 'bg-violet-50 dark:bg-violet-900/20 text-violet-600' },
                { icon: Users,   label: 'Employees', path: '/employees',   bg: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600' },
                { icon: TrendingUp,  label: 'Policies',  path: '/policies',    bg: 'bg-amber-50 dark:bg-amber-900/20 text-amber-600' },
              ].map(a => (
                <button key={a.label} onClick={() => navigate(a.path)}
                  className="flex flex-col items-center gap-2 p-3 rounded-xl border border-gray-100 dark:border-gray-700 hover:shadow-md transition-all hover:-translate-y-0.5">
                  <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center', a.bg)}>
                    <a.icon className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-medium text-gray-700 dark:text-gray-300">{a.label}</span>
                </button>
              ))}
            </div>
          </Card>
        )}

        {/* Announcements */}
        <Card className={cn('p-5', isAdmin ? 'lg:col-span-2' : '')}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-blue-500" />
              <h3 className="text-sm font-bold text-gray-800 dark:text-white">Announcements</h3>
            </div>
            {isAdmin && (
              <Btn variant="ghost" className="text-xs py-1 px-2" onClick={() => setShowAnnModal(true)}>
                <Plus className="w-3.5 h-3.5" /> Post
              </Btn>
            )}
          </div>
          {announcements.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">No announcements yet</p>
          ) : (
            <div className="space-y-2">
              {announcements.map(a => {
                const s = a.priority === 'urgent' ? 'border-red-400 bg-red-50 dark:bg-red-900/10'
                        : a.priority === 'high'   ? 'border-amber-400 bg-amber-50 dark:bg-amber-900/10'
                        : 'border-blue-300 bg-blue-50/60 dark:bg-blue-900/10';
                return (
                  <div key={a.id} className={cn('border-l-4 rounded-r-xl px-4 py-3', s)}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">{a.title}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{a.content}</p>
                        <p className="text-[10px] text-gray-400 mt-1">{a.author?.full_name || 'HR'} · {new Date(a.created_at).toLocaleDateString()}</p>
                      </div>
                      {isAdmin && (
                        <button onClick={() => handleDeleteAnn(a.id)} className="p-1 text-gray-300 hover:text-red-500 transition-colors flex-shrink-0">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Post announcement modal */}
      <Modal open={showAnnModal} onClose={() => setShowAnnModal(false)} title="Post Announcement" size="md">
        <form id="ann-form" onSubmit={handlePostAnnouncement} className="space-y-4">
          <Input label="Title" value={annForm.title} onChange={e => setAnnForm(p => ({ ...p, title: e.target.value }))} required />
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Content</label>
            <textarea value={annForm.content} onChange={e => setAnnForm(p => ({ ...p, content: e.target.value }))} rows={4} required
              placeholder="Announcement details..."
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Priority</label>
            <select value={annForm.priority} onChange={e => setAnnForm(p => ({ ...p, priority: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm">
              <option value="normal">Normal</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
        </form>
        <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-gray-100 dark:border-gray-800">
          <Btn variant="secondary" onClick={() => setShowAnnModal(false)}>Cancel</Btn>
          <Btn loading={annSaving} type="submit" form="ann-form">Post</Btn>
        </div>
      </Modal>
    </div>
  );
}
