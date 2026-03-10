import { useState, useEffect } from 'react';
import { Briefcase, Users, Plus, X, RefreshCw, Search, ChevronRight, UserPlus, CheckCircle, Clock, XCircle, Star, MapPin, DollarSign, Calendar, Edit2, Trash2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.jsx';

const API = 'http://localhost:8000/api/v1';
const hdrs = () => ({ Authorization: `Bearer ${localStorage.getItem('peoplestack_token')}`, 'Content-Type': 'application/json' });

const STATUS_PIPELINE = [
  { key: 'applied',   label: 'Applied',    color: 'from-gray-400 to-gray-500',    light: 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300',     dot: 'bg-gray-400' },
  { key: 'screening', label: 'Screening',  color: 'from-amber-500 to-orange-500', light: 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300', dot: 'bg-amber-400' },
  { key: 'interview', label: 'Interview',  color: 'from-blue-500 to-indigo-500',  light: 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300',     dot: 'bg-blue-500' },
  { key: 'offer',     label: 'Offer',      color: 'from-violet-500 to-purple-500',light: 'bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-300', dot: 'bg-violet-500' },
  { key: 'hired',     label: 'Hired',      color: 'from-emerald-500 to-teal-500', light: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300', dot: 'bg-emerald-500' },
  { key: 'rejected',  label: 'Rejected',   color: 'from-red-500 to-rose-500',     light: 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300',         dot: 'bg-red-500' },
];
const sFor = key => STATUS_PIPELINE.find(s => s.key === key) || STATUS_PIPELINE[0];

const JOB_STATUS = {
  open:   'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300',
  paused: 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300',
  closed: 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400',
};

const EMPTY_JOB = { title: '', department: '', location: '', job_type: 'full_time', description: '', requirements: '', salary_min: '', salary_max: '', openings: 1, deadline: '' };
const EMPTY_CAND = { full_name: '', email: '', phone: '', experience_years: 0, notes: '' };

export default function RecruitmentPage() {
  const { isAdmin } = useAuth();
  const [jobs, setJobs]               = useState([]);
  const [candidates, setCandidates]   = useState([]);
  const [stats, setStats]             = useState({});
  const [loading, setLoading]         = useState(true);
  const [selectedJob, setSelectedJob] = useState(null);
  const [search, setSearch]           = useState('');
  const [statusFilter, setStatus]     = useState('');
  const [showJobModal, setShowJobModal]   = useState(false);
  const [showCandModal, setShowCandModal] = useState(false);
  const [jobForm, setJobForm]   = useState(EMPTY_JOB);
  const [candForm, setCandForm] = useState(EMPTY_CAND);
  const [saving, setSaving]     = useState(false);

  useEffect(() => { load(); }, []);
  useEffect(() => { if (selectedJob) loadCandidates(selectedJob.id); }, [selectedJob]);

  async function load() {
    setLoading(true);
    try {
      const [jr, sr] = await Promise.all([
        fetch(`${API}/recruitment/jobs`, { headers: hdrs() }),
        fetch(`${API}/recruitment/stats`, { headers: hdrs() }),
      ]);
      const [j, s] = await Promise.all([jr.json(), sr.json()]);
      setJobs(j);
      setStats(s);
      if (!selectedJob && j.length > 0) setSelectedJob(j[0]);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  }

  async function loadCandidates(jobId) {
    try {
      const r = await fetch(`${API}/recruitment/jobs/${jobId}/candidates`, { headers: hdrs() });
      setCandidates(await r.json());
    } catch (e) { console.error(e); }
  }

  async function createJob() {
    setSaving(true);
    try {
      const r = await fetch(`${API}/recruitment/jobs`, { method: 'POST', headers: hdrs(), body: JSON.stringify({ ...jobForm, salary_min: +jobForm.salary_min || null, salary_max: +jobForm.salary_max || null }) });
      if (!r.ok) throw new Error();
      setShowJobModal(false); setJobForm(EMPTY_JOB); load();
    } catch (e) { console.error(e); } finally { setSaving(false); }
  }

  async function createCandidate() {
    if (!selectedJob) return;
    setSaving(true);
    try {
      await fetch(`${API}/recruitment/jobs/${selectedJob.id}/candidates`, { method: 'POST', headers: hdrs(), body: JSON.stringify({ ...candForm, experience_years: +candForm.experience_years }) });
      setShowCandModal(false); setCandForm(EMPTY_CAND); loadCandidates(selectedJob.id);
    } catch (e) { console.error(e); } finally { setSaving(false); }
  }

  async function moveCandidate(id, status) {
    await fetch(`${API}/recruitment/candidates/${id}`, { method: 'PATCH', headers: hdrs(), body: JSON.stringify({ status }) });
    if (selectedJob) loadCandidates(selectedJob.id);
  }

  async function deleteJob(id) {
    if (!confirm('Delete this job posting and all candidates?')) return;
    await fetch(`${API}/recruitment/jobs/${id}`, { method: 'DELETE', headers: hdrs() });
    if (selectedJob?.id === id) setSelectedJob(null);
    load();
  }

  async function deleteCandidate(id) {
    await fetch(`${API}/recruitment/candidates/${id}`, { method: 'DELETE', headers: hdrs() });
    if (selectedJob) loadCandidates(selectedJob.id);
  }

  const filteredJobs = jobs.filter(j => {
    const q = search.toLowerCase();
    const mq = !q || j.title.toLowerCase().includes(q) || (j.department || '').toLowerCase().includes(q);
    const ms = !statusFilter || j.status === statusFilter;
    return mq && ms;
  });

  return (
    <div className="space-y-5">
      {/* Hero */}
      <div className="bg-gradient-to-br from-violet-600 to-purple-700 dark:from-violet-700 dark:to-purple-800 rounded-2xl relative overflow-hidden shadow-xl px-8 pt-8 pb-6">
        <div className="absolute -right-10 -top-10 w-56 h-56 rounded-full bg-white/10" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/30 flex items-center justify-center">
              <Briefcase className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Recruitment</h1>
              <p className="text-white/70 text-sm mt-0.5">Manage job postings and candidates</p>
            </div>
          </div>
          {isAdmin && (
            <button onClick={() => setShowJobModal(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-violet-700 text-sm font-bold hover:bg-violet-50 transition-colors shadow self-start">
              <Plus className="w-4 h-4" /> Post Job
            </button>
          )}
        </div>
        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
          {[
            { label: 'Open Jobs',       value: stats.open_jobs ?? 0 },
            { label: 'Total Applicants',value: stats.total_applicants ?? 0 },
            { label: 'Interviewing',    value: stats.interviewing ?? 0 },
            { label: 'Hired',           value: stats.hired ?? 0 },
          ].map(({ label, value }) => (
            <div key={label} className="bg-white/10 border border-white/20 rounded-2xl px-4 py-3">
              <p className="text-xs text-white/70 font-medium mb-1">{label}</p>
              <p className="text-2xl font-bold text-white">{value}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Jobs list */}
        <div className="lg:col-span-2 space-y-3">
          {/* Filter bar */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search jobs…"
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-400" />
            </div>
            <select value={statusFilter} onChange={e => setStatus(e.target.value)}
              className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-violet-400">
              <option value="">All</option>
              <option value="open">Open</option>
              <option value="paused">Paused</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          {loading ? (
            <div className="space-y-2">{[...Array(4)].map((_, i) => <div key={i} className="h-24 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 animate-pulse" />)}</div>
          ) : filteredJobs.length === 0 ? (
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 p-10 text-center">
              <Briefcase className="w-10 h-10 text-gray-300 dark:text-gray-700 mx-auto mb-2" />
              <p className="text-sm text-gray-400">No job postings yet</p>
            </div>
          ) : filteredJobs.map(job => (
            <div key={job.id} onClick={() => setSelectedJob(job)}
              className={`bg-white dark:bg-gray-900 rounded-2xl border cursor-pointer transition-all hover:shadow-md p-4 ${selectedJob?.id === job.id ? 'border-violet-400 ring-2 ring-violet-200 dark:ring-violet-800 shadow-md' : 'border-gray-100 dark:border-gray-800 hover:border-gray-200 dark:hover:border-gray-700'}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm text-gray-900 dark:text-white truncate">{job.title}</p>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    {job.department && <span className="text-xs text-gray-400 flex items-center gap-1"><Briefcase className="w-3 h-3" />{job.department}</span>}
                    {job.location && <span className="text-xs text-gray-400 flex items-center gap-1"><MapPin className="w-3 h-3" />{job.location}</span>}
                  </div>
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${JOB_STATUS[job.status]}`}>{job.status}</span>
              </div>
              <div className="flex items-center justify-between mt-3">
                <span className="text-xs text-gray-400">{job.applicant_count} applicants · {job.openings} opening{job.openings > 1 ? 's' : ''}</span>
                <div className="flex items-center gap-1">
                  {isAdmin && <button onClick={e => { e.stopPropagation(); deleteJob(job.id); }} className="p-1 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-gray-300 hover:text-red-500 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>}
                  <ChevronRight className="w-4 h-4 text-gray-300" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Candidate pipeline */}
        <div className="lg:col-span-3 bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden">
          {!selectedJob ? (
            <div className="flex flex-col items-center justify-center h-full min-h-64 gap-3 p-10">
              <Users className="w-12 h-12 text-gray-200 dark:text-gray-700" />
              <p className="text-sm text-gray-400">Select a job to view candidates</p>
            </div>
          ) : (
            <>
              <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
                <div>
                  <p className="font-bold text-gray-900 dark:text-white text-sm">{selectedJob.title}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{candidates.length} candidates in pipeline</p>
                </div>
                {isAdmin && (
                  <button onClick={() => setShowCandModal(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-600 text-white text-xs font-bold hover:bg-violet-700 transition-colors">
                    <UserPlus className="w-3.5 h-3.5" /> Add Candidate
                  </button>
                )}
              </div>

              {/* Pipeline stages */}
              <div className="p-5 space-y-4">
                {STATUS_PIPELINE.map(stage => {
                  const stageCands = candidates.filter(c => c.status === stage.key);
                  return (
                    <div key={stage.key}>
                      <div className="flex items-center gap-2 mb-2">
                        <div className={`w-2 h-2 rounded-full ${stage.dot}`} />
                        <span className="text-xs font-bold text-gray-600 dark:text-gray-400">{stage.label}</span>
                        <span className="text-[10px] font-bold bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 px-1.5 py-0.5 rounded-full">{stageCands.length}</span>
                      </div>
                      {stageCands.length === 0 ? (
                        <div className="text-xs text-gray-300 dark:text-gray-600 px-4 py-2 border border-dashed border-gray-200 dark:border-gray-700 rounded-xl text-center">Empty</div>
                      ) : (
                        <div className="space-y-2">
                          {stageCands.map(c => (
                            <div key={c.id} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700">
                              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                                {c.full_name.split(' ').map(n => n[0]).join('').slice(0,2).toUpperCase()}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{c.full_name}</p>
                                <p className="text-xs text-gray-400 truncate">{c.email} · {c.experience_years}y exp</p>
                              </div>
                              {isAdmin && (
                                <div className="flex items-center gap-1 flex-shrink-0">
                                  <select value={c.status} onChange={e => moveCandidate(c.id, e.target.value)}
                                    onClick={e => e.stopPropagation()}
                                    className="text-[10px] font-semibold px-2 py-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-1 focus:ring-violet-400">
                                    {STATUS_PIPELINE.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
                                  </select>
                                  <button onClick={() => deleteCandidate(c.id)} className="p-1 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-gray-300 hover:text-red-500 transition-colors">
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Post Job Modal */}
      {showJobModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setShowJobModal(false)}>
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <div className="relative w-full max-w-lg bg-white dark:bg-gray-900 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="h-1.5 bg-gradient-to-r from-violet-500 to-purple-600" />
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
              <h2 className="font-bold text-gray-900 dark:text-white">Post New Job</h2>
              <button onClick={() => setShowJobModal(false)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><X className="w-4 h-4 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4">
              {[
                { label: 'Job Title *', key: 'title', type: 'text' },
                { label: 'Department', key: 'department', type: 'text' },
                { label: 'Location', key: 'location', type: 'text' },
                { label: 'Openings', key: 'openings', type: 'number' },
                { label: 'Application Deadline', key: 'deadline', type: 'date' },
                { label: 'Min Salary', key: 'salary_min', type: 'number' },
                { label: 'Max Salary', key: 'salary_max', type: 'number' },
              ].map(f => (
                <div key={f.key}>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">{f.label}</label>
                  <input type={f.type} value={jobForm[f.key]} onChange={e => setJobForm(p => ({ ...p, [f.key]: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-400" />
                </div>
              ))}
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Job Type</label>
                <select value={jobForm.job_type} onChange={e => setJobForm(p => ({ ...p, job_type: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-400">
                  <option value="full_time">Full Time</option>
                  <option value="part_time">Part Time</option>
                  <option value="contract">Contract</option>
                  <option value="internship">Internship</option>
                </select>
              </div>
              {['description', 'requirements'].map(f => (
                <div key={f}>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5 capitalize">{f}</label>
                  <textarea value={jobForm[f]} onChange={e => setJobForm(p => ({ ...p, [f]: e.target.value }))} rows={3}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-400 resize-none" />
                </div>
              ))}
            </div>
            <div className="px-6 pb-6 flex gap-3">
              <button onClick={() => setShowJobModal(false)} className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
              <button onClick={createJob} disabled={saving || !jobForm.title}
                className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 text-white text-sm font-bold hover:opacity-90 disabled:opacity-60 transition-all">
                {saving ? 'Posting…' : 'Post Job'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Candidate Modal */}
      {showCandModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setShowCandModal(false)}>
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <div className="relative w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="h-1.5 bg-gradient-to-r from-violet-500 to-purple-600" />
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-gray-800">
              <h2 className="font-bold text-gray-900 dark:text-white">Add Candidate</h2>
              <button onClick={() => setShowCandModal(false)} className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><X className="w-4 h-4 text-gray-400" /></button>
            </div>
            <div className="p-6 space-y-4">
              {[
                { label: 'Full Name *', key: 'full_name', type: 'text' },
                { label: 'Email', key: 'email', type: 'email' },
                { label: 'Phone', key: 'phone', type: 'text' },
                { label: 'Years of Experience', key: 'experience_years', type: 'number' },
              ].map(f => (
                <div key={f.key}>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">{f.label}</label>
                  <input type={f.type} value={candForm[f.key]} onChange={e => setCandForm(p => ({ ...p, [f.key]: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-400" />
                </div>
              ))}
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Notes</label>
                <textarea value={candForm.notes} onChange={e => setCandForm(p => ({ ...p, notes: e.target.value }))} rows={2}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-400 resize-none" />
              </div>
            </div>
            <div className="px-6 pb-6 flex gap-3">
              <button onClick={() => setShowCandModal(false)} className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">Cancel</button>
              <button onClick={createCandidate} disabled={saving || !candForm.full_name}
                className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 text-white text-sm font-bold hover:opacity-90 disabled:opacity-60 transition-all">
                {saving ? 'Adding…' : 'Add Candidate'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
