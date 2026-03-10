import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';
import { cn } from '../components/UI.jsx';

const DEMO_ACCOUNTS = {
  admin:    { email: 'admin@humi.hr', password: 'Admin123!' },
  hr:       { email: 'priya@humi.hr', password: 'Pass123!'  },
  employee: { email: 'liam@humi.hr',  password: 'Pass123!'  },
};

// Animated floating orbs background
function Orbs() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <div className="absolute top-[-10%] left-[-5%] w-72 h-72 rounded-full bg-blue-500/20 blur-3xl animate-pulse" style={{ animationDuration: '4s' }} />
      <div className="absolute top-[20%] right-[-8%] w-96 h-96 rounded-full bg-violet-500/15 blur-3xl animate-pulse" style={{ animationDuration: '6s', animationDelay: '1s' }} />
      <div className="absolute bottom-[10%] left-[20%] w-64 h-64 rounded-full bg-indigo-500/20 blur-3xl animate-pulse" style={{ animationDuration: '5s', animationDelay: '2s' }} />
      <div className="absolute bottom-[-5%] right-[15%] w-80 h-80 rounded-full bg-blue-400/10 blur-3xl animate-pulse" style={{ animationDuration: '7s', animationDelay: '0.5s' }} />
    </div>
  );
}

// Feature card with SVG icon
function FeatureCard({ icon, label, desc, delay }) {
  return (
    <div
      className="relative bg-white/8 backdrop-blur-sm border border-white/12 rounded-2xl p-4 hover:bg-white/12 transition-all duration-300 hover:-translate-y-0.5 group"
      style={{ animationDelay: delay }}
    >
      <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center mb-3 group-hover:bg-white/20 transition-colors">
        {icon}
      </div>
      <p className="text-white text-sm font-semibold mb-0.5">{label}</p>
      <p className="text-blue-200/70 text-xs leading-relaxed">{desc}</p>
    </div>
  );
}

// Stat pill
function StatPill({ value, label }) {
  return (
    <div className="flex flex-col items-center px-5 py-3 bg-white/10 backdrop-blur-sm rounded-xl border border-white/15">
      <span className="text-2xl font-bold text-white">{value}</span>
      <span className="text-[11px] text-blue-200/80 mt-0.5 font-medium">{label}</span>
    </div>
  );
}

// Demo account button
function DemoBtn({ initials, name, role, email, password, grad, onClick }) {
  return (
    <button
      type="button"
      onClick={() => onClick(email, password)}
      className="flex items-center gap-3 w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-blue-300 dark:hover:border-blue-700 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all group text-left"
    >
      <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0', grad)}>
        {initials}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-gray-800 dark:text-gray-200 truncate">{name}</p>
        <p className="text-[10px] text-gray-400 truncate">{role}</p>
      </div>
      <svg className="w-4 h-4 text-gray-300 group-hover:text-blue-500 group-hover:translate-x-0.5 transition-all flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
      </svg>
    </button>
  );
}

