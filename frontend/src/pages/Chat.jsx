import { useState, useRef, useEffect, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth.jsx';
import { chatApi } from '../api/client.js';
import { cn } from '../components/UI.jsx';
import {
  Bot, Send, RefreshCw, Copy, Check, Sparkles, ChevronRight,
  Zap, FileText, CalendarDays, Banknote, Users, BookOpen,
  Clock, AlertCircle, Mic, Paperclip, X,
} from 'lucide-react';

// ── Quick prompt categories ────────────────────────────────────────────────────
const PROMPT_GROUPS = [
  {
    label: 'Leave & Time Off',
    icon: CalendarDays,
    color: 'from-emerald-500 to-teal-500',
    light: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    prompts: [
      'What is my remaining leave balance?',
      'How do I apply for sick leave?',
      'What are the leave encashment rules?',
    ],
  },
  {
    label: 'Payroll & Benefits',
    icon: Banknote,
    color: 'from-violet-500 to-purple-600',
    light: 'bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800',
    prompts: [
      'Show my latest payslip summary',
      'How is my salary structured?',
      'What benefits am I entitled to?',
    ],
  },
  {
    label: 'Policies & HR',
    icon: BookOpen,
    color: 'from-blue-500 to-indigo-600',
    light: 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800',
    prompts: [
      'What is the WFH policy?',
      'Explain the performance review process',
      'What is the code of conduct?',
    ],
  },
  {
    label: 'Attendance & Schedule',
    icon: Clock,
    color: 'from-amber-500 to-orange-500',
    light: 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    prompts: [
      'What are upcoming company holidays?',
      'What are my working hours?',
      'How do I regularise an attendance entry?',
    ],
  },
];

// ── Markdown renderer ──────────────────────────────────────────────────────────
function renderMarkdown(text) {
  const lines = text.split('\n');
  const elements = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Code block
    if (line.startsWith('```')) {
      const lang = line.slice(3).trim();
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      elements.push(
        <div key={i} className="my-2 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700">
          {lang && (
            <div className="px-3 py-1 bg-gray-100 dark:bg-gray-800 text-[10px] font-mono font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest border-b border-gray-200 dark:border-gray-700">
              {lang}
            </div>
          )}
          <pre className="px-4 py-3 bg-gray-50 dark:bg-gray-900/80 text-xs font-mono text-gray-800 dark:text-gray-200 overflow-x-auto">
            <code>{codeLines.join('\n')}</code>
          </pre>
        </div>
      );
      i++;
      continue;
    }

    // H3
    if (line.startsWith('### ')) {
      elements.push(<h3 key={i} className="font-bold text-sm text-gray-900 dark:text-white mt-3 mb-1">{inlineFormat(line.slice(4))}</h3>);
      i++; continue;
    }
    // H2
    if (line.startsWith('## ')) {
      elements.push(<h2 key={i} className="font-bold text-base text-gray-900 dark:text-white mt-3 mb-1.5 border-b border-gray-100 dark:border-gray-800 pb-1">{inlineFormat(line.slice(3))}</h2>);
      i++; continue;
    }

    // Unordered list
    if (line.match(/^[-*•]\s/)) {
      const listItems = [];
      while (i < lines.length && lines[i].match(/^[-*•]\s/)) {
        listItems.push(<li key={i} className="flex items-start gap-2"><span className="w-1.5 h-1.5 rounded-full bg-indigo-400 dark:bg-indigo-500 mt-[6px] flex-shrink-0" /><span>{inlineFormat(lines[i].slice(2))}</span></li>);
        i++;
      }
      elements.push(<ul key={`ul-${i}`} className="space-y-1 my-2 text-sm">{listItems}</ul>);
      continue;
    }

    // Ordered list
    if (line.match(/^\d+\.\s/)) {
      const listItems = [];
      let num = 1;
      while (i < lines.length && lines[i].match(/^\d+\.\s/)) {
        listItems.push(
          <li key={i} className="flex items-start gap-2.5">
            <span className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 text-[10px] font-bold flex-shrink-0 flex items-center justify-center mt-0.5">{num}</span>
            <span>{inlineFormat(lines[i].replace(/^\d+\.\s/, ''))}</span>
          </li>
        );
        num++; i++;
      }
      elements.push(<ol key={`ol-${i}`} className="space-y-1.5 my-2 text-sm">{listItems}</ol>);
      continue;
    }

    // Horizontal rule
    if (line.match(/^---+$/)) {
      elements.push(<hr key={i} className="my-3 border-gray-200 dark:border-gray-700" />);
      i++; continue;
    }

    // Blockquote
    if (line.startsWith('> ')) {
      elements.push(
        <blockquote key={i} className="border-l-2 border-indigo-400 pl-3 my-2 text-sm text-gray-600 dark:text-gray-400 italic">
          {inlineFormat(line.slice(2))}
        </blockquote>
      );
      i++; continue;
    }

    // Empty line
    if (!line.trim()) {
      elements.push(<div key={i} className="h-2" />);
      i++; continue;
    }

    // Regular paragraph
    elements.push(<p key={i} className="text-sm leading-relaxed">{inlineFormat(line)}</p>);
    i++;
  }

  return elements;
}

