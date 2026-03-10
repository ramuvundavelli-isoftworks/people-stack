import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

// ── Animated background orbs ──────────────────────────────────────────────────
function Orbs() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <div className="absolute -top-40 -left-20 w-[600px] h-[600px] rounded-full bg-blue-600/25 blur-[120px] animate-pulse" style={{ animationDuration: '5s' }} />
      <div className="absolute top-[35%] -right-20 w-[450px] h-[450px] rounded-full bg-violet-600/20 blur-[120px] animate-pulse" style={{ animationDuration: '7s', animationDelay: '1.5s' }} />
      <div className="absolute bottom-0 left-[25%] w-[400px] h-[400px] rounded-full bg-indigo-500/20 blur-[120px] animate-pulse" style={{ animationDuration: '6s', animationDelay: '3s' }} />
    </div>
  );
}

function DotGrid() {
  return (
    <div
      className="absolute inset-0 opacity-[0.04] pointer-events-none"
      style={{
        backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.7) 1px, transparent 1px)',
        backgroundSize: '36px 36px',
      }}
    />
  );
}

// ── Navbar ─────────────────────────────────────────────────────────────────────
// Uses white text over hero (dark bg), flips to dark text after scroll
function Navbar({ onLogin }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 60);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  const dark = scrolled; // when scrolled the bg is white → need dark text

  return (
    <nav className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
      scrolled
        ? 'bg-white/90 backdrop-blur-xl border-b border-gray-200/60 shadow-sm'
        : 'bg-transparent'
    }`}>
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">

        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shadow-lg shadow-blue-500/30 ring-2 ring-white/20">
            <span className="text-white font-black text-base select-none">P</span>
          </div>
          <div>
            <p className={`font-black text-[15px] leading-none transition-colors duration-300 ${dark ? 'text-gray-900' : 'text-white'}`}>
              PeopleStack
            </p>
            <p className={`text-[10px] leading-none mt-0.5 transition-colors duration-300 ${dark ? 'text-gray-400' : 'text-blue-200/70'}`}>
              Modern HR Platform
            </p>
          </div>
        </div>

        {/* Nav links */}
        <div className="hidden md:flex items-center gap-1">
          {[
            { label: 'Features', id: 'features' },
            { label: 'Modules',  id: 'modules'  },
            { label: 'Demo',     id: 'demo'      },
          ].map(({ label, id }) => (
            <a
              key={id}
              href={`#${id}`}
              className={`text-[13px] font-medium px-4 py-2 rounded-xl transition-all duration-200 ${
                dark
                  ? 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                  : 'text-white/70 hover:text-white hover:bg-white/10'
              }`}
            >
              {label}
            </a>
          ))}
        </div>

        {/* CTA */}
        <button
          onClick={onLogin}
          className={`flex items-center gap-2 text-[13px] font-bold px-4 py-2.5 rounded-xl transition-all duration-200 hover:-translate-y-0.5 ${
            scrolled
              ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40'
              : 'bg-white text-gray-900 shadow-xl hover:shadow-2xl'
          }`}
        >
          Sign In
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
        </button>
      </div>
    </nav>
  );
}

// ── Reusable components ───────────────────────────────────────────────────────
function StatCard({ value, label }) {
  return (
    <div className="flex flex-col items-center gap-1 px-6 py-4 bg-white/[0.1] backdrop-blur-sm rounded-2xl border border-white/[0.15] min-w-[110px]">
      <span className="text-[28px] font-black text-white tracking-tight">{value}</span>
      <span className="text-[11px] text-blue-200/70 font-medium text-center leading-tight">{label}</span>
    </div>
  );
}

function ModuleCard({ icon, title, desc, badge }) {
  return (
    <div className="group relative bg-white border border-gray-100 rounded-2xl p-5 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-500/6 transition-all duration-300 hover:-translate-y-1.5">
      <div className="flex items-start justify-between mb-4">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center group-hover:from-blue-100 group-hover:to-indigo-200 transition-colors">
          {icon}
        </div>
        {badge && (
          <span className={`text-[9px] font-bold px-2 py-1 rounded-full border ${
            badge === 'AI'
              ? 'bg-violet-50 text-violet-600 border-violet-200'
              : 'bg-orange-50 text-orange-600 border-orange-200'
          }`}>
            {badge}
          </span>
        )}
      </div>
      <h3 className="text-[13px] font-bold text-gray-900 mb-1.5">{title}</h3>
      <p className="text-[12px] text-gray-400 leading-relaxed">{desc}</p>
    </div>
  );
}

