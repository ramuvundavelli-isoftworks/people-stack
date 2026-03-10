import { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth.jsx';
import { performanceApi } from '../api/client.js';
import {
  Card, StatCard, Badge, Avatar, Btn, Input, Select, Spinner,
  Modal, Tabs, PageHeader, DataTable, useToast, cn,
} from '../components/UI.jsx';
import {
  Target, TrendingUp, Star, Plus, Edit2, Trash2,
  CheckCircle2, AlertCircle, Clock, BarChart3,
} from 'lucide-react';

// ─── Star Rating display ──────────────────────────────────────────────────────
function StarRating({ value, max = 5, onChange }) {
  return (
    <div className="flex items-center gap-0.5">
      {[...Array(max)].map((_, i) => (
        <button
          key={i}
          type="button"
          onClick={onChange ? () => onChange(i + 1) : undefined}
          className={cn(
            'text-xl transition-colors',
            onChange ? 'cursor-pointer hover:scale-110' : 'cursor-default',
            i < (value || 0) ? 'text-amber-400' : 'text-gray-200 dark:text-gray-700',
          )}
        >
          ★
        </button>
      ))}
      {value > 0 && <span className="ml-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400">{value}/{max}</span>}
    </div>
  );
}

// ─── Progress bar with label ──────────────────────────────────────────────────
function ProgressCircle({ pct, size = 56, color = '#2563EB' }) {
  const r = (size - 8) / 2;
  const circ = 2 * Math.PI * r;
  const fill = circ - (Math.min(pct, 100) / 100) * circ;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e5e7eb" strokeWidth={6} className="dark:stroke-gray-700" />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={color} strokeWidth={6}
          strokeDasharray={circ} strokeDashoffset={fill}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.5s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-[10px] font-bold text-gray-700 dark:text-gray-300">{Math.round(pct)}%</span>
      </div>
    </div>
  );
}

// ─── Goal status config ───────────────────────────────────────────────────────
const GOAL_STATUS = {
  not_started: { label: 'Not Started', variant: 'default',  icon: Clock },
  in_progress: { label: 'In Progress', variant: 'accent',   icon: TrendingUp },
  completed:   { label: 'Completed',   variant: 'success',  icon: CheckCircle2 },
  overdue:     { label: 'Overdue',     variant: 'danger',   icon: AlertCircle },
  cancelled:   { label: 'Cancelled',   variant: 'default',  icon: null },
};

const PRIORITY_BADGE = { low: 'default', medium: 'warning', high: 'danger' };
const REVIEW_STATUS = {
  draft:             { label: 'Draft',            variant: 'default' },
  self_submitted:    { label: 'Self Submitted',   variant: 'accent'  },
  manager_review:    { label: 'Manager Review',   variant: 'warning' },
  completed:         { label: 'Completed',        variant: 'success' },
};