function inlineFormat(text) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**'))
      return <strong key={i} className="font-semibold text-gray-900 dark:text-white">{part.slice(2, -2)}</strong>;
    if (part.startsWith('*') && part.endsWith('*'))
      return <em key={i} className="italic">{part.slice(1, -1)}</em>;
    if (part.startsWith('`') && part.endsWith('`'))
      return <code key={i} className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 text-indigo-600 dark:text-indigo-400 text-[11px] font-mono rounded">{part.slice(1, -1)}</code>;
    return part;
  });
}

// ── Copy button ────────────────────────────────────────────────────────────────
function CopyBtn({ text }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button onClick={copy}
      className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-all">
      {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

// ── Typing dots ────────────────────────────────────────────────────────────────
function TypingDots() {
  return (
    <div className="flex items-center gap-1 px-1 py-0.5">
      {[0, 1, 2].map(i => (
        <div key={i}
          className="w-2 h-2 rounded-full bg-indigo-400 dark:bg-indigo-500"
          style={{ animation: 'typingBounce 1.2s infinite ease-in-out', animationDelay: `${i * 0.2}s` }}
        />
      ))}
    </div>
  );
}

// ── Welcome screen ─────────────────────────────────────────────────────────────
function WelcomeScreen({ user, onPrompt }) {
  const firstName = user?.name?.split(' ')[0] || 'there';
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 py-10 overflow-y-auto">
      {/* Aria avatar */}
      <div className="relative mb-6">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shadow-xl shadow-blue-500/25">
          <Bot className="w-10 h-10 text-white" />
        </div>
        <span className="absolute -bottom-1 -right-1 w-6 h-6 bg-emerald-400 rounded-full border-2 border-white dark:border-gray-900 flex items-center justify-center">
          <Sparkles className="w-3 h-3 text-white" />
        </span>
      </div>

      <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
        Hi {firstName}, I'm Aria
      </h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 text-center max-w-sm mb-8">
        Your AI-powered HR assistant. I can answer questions about your leave, payroll, company policies, and much more.
      </p>

      {/* Capability cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-2xl mb-8">
        {PROMPT_GROUPS.map(group => {
          const Icon = group.icon;
          return (
            <div key={group.label} className={`rounded-2xl border p-4 ${group.light} transition-all hover:shadow-sm`}>
              <div className="flex items-center gap-2.5 mb-3">
                <div className={`w-7 h-7 rounded-xl bg-gradient-to-br ${group.color} flex items-center justify-center shadow-sm`}>
                  <Icon className="w-3.5 h-3.5 text-white" />
                </div>
                <p className="text-xs font-bold">{group.label}</p>
              </div>
              <div className="space-y-1.5">
                {group.prompts.map(p => (
                  <button key={p} onClick={() => onPrompt(p)}
                    className="w-full text-left flex items-center gap-2 text-xs py-1.5 px-2 rounded-lg bg-white/60 dark:bg-white/5 hover:bg-white dark:hover:bg-white/10 transition-colors group">
                    <ChevronRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                    <span className="truncate">{p}</span>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function ChatPage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [error, setError] = useState('');
  const endRef   = useRef(null);
  const inputRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 140) + 'px';
  }, [input]);

  const send = useCallback(async (text) => {
    const msg = (text || input).trim();
    if (!msg || typing) return;
    setInput('');
    setError('');
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setMessages(p => [...p, { id: Date.now(), role: 'user', text: msg, time }]);
    setTyping(true);
    try {
      const res = await chatApi.send(msg, sessionId);
      setSessionId(res.session_id);
      setMessages(p => [...p, {
        id: Date.now() + 1, role: 'ai', text: res.reply, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        sources: res.sources,
      }]);
    } catch (err) {
      setError(err.message || 'Failed to reach Aria. Make sure Ollama is running.');
      setMessages(p => [...p, {
        id: Date.now() + 1, role: 'ai', text: `I couldn't connect to the AI backend.\n\n**To fix:** Run \`ollama serve\` in your terminal and ensure the model is available.`, time,
        isError: true,
      }]);
    } finally {
      setTyping(false);
      setTimeout(() => textareaRef.current?.focus(), 50);
    }
  }, [input, typing, sessionId]);

  const newSession = () => {
    setSessionId(null);
    setMessages([]);
    setError('');
    setTimeout(() => textareaRef.current?.focus(), 50);
  };

  const hasMessages = messages.length > 0;

  return (
    <>
      <style>{`
        @keyframes typingBounce {
          0%, 60%, 100% { transform: translateY(0); opacity: .6; }
          30%            { transform: translateY(-6px); opacity: 1; }
        }
        @keyframes msgIn {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .msg-in { animation: msgIn .2s ease-out; }
      `}</style>

      <div className="flex h-[calc(100vh-112px)] gap-5">

        {/* ── Left sidebar ── */}
        <aside className="hidden xl:flex w-64 flex-shrink-0 flex-col gap-4">
          {/* Aria branding card */}
          <div className="relative rounded-2xl overflow-hidden shadow-lg">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-600 to-violet-700" />
            <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 70% 50%, white 0%, transparent 60%)' }} />
            <div className="relative p-5">
              <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/30 flex items-center justify-center mb-4 shadow-lg">
                <Bot className="w-6 h-6 text-white" />
              </div>
              <p className="text-white font-bold text-base">Aria AI Assistant</p>
              <p className="text-white/60 text-xs mt-1 leading-relaxed">Powered by Ollama · Runs locally · Private by default</p>
              <div className="flex items-center gap-1.5 mt-3">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[11px] text-emerald-300 font-semibold">{typing ? 'Thinking…' : 'Online'}</span>
              </div>
            </div>
          </div>

          {/* Capabilities */}
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-5 flex-1">
            <p className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-4">What Aria knows</p>
            <div className="space-y-3">
              {[
                { icon: CalendarDays, label: 'Leave balances & policies',  color: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400' },
                { icon: Banknote,     label: 'Payroll & payslip history',  color: 'bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400' },
                { icon: BookOpen,     label: 'Company policies (RAG)',     color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400' },
                { icon: Users,        label: 'Team & org structure',       color: 'bg-pink-100 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400' },
                { icon: Clock,        label: 'Attendance & schedules',     color: 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400' },
                { icon: Zap,          label: 'HR guidelines & procedures', color: 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400' },
              ].map(({ icon: Icon, label, color }) => (
                <div key={label} className="flex items-center gap-2.5">
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${color}`}>
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-400 leading-tight">{label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Session info */}
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">Session</p>
              <span className={`w-1.5 h-1.5 rounded-full ${sessionId ? 'bg-emerald-400' : 'bg-gray-300 dark:bg-gray-600'}`} />
            </div>
            <p className="text-[10px] text-gray-400 font-mono truncate mb-3">
              {sessionId ? sessionId.slice(0, 20) + '…' : 'No active session'}
            </p>
            <p className="text-[10px] text-gray-400 mb-3">{messages.length} message{messages.length !== 1 ? 's' : ''} in session</p>
            <button onClick={newSession}
              className="w-full flex items-center justify-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-gray-700 rounded-xl py-2 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-700 dark:hover:text-gray-200 transition-colors font-medium">
              <RefreshCw className="w-3.5 h-3.5" /> New Session
            </button>
          </div>
        </aside>

        {/* ── Chat panel ── */}
        <div className="flex-1 flex flex-col bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden min-w-0">

          {/* Header */}
          <div className="flex items-center gap-3 px-5 py-3.5 border-b border-gray-100 dark:border-gray-800 flex-shrink-0">
            <div className="relative">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shadow-md shadow-blue-500/20">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-400 rounded-full border-2 border-white dark:border-gray-900" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-sm text-gray-900 dark:text-white">Aria — HR Assistant</p>
              <p className="text-xs text-gray-400 dark:text-gray-500">
                {typing ? (
                  <span className="text-indigo-500 dark:text-indigo-400 font-medium">Thinking…</span>
                ) : 'Ask me anything about HR, leave, payroll or policies'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden sm:flex items-center gap-1.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Local AI
              </span>
              {hasMessages && (
                <button onClick={newSession} title="New session"
                  className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors">
                  <RefreshCw className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Messages / Welcome */}
          {!hasMessages ? (
            <WelcomeScreen user={user} onPrompt={p => { setInput(p); setTimeout(() => send(p), 0); }} />
          ) : (
            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
              {messages.map(msg => (
                <div key={msg.id}
                  className={cn('flex gap-3 msg-in', msg.role === 'user' ? 'flex-row-reverse' : 'flex-row')}>

                  {/* Avatar */}
                  {msg.role === 'ai' ? (
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center flex-shrink-0 shadow-sm mt-0.5">
                      <Bot className="w-4 h-4 text-white" />
                    </div>
                  ) : (
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-gray-600 to-gray-700 flex items-center justify-center text-white text-xs font-bold flex-shrink-0 mt-0.5 shadow-sm">
                      {user?.avatar_initials || user?.name?.split(' ').map(n => n[0]).join('').slice(0,2).toUpperCase() || 'U'}
                    </div>
                  )}

                  {/* Bubble */}
                  <div className={cn('flex flex-col gap-1.5 max-w-[75%]', msg.role === 'user' ? 'items-end' : 'items-start')}>
                    <div className={cn(
                      'group relative px-4 py-3 rounded-2xl',
                      msg.role === 'user'
                        ? 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-tr-sm shadow-md shadow-blue-500/15'
                        : msg.isError
                          ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-tl-sm'
                          : 'bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-tl-sm',
                    )}>
                      {msg.role === 'user' ? (
                        <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                      ) : (
                        <div className={cn(
                          'prose-sm space-y-0.5',
                          msg.isError ? 'text-red-700 dark:text-red-300' : 'text-gray-800 dark:text-gray-200',
                        )}>
                          {renderMarkdown(msg.text)}
                        </div>
                      )}

                      {/* Copy button for AI */}
                      {msg.role === 'ai' && !msg.isError && (
                        <div className="absolute -top-2 -right-2">
                          <CopyBtn text={msg.text} />
                        </div>
                      )}
                    </div>

                    {/* Meta row */}
                    <div className={cn('flex items-center gap-2 flex-wrap', msg.role === 'user' ? 'justify-end' : 'justify-start')}>
                      <span className="text-[10px] text-gray-400 dark:text-gray-500">{msg.time}</span>
                      {/* Sources */}
                      {msg.sources?.length > 0 && (
                        <>
                          <span className="text-[10px] text-gray-300 dark:text-gray-600">·</span>
                          {msg.sources.map(s => (
                            <span key={s} className="flex items-center gap-1 text-[10px] font-semibold bg-violet-50 dark:bg-violet-900/20 text-violet-600 dark:text-violet-400 px-2 py-0.5 rounded-full border border-violet-100 dark:border-violet-800">
                              <FileText className="w-2.5 h-2.5" /> {s}
                            </span>
                          ))}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {/* Typing indicator */}
              {typing && (
                <div className="flex gap-3 items-end msg-in">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center flex-shrink-0 shadow-sm">
                    <Bot className="w-4 h-4 text-white" />
                  </div>
                  <div className="px-4 py-3.5 bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-2xl rounded-tl-sm">
                    <TypingDots />
                  </div>
                </div>
              )}

              <div ref={endRef} />
            </div>
          )}

          {/* Error banner */}
          {error && (
            <div className="mx-4 mb-2 flex items-center gap-2 px-3 py-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-600 dark:text-red-400 flex-shrink-0">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="flex-1">{error}</span>
              <button onClick={() => setError('')} className="flex-shrink-0 hover:text-red-800 dark:hover:text-red-200"><X className="w-3.5 h-3.5" /></button>
            </div>
          )}

          {/* Quick chips (only when conversation started) */}
          {hasMessages && (
            <div className="px-4 pb-2 flex gap-1.5 overflow-x-auto flex-shrink-0 scrollbar-hide">
              {['Leave balance?', 'WFH policy?', 'Latest payslip?', 'Upcoming holidays?', 'Performance review?'].map(q => (
                <button key={q} onClick={() => send(q)} disabled={typing}
                  className="flex-shrink-0 text-[11px] font-medium bg-gray-50 dark:bg-gray-800 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 hover:text-indigo-600 dark:hover:text-indigo-400 border border-gray-200 dark:border-gray-700 hover:border-indigo-200 dark:hover:border-indigo-800 text-gray-500 dark:text-gray-400 rounded-full px-3 py-1.5 transition-colors disabled:opacity-40">
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <div className="px-4 pb-4 pt-2 border-t border-gray-100 dark:border-gray-800 flex-shrink-0">
            <div className={cn(
              'flex items-end gap-2 bg-gray-50 dark:bg-gray-800 border rounded-2xl px-4 py-2.5 transition-all duration-150',
              typing ? 'border-indigo-200 dark:border-indigo-800' : 'border-gray-200 dark:border-gray-700 focus-within:border-indigo-400 dark:focus-within:border-indigo-600 focus-within:shadow-sm focus-within:shadow-indigo-500/10',
            )}>
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
                }}
                disabled={typing}
                placeholder="Ask Aria about leave, payroll, policies… (Enter to send)"
                className="flex-1 bg-transparent text-sm text-gray-800 dark:text-gray-200 placeholder-gray-400 dark:placeholder-gray-500 outline-none resize-none leading-relaxed min-h-[24px]"
                style={{ maxHeight: 140 }}
              />
              <div className="flex items-center gap-1 pb-0.5 flex-shrink-0">
                <button
                  onClick={() => send()}
                  disabled={typing || !input.trim()}
                  className={cn(
                    'w-8 h-8 rounded-xl flex items-center justify-center transition-all',
                    input.trim() && !typing
                      ? 'bg-gradient-to-br from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-md shadow-blue-500/25 hover:shadow-blue-500/40 hover:-translate-y-0.5'
                      : 'bg-gray-200 dark:bg-gray-700 text-gray-400 cursor-not-allowed',
                  )}>
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <p className="text-[10px] text-gray-300 dark:text-gray-600 text-center mt-2">
              Enter to send · Shift+Enter for new line · Aria may make mistakes — verify important info
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
