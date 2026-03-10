import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.jsx';
import { leaveApi, payrollApi, employeeApi, policyApi, attendanceApi, dashboardApi, holidayApi } from '../api/client.js';
import { Card, StatCard, Badge, Avatar, Btn, Input, Select, Textarea, Spinner, Modal, Tabs, DataTable, PageHeader, AICard, useToast, cn } from '../components/UI.jsx';
import { Plus, CheckCircle, XCircle, Edit2, Eye, Users, CalendarDays, Banknote, Clock, ShieldCheck, LogOut, CalendarCheck, Trash2, Sparkles, Mail, Phone, MapPin, Briefcase, Monitor, X, LayoutGrid, List, Search as SearchIcon, ExternalLink, TrendingUp, TrendingDown, DollarSign, AlertTriangle, BarChart2, UserCheck, Building2, BookOpen, Activity, RefreshCw, Target } from 'lucide-react';
import ReactECharts from 'echarts-for-react';

// ─── Employees Page ───────────────────────────────────────────────────────────
const DEPT_COLORS = {
  'Engineering':     { grad: 'from-blue-500 to-indigo-600',   light: 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' },
  'Design':          { grad: 'from-pink-500 to-rose-600',     light: 'bg-pink-50 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300' },
  'Marketing':       { grad: 'from-orange-500 to-amber-500',  light: 'bg-orange-50 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300' },
  'Human Resources': { grad: 'from-violet-500 to-purple-600', light: 'bg-violet-50 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300' },
  'Analytics':       { grad: 'from-cyan-500 to-teal-600',     light: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300' },
  'Finance':         { grad: 'from-emerald-500 to-green-600', light: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' },
};
const DEFAULT_DEPT = { grad: 'from-gray-400 to-gray-600', light: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300' };
const ROLE_BADGE  = { employee: 'default', manager: 'warning', hr_admin: 'accent', super_admin: 'purple' };
const ROLE_LABEL  = { employee: 'Employee', manager: 'Manager', hr_admin: 'HR Admin', super_admin: 'Super Admin' };
const WORK_LOC_ICON = { office: '🏢', remote: '🏠', hybrid: '🔄' };
const SHIFT_ICON    = { morning: '🌅', evening: '🌆', night: '🌙', flexible: '🕐' };

function parseSkills(raw) {
  if (!raw) return [];
  try { return JSON.parse(raw); } catch { return raw.split(',').map(s => s.trim()).filter(Boolean); }
}

function SkillPill({ skill }) {
  return (
    <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 font-medium border border-blue-100 dark:border-blue-800">
      {skill}
    </span>
  );
}

function InfoRow({ icon: Icon, label, value }) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-2.5 py-1.5">
      <Icon className="w-4 h-4 text-gray-400 dark:text-gray-500 mt-0.5" />
      <div className="flex-1 min-w-0">
        <p className="text-[10px] text-gray-400 dark:text-gray-500 uppercase tracking-wide font-semibold">{label}</p>
        <p className="text-sm text-gray-700 dark:text-gray-300 font-medium mt-0.5 break-words">{value}</p>
      </div>
    </div>
  );
}

function EmployeeCard({ emp, onView, onEdit, isAdmin }) {
  const dc = DEPT_COLORS[emp.department?.name] || DEFAULT_DEPT;
  const skills = parseSkills(emp.skills);
  return (
    <div
      className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden hover:-translate-y-0.5 flex flex-col cursor-pointer"
      onClick={() => onView(emp)}
    >
      {/* Gradient header */}
      <div className={`h-16 bg-gradient-to-r ${dc.grad} relative z-0`}>
        <div className="absolute top-2.5 right-3 flex items-center gap-1.5">
          <span className={`w-2 h-2 rounded-full ring-2 ring-white/50 ${emp.status === 'active' ? 'bg-emerald-300' : 'bg-amber-300'}`} />
          {emp.work_location && (
            <span className="text-xs text-white/80">{WORK_LOC_ICON[emp.work_location] || ''}</span>
          )}
        </div>
      </div>

      <div className="px-4 pb-4 flex-1 flex flex-col">
        {/* Avatar + role badge row */}
        <div className="-mt-7 mb-3 flex items-end justify-between">
          <div className={`relative z-10 w-14 h-14 rounded-xl bg-gradient-to-br ${dc.grad} flex items-center justify-center text-white font-bold text-lg shadow-md ring-2 ring-white dark:ring-gray-800`}>
            {emp.avatar_initials || '?'}
          </div>
          <div className="flex gap-1 pb-1">
            <Badge label={ROLE_LABEL[emp.role] || emp.role} variant={ROLE_BADGE[emp.role] || 'default'} />
          </div>
        </div>

        {/* Name & title — fixed 2-line block */}
        <h3 className="text-sm font-bold text-gray-900 dark:text-white leading-tight line-clamp-1">{emp.full_name}</h3>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-1 min-h-[1rem]">{emp.job_title || '—'}</p>

        {/* Dept badge — always same height (invisible placeholder when absent) */}
        <div className="mt-2 h-5 flex items-center">
          {emp.department ? (
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${dc.light}`}>
              {emp.department.name}
            </span>
          ) : <span className="text-[10px] text-gray-300 dark:text-gray-600">—</span>}
        </div>

        {/* Contact — always 2 rows */}
        <div className="mt-2 space-y-1">
          <p className="text-[11px] text-gray-500 dark:text-gray-400 flex items-center gap-1.5 min-w-0">
            <Mail className="w-3 h-3" />
            <span className="truncate">{emp.email}</span>
          </p>
          <p className="text-[11px] text-gray-400 dark:text-gray-500 flex items-center gap-1.5 min-h-[1rem]">
            {emp.phone ? (
              <><Phone className="w-3 h-3" />{emp.phone}</>
            ) : emp.shift_start && emp.shift_end ? (
              <><Clock className="w-3 h-3" />{emp.shift_start} – {emp.shift_end}{emp.shift_type && <span className="ml-1">{SHIFT_ICON[emp.shift_type]}</span>}</>
            ) : <span className="text-gray-300 dark:text-gray-600">—</span>}
          </p>
        </div>

        {/* Skills — fixed height 1-row strip */}
        <div className="mt-2.5 flex flex-wrap gap-1 min-h-[1.25rem]">
          {skills.slice(0, 3).map(s => <SkillPill key={s} skill={s} />)}
          {skills.length > 3 && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 font-medium">+{skills.length - 3}</span>
          )}
        </div>

        {/* Actions — pinned to bottom */}
        <div className="flex gap-2 mt-auto pt-3 border-t border-gray-50 dark:border-gray-700/50" onClick={e => e.stopPropagation()}>
          <button
            onClick={() => onView(emp)}
            className="flex-1 text-xs py-1.5 rounded-lg border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-all font-medium"
          >
            View Profile
          </button>
          {isAdmin && (
            <button
              onClick={() => onEdit(emp)}
              className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-all text-xs font-medium"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function ProfileModal({ emp, onClose, onEdit, isAdmin }) {
  const [tab, setTab] = useState(0);
  if (!emp) return null;
  const dc = DEPT_COLORS[emp.department?.name] || DEFAULT_DEPT;
  const skills = parseSkills(emp.skills);
  const address = [emp.address_line1, emp.address_line2, emp.city, emp.state, emp.country, emp.zip_code].filter(Boolean).join(', ');

  return (
    <Modal open={!!emp} onClose={onClose} title="" size="xl">
      {/* Hero header */}
      <div className={`-mx-6 -mt-4 h-24 bg-gradient-to-r ${dc.grad} relative rounded-t-2xl mb-16`}>
        <div className="absolute -bottom-12 left-6">
          <div className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${dc.grad} flex items-center justify-center text-white font-bold text-2xl shadow-xl ring-4 ring-white dark:ring-gray-800`}>
            {emp.avatar_initials || '?'}
          </div>
        </div>
        {isAdmin && (
          <button
            onClick={() => { onClose(); onEdit(emp); }}
            className="absolute top-3 right-4 flex items-center gap-1.5 text-xs font-semibold text-white/90 hover:text-white bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg transition-all"
          >
            <Edit2 className="w-3.5 h-3.5" /> Edit
          </button>
        )}
      </div>

      {/* Name block */}
      <div className="px-1 mb-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">{emp.full_name}</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{emp.job_title || '—'}</p>
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              {emp.department && <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${dc.light}`}>{emp.department.name}</span>}
              <Badge label={ROLE_LABEL[emp.role] || emp.role} variant={ROLE_BADGE[emp.role] || 'default'} />
              <Badge label={emp.status === 'active' ? 'Active' : emp.status} variant={emp.status === 'active' ? 'success' : 'warning'} />
            </div>
          </div>
          <div className="text-right text-xs text-gray-400 dark:text-gray-500">
            <p className="font-mono">{emp.employee_code}</p>
            <p className="mt-0.5">Since {emp.date_of_joining}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex mb-5 gap-1">
        {['Overview', 'Personal Info', 'Skills & Schedule'].map((t, i) => (
          <button
            key={t}
            onClick={() => setTab(i)}
            className={cn(
              'px-4 py-2 text-sm font-semibold rounded-t-lg transition-all',
              tab === i
                ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400 -mb-px'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200',
            )}
          >{t}</button>
        ))}
      </div>

      {/* Tab: Overview */}
      {tab === 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1">
          <InfoRow icon={Mail}     label="Email"           value={emp.email} />
          <InfoRow icon={Phone}    label="Phone"           value={emp.phone} />
          <InfoRow icon={Briefcase} label="Employment Type" value={emp.employment_type?.replace('_', ' ')} />
          <InfoRow icon={Monitor}  label="Work Location"   value={emp.work_location} />
          <InfoRow icon={Clock}    label="Shift"           value={emp.shift_start && emp.shift_end ? `${emp.shift_start} – ${emp.shift_end} (${emp.shift_type})` : null} />
          {emp.salary != null && isAdmin && (
            <InfoRow icon={Banknote} label="Salary" value={`$${Number(emp.salary).toLocaleString()} / yr`} />
          )}
          {emp.linkedin_url && (
            <InfoRow icon={ExternalLink} label="LinkedIn" value={emp.linkedin_url} />
          )}
        </div>
      )}

      {/* Tab: Personal Info */}
      {tab === 1 && (
        <div className="space-y-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1">
            <InfoRow icon={CalendarDays} label="Date of Birth" value={emp.date_of_birth} />
            <InfoRow icon={Users}        label="Gender"        value={emp.gender} />
            <InfoRow icon={Plus}         label="Blood Group"   value={emp.blood_group} />
          </div>
          {address && (
            <InfoRow icon={MapPin} label="Address" value={address} />
          )}
          <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
            <p className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2">Emergency Contact</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1">
              <InfoRow icon={Users} label="Name"  value={emp.emergency_contact_name} />
              <InfoRow icon={Phone} label="Phone" value={emp.emergency_contact_phone} />
            </div>
          </div>
        </div>
      )}

      {/* Tab: Skills & Schedule */}
      {tab === 2 && (
        <div className="space-y-5">
          <div>
            <p className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-3">Skills</p>
            {skills.length === 0 ? (
              <p className="text-sm text-gray-400">No skills listed</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {skills.map(s => (
                  <span key={s} className="text-sm px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 font-medium border border-blue-100 dark:border-blue-800">
                    {s}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="border-t border-gray-100 dark:border-gray-700 pt-4">
            <p className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-3">Work Schedule</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Shift Start', value: emp.shift_start, icon: '🌅' },
                { label: 'Shift End',   value: emp.shift_end,   icon: '🌇' },
                { label: 'Shift Type',  value: emp.shift_type,  icon: SHIFT_ICON[emp.shift_type] || '🕐' },
                { label: 'Location',    value: emp.work_location, icon: WORK_LOC_ICON[emp.work_location] || '📍' },
              ].map(item => (
                <div key={item.label} className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-3 text-center border border-gray-100 dark:border-gray-700">
                  <div className="text-xl mb-1">{item.icon}</div>
                  <p className="text-xs text-gray-400 dark:text-gray-500">{item.label}</p>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white mt-0.5 capitalize">{item.value || '—'}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

function EmployeeFormFull({ initial = null, onSubmit, allEmployees = [] }) {
  const [tab, setTab] = useState(0);
  const [depts, setDepts] = useState([]);
  const [skillInput, setSkillInput] = useState('');
  const [skillsList, setSkillsList] = useState([]);
  const [form, setForm] = useState({
    first_name: '', last_name: '', email: '', phone: '', job_title: '',
    role: 'employee', department_id: '', salary: '', password: '', date_of_joining: '', manager_id: '', status: 'active',
    gender: '', blood_group: '', date_of_birth: '', emergency_contact_name: '', emergency_contact_phone: '',
    address_line1: '', address_line2: '', city: '', state: '', country: 'USA', zip_code: '',
    employment_type: 'full_time', work_location: 'hybrid', shift_start: '09:00', shift_end: '18:00', shift_type: 'flexible',
    linkedin_url: '',
  });

  useEffect(() => {
    employeeApi.departments().then(setDepts).catch(console.error);
  }, []);

  useEffect(() => {
    if (initial) {
      setForm(f => ({
        ...f, ...initial,
        department_id: initial.department?.id || initial.department_id || '',
        date_of_joining: initial.date_of_joining ? String(initial.date_of_joining).slice(0, 10) : '',
        date_of_birth: initial.date_of_birth ? String(initial.date_of_birth).slice(0, 10) : '',
        manager_id: initial.manager_id || '',
        country: initial.country || 'USA',
        skills: '',
      }));
      setSkillsList(parseSkills(initial.skills));
    }
  }, [initial]);

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  const availableManagers = allEmployees.filter(e => e.id !== initial?.id);

  const addSkill = () => {
    const s = skillInput.trim();
    if (s && !skillsList.includes(s)) setSkillsList(l => [...l, s]);
    setSkillInput('');
  };
  const removeSkill = s => setSkillsList(l => l.filter(x => x !== s));

  const handleSubmit = e => {
    e.preventDefault();
    onSubmit({ ...form, skills: JSON.stringify(skillsList) });
  };

  const TABS = ['Basic Info', 'Personal', 'Work & Skills'];

  return (
    <form id="emp-form-full" onSubmit={handleSubmit}>
      {/* Tab bar */}
      <div className="flex gap-1 mb-5">
        {TABS.map((t, i) => (
          <button type="button" key={t} onClick={() => setTab(i)}
            className={cn('px-4 py-2 text-sm font-semibold rounded-t-lg transition-all',
              tab === i ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 -mb-px' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
            )}>{t}</button>
        ))}
      </div>

      {/* Tab 0: Basic Info */}
      {tab === 0 && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Input label="First name" name="first_name" value={form.first_name} onChange={handle} required />
            <Input label="Last name"  name="last_name"  value={form.last_name}  onChange={handle} required />
          </div>
          <Input label="Email" name="email" type="email" value={form.email} onChange={handle} required />
          {!initial?.id && <Input label="Password" name="password" type="password" value={form.password} onChange={handle} required />}
          <Input label="Phone" name="phone" value={form.phone} onChange={handle} />
          <Input label="Job Title" name="job_title" value={form.job_title} onChange={handle} />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Role" name="role" value={form.role} onChange={handle}
              options={[
                { label: 'Employee', value: 'employee' }, { label: 'Manager', value: 'manager' },
                { label: 'HR Admin', value: 'hr_admin' }, { label: 'Super Admin', value: 'super_admin' },
              ]} />
            <Select label="Department" name="department_id" value={form.department_id} onChange={handle}
              options={[{ label: '— Select —', value: '' }, ...depts.map(d => ({ label: d.name, value: d.id }))]} />
          </div>
          <Select label="Reports To" name="manager_id" value={form.manager_id} onChange={handle}
            options={[{ label: '— No Manager —', value: '' }, ...availableManagers.map(e => ({ label: `${e.full_name} (${e.job_title || e.role})`, value: e.id }))]} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Salary (annual)" name="salary" type="number" value={form.salary} onChange={handle} />
            <Input label="Date of Joining" name="date_of_joining" type="date" value={form.date_of_joining} onChange={handle} required={!initial?.id} />
          </div>
          {initial?.id && (
            <Select label="Status" name="status" value={form.status} onChange={handle}
              options={[
                { label: 'Active', value: 'active' }, { label: 'On Leave', value: 'on_leave' },
                { label: 'Probation', value: 'probation' }, { label: 'Terminated', value: 'terminated' },
              ]} />
          )}
        </div>
      )}

      {/* Tab 1: Personal */}
      {tab === 1 && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Select label="Gender" name="gender" value={form.gender} onChange={handle}
              options={[{ label: '— Select —', value: '' }, { label: 'Male', value: 'male' }, { label: 'Female', value: 'female' }, { label: 'Other', value: 'other' }, { label: 'Prefer not to say', value: 'undisclosed' }]} />
            <Select label="Blood Group" name="blood_group" value={form.blood_group} onChange={handle}
              options={[{ label: '— Select —', value: '' }, ...['A+','A-','B+','B-','O+','O-','AB+','AB-'].map(v => ({ label: v, value: v }))]} />
          </div>
          <Input label="Date of Birth" name="date_of_birth" type="date" value={form.date_of_birth} onChange={handle} />
          <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider pt-1">Address</p>
          <Input label="Address Line 1" name="address_line1" value={form.address_line1} onChange={handle} placeholder="Street address" />
          <Input label="Address Line 2" name="address_line2" value={form.address_line2} onChange={handle} placeholder="Apt, suite, unit" />
          <div className="grid grid-cols-2 gap-3">
            <Input label="City"     name="city"     value={form.city}     onChange={handle} />
            <Input label="State"    name="state"    value={form.state}    onChange={handle} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Country"  name="country"  value={form.country}  onChange={handle} />
            <Input label="ZIP Code" name="zip_code" value={form.zip_code} onChange={handle} />
          </div>
          <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider pt-1">Emergency Contact</p>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Contact Name"  name="emergency_contact_name"  value={form.emergency_contact_name}  onChange={handle} />
            <Input label="Contact Phone" name="emergency_contact_phone" value={form.emergency_contact_phone} onChange={handle} />
          </div>
          <Input label="LinkedIn URL" name="linkedin_url" value={form.linkedin_url} onChange={handle} placeholder="https://linkedin.com/in/..." />
        </div>
      )}

      {/* Tab 2: Work & Skills */}
      {tab === 2 && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Select label="Employment Type" name="employment_type" value={form.employment_type} onChange={handle}
              options={[
                { label: 'Full Time', value: 'full_time' }, { label: 'Part Time', value: 'part_time' },
                { label: 'Contract', value: 'contract' },   { label: 'Intern', value: 'intern' },
              ]} />
            <Select label="Work Location" name="work_location" value={form.work_location} onChange={handle}
              options={[
                { label: 'Office', value: 'office' }, { label: 'Remote', value: 'remote' }, { label: 'Hybrid', value: 'hybrid' },
              ]} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Input label="Shift Start" name="shift_start" type="time" value={form.shift_start} onChange={handle} />
            <Input label="Shift End"   name="shift_end"   type="time" value={form.shift_end}   onChange={handle} />
            <Select label="Shift Type" name="shift_type" value={form.shift_type} onChange={handle}
              options={[
                { label: 'Morning',  value: 'morning'  }, { label: 'Evening',  value: 'evening' },
                { label: 'Night',    value: 'night'    }, { label: 'Flexible', value: 'flexible' },
              ]} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Skills</label>
            <div className="flex gap-2 mb-2">
              <input
                value={skillInput}
                onChange={e => setSkillInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSkill(); } }}
                placeholder="Type a skill and press Enter..."
                className="flex-1 px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <button type="button" onClick={addSkill} className="px-3 py-2 rounded-lg bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/40 text-sm font-medium transition-colors">
                Add
              </button>
            </div>
            {skillsList.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {skillsList.map(s => (
                  <span key={s} className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border border-blue-100 dark:border-blue-800">
                    {s}
                    <button type="button" onClick={() => removeSkill(s)} className="ml-0.5 hover:text-red-500 transition-colors"><X className="w-3 h-3" /></button>
                  </span>
                ))}
              </div>
            )}
            {skillsList.length === 0 && <p className="text-xs text-gray-400">No skills added yet</p>}
          </div>
        </div>
      )}
    </form>
  );
}

export function EmployeesPage() {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const [emps, setEmps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedEmp, setSelectedEmp] = useState(null);
  const [viewEmp, setViewEmp] = useState(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [view, setView] = useState('cards');

  const load = () => {
    setLoading(true);
    employeeApi.list().then(setEmps).catch(console.error).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const openAdd  = () => { setSelectedEmp(null); setShowModal(true); };
  const openEdit = emp => { setSelectedEmp(emp); setShowModal(true); };
  const openView = emp => setViewEmp(emp);

  const handleSave = async data => {
    setSaving(true);
    try {
      if (selectedEmp) await employeeApi.update(selectedEmp.id, data);
      else await employeeApi.create(data);
      toast.show(selectedEmp ? 'Employee updated' : 'Employee added', 'success');
      setShowModal(false);
      load();
    } catch (err) { toast.show(err.message, 'error'); }
    finally { setSaving(false); }
  };

  // Derived
  const depts = [...new Set(emps.map(e => e.department?.name).filter(Boolean))].sort();
  const filtered = emps.filter(e => {
    const q = search.toLowerCase();
    const matchSearch = !q || e.full_name.toLowerCase().includes(q) || e.email.toLowerCase().includes(q) || (e.job_title || '').toLowerCase().includes(q);
    const matchDept = deptFilter === 'all' || e.department?.name === deptFilter;
    return matchSearch && matchDept;
  });
  const byDept = depts.map(d => ({ name: d, count: emps.filter(e => e.department?.name === d).length }));

  const tableColumns = [
    {
      key: 'full_name', label: 'Employee', sortable: true,
      render: (_, row) => (
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${(DEPT_COLORS[row.department?.name] || DEFAULT_DEPT).grad} flex items-center justify-center text-white font-bold text-sm`}>
            {row.avatar_initials || '?'}
          </div>
          <div>
            <p className="font-semibold text-gray-900 dark:text-white text-sm">{row.full_name}</p>
            <p className="text-xs text-gray-400">{row.email}</p>
          </div>
        </div>
      ),
    },
    { key: 'department', label: 'Department', sortable: true, render: (_, row) => row.department?.name || '—' },
    { key: 'job_title',  label: 'Title', sortable: true, render: v => v || '—' },
    { key: 'work_location', label: 'Location', render: v => v ? <span className="flex items-center gap-1 text-xs">{WORK_LOC_ICON[v]} <span className="capitalize">{v}</span></span> : '—' },
    { key: 'shift_start', label: 'Shift', render: (v, row) => v && row.shift_end ? `${v} – ${row.shift_end}` : '—' },
    { key: 'role',   label: 'Role',   render: v => <Badge label={ROLE_LABEL[v] || v} variant={ROLE_BADGE[v] || 'default'} /> },
    { key: 'status', label: 'Status', render: v => <Badge label={v === 'active' ? 'Active' : v} variant={v === 'active' ? 'success' : 'warning'} /> },
    {
      key: 'id', label: '',
      render: (_, row) => (
        <div className="flex items-center gap-1.5">
          <button onClick={() => openView(row)} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"><Eye className="w-4 h-4" /></button>
          {isAdmin && <button onClick={() => openEdit(row)} className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"><Edit2 className="w-4 h-4" /></button>}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Hero */}
      <div className="bg-gradient-to-br from-blue-600 to-indigo-700 dark:from-blue-700 dark:to-indigo-800 px-8 pt-8 pb-6 rounded-2xl relative overflow-hidden shadow-xl">
        <div className="absolute -right-12 -top-12 w-64 h-64 rounded-full bg-white/10" />
        <div className="absolute -right-4 bottom-0 w-40 h-40 rounded-full bg-white/10" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center gap-6">
          <div className="flex-1">
            <p className="text-white/70 text-xs font-semibold uppercase tracking-widest mb-1">HR Module</p>
            <h1 className="text-2xl font-bold text-white">Employees</h1>
            <p className="text-white/70 text-sm mt-1">{emps.length} people · {depts.length} departments</p>
            {isAdmin && (
              <button onClick={openAdd} className="mt-4 inline-flex items-center gap-2 bg-white text-blue-700 font-semibold px-4 py-2 rounded-xl shadow-md hover:bg-blue-50 transition-colors text-sm">
                <Plus className="w-4 h-4" /> Add Employee
              </button>
            )}
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Total', value: emps.length, Icon: Users },
              { label: 'Active', value: emps.filter(e => e.status === 'active').length, Icon: UserCheck },
              { label: 'Depts', value: depts.length, Icon: Building2 },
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

      {/* Toolbar */}
      <div className="bg-white dark:bg-gray-900 px-8 py-3 shadow-sm space-y-3">
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setDeptFilter('all')}
            className={cn('flex-shrink-0 flex items-center gap-2 px-3 py-2 rounded-xl border text-sm font-semibold transition-all',
              deptFilter === 'all'
                ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 border-transparent shadow-md'
                : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
            )}
          >
            <Users className="w-4 h-4" /> All <span className="font-mono text-xs opacity-70">{emps.length}</span>
          </button>
          {byDept.map(d => {
            const dc = DEPT_COLORS[d.name] || DEFAULT_DEPT;
            const active = deptFilter === d.name;
            return (
              <button
                key={d.name}
                onClick={() => setDeptFilter(d.name)}
                className={cn('flex-shrink-0 flex items-center gap-2 px-3 py-2 rounded-xl border text-sm font-semibold transition-all',
                  active
                    ? `bg-gradient-to-r ${dc.grad} text-white border-transparent shadow-md`
                    : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                )}
              >
                {d.name} <span className="font-mono text-xs opacity-70">{d.count}</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search name, email, job title..."
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div className="flex items-center gap-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-1">
            <button onClick={() => setView('cards')} className={cn('p-2 rounded-lg transition-all', view === 'cards' ? 'bg-blue-600 text-white shadow-sm' : 'text-gray-400 hover:text-gray-700 dark:hover:text-gray-200')}>
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button onClick={() => setView('table')} className={cn('p-2 rounded-lg transition-all', view === 'table' ? 'bg-blue-600 text-white shadow-sm' : 'text-gray-400 hover:text-gray-700 dark:hover:text-gray-200')}>
              <List className="w-4 h-4" />
            </button>
          </div>
          {(search || deptFilter !== 'all') && (
            <p className="text-xs text-gray-400">{filtered.length} result{filtered.length !== 1 ? 's' : ''}</p>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="space-y-5">
        {view === 'cards' && (
          loading ? <div className="flex justify-center py-16"><Spinner /></div> : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3">
              <Users className="w-12 h-12 text-gray-300 dark:text-gray-700" />
              <p className="text-sm text-gray-400">No employees found</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filtered.map(emp => (
                <EmployeeCard key={emp.id} emp={emp} onView={openView} onEdit={openEdit} isAdmin={isAdmin} />
              ))}
            </div>
          )
        )}
        {view === 'table' && (
          <DataTable
            columns={tableColumns}
            data={filtered}
            loading={loading}
            searchKeys={[]}
            emptyText="No employees found"
            pageSize={12}
          />
        )}
      </div>

      <ProfileModal emp={viewEmp} onClose={() => setViewEmp(null)} onEdit={openEdit} isAdmin={isAdmin} />
      <Modal
        open={showModal}
        onClose={() => { setShowModal(false); setSelectedEmp(null); }}
        title={selectedEmp ? `Edit — ${selectedEmp.full_name}` : 'Add Employee'}
        size="xl"
      >
        <EmployeeFormFull initial={selectedEmp} onSubmit={handleSave} allEmployees={emps} />
        <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-gray-100 dark:border-gray-800">
          <Btn variant="secondary" onClick={() => setShowModal(false)}>Cancel</Btn>
          <Btn loading={saving} type="submit" form="emp-form-full">
            {selectedEmp ? 'Save Changes' : 'Add Employee'}
          </Btn>
        </div>
      </Modal>
      <toast.Toasts />
    </div>
  );
}

// ─── Leave Page ───────────────────────────────────────────────────────────────
export function LeavePage() {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const [leaves, setLeaves] = useState([]);
  const [balance, setBalance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(0);
  const [showApply, setShowApply] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [aiRec, setAiRec] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [form, setForm] = useState({ leave_type: 'annual', from_date: '', to_date: '', reason: '' });
  const [holidays, setHolidays] = useState([]);
  const [showHolidayModal, setShowHolidayModal] = useState(false);
  const [hForm, setHForm] = useState({ name: '', date: '', type: 'public', description: '' });
  const [hSaving, setHSaving] = useState(false);

  const load = async () => {
    try {
      const [l, b, h] = await Promise.all([leaveApi.list(), leaveApi.balance(), holidayApi.list()]);
      setLeaves(l); setBalance(b); setHolidays(h);
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const addHoliday = async e => {
    e.preventDefault();
    setHSaving(true);
    try {
      const created = await holidayApi.create(hForm);
      setHolidays(prev => [...prev, created].sort((a, b) => new Date(a.date) - new Date(b.date)));
      setShowHolidayModal(false);
      setHForm({ name: '', date: '', type: 'public', description: '' });
      toast.show('Holiday added', 'success');
    } catch (err) { toast.show(err.message, 'error'); }
    finally { setHSaving(false); }
  };

  const deleteHoliday = async id => {
    try {
      await holidayApi.delete(id);
      setHolidays(prev => prev.filter(h => h.id !== id));
      toast.show('Holiday removed', 'success');
    } catch (err) { toast.show(err.message, 'error'); }
  };

  const getAiAdvice = async () => {
    if (!form.from_date || !form.to_date) { toast.show('Please fill in the dates first', 'warning'); return; }
    setAiLoading(true);
    setAiRec('');
    try {
      const result = await leaveApi.aiPreview(form);
      setAiRec(result.recommendation || '');
    } catch (err) { setAiRec('AI unavailable — please ensure Ollama is running.'); }
    finally { setAiLoading(false); }
  };

  const submit = async e => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await leaveApi.apply(form);
      setAiRec('');
      await load();
      setForm({ leave_type: 'annual', from_date: '', to_date: '', reason: '' });
      setShowApply(false);
      toast.show('Leave request submitted', 'success');
    } catch (err) { toast.show(err.message, 'error'); }
    finally { setSubmitting(false); }
  };

  const action = async (id, act) => {
    try { await leaveApi.action(id, act); await load(); toast.show(`Leave ${act}`, 'success'); }
    catch (err) { toast.show(err.message, 'error'); }
  };

  const STATUS_VARIANT = { pending: 'warning', approved: 'success', rejected: 'danger', cancelled: 'default' };

  const columns = [
    ...(isAdmin ? [{
      key: 'employee', label: 'Employee',
      render: (_, row) => row.employee ? (
        <div className="flex items-center gap-2">
          <Avatar initials={row.employee.avatar_initials || '?'} size={28} />
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{row.employee.full_name}</span>
        </div>
      ) : 'You',
    }] : []),
    { key: 'leave_type', label: 'Type', sortable: true, render: val => <span className="capitalize text-sm">{val}</span> },
    { key: 'from_date', label: 'From', sortable: true },
    { key: 'to_date',   label: 'To' },
    { key: 'days', label: 'Days', render: val => `${val} day${val > 1 ? 's' : ''}` },
    { key: 'status', label: 'Status', render: val => <Badge label={val.charAt(0).toUpperCase() + val.slice(1)} variant={STATUS_VARIANT[val] || 'default'} /> },
    {
      key: 'id', label: 'Actions',
      render: (id, row) => (
        <div className="flex items-center gap-1.5">
          {isAdmin && row.status === 'pending' ? (
            <>
              <Btn variant="success" className="text-xs py-1 px-2" onClick={() => action(id, 'approved')}>
                <CheckCircle className="w-3.5 h-3.5" /> Approve
              </Btn>
              <Btn variant="danger" className="text-xs py-1 px-2" onClick={() => action(id, 'rejected')}>
                <XCircle className="w-3.5 h-3.5" /> Reject
              </Btn>
            </>
          ) : (
            <span className="text-xs text-gray-400">—</span>
          )}
        </div>
      ),
    },
  ];

  if (loading) return <Spinner />;

  return (
    <div className="space-y-5">
      {/* Hero */}
      <div className="bg-gradient-to-br from-emerald-500 to-teal-600 dark:from-emerald-700 dark:to-teal-800 rounded-2xl relative overflow-hidden shadow-xl px-8 pt-8 pb-6">
        <div className="absolute -right-12 -top-12 w-64 h-64 rounded-full bg-white/10" />
        <div className="absolute -right-4 bottom-0 w-40 h-40 rounded-full bg-white/10" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center gap-6">
          <div className="flex-1">
            <p className="text-white/70 text-xs font-semibold uppercase tracking-widest mb-1">HR Module</p>
            <h1 className="text-2xl font-bold text-white">Leave Management</h1>
            <p className="text-white/70 text-sm mt-1">Track balances, request time off, view holidays</p>
            <button onClick={() => setShowApply(true)} className="mt-4 inline-flex items-center gap-2 bg-white text-emerald-700 font-semibold px-4 py-2 rounded-xl shadow-md hover:bg-emerald-50 transition-colors text-sm">
              <Plus className="w-4 h-4" /> Apply Leave
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Annual Left', value: balance?.remaining_annual ?? '—', Icon: CalendarDays },
              { label: 'Sick Left',   value: balance?.remaining_sick   ?? '—', Icon: Activity },
              { label: 'WFH Left',   value: balance?.remaining_wfh    ?? '—', Icon: Monitor },
              { label: 'Pending',    value: leaves.filter(l => l.status === 'pending').length, Icon: Clock },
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

      {/* Content */}
      <div className="space-y-5">

      {/* Balance cards */}
      {balance && (
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Annual Leave', remaining: balance.remaining_annual, used: balance.used_annual, total: balance.annual, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-900/20', border: 'border-emerald-100 dark:border-emerald-800', icon: '🌴' },
            { label: 'Sick Leave',   remaining: balance.remaining_sick,   used: balance.used_sick,   total: balance.sick,   color: 'text-amber-600 dark:text-amber-400',   bg: 'bg-amber-50 dark:bg-amber-900/20',   border: 'border-amber-100 dark:border-amber-800',   icon: '🤒' },
            { label: 'WFH',          remaining: balance.remaining_wfh,    used: balance.used_wfh,    total: balance.wfh,    color: 'text-blue-600 dark:text-blue-400',     bg: 'bg-blue-50 dark:bg-blue-900/20',     border: 'border-blue-100 dark:border-blue-800',     icon: '🏠' },
          ].map(s => (
            <Card key={s.label} className={cn('p-5 border', s.border)}>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">{s.label}</p>
                  <p className={cn('text-3xl font-bold mt-1', s.color)}>{s.remaining}</p>
                  <p className="text-xs text-gray-400 mt-0.5">days remaining</p>
                </div>
                <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center text-xl', s.bg)}>{s.icon}</div>
              </div>
              <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-1.5">
                <div className={cn('h-1.5 rounded-full', s.bg.replace('50', '400').replace('/20', ''))} style={{ width: `${Math.min(100, (s.remaining / (s.total || 1)) * 100)}%`, background: 'currentColor' }} />
              </div>
              <p className="text-xs text-gray-400 mt-1.5">{s.used} used of {s.total} total</p>
            </Card>
          ))}
        </div>
      )}

      {/* Holiday Calendar */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <CalendarCheck className="w-4 h-4 text-emerald-500" />
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              Holiday Calendar — {new Date().getFullYear()}
            </h3>
          </div>
          {isAdmin && (
            <Btn variant="ghost" className="text-xs py-1 px-2" onClick={() => setShowHolidayModal(true)}>
              <Plus className="w-3.5 h-3.5" /> Add
            </Btn>
          )}
        </div>
        {holidays.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-3">No holidays configured for this year.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {holidays.map(h => {
              const d = new Date(h.date);
              const isPast = d < new Date();
              const typeIcon = h.type === 'public' ? '🏛️' : h.type === 'company' ? '🏢' : '📅';
              return (
                <div key={h.id} className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-all',
                  isPast
                    ? 'bg-gray-50 dark:bg-gray-800/50 border-gray-100 dark:border-gray-800 opacity-60'
                    : 'bg-emerald-50/50 dark:bg-emerald-900/10 border-emerald-100 dark:border-emerald-800',
                )}>
                  <div className="text-xl">{typeIcon}</div>
                  <div className="flex-1 min-w-0">
                    <p className={cn('text-sm font-semibold truncate', isPast ? 'text-gray-500' : 'text-gray-800 dark:text-gray-200')}>{h.name}</p>
                    <p className="text-xs text-gray-400">
                      {d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                      {h.description && ` · ${h.description}`}
                    </p>
                  </div>
                  {isAdmin && (
                    <button onClick={() => deleteHoliday(h.id)} className="p-1 text-gray-300 hover:text-red-500 transition-colors">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Add holiday modal */}
      <Modal open={showHolidayModal} onClose={() => setShowHolidayModal(false)} title="Add Holiday" size="sm">
        <form id="holiday-form" onSubmit={addHoliday} className="space-y-4">
          <Input label="Holiday Name" value={hForm.name} onChange={e => setHForm(p => ({ ...p, name: e.target.value }))} required />
          <Input label="Date" type="date" value={hForm.date} onChange={e => setHForm(p => ({ ...p, date: e.target.value }))} required />
          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1.5">Type</label>
            <select
              value={hForm.type}
              onChange={e => setHForm(p => ({ ...p, type: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
            >
              <option value="public">Public Holiday</option>
              <option value="company">Company Holiday</option>
              <option value="optional">Optional Holiday</option>
            </select>
          </div>
          <Input label="Description (optional)" value={hForm.description} onChange={e => setHForm(p => ({ ...p, description: e.target.value }))} />
        </form>
        <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-gray-100 dark:border-gray-800">
          <Btn variant="secondary" onClick={() => setShowHolidayModal(false)}>Cancel</Btn>
          <Btn loading={hSaving} type="submit" form="holiday-form">Add Holiday</Btn>
        </div>
      </Modal>

      {/* AI recommendation */}
      {aiRec && (
        <Card className="p-4 bg-violet-50 dark:bg-violet-900/10 border border-violet-100 dark:border-violet-800">
          <div className="flex gap-3">
            <span className="text-2xl">🤖</span>
            <div>
              <p className="text-sm font-semibold text-violet-700 dark:text-violet-400 mb-1">Aria's AI Recommendation</p>
              <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{aiRec}</p>
            </div>
          </div>
        </Card>
      )}

      {/* Tabs (admin only) */}
      {isAdmin && (
        <Tabs
          tabs={[{ label: 'My Leaves', count: leaves.length }, { label: 'All Leaves' }]}
          active={tab}
          onChange={setTab}
        />
      )}

      <DataTable
        columns={columns}
        data={leaves}
        loading={false}
        searchKeys={['leave_type', 'status']}
        emptyText="No leave requests found"
        pageSize={10}
      />

      </div>{/* end content */}

      {/* Apply leave modal */}
      <Modal open={showApply} onClose={() => { setShowApply(false); setAiRec(''); }} title="Apply for Leave" size="lg">
        <div className="space-y-4">
          <form id="leave-form" onSubmit={submit} className="space-y-4">
            <Select
              label="Leave Type"
              value={form.leave_type}
              onChange={e => { setForm(p => ({ ...p, leave_type: e.target.value })); setAiRec(''); }}
              options={[
                { label: 'Annual Leave', value: 'annual' },
                { label: 'Sick Leave', value: 'sick' },
                { label: 'Work From Home', value: 'wfh' },
                { label: 'Maternity Leave', value: 'maternity' },
                { label: 'Paternity Leave', value: 'paternity' },
                { label: 'Unpaid Leave', value: 'unpaid' },
              ]}
            />
            <div className="grid grid-cols-2 gap-3">
              <Input label="From Date" type="date" value={form.from_date} onChange={e => { setForm(p => ({ ...p, from_date: e.target.value })); setAiRec(''); }} required />
              <Input label="To Date"   type="date" value={form.to_date}   onChange={e => { setForm(p => ({ ...p, to_date: e.target.value })); setAiRec(''); }}   required />
            </div>
            <Textarea label="Reason (optional)" value={form.reason} onChange={e => setForm(p => ({ ...p, reason: e.target.value }))} placeholder="Brief description of your leave request…" rows={3} />
          </form>

          {/* AI Advice button */}
          <Btn variant="ghost" onClick={getAiAdvice} loading={aiLoading} className="w-full justify-center border border-violet-200 dark:border-violet-800 text-violet-600 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-900/20">
            <Sparkles className="w-4 h-4" /> Get AI Advice from Aria
          </Btn>

          {(aiRec || aiLoading) && <AICard text={aiRec} loading={aiLoading} />}
        </div>
        <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-gray-100 dark:border-gray-800">
          <Btn variant="secondary" onClick={() => { setShowApply(false); setAiRec(''); }}>Cancel</Btn>
          <Btn loading={submitting} type="submit" form="leave-form">Submit Request</Btn>
        </div>
      </Modal>

      <toast.Toasts />
    </div>
  );
}

// ─── Attendance Page ───────────────────────────────────────────────────────────
export function AttendancePage() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    attendanceApi.list().then(setRecords).catch(console.error).finally(() => setLoading(false));
  }, []);

  const STATUS = {
    present: { variant: 'success', label: 'Present' },
    wfh:     { variant: 'accent',  label: 'WFH'     },
    leave:   { variant: 'warning', label: 'Leave'   },
    absent:  { variant: 'danger',  label: 'Absent'  },
    holiday: { variant: 'purple',  label: 'Holiday' },
  };

  const columns = [
    {
      key: 'date', label: 'Date', sortable: true,
      render: val => new Date(val).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' }),
    },
    {
      key: 'status', label: 'Status',
      render: val => {
        const s = STATUS[val] || STATUS.absent;
        return <Badge label={s.label} variant={s.variant} />;
      },
    },
    {
      key: 'clock_in', label: 'Clock In',
      render: val => val ? new Date(val).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—',
    },
    {
      key: 'clock_out', label: 'Clock Out',
      render: val => val ? new Date(val).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—',
    },
    {
      key: 'hours_worked', label: 'Hours',
      render: val => val ? `${val}h` : '—',
    },
  ];

  const presentCount = records.filter(r => r.status === 'present').length;
  const wfhCount     = records.filter(r => r.status === 'wfh').length;
  const leaveCount   = records.filter(r => r.status === 'leave').length;

  return (
    <div className="space-y-5">
      {/* Hero */}
      <div className="bg-gradient-to-br from-sky-500 to-blue-600 dark:from-sky-700 dark:to-blue-800 rounded-2xl relative overflow-hidden shadow-xl px-8 pt-8 pb-6">
        <div className="absolute -right-12 -top-12 w-64 h-64 rounded-full bg-white/10" />
        <div className="absolute -right-4 bottom-0 w-40 h-40 rounded-full bg-white/10" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center gap-6">
          <div className="flex-1">
            <p className="text-white/70 text-xs font-semibold uppercase tracking-widest mb-1">HR Module</p>
            <h1 className="text-2xl font-bold text-white">Attendance</h1>
            <p className="text-white/70 text-sm mt-1">Your attendance history and clock records</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Present',  value: presentCount,    Icon: CheckCircle },
              { label: 'WFH',      value: wfhCount,        Icon: Monitor },
              { label: 'Leave',    value: leaveCount,      Icon: CalendarDays },
              { label: 'Total',    value: records.length,  Icon: Activity },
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

      {/* Content */}
      <div className="space-y-5">
        <DataTable
          columns={columns}
          data={records}
          loading={loading}
          searchKeys={['date', 'status']}
          emptyText="No attendance records. Use the Dashboard to clock in."
          pageSize={15}
        />
      </div>
    </div>
  );
}

// ─── Payroll Page ─────────────────────────────────────────────────────────────
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function PayslipCard({ slip, onView, showEmployee = false }) {
  const isPaid = slip.status === 'paid';
  const totalDeduct = (slip.tax_deduction||0) + (slip.pf_deduction||0) + (slip.other_deductions||0);
  const netPct  = slip.gross > 0 ? Math.round((slip.net_pay / slip.gross) * 100) : 0;
  const taxPct  = slip.gross > 0 ? Math.round(((slip.tax_deduction||0) / slip.gross) * 100) : 0;
  const pfPct   = slip.gross > 0 ? Math.round(((slip.pf_deduction||0) / slip.gross) * 100) : 0;
  const initials = (slip.employee_name || '').split(' ').map(p => p[0]).join('').slice(0, 2) || '?';

  return (
    <div className={cn('bg-white dark:bg-gray-800/80 rounded-xl border transition-all duration-200 hover-lift hover:shadow-md overflow-hidden', isPaid ? 'border-gray-200 dark:border-gray-700' : 'border-amber-200 dark:border-amber-800')}>
      {/* Top colour strip */}
      <div className={cn('h-1.5', isPaid ? 'bg-gradient-to-r from-emerald-400 to-green-500' : 'bg-gradient-to-r from-amber-400 to-orange-500')} />
      <div className="p-4">
        {/* Header row */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2.5">
            {showEmployee && (
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-xs">
                {initials}
              </div>
            )}
            <div>
              {showEmployee && <p className="text-sm font-semibold text-gray-900 dark:text-white">{slip.employee_name}</p>}
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">{MONTHS[slip.month - 1]} {slip.year}</p>
            </div>
          </div>
          <span className={cn('text-[10px] font-semibold px-2 py-0.5 rounded-full', isPaid ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300' : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300')}>
            {isPaid ? 'Paid' : 'Draft'}
          </span>
        </div>

        {/* Net pay */}
        <div className="mb-3">
          <p className="text-[10px] text-gray-400 uppercase tracking-wider">Net Pay</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">${slip.net_pay.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</p>
          {slip.bonus > 0 && <p className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-0.5">+ ${slip.bonus.toLocaleString()} bonus</p>}
        </div>

        {/* Breakdown bar */}
        <div className="mb-3">
          <div className="flex h-2 rounded-full overflow-hidden gap-px">
            <div className="bg-emerald-400 rounded-l-full" style={{ width: `${netPct}%` }} title={`Net ${netPct}%`} />
            <div className="bg-red-400" style={{ width: `${taxPct}%` }} title={`Tax ${taxPct}%`} />
            <div className="bg-orange-400 rounded-r-full" style={{ width: `${pfPct}%` }} title={`PF ${pfPct}%`} />
          </div>
          <div className="flex gap-3 mt-1.5">
            {[['bg-emerald-400','Net'], ['bg-red-400','Tax'], ['bg-orange-400','PF']].map(([c,l]) => (
              <span key={l} className="flex items-center gap-1 text-[9px] text-gray-400">
                <span className={cn('w-2 h-2 rounded-sm', c)} />{l}
              </span>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-800">
          <p className="text-[10px] text-gray-400">Gross <span className="text-gray-600 dark:text-gray-300 font-medium">${slip.gross.toLocaleString(undefined,{maximumFractionDigits:0})}</span> · Deductions <span className="text-gray-600 dark:text-gray-300 font-medium">${totalDeduct.toLocaleString(undefined,{maximumFractionDigits:0})}</span></p>
          <button onClick={() => onView(slip)} className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1">
            <Eye className="w-3 h-3" /> View
          </button>
        </div>

        {slip.anomaly_flag && (
          <div className="mt-2 flex items-center gap-1.5 text-[10px] text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 px-2 py-1 rounded-lg">
            <AlertTriangle className="w-3 h-3" /> AI anomaly detected
          </div>
        )}
      </div>
    </div>
  );
}

export function PayrollPage() {
  const [slips, setSlips] = useState([]);
  const [allSlips, setAllSlips] = useState([]);
  const [empList, setEmpList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [allLoading, setAllLoading] = useState(false);
  const [viewSlip, setViewSlip] = useState(null);
  const [tab, setTab] = useState(0);
  const [markingPaid, setMarkingPaid] = useState(null);
  const [showGenerate, setShowGenerate] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [filterMonth, setFilterMonth] = useState('');
  const [filterYear, setFilterYear] = useState('');
  const [genForm, setGenForm] = useState({ employee_id: '', month: new Date().getMonth() + 1, year: new Date().getFullYear(), bonus: 0, other_allowances: 0, other_deductions: 0 });
  const { isAdmin } = useAuth();
  const toast = useToast();

  const reload = () => {
    setLoading(true);
    payrollApi.myPayslips().then(setSlips).catch(console.error).finally(() => setLoading(false));
    if (isAdmin) {
      setAllLoading(true);
      payrollApi.all().then(setAllSlips).catch(console.error).finally(() => setAllLoading(false));
    }
  };

  useEffect(() => {
    reload();
    if (isAdmin) employeeApi.list({ limit: 500 }).then(d => setEmpList(Array.isArray(d) ? d : (d?.employees || []))).catch(() => {});
  }, [isAdmin]);

  const latest = slips[0];

  // Trend chart — sorted oldest → newest
  const trendSlips = [...slips].reverse();
  const trendChart = {
    tooltip: { trigger: 'axis', formatter: p => `<b>${p[0].name}</b><br/>Gross $${(p[0].value||0).toLocaleString()}<br/>Net $${(p[1].value||0).toLocaleString()}` },
    legend: { data: ['Gross', 'Net'], bottom: 0, textStyle: { fontSize: 10 } },
    grid: { left: 10, right: 10, top: 16, bottom: 36, containLabel: true },
    xAxis: { type: 'category', data: trendSlips.map(s => `${MONTHS[s.month-1]} ${String(s.year).slice(2)}`), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { fontSize: 10, color: '#9ca3af' } },
    yAxis: { type: 'value', axisLabel: { formatter: v => `$${(v/1000).toFixed(0)}k`, fontSize: 10, color: '#9ca3af' }, splitLine: { lineStyle: { color: '#f3f4f6' } } },
    series: [
      { name: 'Gross', type: 'bar', data: trendSlips.map(s => s.gross),   barMaxWidth: 20, itemStyle: { borderRadius: [4,4,0,0], color: '#93c5fd' } },
      { name: 'Net',   type: 'bar', data: trendSlips.map(s => s.net_pay), barMaxWidth: 20, itemStyle: { borderRadius: [4,4,0,0], color: { type: 'linear', x:0,y:0,x2:0,y2:1, colorStops:[{offset:0,color:'#10b981'},{offset:1,color:'#059669'}] } } },
    ],
  };

  // Deductions donut
  const deductData = latest ? [
    { name: 'Income Tax', value: latest.tax_deduction || 0 },
    { name: 'Provident Fund', value: latest.pf_deduction || 0 },
    { name: 'Other', value: latest.other_deductions || 0 },
  ].filter(d => d.value > 0) : [];

  const deductChart = {
    tooltip: { trigger: 'item', formatter: p => `${p.name}: $${(p.value||0).toLocaleString()}` },
    legend: { bottom: 0, textStyle: { fontSize: 10 } },
    series: [{ type: 'pie', radius: ['52%', '74%'], center: ['50%', '42%'], data: deductData, itemStyle: { borderRadius: 6, borderWidth: 2, borderColor: '#fff' }, label: { show: false }, color: ['#ef4444','#f97316','#eab308'] }],
  };

  const handleMarkPaid = async (id) => {
    setMarkingPaid(id);
    try {
      await payrollApi.markPaid(id);
      setAllSlips(prev => prev.map(s => s.id === id ? { ...s, status: 'paid' } : s));
      if (viewSlip?.id === id) setViewSlip(v => ({ ...v, status: 'paid' }));
      toast.show('Marked as paid', 'success');
    } catch (e) { toast.show(e.message, 'error'); }
    finally { setMarkingPaid(null); }
  };

  const handleGenerate = async () => {
    if (!genForm.employee_id) { toast.show('Select an employee', 'error'); return; }
    setGenerating(true);
    try {
      await payrollApi.generate(genForm);
      toast.show('Payslip generated', 'success');
      setShowGenerate(false);
      setGenForm(f => ({ ...f, employee_id: '', bonus: 0, other_allowances: 0, other_deductions: 0 }));
      reload();
    } catch (e) { toast.show(e.message, 'error'); }
    finally { setGenerating(false); }
  };

  // Filtered all slips
  const filteredAll = allSlips.filter(s =>
    (!filterMonth || s.month === Number(filterMonth)) &&
    (!filterYear  || s.year  === Number(filterYear))
  );

  const allColumns = [
    {
      key: 'employee_name', label: 'Employee',
      render: (val, row) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-xs">
            {(val||'?').split(' ').map(p=>p[0]).join('').slice(0,2)}
          </div>
          <span className="font-medium text-gray-800 dark:text-gray-200">{val||'—'}</span>
        </div>
      ),
    },
    { key: 'month',  label: 'Period', sortable: true, render: (val, row) => <span className="font-medium">{MONTHS[val-1]} {row.year}</span> },
    { key: 'gross',   label: 'Gross',   sortable: true, render: val => `$${val.toLocaleString(undefined,{maximumFractionDigits:0})}` },
    { key: 'net_pay', label: 'Net Pay', sortable: true, render: val => <span className="font-bold text-emerald-600 dark:text-emerald-400">${val.toLocaleString(undefined,{maximumFractionDigits:0})}</span> },
    { key: 'status', label: 'Status', render: val => <Badge label={val} variant={val==='paid'?'success':'warning'} /> },
    { key: 'anomaly_flag', label: '', render: val => val ? <span className="flex items-center gap-1 text-[10px] text-amber-600 bg-amber-50 dark:bg-amber-900/20 px-2 py-0.5 rounded-full"><AlertTriangle className="w-3 h-3"/>Anomaly</span> : null },
    {
      key: 'id', label: '',
      render: (id, row) => (
        <div className="flex gap-2">
          <Btn variant="ghost" className="text-xs py-1" onClick={() => setViewSlip(row)}><Eye className="w-3.5 h-3.5" /> View</Btn>
          {row.status !== 'paid' && (
            <Btn variant="primary" className="text-xs py-1" onClick={() => handleMarkPaid(id)} disabled={markingPaid === id}>
              {markingPaid === id ? '…' : 'Mark Paid'}
            </Btn>
          )}
        </div>
      ),
    },
  ];

  if (loading) return <Spinner />;

  return (
    <div className="space-y-5">
      {/* Hero */}
      <div className="bg-gradient-to-br from-emerald-600 to-green-700 dark:from-emerald-700 dark:to-green-800 rounded-2xl relative overflow-hidden shadow-xl px-8 pt-8 pb-6">
        <div className="absolute -right-12 -top-12 w-64 h-64 rounded-full bg-white/10" />
        <div className="absolute -right-4 bottom-0 w-40 h-40 rounded-full bg-white/10" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center gap-6">
          <div className="flex-1">
            <p className="text-white/70 text-xs font-semibold uppercase tracking-widest mb-1">HR Module</p>
            <h1 className="text-2xl font-bold text-white">Payroll</h1>
            <p className="text-white/70 text-sm mt-1">Salary slips, earnings &amp; deductions</p>
            {isAdmin && (
              <button onClick={() => setShowGenerate(true)} className="mt-4 inline-flex items-center gap-2 bg-white text-emerald-700 font-semibold px-4 py-2 rounded-xl shadow-md hover:bg-emerald-50 transition-colors text-sm">
                <Plus className="w-4 h-4" /> Generate Payslip
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Latest Net',  value: latest ? `$${latest.net_pay.toLocaleString(undefined,{maximumFractionDigits:0})}` : '—', Icon: Banknote },
              { label: 'Gross',       value: latest ? `$${latest.gross.toLocaleString(undefined,{maximumFractionDigits:0})}` : '—', Icon: TrendingUp },
              { label: 'Payslips',    value: slips.length, Icon: BarChart2 },
              { label: 'Anomalies',   value: slips.filter(s => s.anomaly_flag).length, Icon: AlertTriangle },
            ].map(({ label, value, Icon }) => (
              <div key={label} className="bg-white/10 border border-white/20 backdrop-blur-sm rounded-2xl px-4 py-3 min-w-[80px]">
                <Icon className="w-4 h-4 text-white/60 mb-1.5" />
                <p className="text-xl font-bold text-white">{value}</p>
                <p className="text-[10px] text-white/70 mt-0.5">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Toolbar - tab toggle */}
      {isAdmin && (
        <div className="bg-white dark:bg-gray-900 px-8 py-3 shadow-sm">
          <div className="flex gap-2">
            {[{ id: 0, label: 'My Payslips' }, { id: 1, label: 'All Employees' }].map(t => (
              <button key={t.id} onClick={() => setTab(t.id)} className={cn('px-4 py-2 rounded-xl font-semibold text-sm transition-all duration-200', tab === t.id ? 'bg-emerald-600 text-white shadow-sm' : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700')}>
                {t.label} {t.id === 1 && allSlips.length > 0 && <span className="ml-1.5 text-[10px] bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 rounded-full">{allSlips.length}</span>}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Content */}
      <div className="space-y-5">

      {/* ── My Payslips ── */}
      {tab === 0 && (
        <>
          {slips.length === 0 ? (
            <Card className="p-16 text-center">
              <Banknote className="w-12 h-12 mx-auto mb-3 text-gray-300 dark:text-gray-600" />
              <p className="font-semibold text-gray-500">No payslips yet</p>
              <p className="text-sm text-gray-400 mt-1">Your payslips will appear here once generated</p>
            </Card>
          ) : (
            <>
              {/* Latest slip hero */}
              <div className="bg-white dark:bg-gray-800 border border-emerald-100 dark:border-gray-700 rounded-2xl p-6 relative overflow-hidden shadow-sm">
                <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-emerald-400 to-teal-500 rounded-l-2xl" />
                <div className="pl-4 flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div>
                    <p className="text-emerald-600 dark:text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-1">Latest Payslip · {MONTHS[latest.month-1]} {latest.year}</p>
                    <p className="text-5xl font-bold text-gray-900 dark:text-white">${latest.net_pay.toLocaleString(undefined,{maximumFractionDigits:0})}</p>
                    <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Take-home pay{latest.bonus > 0 ? ` · Includes $${latest.bonus.toLocaleString()} bonus` : ''}</p>
                  </div>
                  <div className="flex gap-6 text-center">
                    {[
                      { label: 'Gross', value: `$${latest.gross.toLocaleString(undefined,{maximumFractionDigits:0})}` },
                      { label: 'Tax',   value: `-$${(latest.tax_deduction||0).toLocaleString(undefined,{maximumFractionDigits:0})}` },
                      { label: 'PF',    value: `-$${(latest.pf_deduction||0).toLocaleString(undefined,{maximumFractionDigits:0})}` },
                    ].map(s => (
                      <div key={s.label}>
                        <p className="text-gray-400 dark:text-gray-500 text-xs">{s.label}</p>
                        <p className="text-xl font-semibold text-gray-800 dark:text-gray-200 mt-0.5">{s.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
                {latest.anomaly_flag && (
                  <div className="mt-4 ml-4 flex items-center gap-2 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 px-3 py-2 rounded-lg w-fit text-sm">
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                    <span className="text-amber-700 dark:text-amber-300">{latest.anomaly_note || 'AI anomaly detected on this payslip'}</span>
                  </div>
                )}
              </div>

              {/* Charts */}
              {slips.length > 1 && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                  <Card className="p-5 lg:col-span-2">
                    <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-0.5">Pay Trend</h3>
                    <p className="text-xs text-gray-400 mb-3">Gross vs Net — {trendSlips.length} months</p>
                    <ReactECharts option={trendChart} style={{ height: 200 }} opts={{ renderer: 'svg' }} />
                  </Card>
                  <Card className="p-5">
                    <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-0.5">Deductions</h3>
                    <p className="text-xs text-gray-400 mb-2">Latest month breakdown</p>
                    {deductData.length > 0
                      ? <ReactECharts option={deductChart} style={{ height: 200 }} opts={{ renderer: 'svg' }} />
                      : <div className="h-48 flex items-center justify-center text-sm text-gray-400">No deductions</div>
                    }
                  </Card>
                </div>
              )}

              {/* Payslip history cards */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Payslip History</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {slips.map(slip => <PayslipCard key={slip.id} slip={slip} onView={setViewSlip} />)}
                </div>
              </div>
            </>
          )}
        </>
      )}

      {/* ── All Employees (Admin) ── */}
      {isAdmin && tab === 1 && (
        <>
          {/* Summary KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Payslips', value: allSlips.length,                                                                  color: 'from-blue-500 to-indigo-600',   icon: <BarChart2 className="w-5 h-5" /> },
              { label: 'Total Gross',    value: `$${allSlips.reduce((s,p)=>s+p.gross,0).toLocaleString(undefined,{maximumFractionDigits:0})}`,   color: 'from-emerald-500 to-green-600', icon: <DollarSign className="w-5 h-5" /> },
              { label: 'Total Net Pay',  value: `$${allSlips.reduce((s,p)=>s+p.net_pay,0).toLocaleString(undefined,{maximumFractionDigits:0})}`, color: 'from-violet-500 to-purple-600', icon: <TrendingUp className="w-5 h-5" /> },
              { label: 'Anomalies',      value: allSlips.filter(p=>p.anomaly_flag).length,                                       color: 'from-red-500 to-rose-600',      icon: <AlertTriangle className="w-5 h-5" /> },
            ].map(s => (
              <Card key={s.label} className="p-4 flex items-center gap-3">
                <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${s.color} flex items-center justify-center text-white shadow-sm`}>{s.icon}</div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{s.label}</p>
                  <p className="text-xl font-bold text-gray-900 dark:text-white">{s.value}</p>
                </div>
              </Card>
            ))}
          </div>

          {/* Filters + Cards */}
          <Card className="p-5">
            <div className="flex flex-wrap items-center gap-3 mb-5">
              <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 flex-1">All Payslips</h3>
              <select value={filterMonth} onChange={e => setFilterMonth(e.target.value)} className="text-sm border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-1.5 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">All Months</option>
                {MONTHS.map((m,i) => <option key={m} value={i+1}>{m}</option>)}
              </select>
              <select value={filterYear} onChange={e => setFilterYear(e.target.value)} className="text-sm border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-1.5 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">All Years</option>
                {[...new Set(allSlips.map(s=>s.year))].sort((a,b)=>b-a).map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>

            {allLoading ? (
              <div className="flex items-center justify-center py-12"><div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" /></div>
            ) : filteredAll.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <Banknote className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p>No payslips found for selected filters</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredAll.map(slip => <PayslipCard key={slip.id} slip={slip} onView={setViewSlip} showEmployee={true} />)}
              </div>
            )}
          </Card>
        </>
      )}

      {/* ── Payslip Detail Modal ── */}
      <Modal open={!!viewSlip} onClose={() => setViewSlip(null)} title={viewSlip ? `${MONTHS[viewSlip.month-1]} ${viewSlip.year} Payslip` : ''} size="lg">
        {viewSlip && (() => {
          const totalDeduct = (viewSlip.tax_deduction||0)+(viewSlip.pf_deduction||0)+(viewSlip.other_deductions||0);
          return (
            <div className="space-y-5">
              {/* Hero */}
              <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800 rounded-2xl p-5 flex items-center justify-between">
                <div>
                  <p className="text-emerald-600 dark:text-emerald-400 text-xs font-semibold uppercase tracking-wider">Take-Home Pay</p>
                  <p className="text-4xl font-bold mt-0.5 text-gray-900 dark:text-white">${viewSlip.net_pay.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}</p>
                  <p className="text-gray-500 dark:text-gray-400 text-xs mt-1">{viewSlip.paid_at ? `Paid on ${new Date(viewSlip.paid_at).toLocaleDateString()}` : 'Not yet paid'}</p>
                </div>
                <div className="text-right space-y-1 text-sm text-gray-500 dark:text-gray-400">
                  <p>Gross <span className="text-gray-900 dark:text-white font-semibold">${viewSlip.gross.toLocaleString()}</span></p>
                  <p>Deductions <span className="text-gray-900 dark:text-white font-semibold">-${totalDeduct.toLocaleString()}</span></p>
                  <Badge label={viewSlip.status} variant={viewSlip.status === 'paid' ? 'success' : 'warning'} />
                </div>
              </div>

              {/* Visual breakdown bar */}
              {viewSlip.gross > 0 && (
                <div>
                  <div className="flex h-3 rounded-full overflow-hidden">
                    <div className="bg-emerald-400" style={{ width: `${Math.round((viewSlip.net_pay/viewSlip.gross)*100)}%` }} title="Net Pay" />
                    <div className="bg-red-400 mx-px" style={{ width: `${Math.round(((viewSlip.tax_deduction||0)/viewSlip.gross)*100)}%` }} title="Income Tax" />
                    <div className="bg-orange-400 mx-px" style={{ width: `${Math.round(((viewSlip.pf_deduction||0)/viewSlip.gross)*100)}%` }} title="PF" />
                    <div className="bg-yellow-400 flex-1" title="Other" />
                  </div>
                  <div className="flex gap-4 mt-1.5">
                    {[['bg-emerald-400','Net Pay'],['bg-red-400','Income Tax'],['bg-orange-400','Provident Fund']].map(([c,l]) => (
                      <span key={l} className="flex items-center gap-1 text-[10px] text-gray-500 dark:text-gray-400">
                        <span className={cn('w-2.5 h-2.5 rounded-sm', c)} />{l}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Earnings & Deductions */}
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Earnings</p>
                  {[['Basic Salary', viewSlip.basic], ['Housing (HRA)', viewSlip.hra], ['Bonus', viewSlip.bonus], ['Other Allowances', viewSlip.other_allowances]].map(([k, v]) => (
                    v > 0 && (
                      <div key={k} className="flex justify-between py-2.5 text-sm">
                        <span className="text-gray-500 dark:text-gray-400">{k}</span>
                        <span className="font-semibold text-gray-800 dark:text-gray-200">${(v||0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}</span>
                      </div>
                    )
                  ))}
                  <div className="flex justify-between py-3 text-sm font-bold border-t border-gray-200 dark:border-gray-700 mt-1">
                    <span>Total Gross</span>
                    <span className="text-emerald-600 dark:text-emerald-400">${viewSlip.gross.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}</span>
                  </div>
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Deductions</p>
                  {[['Income Tax (10%)', viewSlip.tax_deduction], ['Provident Fund (12%)', viewSlip.pf_deduction], ['Other', viewSlip.other_deductions]].map(([k, v]) => (
                    <div key={k} className="flex justify-between py-2.5 text-sm">
                      <span className="text-gray-500 dark:text-gray-400">{k}</span>
                      <span className="font-semibold text-red-500">−${(v||0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}</span>
                    </div>
                  ))}
                  <div className="flex justify-between py-3 text-sm font-bold border-t border-gray-200 dark:border-gray-700 mt-1">
                    <span>Total Deductions</span>
                    <span className="text-red-600 dark:text-red-400">−${totalDeduct.toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})}</span>
                  </div>
                </div>
              </div>

              {isAdmin && viewSlip.status !== 'paid' && (
                <Btn variant="primary" className="w-full" loading={markingPaid === viewSlip.id} onClick={() => { handleMarkPaid(viewSlip.id); setViewSlip(null); }}>
                  Mark as Paid
                </Btn>
              )}
            </div>
          );
        })()}
      </Modal>

      {/* ── Generate Payslip Modal (Admin) ── */}
      {isAdmin && (
        <Modal open={showGenerate} onClose={() => setShowGenerate(false)} title="Generate Payslip" size="md">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Employee</label>
              <select value={genForm.employee_id} onChange={e => setGenForm(f=>({...f,employee_id:e.target.value}))} className="w-full text-sm border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2.5 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">Select employee…</option>
                {empList.map(e => <option key={e.id} value={e.id}>{e.full_name} — {typeof e.department === 'object' ? e.department?.name : e.department}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Month</label>
                <select value={genForm.month} onChange={e => setGenForm(f=>({...f,month:Number(e.target.value)}))} className="w-full text-sm border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2.5 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500">
                  {MONTHS.map((m,i) => <option key={m} value={i+1}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">Year</label>
                <input type="number" value={genForm.year} onChange={e => setGenForm(f=>({...f,year:Number(e.target.value)}))} className="w-full text-sm border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2.5 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[['Bonus ($)', 'bonus'], ['Other Allowances ($)', 'other_allowances'], ['Other Deductions ($)', 'other_deductions']].map(([label, key]) => (
                <div key={key}>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">{label}</label>
                  <input type="number" min="0" value={genForm[key]} onChange={e => setGenForm(f=>({...f,[key]:Number(e.target.value)}))} className="w-full text-sm border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2.5 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-400">Basic salary, HRA (30%), Tax (10%), and PF (12%) are calculated automatically from the employee's salary profile.</p>
          </div>
          <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-gray-100 dark:border-gray-800">
            <Btn variant="secondary" onClick={() => setShowGenerate(false)}>Cancel</Btn>
            <Btn loading={generating} onClick={handleGenerate}><Plus className="w-4 h-4" /> Generate</Btn>
          </div>
        </Modal>
      )}

      </div>{/* end content */}
      <toast.Toasts />
    </div>
  );
}

// ─── Policies Page ────────────────────────────────────────────────────────────
export function PoliciesPage() {
  const [policies, setPolicies] = useState([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = (q = '') => policyApi.list(q ? { search: q } : {}).then(setPolicies).catch(console.error).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  if (loading) return <Spinner />;

  return (
    <div className="space-y-5">
      {/* Hero with integrated search */}
      <div className="bg-gradient-to-br from-violet-600 to-purple-700 dark:from-violet-700 dark:to-purple-800 px-8 pt-8 pb-6 rounded-2xl relative overflow-hidden shadow-xl">
        <div className="absolute -right-12 -top-12 w-64 h-64 rounded-full bg-white/10" />
        <div className="absolute -right-4 bottom-0 w-40 h-40 rounded-full bg-white/10" />
        <div className="relative z-10">
          <div className="flex flex-col lg:flex-row lg:items-center gap-6">
            <div className="flex-1">
              <p className="text-white/70 text-xs font-semibold uppercase tracking-widest mb-1">AI-Powered RAG Search</p>
              <h1 className="text-2xl font-bold text-white">Policy Knowledge Base</h1>
              <p className="text-white/70 text-sm mt-1">{policies.length} policies · ChromaDB + Ollama embeddings</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Total',      value: policies.length, Icon: BookOpen },
                { label: 'Categories', value: [...new Set(policies.map(p => p.category).filter(Boolean))].length, Icon: Activity },
              ].map(({ label, value, Icon }) => (
                <div key={label} className="bg-white/10 border border-white/20 backdrop-blur-sm rounded-2xl px-4 py-3 min-w-[80px]">
                  <Icon className="w-4 h-4 text-white/60 mb-1.5" />
                  <p className="text-2xl font-bold text-white">{value}</p>
                  <p className="text-[10px] text-white/70 mt-0.5">{label}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-5 flex items-center gap-3 bg-white/10 border border-white/20 backdrop-blur-sm rounded-xl px-4 py-3 max-w-2xl">
            <span className="text-lg">🔍</span>
            <input
              value={search}
              onChange={e => { setSearch(e.target.value); load(e.target.value); }}
              placeholder="Ask anything: 'WFH rules?', 'Maternity leave policy?'..."
              className="flex-1 bg-transparent border-none outline-none text-white placeholder-white/50 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="space-y-5">
        {policies.length === 0 ? (
          <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3">
            <BookOpen className="w-12 h-12 text-gray-300 dark:text-gray-700" />
            <p className="text-gray-400">No policies found. Try a different search term or ask Aria.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {policies.map(p => (
              <Card
                key={p.id}
                onClick={() => setSelected(selected?.id === p.id ? null : p)}
                className={cn(
                  'p-5 cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-md',
                  selected?.id === p.id ? 'ring-2 ring-violet-500 border-violet-200 dark:border-violet-800' : '',
                )}
              >
                <div className="text-3xl mb-3">{p.icon || '📄'}</div>
                <h3 className="font-bold text-gray-900 dark:text-white text-base mb-2">{p.title}</h3>
                {selected?.id === p.id && p.summary && (
                  <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed mb-3">{p.summary}</p>
                )}
                <div className="flex items-center justify-between mt-3">
                  {p.category && <Badge label={p.category} variant="accent" />}
                  <span className="text-xs text-gray-400">v{p.version}</span>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Admin Page ────────────────────────────────────────────────────────────────
export function AdminPage() {
  const [stats, setStats] = useState(null);
  const [leaves, setLeaves] = useState([]);
  const [teamAttendance, setTeamAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(0);
  const toast = useToast();

  useEffect(() => {
    Promise.all([
      dashboardApi.stats(),
      leaveApi.list({ status: 'pending' }),
      attendanceApi.teamToday().catch(() => []),
    ])
      .then(([s, l, team]) => {
        setStats(s);
        setLeaves(l);
        setTeamAttendance(Array.isArray(team) ? team : []);
      })
      .finally(() => setLoading(false));
  }, []);

  const action = async (id, act) => {
    try {
      await leaveApi.action(id, act);
      const l = await leaveApi.list({ status: 'pending' });
      setLeaves(l);
      toast.show(`Leave ${act}`, 'success');
    } catch (e) { toast.show(e.message, 'error'); }
  };

  // Workforce donut
  const workforceChart = stats ? {
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    legend: { bottom: 0, textStyle: { fontSize: 10 } },
    series: [{
      type: 'pie', radius: ['52%', '74%'], center: ['50%', '42%'],
      data: [
        { name: 'Present',  value: stats.present_today || 0 },
        { name: 'WFH',      value: stats.wfh_today || 0 },
        { name: 'On Leave', value: stats.on_leave_today || 0 },
        { name: 'Absent',   value: Math.max(0, (stats.total_employees||0) - (stats.present_today||0) - (stats.wfh_today||0) - (stats.on_leave_today||0)) },
      ].filter(d => d.value > 0),
      itemStyle: { borderRadius: 6, borderWidth: 2, borderColor: '#fff' },
      label: { show: false },
      color: ['#10b981', '#6366f1', '#f59e0b', '#ef4444'],
    }],
  } : null;

  // Pending leave types bar
  const leaveTypeMap = {};
  leaves.forEach(l => { leaveTypeMap[l.leave_type] = (leaveTypeMap[l.leave_type] || 0) + 1; });
  const leaveTypeChart = {
    tooltip: { trigger: 'axis' },
    grid: { left: 10, right: 10, top: 10, bottom: 10, containLabel: true },
    xAxis: { type: 'category', data: Object.keys(leaveTypeMap), axisLine: { show: false }, axisTick: { show: false }, axisLabel: { fontSize: 10, color: '#9ca3af' } },
    yAxis: { type: 'value', minInterval: 1, axisLabel: { fontSize: 10, color: '#9ca3af' }, splitLine: { lineStyle: { color: '#f3f4f6' } } },
    series: [{
      type: 'bar', data: Object.values(leaveTypeMap), barMaxWidth: 44,
      itemStyle: { borderRadius: [6, 6, 0, 0], color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: '#f59e0b' }, { offset: 1, color: '#d97706' }] } },
    }],
  };

  if (loading) return <Spinner />;

  const kpiCards = stats ? [
    { label: 'Total Employees',   value: stats.total_employees,  color: 'from-blue-500 to-indigo-600',   icon: <Users className="w-5 h-5" />,       sub: '+4 this month' },
    { label: 'Present Today',     value: stats.present_today,    color: 'from-emerald-500 to-green-600', icon: <CalendarCheck className="w-5 h-5" />, sub: `${stats.total_employees ? Math.round(((stats.present_today||0)/stats.total_employees)*100) : 0}% attendance` },
    { label: 'WFH Today',         value: stats.wfh_today,        color: 'from-violet-500 to-purple-600', icon: <Monitor className="w-5 h-5" />,      sub: 'working remote' },
    { label: 'Pending Approvals', value: stats.pending_leaves,   color: 'from-amber-500 to-orange-600',  icon: <Clock className="w-5 h-5" />,        sub: 'leave requests' },
  ] : [];

  const leaveColumns = [
    {
      key: 'employee', label: 'Employee',
      render: (_, row) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-xs">
            {(row.employee?.full_name || '?').split(' ').map(p => p[0]).join('').slice(0, 2)}
          </div>
          <div>
            <div className="text-sm font-semibold text-gray-800 dark:text-gray-200">{row.employee?.full_name}</div>
            <div className="text-xs text-gray-400">{row.employee?.job_title || row.leave_type}</div>
          </div>
        </div>
      ),
    },
    { key: 'leave_type', label: 'Type', render: val => <Badge label={val} variant="accent" /> },
    { key: 'from_date', label: 'From' },
    { key: 'to_date', label: 'To' },
    { key: 'days', label: 'Days', render: val => <span className="font-semibold">{val}d</span> },
    {
      key: 'ai_recommendation', label: 'AI Suggestion',
      render: val => val ? (
        <span className="text-xs text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-900/20 px-2 py-1 rounded-full inline-flex items-center gap-1 max-w-[180px] truncate">
          <Sparkles className="w-3 h-3" /> {val.substring(0, 55)}{val.length > 55 ? '…' : ''}
        </span>
      ) : null,
    },
    {
      key: 'id', label: 'Action',
      render: (id) => (
        <div className="flex gap-2">
          <Btn variant="success" className="text-xs py-1.5 px-3" onClick={() => action(id, 'approved')}>
            <CheckCircle className="w-3.5 h-3.5" /> Approve
          </Btn>
          <Btn variant="danger" className="text-xs py-1.5 px-3" onClick={() => action(id, 'rejected')}>
            <XCircle className="w-3.5 h-3.5" /> Reject
          </Btn>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Hero */}
      <div className="bg-gradient-to-br from-slate-700 to-gray-800 dark:from-slate-800 dark:to-gray-900 rounded-2xl relative overflow-hidden shadow-xl px-8 pt-8 pb-6">
        <div className="absolute -right-12 -top-12 w-64 h-64 rounded-full bg-white/10" />
        <div className="absolute -right-4 bottom-0 w-40 h-40 rounded-full bg-white/10" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center gap-6">
          <div className="flex-1">
            <p className="text-white/70 text-xs font-semibold uppercase tracking-widest mb-1">Administration</p>
            <h1 className="text-2xl font-bold text-white">Admin Panel</h1>
            <p className="text-white/70 text-sm mt-1">HR administration &amp; workforce oversight</p>
          </div>
          {stats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {kpiCards.map(s => (
                <div key={s.label} className="bg-white/10 border border-white/20 backdrop-blur-sm rounded-2xl px-4 py-3 min-w-[80px]">
                  <div className="mb-1.5 text-white/60">{s.icon}</div>
                  <p className="text-2xl font-bold text-white">{s.value}</p>
                  <p className="text-[10px] text-white/70 mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="space-y-5">

      {/* Charts row */}
      {stats && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card className="p-5">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">Workforce Status Today</h3>
            <p className="text-xs text-gray-400 mb-2">Real-time attendance breakdown</p>
            <ReactECharts option={workforceChart} style={{ height: 230 }} opts={{ renderer: 'svg' }} />
          </Card>
          <Card className="p-5">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">Pending Leave by Type</h3>
            <p className="text-xs text-gray-400 mb-2">{leaves.length} requests awaiting approval</p>
            {Object.keys(leaveTypeMap).length > 0
              ? <ReactECharts option={leaveTypeChart} style={{ height: 230 }} opts={{ renderer: 'svg' }} />
              : <div className="h-56 flex flex-col items-center justify-center gap-2">
                  <CheckCircle className="w-10 h-10 text-emerald-400 opacity-60" />
                  <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">All caught up!</p>
                  <p className="text-xs text-gray-400">No pending leave requests</p>
                </div>
            }
          </Card>
        </div>
      )}

      {/* Tabs */}
      <Tabs
        tabs={[{ label: 'Leave Approvals', count: leaves.length }, { label: 'Workforce Today' }]}
        active={tab}
        onChange={setTab}
      />

      {tab === 0 && (
        <DataTable
          columns={leaveColumns}
          data={leaves}
          loading={false}
          searchKeys={['leave_type']}
          emptyText="All caught up! No pending leave requests."
          pageSize={10}
        />
      )}

      {tab === 1 && stats && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Present',  value: stats.present_today,  color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-900/20', border: 'border-emerald-200 dark:border-emerald-800' },
              { label: 'WFH',      value: stats.wfh_today,      color: 'text-blue-600 dark:text-blue-400',       bg: 'bg-blue-50 dark:bg-blue-900/20',         border: 'border-blue-200 dark:border-blue-800' },
              { label: 'On Leave', value: stats.on_leave_today, color: 'text-amber-600 dark:text-amber-400',     bg: 'bg-amber-50 dark:bg-amber-900/20',       border: 'border-amber-200 dark:border-amber-800' },
              { label: 'Absent',   value: Math.max(0, (stats.total_employees||0) - (stats.present_today||0) - (stats.wfh_today||0) - (stats.on_leave_today||0)), color: 'text-red-600 dark:text-red-400', bg: 'bg-red-50 dark:bg-red-900/20', border: 'border-red-200 dark:border-red-800' },
            ].map(s => (
              <Card key={s.label} className={cn('p-5 border text-center', s.border, s.bg)}>
                <div className={cn('text-4xl font-bold', s.color)}>{s.value}</div>
                <div className={cn('text-sm font-semibold mt-2', s.color)}>{s.label}</div>
              </Card>
            ))}
          </div>

          {teamAttendance.length > 0 && (
            <Card className="p-5">
              <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Team Attendance Log</h3>
              <div className="space-y-1">
                {teamAttendance.slice(0, 20).map((att, i) => {
                  const name = att.employee_name || att.full_name || '?';
                  const initials = name.split(' ').map(p => p[0]).join('').slice(0, 2);
                  return (
                    <div key={i} className="flex items-center justify-between py-2 border-b border-gray-50 dark:border-gray-800 last:border-0">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-xs">
                          {initials}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{name}</p>
                          {att.clock_in && <p className="text-xs text-gray-400">In: {att.clock_in.slice(11, 16)} {att.clock_out ? `· Out: ${att.clock_out.slice(11, 16)}` : ''}</p>}
                        </div>
                      </div>
                      <span className={cn(
                        'text-xs font-medium px-2.5 py-0.5 rounded-full capitalize',
                        att.status === 'present' ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300' :
                        att.status === 'wfh'     ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' :
                                                   'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300'
                      )}>
                        {att.status}
                      </span>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </div>
      )}

      </div>{/* end content */}
      <toast.Toasts />
    </div>
  );
}

// ─── Profile Page ─────────────────────────────────────────────────────────────
export function ProfilePage({ compact = false, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    first_name: user?.name?.split(' ')[0] || '',
    last_name:  user?.name?.split(' ')[1] || '',
    job_title:  user?.job_title || '',
    phone:      user?.phone || '',
  });

  if (compact) {
    return (
      <div>
        <div className="px-3 py-2 mb-1">
          <div className="flex items-center gap-2.5 py-1">
            <Avatar initials={user?.avatar_initials || 'U'} size={36} />
            <div>
              <div className="text-sm font-semibold text-gray-900 dark:text-white">{user?.name}</div>
              <div className="text-xs text-gray-500">{user?.email}</div>
            </div>
          </div>
        </div>
        <div className="space-y-0.5 p-1">
          {[
            { icon: '📊', label: 'Dashboard', action: () => { navigate('/dashboard'); onClose?.(); } },
            { icon: '📅', label: 'My Leaves',  action: () => { navigate('/leave'); onClose?.(); } },
            { icon: '🧾', label: 'Payslips',   action: () => { navigate('/payroll'); onClose?.(); } },
          ].map(item => (
            <button key={item.label} onClick={item.action} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-left">
              <span>{item.icon}</span> {item.label}
            </button>
          ))}
          <button onClick={() => { logout(); onClose?.(); }} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors text-left mt-1 border-t border-gray-100 dark:border-gray-800 pt-2">
            <LogOut className="w-4 h-4" /> Sign out
          </button>
        </div>
      </div>
    );
  }

  const save = async () => {
    setSaving(true);
    try {
      await employeeApi.update(user.id, form);
      toast.show('Profile updated', 'success');
    } catch (err) { toast.show(err.message, 'error'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fade-in max-w-lg mx-auto space-y-5">
      <div className="bg-gradient-to-br from-blue-100 to-violet-100 dark:from-gray-800 dark:to-gray-900 border border-blue-200 dark:border-gray-700 rounded-2xl p-6 text-center">
        <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-violet-600 rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-3 text-white shadow-md">
          {form.first_name[0]}{form.last_name[0]}
        </div>
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">{form.first_name} {form.last_name}</h2>
        <p className="text-gray-500 dark:text-gray-400 text-sm">{form.job_title}</p>
      </div>
      <Card className="p-5 space-y-4">
        <h3 className="font-semibold text-gray-900 dark:text-white">Edit Profile</h3>
        <div className="grid grid-cols-2 gap-3">
          <Input label="First name" value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} />
          <Input label="Last name"  value={form.last_name}  onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} />
        </div>
        <Input label="Job title" value={form.job_title} onChange={e => setForm(f => ({ ...f, job_title: e.target.value }))} />
        <Input label="Phone" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
        <Btn loading={saving} onClick={save} className="w-full justify-center">Save Changes</Btn>
      </Card>
      <toast.Toasts />
    </div>
  );
}