function DemoAccountCard({ initials, name, role, badge, grad, tagColor, onLogin }) {
  return (
    <button
      onClick={onLogin}
      className="group w-full flex items-center gap-4 bg-white border border-gray-100 rounded-2xl p-4 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-500/8 transition-all duration-200 text-left hover:-translate-y-0.5"
    >
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-white font-black text-sm flex-shrink-0 shadow-lg ${grad}`}>
        {initials}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-bold text-[14px] text-gray-900">{name}</p>
        <p className="text-[12px] text-gray-400 truncate mt-0.5">{role}</p>
      </div>
      <div className="flex items-center gap-2.5 flex-shrink-0">
        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${tagColor}`}>
          {badge}
        </span>
        <div className="w-7 h-7 rounded-xl bg-gray-50 group-hover:bg-blue-500 flex items-center justify-center transition-colors">
          <svg className="w-3.5 h-3.5 text-gray-400 group-hover:text-white group-hover:translate-x-0.5 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </div>
      </div>
    </button>
  );
}

function StepCard({ step, emoji, title, desc }) {
  return (
    <div className="relative bg-white border border-gray-100 rounded-2xl p-7 hover:border-blue-100 hover:shadow-lg hover:shadow-blue-500/5 transition-all duration-300">
      <div className="flex items-center gap-3 mb-5">
        <span className="text-[11px] font-black text-blue-400 tracking-[0.2em] uppercase">{step}</span>
        <div className="flex-1 h-px bg-gray-100" />
        <span className="text-2xl">{emoji}</span>
      </div>
      <h3 className="font-bold text-[15px] text-gray-900 mb-2">{title}</h3>
      <p className="text-[13px] text-gray-400 leading-relaxed">{desc}</p>
    </div>
  );
}

// ── Icons ─────────────────────────────────────────────────────────────────────
const Ico = {
  users:    <svg className="w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0" /></svg>,
  cal:      <svg className="w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>,
  money:    <svg className="w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  clock:    <svg className="w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  target:   <svg className="w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  bot:      <svg className="w-4 h-4 text-violet-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>,
  brief:    <svg className="w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>,
  chart:    <svg className="w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>,
  shield:   <svg className="w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>,
  receipt:  <svg className="w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>,
  network:  <svg className="w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>,
  check:    <svg className="w-4 h-4 text-emerald-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>,
};

const MODULES = [
  { icon: Ico.users,   title: 'Employee Management', desc: 'Full directory, profiles, org chart and onboarding.',      badge: null    },
  { icon: Ico.cal,     title: 'Leave Management',    desc: 'Smart requests, approvals and balance tracking.',          badge: null    },
  { icon: Ico.money,   title: 'Payroll Processing',  desc: 'Automated payslips, deductions and salary calculations.',  badge: null    },
  { icon: Ico.clock,   title: 'Attendance & Time',   desc: 'Check-in/out, timesheets and overtime reporting.',         badge: null    },
  { icon: Ico.target,  title: 'Performance',         desc: 'Goals, KPIs, 360° reviews and team dashboards.',          badge: null    },
  { icon: Ico.bot,     title: 'AI Assistant — Aria', desc: 'Ask HR policy questions, get instant answers.',           badge: 'AI'    },
  { icon: Ico.brief,   title: 'Recruitment',         desc: 'Job postings, candidate pipeline and hiring workflows.',   badge: null    },
  { icon: Ico.chart,   title: 'Reports & Analytics', desc: 'Custom reports, dashboards and executive summaries.',      badge: null    },
  { icon: Ico.shield,  title: 'Audit Logs',          desc: 'Full audit trail for all system actions and changes.',     badge: 'Admin' },
  { icon: Ico.receipt, title: 'Expenses',            desc: 'Submit, approve and track employee expense claims.',       badge: null    },
  { icon: Ico.network, title: 'Org Chart',           desc: 'Visual hierarchy, reporting lines and team structure.',   badge: null    },
  { icon: Ico.cal,     title: 'Holiday Calendar',    desc: 'Company-wide public holidays and dept schedules.',         badge: null    },
];

const FEATURES = [
  { label: 'AI-Powered HR Copilot',      icon: '🤖' },
  { label: 'Role-Based Access Control',  icon: '🔐' },
  { label: 'Dark & Light Mode',          icon: '🎨' },
  { label: 'Real-Time Notifications',    icon: '🔔' },
  { label: 'Mobile Responsive',          icon: '📱' },
  { label: 'Full Audit Logging',         icon: '📋' },
];