// ─── Goals Tab ────────────────────────────────────────────────────────────────
function GoalsTab() {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editGoal, setEditGoal] = useState(null);
  const [progressEdit, setProgressEdit] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', category: 'professional', priority: 'medium', target_date: '' });
  const [progressVal, setProgressVal] = useState(0);

  const load = async () => {
    setLoading(true);
    try { setGoals(await performanceApi.goals()); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const openAdd = () => { setEditGoal(null); setForm({ title: '', description: '', category: 'professional', priority: 'medium', target_date: '' }); setShowModal(true); };
  const openEdit = g => { setEditGoal(g); setForm({ title: g.title, description: g.description || '', category: g.category, priority: g.priority, target_date: g.target_date }); setShowModal(true); };

  const save = async e => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editGoal) await performanceApi.updateGoal(editGoal.id, form);
      else await performanceApi.createGoal(form);
      toast.show(editGoal ? 'Goal updated' : 'Goal created', 'success');
      setShowModal(false);
      load();
    } catch (err) { toast.show(err.message, 'error'); }
    finally { setSaving(false); }
  };

  const deleteGoal = async id => {
    if (!confirm('Delete this goal?')) return;
    try { await performanceApi.deleteGoal(id); toast.show('Goal deleted', 'success'); load(); }
    catch (err) { toast.show(err.message, 'error'); }
  };

  const saveProgress = async id => {
    try {
      await performanceApi.updateGoal(id, { progress: progressVal });
      toast.show('Progress updated', 'success');
      setProgressEdit(null);
      load();
    } catch (err) { toast.show(err.message, 'error'); }
  };

  const columns = [
    {
      key: 'title', label: 'Goal', sortable: true,
      render: (val, row) => (
        <div>
          <div className="font-semibold text-gray-900 dark:text-white text-sm">{val}</div>
          {row.description && <div className="text-xs text-gray-400 mt-0.5 truncate max-w-xs">{row.description}</div>}
        </div>
      ),
    },
    {
      key: 'category', label: 'Category', sortable: true,
      render: val => <span className="capitalize text-sm text-gray-600 dark:text-gray-400">{val}</span>,
    },
    { key: 'priority', label: 'Priority', render: val => <Badge label={val.charAt(0).toUpperCase() + val.slice(1)} variant={PRIORITY_BADGE[val] || 'default'} /> },
    {
      key: 'progress', label: 'Progress',
      render: (val, row) => (
        progressEdit === row.id ? (
          <div className="flex items-center gap-2 w-40">
            <input
              type="range" min={0} max={100} value={progressVal}
              onChange={e => setProgressVal(Number(e.target.value))}
              className="flex-1 accent-blue-600"
            />
            <span className="text-xs w-8">{progressVal}%</span>
            <Btn className="text-xs py-0.5 px-2" onClick={() => saveProgress(row.id)}>✓</Btn>
            <button onClick={() => setProgressEdit(null)} className="text-xs text-gray-400">✕</button>
          </div>
        ) : (
          <div className="flex items-center gap-2.5 min-w-[100px]">
            <div className="flex-1 bg-gray-100 dark:bg-gray-800 rounded-full h-1.5">
              <div
                className={cn('h-1.5 rounded-full transition-all', val >= 100 ? 'bg-emerald-500' : val > 50 ? 'bg-blue-500' : 'bg-amber-400')}
                style={{ width: `${val}%` }}
              />
            </div>
            <span className="text-xs font-semibold text-gray-600 dark:text-gray-400 w-8">{val}%</span>
            <button
              onClick={() => { setProgressEdit(row.id); setProgressVal(val); }}
              className="text-xs text-gray-400 hover:text-blue-600 transition-colors"
              title="Update progress"
            >
              ✎
            </button>
          </div>
        )
      ),
    },
    { key: 'status', label: 'Status', render: val => { const s = GOAL_STATUS[val] || GOAL_STATUS.not_started; return <Badge label={s.label} variant={s.variant} />; } },
    { key: 'target_date', label: 'Due', sortable: true },
    {
      key: 'id', label: '',
      render: (_, row) => (
        <div className="flex gap-1">
          <button onClick={() => openEdit(row)} className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => deleteGoal(row.id)} className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Btn onClick={openAdd}><Plus className="w-4 h-4" /> Add Goal</Btn>
      </div>

      <DataTable
        columns={columns}
        data={goals}
        loading={loading}
        searchKeys={['title', 'category', 'status']}
        emptyText="No goals yet. Add your first goal to get started."
        pageSize={10}
      />

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editGoal ? 'Edit Goal' : 'Add Goal'}>
        <form id="goal-form" onSubmit={save} className="space-y-4">
          <Input label="Title" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required placeholder="e.g. Complete AWS certification" />
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Description</label>
            <textarea
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              rows={3} placeholder="Optional details..."
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100 resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Select label="Category" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
              options={[{ label: 'Professional', value: 'professional' }, { label: 'Personal', value: 'personal' }, { label: 'Team', value: 'team' }, { label: 'Learning', value: 'learning' }]} />
            <Select label="Priority" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}
              options={[{ label: 'Low', value: 'low' }, { label: 'Medium', value: 'medium' }, { label: 'High', value: 'high' }]} />
          </div>
          <Input label="Target Date" type="date" value={form.target_date} onChange={e => setForm(f => ({ ...f, target_date: e.target.value }))} required />
        </form>
        <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-gray-100 dark:border-gray-800">
          <Btn variant="secondary" onClick={() => setShowModal(false)}>Cancel</Btn>
          <Btn loading={saving} type="submit" form="goal-form">{editGoal ? 'Save Changes' : 'Create Goal'}</Btn>
        </div>
      </Modal>

      <toast.Toasts />
    </div>
  );
}

