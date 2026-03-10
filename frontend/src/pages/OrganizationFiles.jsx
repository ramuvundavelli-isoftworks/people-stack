import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../hooks/useAuth.jsx';
import { Modal, useToast, cn } from '../components/UI.jsx';
import {
  Upload, Download, Trash2, Share2, Search, BookOpen,
  CheckCircle2, GraduationCap, Gift, FileSignature,
  FileText, FolderOpen, Plus, X, LayoutList,
} from 'lucide-react';

// ── Folder config ─────────────────────────────────────────────────────────────
const FOLDERS = {
  policies:   {
    label: 'Policies & Guidelines', Icon: BookOpen,       color: 'blue',
    strip: 'bg-blue-500',   iconBg: 'bg-blue-100 dark:bg-blue-900/30',   iconColor: 'text-blue-600 dark:text-blue-400',
    activeBg: 'bg-blue-50 dark:bg-blue-900/20', activeBorder: 'border-blue-500',
  },
  compliance: {
    label: 'Compliance',             Icon: CheckCircle2,  color: 'green',
    strip: 'bg-green-500',  iconBg: 'bg-green-100 dark:bg-green-900/30',  iconColor: 'text-green-600 dark:text-green-400',
    activeBg: 'bg-green-50 dark:bg-green-900/20', activeBorder: 'border-green-500',
  },
  training:   {
    label: 'Training Materials',     Icon: GraduationCap, color: 'purple',
    strip: 'bg-purple-500', iconBg: 'bg-purple-100 dark:bg-purple-900/30', iconColor: 'text-purple-600 dark:text-purple-400',
    activeBg: 'bg-purple-50 dark:bg-purple-900/20', activeBorder: 'border-purple-500',
  },
  benefits:   {
    label: 'Benefits',               Icon: Gift,          color: 'pink',
    strip: 'bg-pink-500',   iconBg: 'bg-pink-100 dark:bg-pink-900/30',   iconColor: 'text-pink-600 dark:text-pink-400',
    activeBg: 'bg-pink-50 dark:bg-pink-900/20', activeBorder: 'border-pink-500',
  },
  contracts:  {
    label: 'Contracts & Templates',  Icon: FileSignature, color: 'amber',
    strip: 'bg-amber-500',  iconBg: 'bg-amber-100 dark:bg-amber-900/30',  iconColor: 'text-amber-600 dark:text-amber-400',
    activeBg: 'bg-amber-50 dark:bg-amber-900/20', activeBorder: 'border-amber-500',
  },
};

const MOCK_ORG_FILES = [
  { id: '1', name: 'Company_Code_of_Conduct.pdf',      folder: 'policies',   size: '2.3 MB', uploaded: '2024-02-01', downloads: 45,  shared: true  },
  { id: '2', name: 'Data_Protection_Policy.pdf',        folder: 'policies',   size: '1.8 MB', uploaded: '2024-01-15', downloads: 32,  shared: true  },
  { id: '3', name: 'GDPR_Compliance.pdf',               folder: 'compliance', size: '3.1 MB', uploaded: '2024-01-10', downloads: 28,  shared: true  },
  { id: '4', name: 'ISO_27001_Certificate.pdf',         folder: 'compliance', size: '890 KB', uploaded: '2023-12-20', downloads: 15,  shared: false },
  { id: '5', name: 'Onboarding_Checklist.docx',         folder: 'training',   size: '450 KB', uploaded: '2024-01-20', downloads: 156, shared: true  },
  { id: '6', name: 'Employee_Handbook.pdf',             folder: 'training',   size: '5.2 MB', uploaded: '2024-01-01', downloads: 234, shared: true  },
  { id: '7', name: 'Health_Insurance_2024.pdf',         folder: 'benefits',   size: '2.1 MB', uploaded: '2024-01-05', downloads: 89,  shared: true  },
  { id: '8', name: 'Employment_Contract_Template.docx', folder: 'contracts',  size: '340 KB', uploaded: '2023-12-10', downloads: 42,  shared: true  },
];