export default function LoginPage() {
  const { login, loading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setTimeout(() => setMounted(true), 50); }, []);

  // Auto-login when coming from landing page demo buttons
  useEffect(() => {
    const demo = searchParams.get('demo');
    if (demo && DEMO_ACCOUNTS[demo]) {
      const { email: em, password: pw } = DEMO_ACCOUNTS[demo];
      login(em, pw).then(() => navigate('/dashboard')).catch(err => setError(err.message));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async e => {
    e?.preventDefault();
    setError('');
    try { await login(email, password); navigate('/dashboard'); }
    catch (err) { setError(err.message || 'Invalid email or password'); }
  };

  const quickLogin = async (em, pw) => {
    setError('');
    try { await login(em, pw); navigate('/dashboard'); }
    catch (err) { setError(err.message); }
  };

  return (
    <div className="min-h-screen flex bg-gray-50 dark:bg-gray-950">

      {/* ── Left panel ─────────────────────────────────────────────────── */}
      <div className="hidden lg:flex lg:w-[52%] relative bg-gradient-to-br from-[#1e3a8a] via-[#2563eb] to-[#4f46e5] flex-col overflow-hidden">
        <Orbs />

        {/* Grid overlay */}
        <div className="absolute inset-0 opacity-[0.04]"
          style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.6) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.6) 1px,transparent 1px)', backgroundSize: '48px 48px' }} />

        <div className="relative z-10 flex flex-col h-full p-12">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center shadow-lg">
              <span className="text-white font-black text-lg">P</span>
            </div>
            <div>
              <p className="text-white font-bold text-base leading-none">PeopleStack</p>
              <p className="text-blue-200/70 text-[11px] mt-0.5">Modern HR & Workforce Platform</p>
            </div>
          </div>

          {/* Hero text */}
          <div className="mt-auto mb-10">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-full px-4 py-1.5 mb-6">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-white/80 text-xs font-medium">AI-Powered HR Platform</span>
            </div>

            <h1 className="text-4xl font-black text-white leading-[1.15] mb-4 tracking-tight">
              Your HR operations,<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-200 to-violet-200">
                simplified &amp; smarter.
              </span>
            </h1>
            <p className="text-blue-100/75 text-base leading-relaxed max-w-sm">
              Manage your entire workforce — employees, leaves, payroll, attendance and performance — all in one beautiful platform.
            </p>
          </div>

          {/* Stats */}
          <div className="flex gap-3 mb-10">
            <StatPill value="18+" label="Employees" />
            <StatPill value="6"   label="Departments" />
            <StatPill value="AI"  label="Powered" />
          </div>

          {/* Feature cards */}
          <div className="grid grid-cols-2 gap-3">
            <FeatureCard
              icon={<svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0" /></svg>}
              label="Employee Management" desc="Full directory with org chart" />
            <FeatureCard
              icon={<svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>}
              label="Leave Management" desc="Smart leave workflows" />
            <FeatureCard
              icon={<svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
              label="Payroll Processing" desc="Automated pay calculations" />
            <FeatureCard
              icon={<svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>}
              label="AI Assistant" desc="Aria — your HR copilot" />
          </div>

          <p className="text-blue-300/50 text-[11px] mt-8">FastAPI · PostgreSQL · React · Ollama AI</p>
        </div>
      </div>

      {/* ── Right panel ────────────────────────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center p-6 relative bg-white dark:bg-gray-950">
        {/* Subtle background */}
        <div className="absolute inset-0 bg-gradient-to-br from-gray-50 via-white to-blue-50/30 dark:from-gray-950 dark:via-gray-900 dark:to-blue-950/20" />

        <div className={cn(
          'relative z-10 w-full max-w-[400px] transition-all duration-500',
          mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4',
        )}>

          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center shadow-lg">
              <span className="text-white font-black text-lg">P</span>
            </div>
            <div>
              <p className="font-bold text-lg text-gray-900 dark:text-white">PeopleStack</p>
              <p className="text-xs text-gray-400">Modern HR & Workforce Platform</p>
            </div>
          </div>

          {/* Header */}
          <div className="mb-7">
            <h2 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">Welcome back</h2>
            <p className="text-gray-500 dark:text-gray-400 text-sm mt-1.5">Sign in to your workspace to continue</p>
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-center gap-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl px-4 py-3 mb-5">
              <div className="w-5 h-5 rounded-full bg-red-100 dark:bg-red-900/40 flex items-center justify-center flex-shrink-0">
                <svg className="w-3 h-3 text-red-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
              </div>
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4 mb-6">
            {/* Email field */}
            <div>
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">Work Email</label>
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2">
                  <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  required
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-900 dark:text-white text-sm placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:bg-white dark:focus:bg-gray-800 transition-all"
                />
              </div>
            </div>

            {/* Password field */}
            <div>
              <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">Password</label>
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2">
                  <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full pl-10 pr-11 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-900 dark:text-white text-sm placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent focus:bg-white dark:focus:bg-gray-800 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(v => !v)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                >
                  {showPw ? (
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2.5 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white font-semibold text-sm shadow-lg shadow-blue-500/25 hover:shadow-blue-500/40 hover:-translate-y-0.5 active:translate-y-0 transition-all disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none mt-2"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  Sign in to workspace
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3 mb-5">
            <div className="flex-1 h-px bg-gray-200 dark:bg-gray-800" />
            <span className="text-[11px] text-gray-400 font-medium px-1">Quick demo access</span>
            <div className="flex-1 h-px bg-gray-200 dark:bg-gray-800" />
          </div>

          {/* Demo accounts */}
          <div className="space-y-2">
            <DemoBtn
              initials="AU" name="Admin User"    role="Super Admin · admin@humi.hr"
              email="admin@humi.hr" password="Admin123!"
              grad="bg-gradient-to-br from-violet-500 to-purple-600"
              onClick={quickLogin}
            />
            <DemoBtn
              initials="PS" name="Priya Sharma"  role="HR Director · priya@humi.hr"
              email="priya@humi.hr" password="Pass123!"
              grad="bg-gradient-to-br from-blue-500 to-indigo-600"
              onClick={quickLogin}
            />
            <DemoBtn
              initials="LP" name="Liam Park"     role="Employee · liam@humi.hr"
              email="liam@humi.hr" password="Pass123!"
              grad="bg-gradient-to-br from-emerald-500 to-teal-600"
              onClick={quickLogin}
            />
          </div>

          <p className="text-center text-[11px] text-gray-400 dark:text-gray-600 mt-6">
            PeopleStack · Enterprise Edition &nbsp;·&nbsp;{' '}
            <Link to="/landing" className="hover:text-blue-500 transition-colors">Back to home</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
