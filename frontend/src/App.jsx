import { useState, useEffect, useRef, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate, NavLink, useLocation, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Bot, Users, CalendarDays, Clock, Banknote, BookOpen,
  ShieldCheck, Bell, Search, Sun, Moon, LogOut, ChevronLeft, ChevronRight,
  Menu, X, Target, FileText, Building, GitBranch, Network, ClipboardList,
  UserCog, ArrowRight, ChevronDown, Briefcase, Receipt, Monitor, BarChart2,
} from 'lucide-react';
import { employeeApi } from './api/client.js';
import { ThemeProvider, useTheme } from './hooks/useTheme.jsx';
import { AuthProvider, useAuth } from './hooks/useAuth.jsx';
import { Avatar, useToast, cn } from './components/UI.jsx';
import { useNotifications } from './hooks/useNotifications.jsx';
import LoginPage from './pages/Login.jsx';
import LandingPage from './pages/Landing.jsx';
import Dashboard from './pages/Dashboard.jsx';
import ChatPage from './pages/Chat.jsx';
import { LeavePage, PayrollPage, EmployeesPage, PoliciesPage, AttendancePage, AdminPage, ProfilePage } from './pages/AllPages.jsx';
import { EmployeeFilesPage } from './pages/EmployeeFiles.jsx';
import { OrganizationFilesPage } from './pages/OrganizationFiles.jsx';
import { TeamManagementPage } from './pages/TeamManagement.jsx';
import PerformancePage from './pages/Performance.jsx';
import OrgChartPage from './pages/OrgChart.jsx';
import AuditLogsPage from './pages/AuditLogs.jsx';
import OnboardingPage from './pages/Onboarding.jsx';
import RecruitmentPage from './pages/Recruitment.jsx';
import ExpensesPage from './pages/Expenses.jsx';
import AssetsPage from './pages/Assets.jsx';
import TimesheetsPage from './pages/Timesheets.jsx';
import HolidayCalendarPage from './pages/HolidayCalendar.jsx';
import ReportsPage from './pages/Reports.jsx';
import './styles/global.css';

