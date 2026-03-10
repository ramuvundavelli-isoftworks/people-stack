import { useState, useEffect, useRef } from 'react';
import { Search, X, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Bot } from 'lucide-react';
import { avatarColor } from '../hooks/useTheme.jsx';

export const cn = (...cls) => cls.filter(Boolean).join(' ');

// ─── Animation Hooks ───────────────────────────────────────────────────────────
export function useIntersectionObserver(options = {}) {
  const [isIntersecting, setIsIntersecting] = useState(false);
  const [hasIntersected, setHasIntersected] = useState(false);
  const ref = useRef();

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsIntersecting(entry.isIntersecting);
        if (entry.isIntersecting && !hasIntersected) {
          setHasIntersected(true);
        }
      },
      { threshold: 0.1, ...options }
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [hasIntersected, options]);

  return [ref, isIntersecting, hasIntersected];
}

export function useScrollDirection() {
  const [scrollDirection, setScrollDirection] = useState('up');
  const [lastScrollY, setLastScrollY] = useState(0);

  useEffect(() => {
    const updateScrollDirection = () => {
      const scrollY = window.scrollY;
      const direction = scrollY > lastScrollY ? 'down' : 'up';
      if (direction !== scrollDirection && Math.abs(scrollY - lastScrollY) > 10) {
        setScrollDirection(direction);
      }
      setLastScrollY(scrollY > 0 ? scrollY : 0);
    };

    const throttledUpdateScrollDirection = () => {
      requestAnimationFrame(updateScrollDirection);
    };

    window.addEventListener('scroll', throttledUpdateScrollDirection);
    return () => window.removeEventListener('scroll', throttledUpdateScrollDirection);
  }, [scrollDirection, lastScrollY]);

  return scrollDirection;
}

// ─── Animation Components ──────────────────────────────────────────────────────
export function AnimatedCounter({ value, duration = 1000 }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let start = 0;
    const end = parseInt(value);
    const incrementTime = duration / end;

    const timer = setInterval(() => {
      start += 1;
      setCount(start);
      if (start === end) clearInterval(timer);
    }, incrementTime);

    return () => clearInterval(timer);
  }, [value, duration]);

  return <span>{count}</span>;
}

export function SkeletonLoader({ className = '', lines = 3 }) {
  return (
    <div className={cn('space-y-3', className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className="skeleton h-4 rounded" style={{ width: `${80 - i * 10}%` }} />
      ))}
    </div>
  );
}

export function LoadingSpinner({ size = 32, color = 'var(--color-accent)' }) {
  return (
    <div className="flex justify-center items-center">
      <div
        className="rounded-full animate-spin"
        style={{
          width: size,
          height: size,
          border: `3px solid var(--color-border)`,
          borderTopColor: color,
        }}
      />
    </div>
  );
}

export function PulseLoader({ size = 32 }) {
  return (
    <div className="flex justify-center items-center space-x-1">
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="rounded-full animate-pulse"
          style={{
            width: size / 3,
            height: size / 3,
            backgroundColor: 'var(--color-accent)',
            animationDelay: `${i * 0.2}s`,
          }}
        />
      ))}
    </div>
  );
}

export function StaggeredList({ children, className = '', staggerDelay = 0.1 }) {
  return (
    <div className={cn('stagger-children', className)} style={{ '--stagger-delay': `${staggerDelay}s` }}>
      {children}
    </div>
  );
}

export function AnimatedCard({ children, delay = 0, className = '' }) {
  return (
    <div
      className={cn('fade-up', className)}
      style={{ animationDelay: `${delay}s` }}
    >
      {children}
    </div>
  );
}

export function ScrollReveal({ children, className = '', animation = 'fade-up', threshold = 0.1, delay = 0 }) {
  const [ref, isIntersecting, hasIntersected] = useIntersectionObserver({ threshold });

  return (
    <div
      ref={ref}
      className={cn(
        animation,
        hasIntersected ? 'opacity-100' : 'opacity-0',
        className
      )}
      style={{ animationDelay: hasIntersected ? `${delay}s` : '0s' }}
    >
      {children}
    </div>
  );
}

