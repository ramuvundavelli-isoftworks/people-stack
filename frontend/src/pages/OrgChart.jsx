import { useState, useEffect } from 'react';
import { orgChartApi } from '../api/client.js';
import { Card, PageHeader, Spinner, cn } from '../components/UI.jsx';
import { Network, Users, ZoomIn, ZoomOut, ChevronDown, ChevronRight, Search, X } from 'lucide-react';

const ORG_CSS = `
.org-ul {
  display: flex;
  flex-wrap: nowrap;
  justify-content: center;
  padding: 24px 0 0 0;
  position: relative;
  list-style: none;
  margin: 0;
}
.org-ul::before {
  content: '';
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-1px);
  border-left: 2px solid #d1d5db;
  height: 24px;
}
.dark .org-ul::before { border-color: #374151; }

.org-li {
  padding: 24px 12px 0;
  position: relative;
  list-style: none;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.org-li::before {
  content: '';
  position: absolute;
  top: 0;
  right: 50%;
  left: 0;
  height: 24px;
  border-top: 2px solid #d1d5db;
}
.org-li::after {
  content: '';
  position: absolute;
  top: 0;
  left: 50%;
  right: 0;
  height: 24px;
  border-top: 2px solid #d1d5db;
  border-left: 2px solid #d1d5db;
}
.dark .org-li::before, .dark .org-li::after { border-color: #374151; }

.org-li:only-child::before,
.org-li:only-child::after { display: none; }
.org-li:only-child { padding-top: 0; }

.org-li:first-child::before { border-top: none; }

.org-li:last-child::after { border: none; }
.org-li:last-child::before {
  border-right: 2px solid #d1d5db;
  border-radius: 0 4px 0 0;
}
.dark .org-li:last-child::before { border-right-color: #374151; }
.org-li:first-child:not(:only-child)::after { border-radius: 4px 0 0 0; }
`;

function buildTree(flat) {
  const map = {};
  flat.forEach(n => (map[n.id] = { ...n, children: [] }));
  const roots = [];
  flat.forEach(n => {
    if (n.manager_id && map[n.manager_id]) map[n.manager_id].children.push(map[n.id]);
    else roots.push(map[n.id]);
  });
  return roots;
}

// department helper (string or object)
function deptName(dept) {
  if (!dept) return null;
  if (typeof dept === 'string') return dept;
  return dept.name || dept.label || null;
} 

const ROLE_CFG = {
  super_admin: {
    gradient: 'from-purple-600 to-violet-700',
    badge: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
    border: 'border-purple-300 dark:border-purple-700',
    label: 'Super Admin',
  },
  hr_admin: {
    gradient: 'from-blue-600 to-indigo-700',
    badge: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
    border: 'border-blue-200 dark:border-blue-700',
    label: 'HR Admin',
  },
  manager: {
    gradient: 'from-amber-500 to-orange-600',
    badge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
    border: 'border-amber-200 dark:border-amber-700',
    label: 'Manager',
  },
  employee: {
    gradient: 'from-slate-500 to-gray-600',
    badge: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
    border: 'border-gray-200 dark:border-gray-700',
    label: 'Employee',
  },
};

function OrgCard({ node, searchTerm }) {
  const cfg = ROLE_CFG[node.role] || ROLE_CFG.employee;
  const isMatch = searchTerm && node.name.toLowerCase().includes(searchTerm.toLowerCase());
  return (
    <div className={cn(
      'flex flex-col items-center bg-white dark:bg-gray-800 border-2 rounded-2xl shadow-md',
      'hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 cursor-default group w-48 p-4',
      cfg.border,
      isMatch && 'ring-2 ring-blue-400 dark:ring-blue-500 shadow-lg',
    )}>
      <div className={cn(
        'w-12 h-12 rounded-xl bg-gradient-to-br flex items-center justify-center',
        'text-white font-bold text-base mb-3 shadow-lg',
        'group-hover:scale-110 transition-transform duration-200',
        cfg.gradient,
      )}>
        {node.avatar_initials}
      </div>
      <p className="text-sm font-bold text-gray-900 dark:text-white text-center leading-tight">{node.name}</p>
      <p className="text-[11px] text-gray-400 dark:text-gray-500 text-center mt-0.5 leading-tight line-clamp-2">{node.job_title || '—'}</p>
      {node.email && (
        <p className="text-[10px] text-gray-400 dark:text-gray-600 text-center mt-0.5 truncate w-full">{node.email}</p>
      )}
      {node.department && (
        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 font-semibold mt-1.5">
          {deptName(node.department)}
        </span>
      )}
      <span className={cn('text-[10px] px-2 py-0.5 rounded-full mt-1 font-semibold', cfg.badge)}>
        {cfg.label}
      </span>
    </div>
  );
}

