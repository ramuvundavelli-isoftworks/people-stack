import { useState, useEffect } from 'react';
import { Receipt, Plus, X, RefreshCw, Search, CheckCircle, XCircle, Clock, DollarSign, Trash2, AlertCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.jsx';

const API = 'http://localhost:8000/api/v1';
const hdrs = () => ({ Authorization: `Bearer ${localStorage.getItem('peoplestack_token')}`, 'Content-Type': 'application/json' });

const STATUS_CFG = {
  draft:     { label: 'Draft',     cls: 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300',         icon: Clock },
  submitted: { label: 'Submitted', cls: 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300',   icon: Clock },
  approved:  { label: 'Approved',  cls: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300', icon: CheckCircle },
  rejected:  { label: 'Rejected',  cls: 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300',           icon: XCircle },
  paid:      { label: 'Paid',      cls: 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300',       icon: CheckCircle },
};

const CAT_COLORS = {
  food: 'from-orange-500 to-amber-500', transport: 'from-blue-500 to-cyan-500',
  accommodation: 'from-violet-500 to-purple-600', equipment: 'from-teal-500 to-emerald-500',
  training: 'from-indigo-500 to-blue-500', medical: 'from-red-500 to-rose-500', other: 'from-gray-400 to-gray-500',
};

const EMPTY_FORM = { title: '', category: 'other', amount: '', currency: 'USD', expense_date: '', description: '' };

export default function ExpensesPage() {
  const { isAdmin } = useAuth();
  const [expenses, setExpenses] = useState([]);
  const [stats, setStats]       = useState({});
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const [statusF, setStatusF]   = useState('');
  const [showAdd, setShowAdd]   = useState(false);
  const [form, setForm]         = useState(EMPTY_FORM);
  const [saving, setSaving]     = useState(false);
  const [error, setError]       = useState('');

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    try {
      const [er, sr] = await Promise.all([
        fetch(`${API}/expenses`, { headers: hdrs() }),
        fetch(`${API}/expenses/stats`, { headers: hdrs() }),
      ]);
      const [e, s] = await Promise.all([er.json(), sr.json()]);
      setExpenses(e); setStats(s);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  }

  async function submit() {
    if (!form.title || !form.amount || !form.expense_date) { setError('Title, amount and date are required'); return; }
    setSaving(true); setError('');
    try {
      const r = await fetch(`${API}/expenses`, { method: 'POST', headers: hdrs(), body: JSON.stringify({ ...form, amount: +form.amount }) });
      if (!r.ok) throw new Error((await r.json()).detail || 'Failed');
      setShowAdd(false); setForm(EMPTY_FORM); load();
    } catch (e) { setError(e.message); } finally { setSaving(false); }
  }

  async function submitForApproval(id) {
    await fetch(`${API}/expenses/${id}/submit`, { method: 'PATCH', headers: hdrs() });
    load();
  }

  async function approve(id, action) {
    await fetch(`${API}/expenses/${id}/approve`, { method: 'PATCH', headers: hdrs(), body: JSON.stringify({ action }) });
    load();
  }

  async function del(id) {
    if (!confirm('Delete this expense?')) return;
    await fetch(`${API}/expenses/${id}`, { method: 'DELETE', headers: hdrs() });
    load();
  }

  const filtered = expenses.filter(e => {
    const q = search.toLowerCase();
    const mq = !q || e.title.toLowerCase().includes(q) || (e.category || '').toLowerCase().includes(q);
    const ms = !statusF || e.status === statusF;
    return mq && ms;
  });

  return (
    <div className="space-y-5">
      {/* Hero */}
      <div className="bg-gradient-to-br from-teal-600 to-emerald-700 dark:from-teal-700 dark:to-emerald-800 rounded-2xl relative overflow-hidden shadow-xl px-8 pt-8 pb-6">
        <div className="absolute -right-10 -top-10 w-56 h-56 rounded-full bg-white/10" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/30 flex items-center justify-center">
              <Receipt className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Expenses</h1>
              <p className="text-white/70 text-sm mt-0.5">Track and manage expense claims</p>
            </div>
          </div>
          <button onClick={() => setShowAdd(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-teal-700 text-sm font-bold hover:bg-teal-50 transition-colors shadow self-start">
            <Plus className="w-4 h-4" /> New Expense
          </button>
        </div>
        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
          {[
            { label: 'Total Claims',    value: stats.total_count ?? 0 },
            { label: 'Pending Amount',  value: `$${((stats.pending_amount ?? 0)).toFixed(0)}` },
            { label: 'Approved Amount', value: `$${((stats.approved_amount ?? 0)).toFixed(0)}` },
            { label: 'Rejected',        value: stats.rejected_count ?? 0 },
          ].map(({ label, value }) => (
            <div key={label} className="bg-white/10 border border-white/20 rounded-2xl px-4 py-3">
              <p className="text-xs text-white/70 font-medium mb-1">{label}</p>
              <p className="text-2xl font-bold text-white">{value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm px-5 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search expenses…"
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400" />
          </div>
          <select value={statusF} onChange={e => setStatusF(e.target.value)}
            className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-teal-400">
            <option value="">All Status</option>
            {Object.entries(STATUS_CFG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          <button onClick={load} className="p-2 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
            <RefreshCw className={`w-4 h-4 text-gray-400 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden">
        {loading ? (
          <div className="space-y-px">
            {[...Array(5)].map((_, i) => <div key={i} className="h-16 bg-gray-50 dark:bg-gray-800/50 animate-pulse" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Receipt className="w-12 h-12 text-gray-200 dark:text-gray-700" />
            <p className="text-sm text-gray-400">No expenses found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  {['Expense', 'Category', 'Amount', 'Date', 'Status', ''].map(h => (
                    <th key={h} className="text-left px-5 py-3 text-[11px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(e => {
                  const sc = STATUS_CFG[e.status] || STATUS_CFG.draft;
                  const StatusIcon = sc.icon;
                  const catColor = CAT_COLORS[e.category] || CAT_COLORS.other;
                  return (
                    <tr key={e.id} className="border-b border-gray-50 dark:border-gray-800/50 last:border-0 hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${catColor} flex items-center justify-center flex-shrink-0`}>
                            <DollarSign className="w-4 h-4 text-white" />
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900 dark:text-white text-sm">{e.title}</p>
                            {isAdmin && e.employee_name && <p className="text-xs text-gray-400">{e.employee_name}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="capitalize text-xs font-medium text-gray-600 dark:text-gray-400">{e.category}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="font-bold text-gray-900 dark:text-white">{e.currency} {Number(e.amount).toFixed(2)}</span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-gray-500 dark:text-gray-400">{e.expense_date}</td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full ${sc.cls}`}>
                          <StatusIcon className="w-3 h-3" /> {sc.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1 justify-end">
                          {e.status === 'draft' && (
                            <button onClick={() => submitForApproval(e.id)}
                              className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-teal-600 text-white hover:bg-teal-700 transition-colors">Submit</button>
                          )}
                          {isAdmin && e.status === 'submitted' && (
                            <>
                              <button onClick={() => approve(e.id, 'approve')} className="p-1.5 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-900/20 text-gray-300 hover:text-emerald-600 transition-colors" title="Approve"><CheckCircle className="w-4 h-4" /></button>
                              <button onClick={() => approve(e.id, 'reject')} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-gray-300 hover:text-red-500 transition-colors" title="Reject"><XCircle className="w-4 h-4" /></button>
                            </>
                          )}
                          <button onClick={() => del(e.id)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-gray-300 hover:text-red-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setShowAdd(false)}>
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <div className="relative w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="h-1.5 bg-gradient-to-r from-teal-500 to-emerald-600" />
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
              <h2 className="font-bold text-gray-900 dark:text-white">New Expense</h2>
              <button onClick={() => setShowAdd(false)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><X className="w-4 h-4 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4">
              {error && <div className="flex gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-sm text-red-700 dark:text-red-300"><AlertCircle className="w-4 h-4 flex-shrink-0" />{error}</div>}
              {[
                { label: 'Title *', key: 'title', type: 'text' },
                { label: 'Amount *', key: 'amount', type: 'number' },
                { label: 'Date *', key: 'expense_date', type: 'date' },
                { label: 'Description', key: 'description', type: 'text' },
              ].map(f => (
                <div key={f.key}>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">{f.label}</label>
                  <input type={f.type} value={form[f.key]} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400" />
                </div>
              ))}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Category</label>
                  <select value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400">
                    {['food','transport','accommodation','equipment','training','medical','other'].map(c => <option key={c} value={c} className="capitalize">{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Currency</label>
                  <select value={form.currency} onChange={e => setForm(p => ({ ...p, currency: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-400">
                    {['USD','EUR','GBP','INR','CAD','AUD'].map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
            </div>
            <div className="px-6 pb-6 flex gap-3">
              <button onClick={() => setShowAdd(false)} className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
              <button onClick={submit} disabled={saving}
                className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 text-white text-sm font-bold hover:opacity-90 disabled:opacity-60 transition-all">
                {saving ? 'Saving…' : 'Save Expense'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