export function FloatingElement({ children, className = '', intensity = 1 }) {
  return (
    <div
      className={cn('float', className)}
      style={{
        animationDuration: `${3 + intensity}s`,
        animationDelay: `${Math.random() * 2}s`,
      }}
    >
      {children}
    </div>
  );
}

export function TypingText({ text, speed = 50, className = '' }) {
  const [displayedText, setDisplayedText] = useState('');
  const [isComplete, setIsComplete] = useState(false);

  useEffect(() => {
    if (displayedText.length < text.length) {
      const timeout = setTimeout(() => {
        setDisplayedText(text.slice(0, displayedText.length + 1));
      }, speed);
      return () => clearTimeout(timeout);
    } else {
      setIsComplete(true);
    }
  }, [displayedText, text, speed]);

  return (
    <span className={className}>
      {displayedText}
      {!isComplete && <span className="animate-pulse">|</span>}
    </span>
  );
}

// ─── Avatar ───────────────────────────────────────────────────────────────────
export function Avatar({ initials = '?', size = 36 }) {
  const bg = avatarColor(initials);
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      background: `linear-gradient(135deg, ${bg}, ${bg}bb)`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: '#fff', fontWeight: 700, fontSize: size * 0.36,
      flexShrink: 0, letterSpacing: '-.5px',
      boxShadow: `0 2px 8px ${bg}44`,
    }}>
      {initials}
    </div>
  );
}

// ─── Badge ────────────────────────────────────────────────────────────────────
const BADGE = {
  success: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/20',
  warning: 'bg-amber-50  text-amber-700  ring-1 ring-amber-200/80  dark:bg-amber-500/10  dark:text-amber-400  dark:ring-amber-500/20',
  danger:  'bg-red-50    text-red-700    ring-1 ring-red-200/80    dark:bg-red-500/10    dark:text-red-400    dark:ring-red-500/20',
  accent:  'bg-blue-50   text-blue-700   ring-1 ring-blue-200/80   dark:bg-blue-500/10   dark:text-blue-400   dark:ring-blue-500/20',
  info:    'bg-blue-50   text-blue-700   ring-1 ring-blue-200/80   dark:bg-blue-500/10   dark:text-blue-400   dark:ring-blue-500/20',
  purple:  'bg-purple-50 text-purple-700 ring-1 ring-purple-200/80 dark:bg-purple-500/10 dark:text-purple-400 dark:ring-purple-500/20',
  default: 'bg-gray-100  text-gray-600   ring-1 ring-gray-200/80   dark:bg-gray-700/60   dark:text-gray-400   dark:ring-gray-600/40',
};
export function Badge({ label, variant = 'default', dot = false }) {
  const dotColor = { success:'bg-emerald-500', warning:'bg-amber-500', danger:'bg-red-500', accent:'bg-blue-500', info:'bg-blue-500', purple:'bg-purple-500', default:'bg-gray-400' };
  return (
    <span className={cn('inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-wide', BADGE[variant] || BADGE.default)}>
      {dot && <span className={cn('w-1.5 h-1.5 rounded-full flex-shrink-0', dotColor[variant] || dotColor.default)} />}
      {label}
    </span>
  );
}