function CollapseBtn({ collapsed, setCollapsed, count }) {
  return (
    <button
      onClick={() => setCollapsed(c => !c)}
      className="mt-1 flex items-center gap-1 text-[10px] text-gray-400 hover:text-blue-500 dark:hover:text-blue-400 transition-colors px-2 py-0.5 rounded-full hover:bg-blue-50 dark:hover:bg-blue-900/20"
    >
      {collapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
      {collapsed ? `${count} reports` : 'collapse'}
    </button>
  );
}

function OrgTreeChild({ node, searchTerm }) {
  const [collapsed, setCollapsed] = useState(false);
  const hasKids = node.children?.length > 0;
  return (
    <li className="org-li">
      <div className="flex flex-col items-center">
        <OrgCard node={node} searchTerm={searchTerm} />
        {hasKids && <CollapseBtn collapsed={collapsed} setCollapsed={setCollapsed} count={node.children.length} />}
      </div>
      {hasKids && !collapsed && (
        <ul className="org-ul">
          {node.children.map(child => <OrgTreeChild key={child.id} node={child} searchTerm={searchTerm} />)}
        </ul>
      )}
    </li>
  );
}

function RootNode({ node, searchTerm }) {
  const [collapsed, setCollapsed] = useState(false);
  const hasKids = node.children?.length > 0;
  return (
    <div className="flex flex-col items-center">
      <OrgCard node={node} searchTerm={searchTerm} />
      {hasKids && <CollapseBtn collapsed={collapsed} setCollapsed={setCollapsed} count={node.children.length} />}
      {hasKids && !collapsed && (
        <ul className="org-ul">
          {node.children.map(child => <OrgTreeChild key={child.id} node={child} searchTerm={searchTerm} />)}
        </ul>
      )}
    </div>
  );
}

export default function OrgChartPage() {
  const [nodes, setNodes] = useState([]);
  const [flat, setFlat] = useState([]);
  const [loading, setLoading] = useState(true);
  const [zoom, setZoom] = useState(100);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    orgChartApi.get()
      .then(data => { setFlat(data); setNodes(buildTree(data)); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const deptCount = new Set(flat.map(n => deptName(n.department)).filter(Boolean)).size;
  const managerCount = flat.filter(n => ['manager', 'hr_admin', 'super_admin'].includes(n.role)).length;

  return (
    <div className="space-y-5">
      <style>{ORG_CSS}</style>

      {/* Hero */}
      <div className="bg-gradient-to-br from-teal-500 to-cyan-600 dark:from-teal-700 dark:to-cyan-800 rounded-2xl relative overflow-hidden shadow-xl px-8 pt-8 pb-6">
        <div className="absolute -right-12 -top-12 w-64 h-64 rounded-full bg-white/10" />
        <div className="absolute -right-4 bottom-0 w-40 h-40 rounded-full bg-white/10" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center gap-6">
          <div className="flex-1">
            <p className="text-white/70 text-xs font-semibold uppercase tracking-widest mb-1">HR Module</p>
            <h1 className="text-2xl font-bold text-white">Organization Chart</h1>
            <p className="text-white/70 text-sm mt-1">{flat.length} employees across {deptCount} departments</p>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Employees',   value: flat.length,     Icon: Users },
              { label: 'Departments', value: deptCount,       Icon: Network },
              { label: 'Managers',    value: managerCount,    Icon: ChevronDown },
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
      <div className="bg-white dark:bg-gray-900 px-8 py-3 shadow-sm flex items-center justify-between flex-wrap gap-3">
        {/* Search input */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Search by name..."
            className="pl-9 pr-8 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-teal-500 w-52"
          />
          {searchTerm && (
            <button onClick={() => setSearchTerm('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        {/* Legend */}
        <div className="flex flex-wrap gap-4 items-center">
          <span className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Legend</span>
          {Object.entries(ROLE_CFG).map(([, cfg]) => (
            <div key={cfg.label} className="flex items-center gap-1.5">
              <div className={cn('w-3.5 h-3.5 rounded-md bg-gradient-to-br shadow-sm', cfg.gradient)} />
              <span className="text-xs text-gray-600 dark:text-gray-400">{cfg.label}</span>
            </div>
          ))}
        </div>
        {/* Zoom controls */}
        <div className="flex items-center gap-2">
          <button onClick={() => setZoom(z => Math.max(50, z - 10))}
            className="p-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
            <ZoomOut className="w-4 h-4 text-gray-500" />
          </button>
          <span className="text-sm text-gray-500 dark:text-gray-400 font-mono w-10 text-center">{zoom}%</span>
          <button onClick={() => setZoom(z => Math.min(150, z + 10))}
            className="p-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
            <ZoomIn className="w-4 h-4 text-gray-500" />
          </button>
          <button
            onClick={() => setZoom(100)}
            className="px-3 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-xs font-medium text-gray-500 dark:text-gray-400 transition-colors"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Chart area */}
      <div className="space-y-5">
        <div style={{ minWidth: 'max-content' }}>
          {loading ? (
            <div className="flex justify-center py-16"><Spinner /></div>
          ) : nodes.length === 0 ? (
            <div className="text-center py-16 min-w-full">
              <Users className="w-16 h-16 mx-auto mb-4 text-gray-200 dark:text-gray-700" />
              <p className="text-sm text-gray-400 dark:text-gray-500">No hierarchy data.</p>
              <p className="text-xs text-gray-300 dark:text-gray-600 mt-1">Assign managers to employees to build the org chart.</p>
            </div>
          ) : (
            <div style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center', transition: 'transform 0.2s ease' }}>
              {nodes.length === 1 ? (
                <RootNode node={nodes[0]} searchTerm={searchTerm} />
              ) : (
                <div className="flex gap-16 justify-center">
                  {nodes.map(root => <RootNode key={root.id} node={root} searchTerm={searchTerm} />)}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
