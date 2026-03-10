import { createContext, useContext, useState } from 'react';

const light = {
  bg:'#FEFEFE', sidebar:'#FFFFFF', surface:'#FFFFFF', surfaceHover:'#F8FAFC',
  border:'#E2E8F0', text:'#0F172A', textSecondary:'#475569', textMuted:'#64748B',
  accent:'#3B82F6', accentLight:'#EFF6FF', purple:'#8B5CF6', purpleLight:'#F5F3FF',
  success:'#10B981', successLight:'#ECFDF5', warning:'#F59E0B', warningLight:'#FFFBEB',
  danger:'#EF4444', dangerLight:'#FEF2F2', chatBubbleAI:'#F1F5F9',
  shadow:'0 1px 3px rgba(0,0,0,0.08)', shadowMd:'0 4px 12px rgba(0,0,0,0.12)', shadowLg:'0 10px 25px rgba(0,0,0,0.15)',
  gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  glass: 'rgba(255,255,255,0.8)', glassBorder: 'rgba(255,255,255,0.2)',
};
const dark = {
  bg:'#0A0B0F', sidebar:'#111318', surface:'#1A1D23', surfaceHover:'#23262F',
  border:'#2A2F3A', text:'#F8FAFC', textSecondary:'#CBD5E1', textMuted:'#94A3B8',
  accent:'#60A5FA', accentLight:'rgba(96,165,250,.15)', purple:'#A78BFA', purpleLight:'rgba(167,139,250,.15)',
  success:'#34D399', successLight:'rgba(52,211,153,.15)', warning:'#FBBF24', warningLight:'rgba(251,191,36,.15)',
  danger:'#F87171', dangerLight:'rgba(248,113,113,.15)', chatBubbleAI:'#1E2433',
  shadow:'0 1px 3px rgba(0,0,0,0.3)', shadowMd:'0 4px 12px rgba(0,0,0,0.4)', shadowLg:'0 10px 25px rgba(0,0,0,0.5)',
  gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  glass: 'rgba(26,29,35,0.8)', glassBorder: 'rgba(255,255,255,0.1)',
};

const Ctx = createContext(null);

export function ThemeProvider({ children }) {
  // initialize from localStorage or system preference
  const getInitial = () => {
    if (typeof window === 'undefined') return false;
    const stored = localStorage.getItem('theme');
    if (stored === 'dark') return true;
    if (stored === 'light') return false;
    // fallback to OS setting
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  };
  const [isDark, setDark] = useState(getInitial);
  const t = isDark ? dark : light;

  // helper: apply theme colors to CSS variables
  const applyVars = theme => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    Object.entries({
      '--color-bg': theme.bg,
      '--color-sidebar': theme.sidebar,
      '--color-surface': theme.surface,
      '--color-surface-hover': theme.surfaceHover,
      '--color-border': theme.border,
      '--color-text': theme.text,
      '--color-text-secondary': theme.textSecondary,
      '--color-text-muted': theme.textMuted,
      '--color-accent': theme.accent,
      '--color-accent-light': theme.accentLight,
      '--color-purple': theme.purple,
      '--color-purple-light': theme.purpleLight,
      '--color-success': theme.success,
      '--color-success-light': theme.successLight,
      '--color-warning': theme.warning,
      '--color-warning-light': theme.warningLight,
      '--color-danger': theme.danger,
      '--color-danger-light': theme.dangerLight,
      '--color-chat-bubble-ai': theme.chatBubbleAI,
      '--shadow-sm': theme.shadow,
      '--shadow-md': theme.shadowMd,
      '--shadow-lg': theme.shadowLg,
      '--gradient-primary': theme.gradient,
      '--glass-bg': theme.glass,
      '--glass-border': theme.glassBorder,
    }).forEach(([k,v]) => root.style.setProperty(k, v));
  };
  //   }).forEach(([k,v]) => root.style.setProperty(k, v));
  // };

  // whenever theme changes, persist and update <html> attribute + Tailwind dark class
  const toggle = () => setDark(d => {
    const next = !d;
    try { localStorage.setItem('theme', next ? 'dark' : 'light'); } catch {};
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', next ? 'dark' : 'light');
      document.documentElement.classList.toggle('dark', next);
    }
    applyVars(next ? dark : light);
    return next;
  });

  // side effect to set initial attribute/vars/class
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    document.documentElement.classList.toggle('dark', isDark);
    applyVars(isDark ? dark : light);
  }

  return (
    <Ctx.Provider value={{ t, isDark, toggleTheme: toggle }}>
      {children}
    </Ctx.Provider>
  );
}

export const useTheme = () => useContext(Ctx);

// Avatar color helper
const AV_COLORS = ['#2563EB','#7C3AED','#059669','#DC2626','#D97706'];
export const avatarColor = (s='') => AV_COLORS[(s.charCodeAt(0)||0) % AV_COLORS.length];
