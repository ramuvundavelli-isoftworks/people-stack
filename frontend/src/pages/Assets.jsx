import { useState, useEffect } from 'react';
import { Monitor, Laptop, Phone, Package, Plus, X, RefreshCw, Search, UserCheck, AlertTriangle, Trash2, Settings, CheckCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.jsx';

const API = 'http://localhost:8000/api/v1';
const hdrs = () => ({ Authorization: `Bearer ${localStorage.getItem('peoplestack_token')}`, 'Content-Type': 'application/json' });

const CAT_CFG = {
  laptop:    { icon: Laptop,  grad: 'from-blue-500 to-indigo-600',  label: 'Laptop' },
  phone:     { icon: Phone,   grad: 'from-violet-500 to-purple-600',label: 'Phone' },
  monitor:   { icon: Monitor, grad: 'from-teal-500 to-cyan-600',    label: 'Monitor' },
  keyboard:  { icon: Settings,grad: 'from-gray-500 to-slate-600',   label: 'Keyboard' },
  furniture: { icon: Package, grad: 'from-amber-500 to-orange-500', label: 'Furniture' },
  vehicle:   { icon: Package, grad: 'from-emerald-500 to-green-600',label: 'Vehicle' },
  software:  { icon: Settings,grad: 'from-pink-500 to-rose-600',    label: 'Software' },
  other:     { icon: Package, grad: 'from-slate-400 to-gray-500',   label: 'Other' },
};

const STATUS_CFG = {
  available:   { label: 'Available',   cls: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300' },
  assigned:    { label: 'Assigned',    cls: 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300' },
  maintenance: { label: 'Maintenance', cls: 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300' },
  retired:     { label: 'Retired',     cls: 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400' },
};

const EMPTY_FORM = { name: '', category: 'laptop', brand: '', model: '', serial_number: '', asset_tag: '', purchase_cost: '', notes: '' };

export default function AssetsPage() {
  const { isAdmin } = useAuth();
  const [assets, setAssets]     = useState([]);
  const [employees, setEmployees] = useState([]);
  const [stats, setStats]       = useState({});
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const [catFilter, setCat]     = useState('');
  const [statusFilter, setStatus] = useState('');
  const [showAdd, setShowAdd]   = useState(false);
  const [form, setForm]         = useState(EMPTY_FORM);
  const [assignTarget, setAssign] = useState(null);  // asset being assigned
  const [assignEmp, setAssignEmp] = useState('');
  const [saving, setSaving]     = useState(false);

  useEffect(() => { load(); loadEmployees(); }, []);

  async function load() {
    setLoading(true);
    try {
      const [ar, sr] = await Promise.all([
        fetch(`${API}/assets`, { headers: hdrs() }),
        fetch(`${API}/assets/stats`, { headers: hdrs() }),
      ]);
      const [a, s] = await Promise.all([ar.json(), sr.json()]);
      setAssets(Array.isArray(a) ? a : []); setStats(s);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  }

  async function loadEmployees() {
    try {
      const r = await fetch(`${API}/employees?limit=500`, { headers: hdrs() });
      const d = await r.json();
      setEmployees(Array.isArray(d) ? d : (d?.employees || d?.items || []));
    } catch (e) { console.error(e); }
  }

  async function createAsset() {
    setSaving(true);
    try {
      await fetch(`${API}/assets`, { method: 'POST', headers: hdrs(), body: JSON.stringify({ ...form, purchase_cost: form.purchase_cost ? +form.purchase_cost : null }) });
      setShowAdd(false); setForm(EMPTY_FORM); load();
    } catch (e) { console.error(e); } finally { setSaving(false); }
  }

  async function assignAsset() {
    if (!assignTarget) return;
    setSaving(true);
    try {
      await fetch(`${API}/assets/${assignTarget.id}/assign`, { method: 'PATCH', headers: hdrs(), body: JSON.stringify({ employee_id: assignEmp || null }) });
      setAssign(null); setAssignEmp(''); load();
    } catch (e) { console.error(e); } finally { setSaving(false); }
  }

  async function del(id) {
    if (!confirm('Delete this asset?')) return;
    await fetch(`${API}/assets/${id}`, { method: 'DELETE', headers: hdrs() });
    load();
  }

  const filtered = assets.filter(a => {
    const q = search.toLowerCase();
    const mq = !q || a.name.toLowerCase().includes(q) || (a.brand || '').toLowerCase().includes(q) || (a.asset_tag || '').toLowerCase().includes(q);
    const mc = !catFilter || a.category === catFilter;
    const ms = !statusFilter || a.status === statusFilter;
    return mq && mc && ms;
  });

  return (
    <div className="space-y-5">
      {/* Hero */}
      <div className="bg-gradient-to-br from-slate-700 to-gray-800 dark:from-slate-800 dark:to-gray-900 rounded-2xl relative overflow-hidden shadow-xl px-8 pt-8 pb-6">
        <div className="absolute -right-10 -top-10 w-56 h-56 rounded-full bg-white/10" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/30 flex items-center justify-center">
              <Monitor className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Asset Management</h1>
              <p className="text-white/70 text-sm mt-0.5">Track and assign company assets</p>
            </div>
          </div>
          {isAdmin && (
            <button onClick={() => setShowAdd(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-gray-800 text-sm font-bold hover:bg-gray-100 transition-colors shadow self-start">
              <Plus className="w-4 h-4" /> Add Asset
            </button>
          )}
        </div>
        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
          {[
            { label: 'Total Assets',  value: stats.total ?? 0 },
            { label: 'Available',     value: stats.available ?? 0 },
            { label: 'Assigned',      value: stats.assigned ?? 0 },
            { label: 'Maintenance',   value: stats.maintenance ?? 0 },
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
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name, tag, brand…"
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
          </div>
          <select value={catFilter} onChange={e => setCat(e.target.value)}
            className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-400">
            <option value="">All Categories</option>
            {Object.keys(CAT_CFG).map(c => <option key={c} value={c} className="capitalize">{CAT_CFG[c].label}</option>)}
          </select>
          <select value={statusFilter} onChange={e => setStatus(e.target.value)}
            className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-400">
            <option value="">All Status</option>
            {Object.entries(STATUS_CFG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
          <button onClick={load} className="p-2 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
            <RefreshCw className={`w-4 h-4 text-gray-400 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => <div key={i} className="h-52 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-16 text-center">
          <Monitor className="w-12 h-12 text-gray-200 dark:text-gray-700 mx-auto mb-3" />
          <p className="text-sm text-gray-400">No assets found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(a => {
            const cc = CAT_CFG[a.category] || CAT_CFG.other;
            const sc = STATUS_CFG[a.status] || STATUS_CFG.available;
            const Icon = cc.icon;
            return (
              <div key={a.id} className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm hover:shadow-md transition-all overflow-hidden">
                <div className={`h-16 bg-gradient-to-r ${cc.grad} relative`}>
                  <div className="absolute inset-0 bg-black/10" />
                  <div className="absolute top-3 right-3">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/20 text-white border border-white/20`}>{sc.label}</span>
                  </div>
                </div>
                <div className="px-4 pb-4">
                  <div className="-mt-5 mb-3 relative z-10">
                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${cc.grad} flex items-center justify-center shadow-md`}>
                      <Icon className="w-5 h-5 text-white" />
                    </div>
                  </div>
                  <p className="font-bold text-sm text-gray-900 dark:text-white truncate">{a.name}</p>
                  {(a.brand || a.model) && <p className="text-xs text-gray-400 truncate">{[a.brand, a.model].filter(Boolean).join(' · ')}</p>}
                  {a.asset_tag && <p className="text-[10px] font-mono text-gray-300 dark:text-gray-600 mt-1">{a.asset_tag}</p>}
                  {a.assigned_name && (
                    <div className="mt-2 flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400">
                      <UserCheck className="w-3 h-3" />
                      <span className="truncate">{a.assigned_name}</span>
                    </div>
                  )}
                  {isAdmin && (
                    <div className="mt-3 flex gap-2">
                      <button onClick={() => { setAssign(a); setAssignEmp(a.assigned_to || ''); }}
                        className="flex-1 text-[11px] font-bold px-2 py-1.5 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-600 transition-colors">
                        {a.assigned_to ? 'Reassign' : 'Assign'}
                      </button>
                      <button onClick={() => del(a.id)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-gray-300 hover:text-red-500 transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Asset Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setShowAdd(false)}>
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <div className="relative w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="h-1.5 bg-gradient-to-r from-slate-600 to-gray-700" />
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
              <h2 className="font-bold text-gray-900 dark:text-white">Add New Asset</h2>
              <button onClick={() => setShowAdd(false)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><X className="w-4 h-4 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4">
              {[
                { label: 'Asset Name *', key: 'name', type: 'text' },
                { label: 'Brand', key: 'brand', type: 'text' },
                { label: 'Model', key: 'model', type: 'text' },
                { label: 'Serial Number', key: 'serial_number', type: 'text' },
                { label: 'Asset Tag', key: 'asset_tag', type: 'text' },
                { label: 'Purchase Cost', key: 'purchase_cost', type: 'number' },
              ].map(f => (
                <div key={f.key}>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">{f.label}</label>
                  <input type={f.type} value={form[f.key]} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400" />
                </div>
              ))}
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Category</label>
                <select value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400">
                  {Object.entries(CAT_CFG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              </div>
            </div>
            <div className="px-6 pb-6 flex gap-3">
              <button onClick={() => setShowAdd(false)} className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
              <button onClick={createAsset} disabled={saving || !form.name}
                className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-slate-600 to-gray-700 text-white text-sm font-bold hover:opacity-90 disabled:opacity-60 transition-all">
                {saving ? 'Adding…' : 'Add Asset'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Modal */}
      {assignTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setAssign(null)}>
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <div className="relative w-full max-w-sm bg-white dark:bg-gray-900 rounded-2xl shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="h-1.5 bg-gradient-to-r from-blue-500 to-indigo-600" />
            <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800">
              <h2 className="font-bold text-gray-900 dark:text-white">Assign Asset</h2>
              <p className="text-xs text-gray-400 mt-0.5">{assignTarget.name}</p>
            </div>
            <div className="p-6">
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Assign To</label>
              <select value={assignEmp} onChange={e => setAssignEmp(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400">
                <option value="">Unassign (make available)</option>
                {employees.map(e => <option key={e.id} value={e.id}>{e.full_name} — {e.job_title || e.email}</option>)}
              </select>
            </div>
            <div className="px-6 pb-6 flex gap-3">
              <button onClick={() => setAssign(null)} className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
              <button onClick={assignAsset} disabled={saving}
                className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-bold hover:opacity-90 disabled:opacity-60 transition-all">
                {saving ? 'Saving…' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