// ── Upload Modal ──────────────────────────────────────────────────────────────
function UploadModal({ open, onClose, onUpload, loading }) {
  const fileInputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [form, setForm] = useState({ folder: 'policies', description: '' });

  function handleFile(file) {
    if (file) setSelectedFile(file);
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files[0]);
  }

  function handleSubmit() {
    onUpload({ ...form, file: selectedFile });
    setSelectedFile(null);
    setForm({ folder: 'policies', description: '' });
  }

  if (!open) return null;

  const fd = FOLDERS[form.folder] || FOLDERS.policies;
  const FdIcon = fd.Icon;

  return (
    <Modal open={open} onClose={onClose} title="Upload Organization File" size="md">
      <div className="space-y-4">
        {/* Folder selector */}
        <div>
          <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2 uppercase tracking-wide">Folder</label>
          <div className="grid grid-cols-1 gap-1.5">
            {Object.entries(FOLDERS).map(([key, cfg]) => {
              const Ic = cfg.Icon;
              return (
                <button
                  key={key}
                  onClick={() => setForm(f => ({ ...f, folder: key }))}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-xl border-2 text-left transition-all duration-150',
                    form.folder === key
                      ? `${cfg.activeBorder} ${cfg.activeBg}`
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  )}
                >
                  <div className={cn('w-7 h-7 rounded-lg flex items-center justify-center', cfg.iconBg)}>
                    <Ic className={cn('w-3.5 h-3.5', cfg.iconColor)} />
                  </div>
                  <span className={cn('text-sm font-medium', form.folder === key ? cfg.iconColor : 'text-gray-700 dark:text-gray-300')}>
                    {cfg.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Drag & Drop Zone */}
        <div
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={cn(
            'rounded-xl p-6 text-center cursor-pointer transition-all duration-200',
            dragOver
              ? 'border-2 border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20'
              : 'border-2 border-dashed border-gray-200 dark:border-gray-700 hover:border-indigo-400 dark:hover:border-indigo-600 hover:bg-gray-50 dark:hover:bg-gray-800/50'
          )}
        >
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={e => handleFile(e.target.files[0])}
          />
          {selectedFile ? (
            <div className="flex flex-col items-center gap-2">
              <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', fd.iconBg)}>
                <FdIcon className={cn('w-5 h-5', fd.iconColor)} />
              </div>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">{selectedFile.name}</p>
              <p className="text-xs text-gray-400">{(selectedFile.size / 1024).toFixed(0)} KB</p>
            </div>
          ) : (
            <>
              <Upload className="w-8 h-8 mx-auto mb-2 text-gray-300 dark:text-gray-600" />
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Click to upload or drag &amp; drop</p>
              <p className="text-xs text-gray-400 mt-1">PNG, PDF, DOC, DOCX up to 50 MB</p>
            </>
          )}
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5 uppercase tracking-wide">Description (optional)</label>
          <textarea
            value={form.description}
            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
            placeholder="Add a note about this file..."
            rows={2}
            className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
          />
        </div>
      </div>

      <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-gray-100 dark:border-gray-800">
        <button
          onClick={onClose}
          className="px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={handleSubmit}
          disabled={loading}
          className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-60 flex items-center gap-2"
        >
          {loading ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Upload className="w-4 h-4" />}
          Upload File
        </button>
      </div>
    </Modal>
  );
}

// ── File Row card ─────────────────────────────────────────────────────────────
function FileRowCard({ file, isAdmin, onDelete }) {
  const fd = FOLDERS[file.folder] || FOLDERS.policies;
  const FdIcon = fd.Icon;
  return (
    <div className="group relative flex items-center gap-0 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden hover:shadow-md transition-all duration-200">
      {/* Left color accent bar */}
      <div className={cn('w-1 self-stretch', fd.strip)} />
      <div className="flex items-center gap-4 flex-1 min-w-0 px-4 py-3">
        {/* Icon */}
        <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', fd.iconBg)}>
          <FdIcon className={cn('w-5 h-5', fd.iconColor)} />
        </div>
        {/* Info */}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{file.name}</p>
          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
            <span className={cn('text-[10px] font-semibold px-1.5 py-0.5 rounded-full', fd.iconBg, fd.iconColor)}>{fd.label}</span>
            <span className="text-xs text-gray-400">{file.size}</span>
            <span className="text-xs text-gray-400">{file.uploaded}</span>
          </div>
        </div>
        {/* Downloads */}
        <div className="hidden sm:flex items-center gap-1.5 text-xs text-gray-400">
          <Download className="w-3.5 h-3.5" />
          <span>{file.downloads}</span>
        </div>
        {/* Shared badge */}
        <span className={cn(
          'flex-shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full',
          file.shared
            ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
            : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400'
        )}>
          {file.shared ? 'Shared' : 'Private'}
        </span>
        {/* Hover actions */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button className="p-1.5 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-colors" title="Share">
            <Share2 className="w-4 h-4" />
          </button>
          <button className="p-1.5 rounded-lg text-gray-400 hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors" title="Download">
            <Download className="w-4 h-4" />
          </button>
          {isAdmin && (
            <button onClick={() => onDelete(file.id)} className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors" title="Delete">
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export function OrganizationFilesPage() {
  const { isAdmin } = useAuth();
  const toast = useToast();

  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedFolder, setSelectedFolder] = useState('all');
  const [search, setSearch] = useState('');

  useEffect(() => { setFiles(MOCK_ORG_FILES); }, []);

  const totalDownloads = files.reduce((sum, f) => sum + f.downloads, 0);
  const sharedCount = files.filter(f => f.shared).length;
  const categoryCount = Object.keys(FOLDERS).length;

  const folderFiles = selectedFolder === 'all' ? files : files.filter(f => f.folder === selectedFolder);
  const displayed = folderFiles.filter(f => !search || f.name.toLowerCase().includes(search.toLowerCase()));

  const currentFolderLabel = selectedFolder === 'all' ? 'All Files' : (FOLDERS[selectedFolder]?.label || selectedFolder);

  async function handleUpload(formData) {
    if (!formData.file) {
      toast.show('Please select a file', 'error');
      return;
    }
    if (!isAdmin) {
      toast.show('Only admins can upload organization files', 'error');
      return;
    }
    try {
      setLoading(true);
      await new Promise(r => setTimeout(r, 900));
      const newFile = {
        id: Date.now().toString(),
        name: formData.file.name,
        folder: formData.folder,
        size: `${(formData.file.size / 1024).toFixed(0)} KB`,
        uploaded: new Date().toISOString().split('T')[0],
        downloads: 0,
        shared: false,
      };
      setFiles(prev => [newFile, ...prev]);
      toast.show('File uploaded successfully', 'success');
      setShowUploadModal(false);
    } catch {
      toast.show('Upload failed', 'error');
    } finally {
      setLoading(false);
    }
  }

  function handleDelete(id) {
    setFiles(prev => prev.filter(f => f.id !== id));
    toast.show('File removed', 'success');
  }

  return (
    <div className="space-y-5">
      {/* ── Hero ── */}
      <div className="bg-gradient-to-br from-indigo-600 to-violet-700 dark:from-indigo-700 dark:to-violet-800 rounded-2xl relative overflow-hidden shadow-xl px-8 pt-8 pb-6">
        <div className="absolute -right-12 -top-12 w-64 h-64 rounded-full bg-white/10" />
        <div className="absolute -right-4 bottom-0 w-40 h-40 rounded-full bg-white/10" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center gap-6">
          <div className="flex-1">
            <p className="text-white/70 text-xs font-semibold uppercase tracking-widest mb-1">Company Resources</p>
            <h1 className="text-2xl font-bold text-white">Organization Files</h1>
            <p className="text-white/70 text-sm mt-1">
              {files.length} files across {categoryCount} folders
            </p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {/* KPI tiles */}
            {[
              { label: 'Total Files',      value: files.length,   Icon: FolderOpen },
              { label: 'Total Downloads',  value: totalDownloads, Icon: Download   },
              { label: 'Shared',           value: sharedCount,    Icon: Share2     },
              { label: 'Categories',       value: categoryCount,  Icon: LayoutList },
            ].map(({ label, value, Icon }) => (
              <div key={label} className="bg-white/10 border border-white/20 backdrop-blur-sm rounded-2xl px-4 py-3 min-w-[90px]">
                <Icon className="w-4 h-4 mb-1.5 text-white/60" />
                <p className="text-xl font-bold text-white leading-none">{value}</p>
                <p className="text-[10px] text-white/70 mt-0.5">{label}</p>
              </div>
            ))}
            {/* Upload button (admin only) */}
            {isAdmin && (
              <button
                onClick={() => setShowUploadModal(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-white text-indigo-700 text-sm font-semibold rounded-xl shadow-sm hover:bg-indigo-50 transition-colors"
              >
                <Plus className="w-4 h-4" /> Upload File
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Body: sidebar + content ── */}
      <div className="flex flex-1 overflow-hidden bg-gray-50 dark:bg-gray-950">

        {/* Left sidebar */}
        <aside className="w-56 border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-y-auto p-3 space-y-1">
          {/* All Files */}
          <button
            onClick={() => setSelectedFolder('all')}
            className={cn(
              'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all duration-150 border-l-4',
              selectedFolder === 'all'
                ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-400'
                : 'border-transparent text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
            )}
          >
            <div className={cn('w-7 h-7 rounded-lg flex items-center justify-center', selectedFolder === 'all' ? 'bg-indigo-100 dark:bg-indigo-900/30' : 'bg-gray-100 dark:bg-gray-800')}>
              <FolderOpen className={cn('w-3.5 h-3.5', selectedFolder === 'all' ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-500')} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">All Files</p>
              <p className="text-[10px] text-gray-400">{files.length} files</p>
            </div>
          </button>

          <div className="border-t border-gray-100 dark:border-gray-800 my-2" />

          {/* Folder items */}
          {Object.entries(FOLDERS).map(([key, cfg]) => {
            const count = files.filter(f => f.folder === key).length;
            const FIcon = cfg.Icon;
            const isActive = selectedFolder === key;
            return (
              <button
                key={key}
                onClick={() => setSelectedFolder(key)}
                className={cn(
                  'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all duration-150 border-l-4',
                  isActive
                    ? `${cfg.activeBorder} ${cfg.activeBg} ${cfg.iconColor}`
                    : 'border-transparent text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                )}
              >
                <div className={cn('w-7 h-7 rounded-lg flex items-center justify-center', isActive ? cfg.iconBg : 'bg-gray-100 dark:bg-gray-800')}>
                  <FIcon className={cn('w-3.5 h-3.5', isActive ? cfg.iconColor : 'text-gray-500')} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{cfg.label}</p>
                  <p className="text-[10px] text-gray-400">{count} files</p>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Right content */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Breadcrumb + sort bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
              <FolderOpen className="w-4 h-4" />
              <span>Organization</span>
              <span className="text-gray-300 dark:text-gray-600">/</span>
              <span className="font-semibold text-gray-900 dark:text-white">{currentFolderLabel}</span>
              <span className="ml-1 text-xs text-gray-400">({displayed.length} files)</span>
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search files..."
                className="pl-9 pr-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 w-48"
              />
              {search && (
                <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* File list */}
          {displayed.length === 0 ? (
            <div className="text-center py-20">
              <FolderOpen className="w-14 h-14 mx-auto mb-4 text-gray-200 dark:text-gray-700" />
              <p className="text-gray-500 dark:text-gray-400 font-medium">No files found</p>
              <p className="text-xs text-gray-400 dark:text-gray-600 mt-1">Try a different folder or search query</p>
            </div>
          ) : (
            <div className="space-y-2">
              {displayed.map(file => (
                <FileRowCard key={file.id} file={file} isAdmin={isAdmin} onDelete={handleDelete} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Upload Modal */}
      {isAdmin && (
        <UploadModal
          open={showUploadModal}
          onClose={() => setShowUploadModal(false)}
          onUpload={handleUpload}
          loading={loading}
        />
      )}
    </div>
  );
}