// ── Main Landing Page ─────────────────────────────────────────────────────────
export default function LandingPage() {
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);
  const featuresRef = useRef(null);
  const modulesRef  = useRef(null);
  const demoRef     = useRef(null);

  useEffect(() => { setTimeout(() => setVisible(true), 60); }, []);

  const goLogin = () => navigate('/login');

  return (
    <div className="min-h-screen bg-white overflow-x-hidden">
      <Navbar onLogin={goLogin} />

      {/* ── HERO ───────────────────────────────────────────────────────────── */}
      <section className="relative min-h-screen flex items-center justify-center bg-gradient-to-br from-[#060d1f] via-[#0f2a6e] to-[#1e1b5e] overflow-hidden px-6">
        <Orbs />
        <DotGrid />

        {/* Subtle horizontal line grid */}
        <div className="absolute inset-0 pointer-events-none"
          style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.04) 1px,transparent 1px)', backgroundSize: '100% 80px' }} />

        <div className={`relative z-10 max-w-4xl mx-auto text-center transition-all duration-700 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>

          {/* Badge */}
          <div className="inline-flex items-center gap-2.5 bg-white/[0.08] backdrop-blur-sm border border-white/[0.15] rounded-full px-5 py-2.5 mb-8">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
            </span>
            <span className="text-white/80 text-[12px] font-semibold tracking-wide">AI-Powered HR Platform · Enterprise Edition</span>
          </div>

          {/* Headline */}
          <h1 className="text-5xl md:text-[64px] lg:text-[72px] font-black text-white leading-[1.06] tracking-tight mb-6">
            Manage your people,<br />
            <span className="relative inline-block">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-300 via-violet-300 to-cyan-200">
                effortlessly.
              </span>
            </span>
          </h1>

          <p className="text-blue-100/60 text-lg md:text-[19px] max-w-xl mx-auto leading-relaxed mb-10">
            PeopleStack unifies employees, HR, payroll, attendance and AI in one beautiful platform — so you can focus on what matters.
          </p>

          {/* CTA row */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-16">
            <button
              onClick={goLogin}
              className="flex items-center gap-2.5 bg-white text-gray-900 font-bold text-[14px] px-7 py-3.5 rounded-2xl shadow-2xl shadow-black/30 hover:shadow-white/20 hover:-translate-y-0.5 active:translate-y-0 transition-all"
            >
              Get Started Free
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </button>
            <button
              onClick={() => demoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className="flex items-center gap-2.5 bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.18] text-white font-semibold text-[14px] px-7 py-3.5 rounded-2xl backdrop-blur-sm transition-all hover:-translate-y-0.5"
            >
              <svg className="w-4 h-4 text-blue-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Try Demo
            </button>
          </div>

          {/* Stats */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <StatCard value="18+"  label="Employees"   />
            <StatCard value="6"    label="Departments"  />
            <StatCard value="15+"  label="HR Modules"   />
            <StatCard value="AI"   label="Powered"      />
          </div>
        </div>

        {/* Scroll cue */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 animate-bounce opacity-40">
          <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </section>

      {/* ── FEATURES STRIP ─────────────────────────────────────────────────── */}
      <section id="features" ref={featuresRef} className="bg-gray-50 border-y border-gray-100 py-10 px-6">
        <div className="max-w-5xl mx-auto">
          <p className="text-center text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-6">Everything included, out of the box</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {FEATURES.map(({ label, icon }) => (
              <div key={label} className="flex items-center gap-2.5 bg-white border border-gray-100 rounded-xl px-4 py-2.5 shadow-sm hover:border-blue-200 hover:shadow-md transition-all">
                <span className="text-base">{icon}</span>
                <span className="text-[13px] font-semibold text-gray-700">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── MODULES GRID ───────────────────────────────────────────────────── */}
      <section id="modules" ref={modulesRef} className="py-24 px-6 bg-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-[11px] font-black text-blue-500 uppercase tracking-[0.2em] mb-3">Modules</p>
            <h2 className="text-[36px] md:text-[42px] font-black text-gray-900 tracking-tight leading-tight">
              Everything your HR team needs
            </h2>
            <p className="text-gray-400 mt-3 max-w-xl mx-auto text-[15px] leading-relaxed">
              From day-one hiring to graceful offboarding — PeopleStack covers the full employee lifecycle.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {MODULES.map(m => <ModuleCard key={m.title} {...m} />)}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ───────────────────────────────────────────────────── */}
      <section className="py-24 px-6 bg-gradient-to-b from-gray-50 to-white">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-14">
            <p className="text-[11px] font-black text-violet-500 uppercase tracking-[0.2em] mb-3">How it works</p>
            <h2 className="text-[36px] md:text-[42px] font-black text-gray-900 tracking-tight">
              Up and running in minutes
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <StepCard step="01" emoji="🔐" title="Sign In"            desc="Log in with your work account or use one of the pre-loaded demo credentials to explore the full platform instantly." />
            <StepCard step="02" emoji="🏢" title="Set Up Your Org"    desc="Add employees, create departments, configure leave policies and set up your payroll structure in minutes." />
            <StepCard step="03" emoji="🚀" title="Run HR on Autopilot" desc="Let PeopleStack handle approvals, reminders, payslips and reports — while your team focuses on people." />
          </div>
        </div>
      </section>

      {/* ── DEMO ACCOUNTS ──────────────────────────────────────────────────── */}
      <section id="demo" ref={demoRef} className="py-24 px-6 bg-white">
        <div className="max-w-xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-[11px] font-black text-emerald-500 uppercase tracking-[0.2em] mb-3">Live Demo</p>
            <h2 className="text-[36px] md:text-[42px] font-black text-gray-900 tracking-tight">
              Try it right now
            </h2>
            <p className="text-gray-400 mt-3 text-[15px] leading-relaxed">
              Click any account — sign in instantly, no setup needed.
            </p>
          </div>

          <div className="space-y-3">
            <DemoAccountCard
              initials="AU" name="Admin User"   role="Super Admin — full platform access"
              badge="Super Admin" tagColor="bg-violet-50 text-violet-600 border-violet-200"
              grad="bg-gradient-to-br from-violet-500 to-purple-700"
              onLogin={() => navigate('/login?demo=admin')}
            />
            <DemoAccountCard
              initials="PS" name="Priya Sharma" role="HR Director — manage employees & payroll"
              badge="HR Director" tagColor="bg-blue-50 text-blue-600 border-blue-200"
              grad="bg-gradient-to-br from-blue-500 to-indigo-700"
              onLogin={() => navigate('/login?demo=hr')}
            />
            <DemoAccountCard
              initials="LP" name="Liam Park"    role="Employee — self-service portal view"
              badge="Employee" tagColor="bg-emerald-50 text-emerald-600 border-emerald-200"
              grad="bg-gradient-to-br from-emerald-500 to-teal-700"
              onLogin={() => navigate('/login?demo=employee')}
            />
          </div>

          <div className="mt-6 flex items-center justify-center gap-2 text-[12px] text-gray-400">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
            Demo data is pre-loaded · No credit card required
          </div>
        </div>
      </section>

      {/* ── CTA BANNER ─────────────────────────────────────────────────────── */}
      <section className="relative py-28 px-6 bg-gradient-to-br from-[#060d1f] via-[#0f2a6e] to-[#1e1b5e] overflow-hidden">
        <Orbs />
        <DotGrid />
        <div className="relative z-10 max-w-3xl mx-auto text-center">
          <h2 className="text-[36px] md:text-5xl font-black text-white tracking-tight leading-tight mb-4">
            Ready to modernize<br />your HR?
          </h2>
          <p className="text-blue-200/60 text-[15px] mb-10 max-w-lg mx-auto leading-relaxed">
            Give your team the tools they deserve — smart, fast, and beautiful.
          </p>
          <button
            onClick={goLogin}
            className="inline-flex items-center gap-3 bg-white text-gray-900 font-bold text-[15px] px-8 py-4 rounded-2xl shadow-2xl hover:-translate-y-0.5 hover:shadow-white/10 active:translate-y-0 transition-all"
          >
            Start for Free
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </button>
        </div>
      </section>

      {/* ── FOOTER ─────────────────────────────────────────────────────────── */}
      <footer className="bg-[#060d1f] border-t border-white/[0.06] px-6 py-10">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shadow-lg shadow-blue-500/20 ring-2 ring-white/10">
              <span className="text-white font-black text-base">P</span>
            </div>
            <div>
              <p className="text-white font-bold text-[14px] leading-none">PeopleStack</p>
              <p className="text-gray-600 text-[11px] mt-0.5">Modern HR & Workforce Platform</p>
            </div>
          </div>

          <p className="text-gray-600 text-[12px] text-center">
            Built with FastAPI · PostgreSQL · React · Ollama AI
          </p>

          <button
            onClick={goLogin}
            className="flex items-center gap-2 text-[13px] font-semibold text-blue-400 hover:text-blue-300 transition-colors"
          >
            Sign In
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </button>
        </div>
      </footer>
    </div>
  );
}