const NAV_GROUPS = [
  {
    label: 'Main',
    items: [
      { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
      { path: '/chat',      icon: Bot,             label: 'AI Assistant', badge: 'AI' },
    ],
  },
  {
    label: 'HR Modules',
    items: [
      { path: '/employees',      icon: Users,        label: 'Employees'    },
      { path: '/team',           icon: GitBranch,    label: 'My Team'      },
      { path: '/org-chart',      icon: Network,      label: 'Org Chart'    },
      { path: '/employee-files', icon: FileText,     label: 'My Files'     },
      { path: '/onboarding',     icon: UserCog,      label: 'Onboarding'   },
      { path: '/leave',          icon: CalendarDays, label: 'Leave'        },
      { path: '/attendance',     icon: Clock,        label: 'Attendance'   },
      { path: '/payroll',        icon: Banknote,     label: 'Payroll'      },
      { path: '/performance',    icon: Target,       label: 'Performance'  },
      { path: '/policies',       icon: BookOpen,     label: 'Policies'     },
      { path: '/org-files',      icon: Building,     label: 'Organization' },
      { path: '/recruitment',    icon: Briefcase,    label: 'Recruitment'  },
      { path: '/expenses',       icon: Receipt,      label: 'Expenses'     },
      { path: '/assets',         icon: Monitor,      label: 'Assets'       },
      { path: '/timesheets',     icon: Clock,        label: 'Timesheets'   },
      { path: '/holidays',       icon: CalendarDays, label: 'Holidays'     },
    ],
  },
  {
    label: 'Administration',
    adminOnly: true,
    items: [
      { path: '/admin',      icon: ShieldCheck,   label: 'Admin Panel' },
      { path: '/audit-logs', icon: ClipboardList, label: 'Audit Logs'  },
      { path: '/reports',    icon: BarChart2,     label: 'Reports'     },
    ],
  },
];

const PAGE_ICON_MAP = {
  '/dashboard':      LayoutDashboard,
  '/chat':           Bot,
  '/employees':      Users,
  '/org-chart':      Network,
  '/leave':          CalendarDays,
  '/attendance':     Clock,
  '/payroll':        Banknote,
  '/performance':    Target,
  '/policies':       BookOpen,
  '/admin':          ShieldCheck,
  '/audit-logs':     ClipboardList,
  '/onboarding':     UserCog,
  '/team':           GitBranch,
  '/employee-files': FileText,
  '/org-files':      Building,
  '/recruitment':    Briefcase,
  '/expenses':       Receipt,
  '/assets':         Monitor,
  '/timesheets':     Clock,
  '/holidays':       CalendarDays,
  '/reports':        BarChart2,
};

const PAGE_TITLE = {
  '/dashboard':      'Dashboard',
  '/chat':           'AI Assistant — Aria',
  '/employees':      'Employees',
  '/org-chart':      'Organization Chart',
  '/leave':          'Leave Management',
  '/attendance':     'Attendance',
  '/payroll':        'Payroll',
  '/performance':    'Performance',
  '/policies':       'Policy Knowledge Base',
  '/admin':          'Admin Panel',
  '/audit-logs':     'Audit Logs',
  '/onboarding':     'Onboarding & Offboarding',
  '/team':           'My Team',
  '/employee-files': 'My Files',
  '/org-files':      'Organization',
  '/recruitment':    'Recruitment',
  '/expenses':       'Expenses',
  '/assets':         'Asset Management',
  '/timesheets':     'Timesheets',
  '/holidays':       'Holiday Calendar',
  '/reports':        'Reports & Analytics',
};

// ── Sidebar ───────────────────────────────────────────────────────────────────
function Sidebar({ collapsed, setCollapsed, onClose, isMobile }) {
  const { user, logout, isAdmin } = useAuth();
  const { isDark } = useTheme();
  const location = useLocation();

  const initials = user?.avatar_initials || (user?.name ? user.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : 'U');
  const firstName = user?.name?.split(' ')[0] || 'User';

  // Theme-aware class helpers
  const s = {
    bg:          isDark ? 'bg-[#0d1117] border-white/[0.05]'          : 'bg-white border-gray-200',
    logoBorder:  isDark ? 'border-white/[0.06]'                       : 'border-gray-100',
    logoText:    isDark ? 'text-white'                                 : 'text-gray-900',
    logoSub:     isDark ? 'text-slate-500'                            : 'text-gray-400',
    iconBtn:     isDark ? 'text-slate-500 hover:text-slate-200 hover:bg-white/[0.06]' : 'text-gray-400 hover:text-gray-700 hover:bg-gray-100',
    groupSep:    isDark ? 'border-white/[0.05]'                       : 'border-gray-100',
    groupLabel:  isDark ? 'text-slate-500'                            : 'text-gray-400',
    navActive:   isDark ? 'bg-blue-500/[0.12] text-blue-400'          : 'bg-blue-50 text-blue-600',
    navInactive: isDark ? 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.05]' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100',
    badge:       isDark ? 'bg-violet-500/20 text-violet-400 border-violet-500/20' : 'bg-violet-100 text-violet-600 border-violet-200',
    footerBorder:isDark ? 'border-white/[0.05]'                       : 'border-gray-100',
    userName:    isDark ? 'text-white'                                 : 'text-gray-900',
    userRole:    isDark ? 'text-slate-500'                            : 'text-gray-400',
    logoutBtn:   isDark ? 'text-slate-500 hover:text-red-400 hover:bg-red-500/[0.08]' : 'text-gray-400 hover:text-red-500 hover:bg-red-50',
  };

  return (
    <aside className={cn(
      'flex flex-col h-full border-r transition-all duration-200 overflow-hidden',
      s.bg,
      collapsed && !isMobile ? 'w-[68px]' : 'w-[240px]',
    )}>

      {/* Logo */}
      <div className={cn('flex items-center h-14 px-4 border-b flex-shrink-0 gap-3', s.logoBorder)}>
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0 shadow-lg shadow-blue-500/20">
          P
        </div>
        {(!collapsed || isMobile) && (
          <div className="flex-1 min-w-0">
            <div className={cn('text-[13px] font-bold leading-tight truncate', s.logoText)}>PeopleStack</div>
            <div className={cn('text-[10px] leading-tight', s.logoSub)}>Modern HR & Workforce Platform</div>
          </div>
        )}
        {isMobile ? (
          <button onClick={onClose} className={cn('p-1.5 rounded-lg transition-colors ml-auto flex-shrink-0', s.iconBtn)}>
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button onClick={() => setCollapsed(c => !c)} className={cn('p-1.5 rounded-lg transition-colors ml-auto flex-shrink-0', s.iconBtn)}>
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Nav groups */}
      <nav className="flex-1 py-2 overflow-y-auto sidebar-scroll">
        {NAV_GROUPS.filter(g => !g.adminOnly || isAdmin).map((group, gi) => (
          <div key={group.label}>
            {gi > 0 && (
              collapsed && !isMobile
                ? <div className={cn('mx-3 my-1 border-t', s.groupSep)} />
                : <div className={cn('px-4 pt-3 pb-1 text-[10px] font-semibold uppercase tracking-widest', s.groupLabel)}>{group.label}</div>
            )}
            {gi === 0 && (!collapsed || isMobile) && (
              <div className={cn('px-4 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-widest', s.groupLabel)}>{group.label}</div>
            )}

            <div className="px-2 space-y-0.5">
              {group.items.map(item => {
                const active = location.pathname === item.path;
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={isMobile ? onClose : undefined}
                    title={collapsed && !isMobile ? item.label : ''}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] transition-all duration-150 relative',
                      collapsed && !isMobile ? 'justify-center' : '',
                      active ? cn(s.navActive, 'font-semibold') : cn(s.navInactive, 'font-medium'),
                    )}
                  >
                    {active && !collapsed && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-4 bg-blue-500 rounded-full" />
                    )}
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    {(!collapsed || isMobile) && (
                      <>
                        <span className="flex-1 truncate">{item.label}</span>
                        {item.badge && (
                          <span className={cn('text-[9px] font-bold border px-1.5 py-0.5 rounded-full flex-shrink-0', s.badge)}>
                            {item.badge}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* User footer */}
      <div className={cn('border-t p-3 flex-shrink-0', s.footerBorder)}>
        <div className={cn('flex items-center gap-2.5', collapsed && !isMobile ? 'justify-center' : '')}>
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
            {initials}
          </div>
          {(!collapsed || isMobile) && (
            <>
              <div className="flex-1 min-w-0">
                <div className={cn('text-[13px] font-semibold truncate', s.userName)}>{user?.name || firstName}</div>
                <div className={cn('text-[10px] capitalize truncate', s.userRole)}>{user?.role?.replace('_', ' ')}</div>
              </div>
              <button
                onClick={logout}
                className={cn('p-1.5 rounded-lg transition-colors ml-auto flex-shrink-0', s.logoutBtn)}
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </aside>
  );
}

// ── Quick Search (Cmd+K command palette) ──────────────────────────────────────
const PAGES = [
  { label: 'Dashboard',        path: '/dashboard',      icon: LayoutDashboard, hint: 'Home'          },
  { label: 'Employees',        path: '/employees',      icon: Users,           hint: 'Directory'     },
  { label: 'Org Chart',        path: '/org-chart',      icon: Network,         hint: 'Hierarchy'     },
  { label: 'Leave Management', path: '/leave',          icon: CalendarDays,    hint: 'Requests'      },
  { label: 'Attendance',       path: '/attendance',     icon: Clock,           hint: 'Track'         },
  { label: 'Payroll',          path: '/payroll',        icon: Banknote,        hint: 'Payslips'      },
  { label: 'Performance',      path: '/performance',    icon: Target,          hint: 'Goals & KPIs'  },
  { label: 'Policies',         path: '/policies',       icon: BookOpen,        hint: 'Knowledge base'},
  { label: 'AI Assistant',     path: '/chat',           icon: Bot,             hint: 'Ask Aria'      },
  { label: 'Onboarding',       path: '/onboarding',     icon: UserCog,         hint: 'Transitions'   },
  { label: 'Admin Panel',      path: '/admin',          icon: ShieldCheck,     hint: 'Admin only'    },
  { label: 'Audit Logs',       path: '/audit-logs',     icon: ClipboardList,   hint: 'Activity log'  },
  { label: 'My Team',          path: '/team',           icon: GitBranch,       hint: 'Team'          },
  { label: 'My Files',         path: '/employee-files', icon: FileText,        hint: 'Files'         },
  { label: 'Organization',     path: '/org-files',      icon: Building,        hint: 'Docs'          },
  { label: 'Recruitment',      path: '/recruitment',    icon: Briefcase,       hint: 'Jobs & Hiring' },
  { label: 'Expenses',         path: '/expenses',       icon: Receipt,         hint: 'Claims'        },
  { label: 'Assets',           path: '/assets',         icon: Monitor,         hint: 'Equipment'     },
  { label: 'Timesheets',       path: '/timesheets',     icon: Clock,           hint: 'Hours'         },
  { label: 'Holiday Calendar', path: '/holidays',       icon: CalendarDays,    hint: 'Company holidays' },
  { label: 'Reports',          path: '/reports',        icon: BarChart2,       hint: 'Analytics'     },
];

function QuickSearch({ open, onClose }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef();
  const listRef = useRef();

  useEffect(() => {
    if (open) { setQuery(''); setCursor(0); setTimeout(() => inputRef.current?.focus(), 50); }
  }, [open]);

  useEffect(() => {
    if (!query.trim()) { setEmployees([]); return; }
    setLoading(true);
    const t = setTimeout(() => {
      employeeApi.list({ search: query }).then(setEmployees).catch(() => setEmployees([])).finally(() => setLoading(false));
    }, 200);
    return () => clearTimeout(t);
  }, [query]);

  const q = query.toLowerCase();
  const pageResults = query ? PAGES.filter(p => p.label.toLowerCase().includes(q) || p.hint.toLowerCase().includes(q)) : PAGES.slice(0, 6);
  const empResults  = employees.slice(0, 5);
  const allResults  = [
    ...pageResults.map(p => ({ type: 'page', ...p })),
    ...empResults.map(e  => ({ type: 'emp', label: e.full_name, sub: e.job_title || e.email, id: e.id, dept: e.department?.name, initials: e.avatar_initials })),
  ];

  const select = useCallback(item => {
    if (item.type === 'page') navigate(item.path);
    else navigate('/employees');
    onClose();
  }, [navigate, onClose]);

  useEffect(() => { setCursor(0); }, [query]);

  const handleKey = e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setCursor(c => Math.min(c + 1, allResults.length - 1)); }
    if (e.key === 'ArrowUp')   { e.preventDefault(); setCursor(c => Math.max(c - 1, 0)); }
    if (e.key === 'Enter')     { if (allResults[cursor]) select(allResults[cursor]); }
    if (e.key === 'Escape')    { onClose(); }
  };

  useEffect(() => {
    const el = listRef.current?.children[cursor];
    el?.scrollIntoView({ block: 'nearest' });
  }, [cursor]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[10vh]" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <div
        className="relative w-full max-w-xl mx-4 bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Input */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-gray-100 dark:border-gray-800">
          <Search className="w-4 h-4 text-gray-400 flex-shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Search pages, employees..."
            className="flex-1 bg-transparent outline-none text-gray-900 dark:text-white text-sm placeholder-gray-400 dark:placeholder-gray-500"
          />
          {loading && <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin flex-shrink-0" />}
          <kbd className="text-[10px] text-gray-400 bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded font-mono flex-shrink-0 border border-gray-200 dark:border-gray-700">Esc</kbd>
        </div>

        {/* Results */}
        <div ref={listRef} className="max-h-[420px] overflow-y-auto py-2">
          {allResults.length === 0 && query && !loading && (
            <p className="text-center text-sm text-gray-400 py-8">No results for "{query}"</p>
          )}

          {/* Page section */}
          {pageResults.length > 0 && (
            <>
              <p className="px-4 pt-1 pb-1.5 text-[10px] font-bold text-gray-400 dark:text-gray-600 uppercase tracking-widest">
                {query ? 'Pages' : 'Quick Navigation'}
              </p>
              {pageResults.map((item, i) => {
                const idx = i;
                const Icon = item.icon;
                return (
                  <button
                    key={item.path}
                    onClick={() => select({ type: 'page', ...item })}
                    className={cn(
                      'w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors',
                      cursor === idx
                        ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300'
                        : 'hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300',
                    )}
                  >
                    <div className={cn('w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0', cursor === idx ? 'bg-blue-100 dark:bg-blue-900/40' : 'bg-gray-100 dark:bg-gray-800')}>
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{item.label}</p>
                    </div>
                    <span className="text-xs text-gray-400 flex-shrink-0">{item.hint}</span>
                    {cursor === idx && <ArrowRight className="w-3.5 h-3.5 flex-shrink-0 text-blue-400" />}
                  </button>
                );
              })}
            </>
          )}

          {/* Employees section */}
          {empResults.length > 0 && (
            <>
              <p className="px-4 pt-3 pb-1.5 text-[10px] font-bold text-gray-400 dark:text-gray-600 uppercase tracking-widest">Employees</p>
              {empResults.map((emp, i) => {
                const idx = pageResults.length + i;
                return (
                  <button
                    key={emp.id}
                    onClick={() => select({ type: 'emp', id: emp.id })}
                    className={cn(
                      'w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors',
                      cursor === idx
                        ? 'bg-blue-50 dark:bg-blue-900/20'
                        : 'hover:bg-gray-50 dark:hover:bg-gray-800',
                    )}
                  >
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0">
                      {emp.avatar_initials || '?'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{emp.full_name}</p>
                      <p className="text-xs text-gray-400 truncate">{emp.job_title || emp.email}</p>
                    </div>
                    {emp.department?.name && (
                      <span className="text-xs text-gray-400 flex-shrink-0">{emp.department.name}</span>
                    )}
                    {cursor === idx && <ArrowRight className="w-3.5 h-3.5 flex-shrink-0 text-blue-400" />}
                  </button>
                );
              })}
            </>
          )}
        </div>

        {/* Footer hints */}
        <div className="flex items-center gap-4 px-4 py-2.5 border-t border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
          <span className="text-[10px] text-gray-400 flex items-center gap-1"><kbd className="font-mono bg-white dark:bg-gray-700 px-1 rounded border border-gray-200 dark:border-gray-600">↑↓</kbd> navigate</span>
          <span className="text-[10px] text-gray-400 flex items-center gap-1"><kbd className="font-mono bg-white dark:bg-gray-700 px-1 rounded border border-gray-200 dark:border-gray-600">↵</kbd> open</span>
          <span className="text-[10px] text-gray-400 flex items-center gap-1"><kbd className="font-mono bg-white dark:bg-gray-700 px-1 rounded border border-gray-200 dark:border-gray-600">Esc</kbd> close</span>
        </div>
      </div>
    </div>
  );
}

// ── Floating Aria button ──────────────────────────────────────────────────────
function FloatingAria() {
  const navigate = useNavigate();
  const location = useLocation();
  if (location.pathname === '/chat') return null;
  return (
    <button
      onClick={() => navigate('/chat')}
      title="Ask Aria AI"
      className="fixed bottom-6 right-6 z-40 flex items-center gap-2.5 bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white pl-3.5 pr-4 py-3 rounded-2xl shadow-xl shadow-blue-600/20 hover:shadow-blue-600/35 hover:shadow-2xl transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[.97] group"
    >
      <div className="relative">
        <Bot className="w-5 h-5" />
        <span className="absolute -top-1 -right-1 w-2 h-2 bg-emerald-400 rounded-full ring-2 ring-white dark:ring-violet-700 animate-pulse" />
      </div>
      <span className="text-[13px] font-bold">Ask Aria</span>
    </button>
  );
}

// ── App Shell ─────────────────────────────────────────────────────────────────
function AppShell() {
  const { isDark, toggleTheme } = useTheme();
  const { user } = useAuth();
  const toast = useToast();
  const { list: notifs, unreadCount, markRead } = useNotifications();
  const [collapsed, setCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const notifRef = useRef();
  const profileRef = useRef();
  const location = useLocation();

  useEffect(() => {
    const update = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  useEffect(() => {
    const handler = e => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const handler = e => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setSearchOpen(o => !o); }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  const pageTitle = PAGE_TITLE[location.pathname] || 'Dashboard';
  const PageIcon = PAGE_ICON_MAP[location.pathname] || LayoutDashboard;

  const firstName = user?.name?.split(' ')[0] || 'User';
  const initials = user?.avatar_initials || (user?.name ? user.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : 'U');

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Desktop sidebar */}
      {!isMobile && (
        <div
          className="flex-shrink-0 h-full"
          style={{ width: collapsed ? 68 : 240, transition: 'width .2s' }}
        >
          <div
            className="fixed top-0 left-0 h-full z-30"
            style={{ width: collapsed ? 68 : 240, transition: 'width .2s' }}
          >
            <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} isMobile={false} />
          </div>
        </div>
      )}

      {/* Mobile sidebar overlay */}
      {isMobile && mobileOpen && (
        <>
          <div className="fixed inset-0 bg-black/50 z-40" onClick={() => setMobileOpen(false)} />
          <div className="fixed left-0 top-0 h-full z-50 w-[240px] shadow-2xl">
            <Sidebar collapsed={false} setCollapsed={setCollapsed} isMobile onClose={() => setMobileOpen(false)} />
          </div>
        </>
      )}

      {/* Main content column */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-slate-50/50 dark:bg-gray-950">

        {/* ── Header ── */}
        <header className="h-14 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-5 flex items-center gap-3 flex-shrink-0 z-20 shadow-sm">

          {/* Left: mobile menu + page icon + title */}
          <div className="flex-1 flex items-center gap-3 min-w-0">
            {isMobile && (
              <button
                onClick={() => setMobileOpen(true)}
                className="p-2 rounded-lg text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex-shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}
            <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/50 flex items-center justify-center flex-shrink-0">
              <PageIcon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            </div>
            <h1 className="text-[15px] font-bold text-gray-900 dark:text-white truncate">{pageTitle}</h1>
          </div>

          {/* Right: search + theme + notifications + divider + profile */}
          <div className="flex items-center gap-1">

            {/* Search pill */}
            <button
              onClick={() => setSearchOpen(true)}
              className="hidden md:flex items-center gap-2 bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700/60 rounded-xl px-3 py-2 w-44 hover:border-blue-300 dark:hover:border-blue-700 transition-colors cursor-pointer group"
            >
              <Search className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500 group-hover:text-blue-500 transition-colors flex-shrink-0" />
              <span className="text-xs text-gray-400 dark:text-gray-500 flex-1 text-left">Search...</span>
              <kbd className="text-[9px] bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 px-1 py-0.5 rounded font-mono text-gray-300 dark:text-gray-500">⌘K</kbd>
            </button>

            <QuickSearch open={searchOpen} onClose={() => setSearchOpen(false)} />

            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Notifications */}
            <div ref={notifRef} className="relative">
              <button
                onClick={() => setNotifOpen(o => !o)}
                className="relative p-2 rounded-lg text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center ring-2 ring-white dark:ring-gray-900">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-12 w-80 max-h-[420px] overflow-y-auto bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-xl z-50 bounce-in overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-gray-100 dark:border-gray-800 flex items-center gap-2 sticky top-0 bg-white dark:bg-gray-900">
                    <Bell className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                    <span className="text-sm font-bold text-gray-900 dark:text-white flex-1">Notifications</span>
                    {unreadCount > 0 && (
                      <span className="text-[11px] bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 px-2 py-0.5 rounded-full font-semibold border border-red-100 dark:border-red-800">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  {notifs.length === 0 ? (
                    <div className="px-4 py-10 text-center text-sm text-gray-400">
                      <Bell className="w-8 h-8 text-gray-200 dark:text-gray-700 mx-auto mb-2" />
                      <p>No notifications</p>
                    </div>
                  ) : notifs.map(n => (
                    <div
                      key={n.id}
                      className={cn(
                        'px-4 py-3 border-b border-gray-50 dark:border-gray-800/60 flex items-start gap-3 last:border-0',
                        !n.is_read && 'bg-blue-50/40 dark:bg-blue-900/10',
                      )}
                    >
                      <div className={cn('w-1.5 h-1.5 rounded-full mt-2 flex-shrink-0', n.is_read ? 'bg-gray-200 dark:bg-gray-700' : 'bg-blue-500')} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{n.message}</p>
                        {!n.is_read && (
                          <button
                            onClick={() => markRead(n.id)}
                            className="text-[11px] text-blue-600 dark:text-blue-400 mt-1 hover:underline font-medium"
                          >
                            Mark as read
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Divider */}
            <div className="w-px h-5 bg-gray-200 dark:bg-gray-700 mx-1.5" />

            {/* Profile */}
            <div ref={profileRef} className="relative">
              <button
                onClick={() => setProfileOpen(o => !o)}
                className="flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                {/* Gradient avatar */}
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center text-white text-[11px] font-bold flex-shrink-0">
                  {initials}
                </div>
                <span className="hidden sm:block text-[13px] font-semibold text-gray-700 dark:text-gray-300">
                  {firstName}
                </span>
                <ChevronDown className="w-3 h-3 text-gray-400 hidden lg:block" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-12 w-80 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-xl z-50 overflow-hidden bounce-in">
                  <ProfilePage compact onClose={() => setProfileOpen(false)} />
                </div>
              )}
            </div>
          </div>
        </header>

        {/* ── Page content ── */}
        <main className="flex-1 overflow-y-auto p-8 page-fade-in">
          <Outlet />
        </main>

        <toast.Toasts />
      </div>

      <FloatingAria />
    </div>
  );
}

// ── Route guards ──────────────────────────────────────────────────────────────
function ProtectedRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/landing" replace />;
}

function AdminRoute({ children }) {
  const { user, isAdmin } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/dashboard" replace />;
  return children;
}

function RootRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/landing" element={user ? <Navigate to="/dashboard" replace /> : <LandingPage />} />
      <Route path="/login"   element={user ? <Navigate to="/dashboard" replace /> : <LoginPage />} />
      <Route
        path="/"
        element={<ProtectedRoute><AppShell /></ProtectedRoute>}
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard"      element={<Dashboard />} />
        <Route path="chat"           element={<ChatPage />} />
        <Route path="employees"      element={<EmployeesPage />} />
        <Route path="team"           element={<TeamManagementPage />} />
        <Route path="org-chart"      element={<OrgChartPage />} />
        <Route path="employee-files" element={<EmployeeFilesPage />} />
        <Route path="leave"          element={<LeavePage />} />
        <Route path="attendance"     element={<AttendancePage />} />
        <Route path="payroll"        element={<PayrollPage />} />
        <Route path="performance"    element={<PerformancePage />} />
        <Route path="policies"       element={<PoliciesPage />} />
        <Route path="org-files"      element={<OrganizationFilesPage />} />
        <Route path="admin"          element={<AdminRoute><AdminPage /></AdminRoute>} />
        <Route path="audit-logs"     element={<AdminRoute><AuditLogsPage /></AdminRoute>} />
        <Route path="onboarding"     element={<OnboardingPage />} />
        <Route path="recruitment"    element={<RecruitmentPage />} />
        <Route path="expenses"       element={<ExpensesPage />} />
        <Route path="assets"         element={<AssetsPage />} />
        <Route path="timesheets"     element={<TimesheetsPage />} />
        <Route path="holidays"       element={<HolidayCalendarPage />} />
        <Route path="reports"        element={<AdminRoute><ReportsPage /></AdminRoute>} />
      </Route>
      <Route path="*" element={user ? <Navigate to="/dashboard" replace /> : <Navigate to="/landing" replace />} />
    </Routes>
  );
}

// ── Root ──────────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <RootRoutes />
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