// ─── Button ───────────────────────────────────────────────────────────────────
const BTN = {
  primary:   'bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white border-transparent shadow-sm shadow-blue-500/20 hover:shadow-blue-500/30 hover:shadow-md',
  secondary: 'bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-750 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md',
  success:   'bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white border-transparent shadow-sm shadow-emerald-500/20',
  danger:    'bg-red-600 hover:bg-red-500 active:bg-red-700 text-white border-transparent shadow-sm shadow-red-500/20',
  ghost:     'bg-transparent hover:bg-gray-100 dark:hover:bg-gray-800/80 text-gray-600 dark:text-gray-400 border-transparent',
  purple:    'bg-violet-600 hover:bg-violet-500 active:bg-violet-700 text-white border-transparent shadow-sm shadow-violet-500/20',
  gradient:  'bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white border-transparent shadow-md shadow-blue-500/25',
};
export function Btn({ children, onClick, variant = 'primary', className = '', style, disabled, loading, type = 'button', form, ripple = true }) {
  const [ripples, setRipples] = useState([]);

  const handleClick = (e) => {
    if (ripple && !disabled && !loading) {
      const button = e.currentTarget;
      const rect = button.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const x = e.clientX - rect.left - size / 2;
      const y = e.clientY - rect.top - size / 2;

      const newRipple = { id: Date.now(), x, y, size };
      setRipples(prev => [...prev, newRipple]);

      setTimeout(() => {
        setRipples(prev => prev.filter(ripple => ripple.id !== newRipple.id));
      }, 600);
    }

    onClick?.(e);
  };

  return (
    <button
      type={type}
      form={form}
      onClick={handleClick}
      disabled={disabled || loading}
      style={style}
      className={cn(
        'relative overflow-hidden inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold border',
        'transition-all duration-200 active:scale-[.98] hover-lift disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 disabled:hover:transform-none',
        BTN[variant] || BTN.primary,
        className,
      )}
    >
      {loading && <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin flex-shrink-0" />}
      {children}
      {ripples.map(ripple => (
        <span
          key={ripple.id}
          className="absolute rounded-full bg-white/30 animate-ping pointer-events-none"
          style={{
            left: ripple.x,
            top: ripple.y,
            width: ripple.size,
            height: ripple.size,
          }}
        />
      ))}
    </button>
  );
}

// ─── Input ────────────────────────────────────────────────────────────────────
export function Input({ label, className = '', error, hint, icon, ...props }) {
  return (
    <div>
      {label && <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">{label}</label>}
      <div className="relative">
        {icon && <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">{icon}</div>}
        <input {...props}
          className={cn(
            'w-full py-2.5 rounded-xl border bg-white dark:bg-gray-800/80 text-gray-900 dark:text-gray-100 text-sm',
            'placeholder-gray-400 dark:placeholder-gray-500 transition-all duration-150',
            'focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:focus:border-blue-400',
            icon ? 'pl-10 pr-3.5' : 'px-3.5',
            error ? 'border-red-300 dark:border-red-700 focus:ring-red-500/20 focus:border-red-400' : 'border-gray-200 dark:border-gray-700',
            className,
          )} />
      </div>
      {hint && !error && <p className="mt-1.5 text-xs text-gray-400">{hint}</p>}
      {error && <p className="mt-1.5 text-xs text-red-500 dark:text-red-400 font-medium">{error}</p>}
    </div>
  );
}

// ─── Select ───────────────────────────────────────────────────────────────────
export function Select({ label, options = [], className = '', ...props }) {
  return (
    <div>
      {label && <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">{label}</label>}
      <select {...props}
        className={cn(
          'w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700',
          'bg-white dark:bg-gray-800/80 text-gray-900 dark:text-gray-100 text-sm',
          'focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:focus:border-blue-400 transition-all duration-150',
          className,
        )}>
        {options.map(o => (
          <option key={typeof o === 'string' ? o : o.value} value={typeof o === 'string' ? o : o.value}>
            {typeof o === 'string' ? o : o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

// ─── Textarea ─────────────────────────────────────────────────────────────────
export function Textarea({ label, className = '', rows = 3, ...props }) {
  return (
    <div>
      {label && <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">{label}</label>}
      <textarea rows={rows} {...props}
        className={cn(
          'w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700',
          'bg-white dark:bg-gray-800/80 text-gray-900 dark:text-gray-100 text-sm',
          'focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 dark:focus:border-blue-400',
          'transition-all duration-150 resize-none placeholder-gray-400 dark:placeholder-gray-500',
          className,
        )} />
    </div>
  );
}

// ─── Card ─────────────────────────────────────────────────────────────────────
export function Card({ children, className = '', style, onClick, glass = false }) {
  return (
    <div onClick={onClick} style={style}
      className={cn(
        'rounded-2xl border transition-all duration-200',
        glass
          ? 'bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-white/50 dark:border-gray-700/50 shadow-lg'
          : 'bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800 shadow-[0_1px_4px_rgba(0,0,0,0.06)] dark:shadow-none',
        onClick ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-md hover:border-gray-200 dark:hover:border-gray-700 active:translate-y-0 active:shadow-sm' : '',
        className,
      )}>
      {children}
    </div>
  );
}

// ─── StatCard ─────────────────────────────────────────────────────────────────
export function StatCard({ label, value, change, icon, positive = true, iconBg, accent = 'blue', animate = true }) {
  const accents = {
    blue:'from-blue-500 to-blue-600', green:'from-emerald-500 to-emerald-600',
    amber:'from-amber-500 to-amber-600', red:'from-red-500 to-red-600',
    purple:'from-purple-500 to-purple-600', violet:'from-violet-500 to-violet-600',
  };
  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden hover:-translate-y-1 hover:shadow-lg transition-all duration-300 group">
      <div className={cn('h-0.5 bg-gradient-to-r', accents[accent] || accents.blue)} />
      <div className="p-5">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-2">{label}</p>
            <p className="text-3xl font-bold text-gray-900 dark:text-white tracking-tight leading-none">
              {animate && typeof value === 'number' ? <AnimatedCounter value={value} /> : value}
            </p>
          </div>
          <div className={cn('w-12 h-12 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0 group-hover:scale-110 group-hover:rotate-3 transition-all duration-300', iconBg || 'bg-blue-50 dark:bg-blue-900/20')}>
            {icon}
          </div>
        </div>
        {change && (
          <p className={cn('mt-3 text-xs font-semibold flex items-center gap-1', positive ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500 dark:text-red-400')}>
            {positive ? '↗' : '↘'} {change}
          </p>
        )}
      </div>
    </div>
  );
}

// ─── Spinner ──────────────────────────────────────────────────────────────────
export function Spinner({ size = 36, fullPage = true }) {
  const ring = (
    <svg viewBox="0 0 50 50" className="animate-spin" style={{ width: size, height: size }}>
      <circle cx="25" cy="25" r="20" fill="none" stroke="currentColor" strokeWidth="4"
        className="text-gray-100 dark:text-gray-800" strokeDasharray="125.66" />
      <circle cx="25" cy="25" r="20" fill="none" strokeWidth="4" strokeLinecap="round"
        style={{ stroke: 'url(#sg)', strokeDasharray: '75 50.66' }} />
      <defs>
        <linearGradient id="sg" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
    </svg>
  );
  if (!fullPage) return ring;
  return (
    <div className="flex flex-col items-center justify-center p-16 gap-4">
      {ring}
      <p className="text-sm text-gray-400 dark:text-gray-500 font-medium animate-pulse">Loading…</p>
    </div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────
export function Skeleton({ className = '', style }) {
  return <div style={style} className={cn('rounded-lg bg-gray-100 dark:bg-gray-800 animate-pulse', className)} />;
}

// ─── Progress Bar ─────────────────────────────────────────────────────────────
export function ProgressBar({ value, color, height = 6 }) {
  return (
    <div className="rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800" style={{ height }}>
      <div className="rounded-full transition-all duration-700 ease-out" style={{
        width: `${Math.min(100, Math.max(0, value || 0))}%`,
        height: '100%',
        background: color || 'linear-gradient(90deg, #3B82F6, #8B5CF6)',
      }} />
    </div>
  );
}

// ─── Section Header ───────────────────────────────────────────────────────────
export function SectionHeader({ title, action }) {
  return (
    <div className="flex items-center justify-between mb-5">
      <h3 className="text-base font-bold text-gray-900 dark:text-white">{title}</h3>
      {action}
    </div>
  );
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function ToastItem({ message, type = 'success', onClose }) {
  const cfg = {
    success: { icon: '✓', cls: 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400', bar: 'bg-emerald-500' },
    error:   { icon: '✕', cls: 'bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400', bar: 'bg-red-500' },
    info:    { icon: 'ℹ', cls: 'bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400', bar: 'bg-blue-500' },
    warning: { icon: '!', cls: 'bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400', bar: 'bg-amber-500' },
  };
  const c = cfg[type] || cfg.info;
  return (
    <div className="flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 shadow-xl max-w-sm w-full"
      style={{ animation: 'slideInRight .3s cubic-bezier(0.34,1.56,0.64,1)' }}>
      <div className={cn('w-8 h-8 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0', c.cls)}>
        {c.icon}
      </div>
      <p className="text-sm text-gray-700 dark:text-gray-200 font-medium flex-1 leading-snug">{message}</p>
      <button onClick={onClose} className="text-gray-300 hover:text-gray-600 dark:hover:text-gray-300 transition-colors p-0.5 flex-shrink-0">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

export function useToast() {
  const [toasts, setToasts] = useState([]);
  const show = (message, type = 'success') => {
    const id = Date.now();
    setToasts(p => [...p.slice(-2), { id, message, type }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), 4500);
  };
  const remove = id => setToasts(p => p.filter(t => t.id !== id));
  return {
    toasts, show,
    Toasts: () => (
      <div className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-2 items-end pointer-events-none">
        {toasts.map(t => (
          <div key={t.id} className="pointer-events-auto">
            <ToastItem {...t} onClose={() => remove(t.id)} />
          </div>
        ))}
      </div>
    ),
  };
}

// ─── Modal ────────────────────────────────────────────────────────────────────
export function Modal({ open, onClose, title, children, size = 'md', hideClose = false }) {
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  if (!open) return null;
  const maxW = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-lg', xl: 'max-w-2xl', '2xl': 'max-w-4xl' }[size] || 'max-w-md';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} style={{ animation: 'fadeIn .15s ease' }} />
      <div className={cn('relative w-full bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 max-h-[90vh] flex flex-col', maxW)}
        style={{ animation: 'modalIn .25s cubic-bezier(0.34,1.56,0.64,1)' }}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
          <h3 className="text-base font-bold text-gray-900 dark:text-white">{title}</h3>
          {!hideClose && (
            <button onClick={onClose} className="w-8 h-8 rounded-xl flex items-center justify-center text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="overflow-y-auto flex-1 px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

// ─── Tabs ─────────────────────────────────────────────────────────────────────
export function Tabs({ tabs, active, onChange, variant = 'underline' }) {
  if (variant === 'pills') {
    return (
      <div className="flex gap-1 bg-gray-100 dark:bg-gray-800/80 p-1 rounded-xl mb-5">
        {tabs.map((tab, i) => {
          const label = typeof tab === 'string' ? tab : tab.label;
          const count = typeof tab === 'object' ? tab.count : null;
          const Icon  = typeof tab === 'object' ? tab.icon : null;
          return (
            <button key={i} onClick={() => onChange(i)}
              className={cn(
                'flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg transition-all duration-200 flex-1 justify-center',
                active === i ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200',
              )}>
              {Icon && <Icon className="w-4 h-4" />}
              {label}
              {count != null && (
                <span className={cn('text-xs font-bold px-1.5 py-0.5 rounded-full', active === i ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400' : 'bg-gray-200 dark:bg-gray-700 text-gray-500')}>{count}</span>
              )}
            </button>
          );
        })}
      </div>
    );
  }
  return (
    <div className="flex gap-0 border-b border-gray-100 dark:border-gray-800 mb-5">
      {tabs.map((tab, i) => {
        const label = typeof tab === 'string' ? tab : tab.label;
        const count = typeof tab === 'object' ? tab.count : null;
        const Icon  = typeof tab === 'object' ? tab.icon : null;
        return (
          <button key={i} onClick={() => onChange(i)}
            className={cn(
              'flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition-all duration-200',
              active === i
                ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200',
            )}>
            {Icon && <Icon className="w-4 h-4" />}
            {label}
            {count != null && (
              <span className={cn('text-xs font-bold px-1.5 py-0.5 rounded-full', active === i ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400' : 'bg-gray-100 dark:bg-gray-800 text-gray-500')}>{count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// ─── PageHeader ───────────────────────────────────────────────────────────────
export function PageHeader({ title, subtitle, actions, icon }) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div className="flex items-center gap-3">
        {icon && (
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400 shadow-sm">
            {icon}
          </div>
        )}
        <div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">{title}</h1>
          {subtitle && <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2 flex-shrink-0">{actions}</div>}
    </div>
  );
}

// ─── DataTable ────────────────────────────────────────────────────────────────
export function DataTable({ columns, data, loading, searchKeys = [], emptyText = 'No data found', pageSize = 10, toolbar }) {
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(1);

  const filtered = data.filter(row => {
    if (!search) return true;
    return searchKeys.some(key => {
      const val = key.includes('.') ? key.split('.').reduce((o, k) => o?.[k], row) : row[key];
      return String(val || '').toLowerCase().includes(search.toLowerCase());
    });
  });

  const sorted = sortKey ? [...filtered].sort((a, b) => {
    const av = String(a[sortKey] ?? ''); const bv = String(b[sortKey] ?? '');
    return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
  }) : filtered;

  const totalPages = Math.ceil(sorted.length / pageSize);
  const paged = sorted.slice((page - 1) * pageSize, page * pageSize);

  const handleSort = key => {
    if (!columns.find(c => c.key === key)?.sortable) return;
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
    setPage(1);
  };

  return (
    <Card className="overflow-hidden p-0">
      {(searchKeys.length > 0 || toolbar) && (
        <div className="px-5 py-3.5 border-b border-gray-100 dark:border-gray-800 flex items-center gap-3 flex-wrap bg-gray-50/60 dark:bg-gray-800/20">
          {searchKeys.length > 0 && (
            <div className="relative flex-1 min-w-[180px] max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
              <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search…"
                className="w-full pl-9 pr-3 py-1.5 text-sm border border-gray-200 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 transition-all" />
            </div>
          )}
          {filtered.length > 0 && <span className="text-xs text-gray-400 font-medium tabular-nums">{filtered.length} result{filtered.length !== 1 ? 's' : ''}</span>}
          {toolbar && <div className="ml-auto flex items-center gap-2">{toolbar}</div>}
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 dark:border-gray-800">
              {columns.map(col => (
                <th key={col.key} onClick={() => handleSort(col.key)}
                  className={cn('px-5 py-3.5 text-left text-[11px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest whitespace-nowrap bg-gray-50/80 dark:bg-gray-800/30', col.sortable ? 'cursor-pointer hover:text-gray-700 dark:hover:text-gray-200 select-none transition-colors' : '')}>
                  <div className="flex items-center gap-1.5">
                    {col.label}
                    {col.sortable && (
                      <span className="flex flex-col">
                        <ChevronUp className={cn('w-3 h-3 -mb-1', sortKey === col.key && sortDir === 'asc' ? 'text-blue-500' : 'text-gray-200 dark:text-gray-700')} />
                        <ChevronDown className={cn('w-3 h-3', sortKey === col.key && sortDir === 'desc' ? 'text-blue-500' : 'text-gray-200 dark:text-gray-700')} />
                      </span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              [...Array(5)].map((_, i) => (
                <tr key={i} className="border-b border-gray-50 dark:border-gray-800/50">
                  {columns.map(col => (
                    <td key={col.key} className="px-5 py-4">
                      <Skeleton className="h-4" style={{ width: `${40 + (i * 13 + col.key.length * 5) % 45}%` }} />
                    </td>
                  ))}
                </tr>
              ))
            ) : paged.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-5 py-16 text-center">
                  <div className="flex flex-col items-center gap-3 text-gray-400">
                    <div className="w-14 h-14 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-2xl">📭</div>
                    <p className="text-sm font-medium">{emptyText}</p>
                  </div>
                </td>
              </tr>
            ) : paged.map((row, i) => (
              <tr key={row.id || i} className="border-b border-gray-50 dark:border-gray-800/50 hover:bg-blue-50/30 dark:hover:bg-blue-900/5 transition-colors">
                {columns.map(col => (
                  <td key={col.key} className="px-5 py-3.5 text-gray-700 dark:text-gray-300">
                    {col.render ? col.render(row[col.key], row) : row[col.key] ?? '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {totalPages > 1 && (
        <div className="px-5 py-3.5 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between bg-gray-50/50 dark:bg-gray-800/20">
          <span className="text-xs text-gray-400 tabular-nums">Page {page} of {totalPages}</span>
          <div className="flex items-center gap-1">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
              className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed transition-all border border-transparent hover:border-gray-200 dark:hover:border-gray-700">
              <ChevronLeft className="w-4 h-4 text-gray-500" />
            </button>
            {[...Array(Math.min(5, totalPages))].map((_, idx) => {
              const p = Math.max(1, Math.min(page - 2, totalPages - 4)) + idx;
              if (p > totalPages) return null;
              return (
                <button key={p} onClick={() => setPage(p)}
                  className={cn('w-7 h-7 rounded-lg text-xs font-bold transition-all', page === p ? 'bg-blue-600 text-white shadow-sm' : 'text-gray-500 hover:bg-white dark:hover:bg-gray-800 border border-transparent hover:border-gray-200 dark:hover:border-gray-700')}>
                  {p}
                </button>
              );
            })}
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
              className="p-1.5 rounded-lg hover:bg-white dark:hover:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed transition-all border border-transparent hover:border-gray-200 dark:hover:border-gray-700">
              <ChevronRight className="w-4 h-4 text-gray-500" />
            </button>
          </div>
        </div>
      )}
    </Card>
  );
}

// ─── EmptyState ───────────────────────────────────────────────────────────────
export function EmptyState({ icon = '📭', title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-20 h-20 rounded-3xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-4xl mb-4">{icon}</div>
      <h3 className="text-base font-bold text-gray-700 dark:text-gray-300 mb-1.5">{title}</h3>
      {description && <p className="text-sm text-gray-400 dark:text-gray-500 mb-5 max-w-xs leading-relaxed">{description}</p>}
      {action}
    </div>
  );
}

// ─── AI Card ──────────────────────────────────────────────────────────────────
export function AICard({ text, loading, title = 'Aria AI Recommendation' }) {
  return (
    <div className="relative rounded-2xl overflow-hidden border border-violet-200/60 dark:border-violet-800/40 bg-gradient-to-br from-violet-50 via-blue-50/40 to-white dark:from-violet-900/20 dark:via-blue-900/10 dark:to-gray-900 p-4">
      <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-violet-300/10 dark:bg-violet-600/10 blur-2xl pointer-events-none" />
      <div className="relative flex gap-3">
        <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center flex-shrink-0 shadow-md shadow-violet-500/25">
          <Bot className="text-white" style={{ width: 18, height: 18 }} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[10px] font-bold text-violet-700 dark:text-violet-400 mb-1.5 uppercase tracking-widest">{title}</p>
          {loading ? (
            <div className="flex items-center gap-2 py-1">
              <div className="flex gap-1.5">
                <span className="typing-dot" />
                <span className="typing-dot" />
                <span className="typing-dot" />
              </div>
              <span className="text-xs text-gray-400 italic">Aria is analyzing your request…</span>
            </div>
          ) : (
            <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{text}</p>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── FormSection ──────────────────────────────────────────────────────────────
export function FormSection({ title, children }) {
  return (
    <div className="space-y-4">
      <p className="text-[11px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">{title}</p>
      {children}
    </div>
  );
}