// ─── KPIs Tab ─────────────────────────────────────────────────────────────────
function KPIsTab() {
  const toast = useToast();
  const [kpis, setKpis] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editKpi, setEditKpi] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', target_value: '', actual_value: '', unit: '%', period: 'Annual' });

  const load = async () => {
    setLoading(true);
    try { setKpis(await performanceApi.kpis()); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const openAdd = () => { setEditKpi(null); setForm({ name: '', description: '', target_value: '', actual_value: '', unit: '%', period: 'Annual' }); setShowModal(true); };
  const openEdit = k => { setEditKpi(k); setForm({ name: k.name, description: k.description || '', target_value: k.target_value, actual_value: k.actual_value, unit: k.unit, period: k.period }); setShowModal(true); };

  const save = async e => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, target_value: Number(form.target_value), actual_value: Number(form.actual_value) };
      if (editKpi) await performanceApi.updateKpi(editKpi.id, payload);
      else await performanceApi.createKpi(payload);
      toast.show(editKpi ? 'KPI updated' : 'KPI created', 'success');
      setShowModal(false);
      load();
    } catch (err) { toast.show(err.message, 'error'); }
    finally { setSaving(false); }
  };

  const deleteKpi = async id => {
    if (!confirm('Delete this KPI?')) return;
    try { await performanceApi.deleteKpi(id); toast.show('KPI deleted', 'success'); load(); }
    catch (err) { toast.show(err.message, 'error'); }
  };

  if (loading) return <Spinner />;

  const getColor = pct => pct >= 100 ? '#10B981' : pct >= 70 ? '#3B82F6' : pct >= 40 ? '#F59E0B' : '#EF4444';

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Btn onClick={openAdd}><Plus className="w-4 h-4" /> Add KPI</Btn>
      </div>

      {kpis.length === 0 ? (
        <Card className="p-12 text-center">
          <BarChart3 className="w-10 h-10 text-gray-300 dark:text-gray-700 mx-auto mb-3" />
          <p className="text-gray-500 dark:text-gray-400 text-sm">No KPIs yet. Add your first KPI to track performance metrics.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {kpis.map(kpi => {
            const pct = kpi.achievement_pct;
            const color = getColor(pct);
            return (
              <Card key={kpi.id} className="p-5">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1 min-w-0 pr-3">
                    <h3 className="font-bold text-gray-900 dark:text-white text-sm truncate">{kpi.name}</h3>
                    {kpi.description && <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{kpi.description}</p>}
                    <div className="flex items-center gap-2 mt-2">
                      <Badge label={kpi.period} variant="accent" />
                      <Badge label={String(kpi.year)} variant="default" />
                    </div>
                  </div>
                  <ProgressCircle pct={pct} size={52} color={color} />
                </div>

                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Target</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200">{Number(kpi.target_value).toLocaleString()} {kpi.unit}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Actual</span>
                    <span className="font-bold" style={{ color }}>{Number(kpi.actual_value).toLocaleString()} {kpi.unit}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500 dark:text-gray-400">Achievement</span>
                    <span className="font-bold" style={{ color }}>{pct}%</span>
                  </div>
                </div>

                <div className="flex gap-2 mt-4 pt-3 border-t border-gray-50 dark:border-gray-800">
                  <Btn variant="secondary" className="flex-1 justify-center text-xs py-1.5" onClick={() => openEdit(kpi)}>
                    <Edit2 className="w-3 h-3" /> Update
                  </Btn>
                  <button onClick={() => deleteKpi(kpi.id)} className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editKpi ? 'Edit KPI' : 'Add KPI'}>
        <form id="kpi-form" onSubmit={save} className="space-y-4">
          <Input label="KPI Name" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required placeholder="e.g. Customer Satisfaction Score" />
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Description</label>
            <textarea
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              rows={2} placeholder="Optional..."
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100 resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Input label="Target" type="number" value={form.target_value} onChange={e => setForm(f => ({ ...f, target_value: e.target.value }))} required placeholder="100" />
            <Input label="Actual" type="number" value={form.actual_value} onChange={e => setForm(f => ({ ...f, actual_value: e.target.value }))} placeholder="0" />
            <Input label="Unit" value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))} placeholder="%, $, units" />
          </div>
          <Select label="Period" value={form.period} onChange={e => setForm(f => ({ ...f, period: e.target.value }))}
            options={[{ label: 'Annual', value: 'Annual' }, { label: 'Q1', value: 'Q1' }, { label: 'Q2', value: 'Q2' }, { label: 'Q3', value: 'Q3' }, { label: 'Q4', value: 'Q4' }]} />
        </form>
        <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-gray-100 dark:border-gray-800">
          <Btn variant="secondary" onClick={() => setShowModal(false)}>Cancel</Btn>
          <Btn loading={saving} type="submit" form="kpi-form">{editKpi ? 'Save Changes' : 'Create KPI'}</Btn>
        </div>
      </Modal>

      <toast.Toasts />
    </div>
  );
}

// ─── Reviews Tab ──────────────────────────────────────────────────────────────
function ReviewsTab() {
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedReview, setSelectedReview] = useState(null);
  const [selfForm, setSelfForm] = useState({ self_rating: 0, self_assessment: '', strengths: '', areas_for_improvement: '' });
  const [managerForm, setManagerForm] = useState({ manager_rating: 0, manager_comments: '', overall_rating: 0 });
  const [saving, setSaving] = useState(false);
  const [createForm, setCreateForm] = useState({ employee_id: '', review_period: 'Annual', year: new Date().getFullYear() });
  const [employees, setEmployees] = useState([]);

  const load = async () => {
    setLoading(true);
    try { setReviews(await performanceApi.reviews()); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const openReview = r => {
    setSelectedReview(r);
    setSelfForm({ self_rating: r.self_rating || 0, self_assessment: r.self_assessment || '', strengths: r.strengths || '', areas_for_improvement: r.areas_for_improvement || '' });
    setManagerForm({ manager_rating: r.manager_rating || 0, manager_comments: r.manager_comments || '', overall_rating: r.overall_rating || 0 });
  };

  const submitSelf = async () => {
    setSaving(true);
    try {
      await performanceApi.submitSelfReview(selectedReview.id, selfForm);
      toast.show('Self-assessment submitted', 'success');
      setSelectedReview(null);
      load();
    } catch (err) { toast.show(err.message, 'error'); }
    finally { setSaving(false); }
  };

  const submitManager = async () => {
    setSaving(true);
    try {
      await performanceApi.submitManagerReview(selectedReview.id, managerForm);
      toast.show('Manager review submitted', 'success');
      setSelectedReview(null);
      load();
    } catch (err) { toast.show(err.message, 'error'); }
    finally { setSaving(false); }
  };

  const createReview = async () => {
    setSaving(true);
    try {
      await performanceApi.createReview(createForm);
      toast.show('Review created', 'success');
      setShowCreate(false);
      load();
    } catch (err) { toast.show(err.message, 'error'); }
    finally { setSaving(false); }
  };

  if (loading) return <Spinner />;

  const canSelfReview = r => r.employee_id === user?.id && ['draft', 'self_submitted'].includes(r.status);
  const canManagerReview = r => isAdmin && r.status === 'self_submitted';

  return (
    <div className="space-y-4">
      {isAdmin && (
        <div className="flex justify-end">
          <Btn onClick={() => setShowCreate(true)}><Plus className="w-4 h-4" /> Create Review Cycle</Btn>
        </div>
      )}

      {reviews.length === 0 ? (
        <Card className="p-12 text-center">
          <Star className="w-10 h-10 text-gray-300 dark:text-gray-700 mx-auto mb-3" />
          <p className="text-gray-500 dark:text-gray-400 text-sm">No performance reviews yet.</p>
          {isAdmin && <p className="text-xs text-gray-400 mt-1">Create a review cycle to get started.</p>}
        </Card>
      ) : (
        <div className="space-y-3">
          {reviews.map(r => {
            const s = REVIEW_STATUS[r.status] || REVIEW_STATUS.draft;
            return (
              <Card key={r.id} className="p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {r.employee && <Avatar initials={r.employee.avatar_initials || '?'} size={38} />}
                    <div>
                      <div className="font-semibold text-gray-900 dark:text-white text-sm">
                        {r.employee?.full_name || 'You'} — {r.review_period} {r.year}
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge label={s.label} variant={s.variant} />
                        {r.overall_rating > 0 && (
                          <div className="flex items-center gap-1">
                            <StarRating value={r.overall_rating} />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {canSelfReview(r) && (
                      <Btn variant="secondary" className="text-sm" onClick={() => openReview(r)}>
                        {r.status === 'draft' ? 'Start Self-Review' : 'Edit Self-Review'}
                      </Btn>
                    )}
                    {canManagerReview(r) && (
                      <Btn className="text-sm" onClick={() => openReview(r)}>
                        Submit Manager Review
                      </Btn>
                    )}
                    {r.status === 'completed' && (
                      <Btn variant="ghost" className="text-sm" onClick={() => openReview(r)}>
                        View Details
                      </Btn>
                    )}
                  </div>
                </div>

                {/* Progress of review stages */}
                <div className="mt-4 flex items-center gap-0">
                  {[
                    { label: 'Created', done: true },
                    { label: 'Self Review', done: ['self_submitted', 'manager_review', 'completed'].includes(r.status) },
                    { label: 'Manager Review', done: ['manager_review', 'completed'].includes(r.status) },
                    { label: 'Completed', done: r.status === 'completed' },
                  ].map((step, i, arr) => (
                    <div key={step.label} className="flex items-center flex-1">
                      <div className={cn('flex flex-col items-center', i === 0 ? '' : '')}>
                        <div className={cn('w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-colors', step.done ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-gray-400')}>
                          {step.done ? '✓' : i + 1}
                        </div>
                        <span className="text-[10px] text-gray-400 mt-1 whitespace-nowrap">{step.label}</span>
                      </div>
                      {i < arr.length - 1 && (
                        <div className={cn('flex-1 h-0.5 mx-1 transition-colors', step.done ? 'bg-blue-600' : 'bg-gray-200 dark:bg-gray-700')} />
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Self-review / Manager review / View modal */}
      <Modal open={!!selectedReview} onClose={() => setSelectedReview(null)} title={
        selectedReview ? `${selectedReview.review_period} ${selectedReview.year} Review` : ''
      } size="lg">
        {selectedReview && (
          <div className="space-y-5">
            {/* Self assessment section */}
            <div>
              <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-400" /> Self Assessment
              </h4>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wide">Self Rating</label>
                  <StarRating
                    value={selfForm.self_rating}
                    onChange={canSelfReview(selectedReview) ? v => setSelfForm(f => ({ ...f, self_rating: v })) : null}
                  />
                </div>
                {['self_assessment', 'strengths', 'areas_for_improvement'].map(field => (
                  <div key={field}>
                    <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wide">
                      {field.replace(/_/g, ' ')}
                    </label>
                    <textarea
                      value={selfForm[field]}
                      onChange={canSelfReview(selectedReview) ? e => setSelfForm(f => ({ ...f, [field]: e.target.value })) : undefined}
                      readOnly={!canSelfReview(selectedReview)}
                      rows={2}
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100 resize-none focus:ring-2 focus:ring-blue-500 transition-colors read-only:bg-gray-50 dark:read-only:bg-gray-800/60 read-only:text-gray-600"
                      placeholder={canSelfReview(selectedReview) ? `Enter your ${field.replace(/_/g, ' ')}...` : '—'}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Manager section (admin only, when self-submitted) */}
            {(isAdmin || selectedReview.status === 'completed') && (
              <div className="pt-4 border-t border-gray-100 dark:border-gray-800">
                <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-500" /> Manager Assessment
                </h4>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wide">Manager Rating</label>
                    <StarRating
                      value={managerForm.manager_rating}
                      onChange={canManagerReview(selectedReview) ? v => setManagerForm(f => ({ ...f, manager_rating: v })) : null}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wide">Overall Rating</label>
                    <StarRating
                      value={managerForm.overall_rating}
                      onChange={canManagerReview(selectedReview) ? v => setManagerForm(f => ({ ...f, overall_rating: v })) : null}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5 uppercase tracking-wide">Manager Comments</label>
                    <textarea
                      value={managerForm.manager_comments}
                      onChange={canManagerReview(selectedReview) ? e => setManagerForm(f => ({ ...f, manager_comments: e.target.value })) : undefined}
                      readOnly={!canManagerReview(selectedReview)}
                      rows={3}
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100 resize-none focus:ring-2 focus:ring-blue-500 transition-colors read-only:bg-gray-50 dark:read-only:bg-gray-800/60 read-only:text-gray-600"
                      placeholder={canManagerReview(selectedReview) ? 'Manager feedback...' : '—'}
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-4 border-t border-gray-100 dark:border-gray-800">
              <Btn variant="secondary" onClick={() => setSelectedReview(null)}>Close</Btn>
              {canSelfReview(selectedReview) && (
                <Btn loading={saving} onClick={submitSelf}>Submit Self-Review</Btn>
              )}
              {canManagerReview(selectedReview) && (
                <Btn loading={saving} onClick={submitManager}>Submit Manager Review</Btn>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Create review modal (admin) */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create Review Cycle">
        <div className="space-y-4">
          <Select label="Review Period"
            value={createForm.review_period}
            onChange={e => setCreateForm(f => ({ ...f, review_period: e.target.value }))}
            options={[{ label: 'Annual', value: 'Annual' }, { label: 'Q1', value: 'Q1' }, { label: 'Q2', value: 'Q2' }, { label: 'Q3', value: 'Q3' }, { label: 'Q4', value: 'Q4' }]}
          />
          <Input label="Year" type="number" value={createForm.year} onChange={e => setCreateForm(f => ({ ...f, year: Number(e.target.value) }))} min={2020} max={2030} />
          <Input label="Employee ID" value={createForm.employee_id} onChange={e => setCreateForm(f => ({ ...f, employee_id: e.target.value }))} placeholder="UUID of the employee" />
          <p className="text-xs text-gray-400">Tip: Get the employee ID from the Employees page.</p>
        </div>
        <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-gray-100 dark:border-gray-800">
          <Btn variant="secondary" onClick={() => setShowCreate(false)}>Cancel</Btn>
          <Btn loading={saving} onClick={createReview}>Create Review</Btn>
        </div>
      </Modal>

      <toast.Toasts />
    </div>
  );
}

// ─── Main Performance Page ────────────────────────────────────────────────────
export default function PerformancePage() {
  const [tab, setTab] = useState(0);
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    performanceApi.summary().then(setSummary).catch(console.error);
  }, []);

  return (
    <div className="space-y-5">
      {/* Hero */}
      <div className="bg-gradient-to-br from-purple-600 to-indigo-700 dark:from-purple-700 dark:to-indigo-800 rounded-2xl relative overflow-hidden shadow-xl px-8 pt-8 pb-6">
        <div className="absolute -right-12 -top-12 w-64 h-64 rounded-full bg-white/10" />
        <div className="absolute -right-4 bottom-0 w-40 h-40 rounded-full bg-white/10" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center gap-6">
          <div className="flex-1">
            <p className="text-white/70 text-xs font-semibold uppercase tracking-widest mb-1">HR Module</p>
            <h1 className="text-2xl font-bold text-white">Performance Management</h1>
            <p className="text-white/70 text-sm mt-1">Goals, KPIs, and performance reviews</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Total Goals',    value: summary?.total_goals        ?? '—', Icon: Target },
              { label: 'Completed',      value: summary?.completed_goals    ?? '—', Icon: CheckCircle2 },
              { label: 'In Progress',    value: summary?.in_progress_goals  ?? '—', Icon: TrendingUp },
              { label: 'Avg KPI',        value: summary ? `${summary.avg_kpi_achievement}%` : '—', Icon: BarChart3 },
            ].map(({ label, value, Icon }) => (
              <div key={label} className="bg-white/10 border border-white/20 backdrop-blur-sm rounded-2xl px-4 py-3 min-w-[80px]">
                <Icon className="w-4 h-4 text-white/60 mb-1.5" />
                <p className="text-2xl font-bold text-white">{value}</p>
                <p className="text-[10px] text-white/70 mt-0.5">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Toolbar - tab toggle */}
      <div className="bg-white dark:bg-gray-900 px-8 py-3 shadow-sm">
        <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl w-fit">
          {[
            { label: 'Goals',   Icon: Target },
            { label: 'KPIs',    Icon: BarChart3 },
            { label: 'Reviews', Icon: Star },
          ].map((t, i) => (
            <button key={t.label} onClick={() => setTab(i)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                tab === i
                  ? 'bg-white dark:bg-gray-700 text-purple-600 dark:text-purple-400 shadow-sm'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
              }`}>
              <t.Icon className="w-4 h-4" />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="space-y-5">
        {tab === 0 && <GoalsTab />}
        {tab === 1 && <KPIsTab />}
        {tab === 2 && <ReviewsTab />}
      </div>
    </div>
  );
}
