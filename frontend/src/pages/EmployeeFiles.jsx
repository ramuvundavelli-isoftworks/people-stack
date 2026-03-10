import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../hooks/useAuth.jsx';
import { Modal, useToast, cn } from '../components/UI.jsx';
import {
  FileText, Upload, Download, Trash2, Award, ClipboardList,
  CreditCard, Heart, File, Search, LayoutGrid, List,
  CheckCircle2, Clock, HardDrive, X, Plus, FolderOpen,
} from 'lucide-react';

// ── File type config ────────────────────────────────────────────────────────
const FILE_TYPES = {
  document:    { label: 'Document',    Icon: FileText,      accent: 'blue',   strip: 'bg-blue-500',   iconBg: 'bg-blue-100 dark:bg-blue-900/30',   iconColor: 'text-blue-600 dark:text-blue-400' },
  certificate: { label: 'Certificate', Icon: Award,         accent: 'green',  strip: 'bg-green-500',  iconBg: 'bg-green-100 dark:bg-green-900/30',  iconColor: 'text-green-600 dark:text-green-400' },
  contract:    { label: 'Contract',    Icon: ClipboardList, accent: 'purple', strip: 'bg-purple-500', iconBg: 'bg-purple-100 dark:bg-purple-900/30', iconColor: 'text-purple-600 dark:text-purple-400' },
  identity:    { label: 'Identity',    Icon: CreditCard,    accent: 'amber',  strip: 'bg-amber-500',  iconBg: 'bg-amber-100 dark:bg-amber-900/30',  iconColor: 'text-amber-600 dark:text-amber-400' },
  medical:     { label: 'Medical',     Icon: Heart,         accent: 'red',    strip: 'bg-red-500',    iconBg: 'bg-red-100 dark:bg-red-900/30',      iconColor: 'text-red-600 dark:text-red-400' },
  other:       { label: 'Other',       Icon: File,          accent: 'gray',   strip: 'bg-gray-400',   iconBg: 'bg-gray-100 dark:bg-gray-800',       iconColor: 'text-gray-500 dark:text-gray-400' },
};

const FILTER_CHIPS = ['All', 'Document', 'Certificate', 'Contract', 'Identity', 'Medical'];

const MOCK_FILES = [
  { id: '1', name: 'Resume_2024.pdf',             type: 'document',    size: '1.2 MB',  uploaded: '2024-01-15', status: 'verified' },
  { id: '2', name: 'AWS_Certification.pdf',        type: 'certificate', size: '890 KB',  uploaded: '2023-11-20', status: 'verified' },
  { id: '3', name: 'Employment_Contract.docx',     type: 'contract',    size: '450 KB',  uploaded: '2024-03-06', status: 'verified' },
  { id: '4', name: 'Driver_License.jpg',           type: 'identity',    size: '2.1 MB',  uploaded: '2024-02-10', status: 'verified' },
  { id: '5', name: 'Health_Insurance_Form.pdf',    type: 'medical',     size: '1.5 MB',  uploaded: '2024-01-20', status: 'pending' },
];

// Calculate total storage from mock sizes
function totalStorage(files) {
  let total = 0;
  files.forEach(f => {
    const [num, unit] = f.size.split(' ');
    if (unit === 'MB') total += parseFloat(num);
    else if (unit === 'KB') total += parseFloat(num) / 1024;
  });
  return total.toFixed(1) + ' MB';
}

// ── Upload Modal ─────────────────────────────────────────────────────────────
function UploadModal({ open, onClose, onUpload, loading }) {
  const fileInputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [form, setForm] = useState({ file_type: 'document', description: '' });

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
    setForm({ file_type: 'document', description: '' });
  }

  if (!open) return null;

  const ft = FILE_TYPES[form.file_type] || FILE_TYPES.other;
  const FtIcon = ft.Icon;

  return (
    <Modal open={open} onClose={onClose} title="Upload File" size="md">
      <div className="space-y-4">
        {/* File type selector */}
        <div>
          <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2 uppercase tracking-wide">File Type</label>
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(FILE_TYPES).map(([key, cfg]) => {
              const Ic = cfg.Icon;
              return (
                <button
                  key={key}
                  onClick={() => setForm(f => ({ ...f, file_type: key }))}
                  className={cn(
                    'flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all duration-150 text-xs font-medium',
                    form.file_type === key
                      ? `border-${cfg.accent}-500 ${cfg.iconBg} ${cfg.iconColor}`
                      : 'border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600'
                  )}
                >
                  <Ic className="w-4 h-4" />
                  {cfg.label}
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
              ? 'border-2 border-blue-500 bg-blue-50 dark:bg-blue-900/20'
              : 'border-2 border-dashed border-gray-200 dark:border-gray-700 hover:border-blue-400 dark:hover:border-blue-600 hover:bg-gray-50 dark:hover:bg-gray-800/50'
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
              <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', ft.iconBg)}>
                <FtIcon className={cn('w-5 h-5', ft.iconColor)} />
              </div>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">{selectedFile.name}</p>
              <p className="text-xs text-gray-400">{(selectedFile.size / 1024).toFixed(0)} KB</p>
            </div>
          ) : (
            <>
              <Upload className="w-8 h-8 mx-auto mb-2 text-gray-300 dark:text-gray-600" />
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Click to upload or drag &amp; drop</p>
              <p className="text-xs text-gray-400 mt-1">PNG, PDF, DOC up to 10 MB</p>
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
            rows={3}
            className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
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
          className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors disabled:opacity-60 flex items-center gap-2"
        >
          {loading ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Upload className="w-4 h-4" />}
          Upload File
        </button>
      </div>
    </Modal>
  );
}

// ── File Card (grid mode) ────────────────────────────────────────────────────
function FileCard({ file, onDelete }) {
  const ft = FILE_TYPES[file.type] || FILE_TYPES.other;
  const Icon = ft.Icon;
  return (
    <div className="group relative bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-sm overflow-hidden hover:shadow-md transition-all duration-200">
      {/* Top accent strip */}
      <div className={cn('h-1.5 w-full', ft.strip)} />
      <div className="p-4">
        {/* Icon + status */}
        <div className="flex items-start justify-between mb-3">
          <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', ft.iconBg)}>
            <Icon className={cn('w-5 h-5', ft.iconColor)} />
          </div>
          {file.status === 'verified' ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400">
              <CheckCircle2 className="w-3 h-3" /> Verified
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400">
              <Clock className="w-3 h-3" /> Pending
            </span>
          )}
        </div>
        {/* Name */}
        <p className="text-sm font-bold text-gray-900 dark:text-white leading-tight line-clamp-2 mb-1">{file.name}</p>
        {/* Meta */}
        <div className="flex items-center gap-2 flex-wrap mt-2">
          <span className={cn('text-[10px] font-semibold px-2 py-0.5 rounded-full', ft.iconBg, ft.iconColor)}>{ft.label}</span>
          <span className="text-[10px] text-gray-400">{file.size}</span>
          <span className="text-[10px] text-gray-400">{file.uploaded}</span>
        </div>
      </div>
      {/* Hover actions */}
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-end gap-1 p-2 bg-white/95 dark:bg-gray-800/95 border-t border-gray-100 dark:border-gray-700 translate-y-full group-hover:translate-y-0 transition-transform duration-200">
        <button className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors" title="Download">
          <Download className="w-4 h-4" />
        </button>
        <button onClick={() => onDelete(file.id)} className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors" title="Delete">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// ── File Row (list mode) ─────────────────────────────────────────────────────
function FileRow({ file, onDelete }) {
  const ft = FILE_TYPES[file.type] || FILE_TYPES.other;
  const Icon = ft.Icon;
  return (
    <div className="group flex items-center gap-4 px-4 py-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl hover:shadow-sm transition-all duration-150">
      {/* Left accent */}
      <div className={cn('w-1 h-10 rounded-full', ft.strip)} />
      {/* Icon */}
      <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center', ft.iconBg)}>
        <Icon className={cn('w-4 h-4', ft.iconColor)} />
      </div>
      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{file.name}</p>
        <div className="flex items-center gap-2 mt-0.5">
          <span className={cn('text-[10px] font-semibold px-1.5 py-0.5 rounded-full', ft.iconBg, ft.iconColor)}>{ft.label}</span>
          <span className="text-xs text-gray-400">{file.size}</span>
          <span className="text-xs text-gray-400">{file.uploaded}</span>
        </div>
      </div>
      {/* Status */}
      {file.status === 'verified' ? (
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400">
          <CheckCircle2 className="w-3 h-3" /> Verified
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400">
          <Clock className="w-3 h-3" /> Pending
        </span>
      )}
      {/* Actions */}
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors" title="Download">
          <Download className="w-4 h-4" />
        </button>
        <button onClick={() => onDelete(file.id)} className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors" title="Delete">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// ── Main Page ────────────────────────────────────────────────────────────────
export function EmployeeFilesPage() {
  const { user, isAdmin } = useAuth();
  const toast = useToast();

  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'
  const [filterChip, setFilterChip] = useState('All');
  const [search, setSearch] = useState('');

  useEffect(() => { setFiles(MOCK_FILES); }, []);

  const verified = files.filter(f => f.status === 'verified');
  const pending = files.filter(f => f.status === 'pending');
  const storage = totalStorage(files);

  // Filter logic
  const displayed = files.filter(f => {
    const matchChip = filterChip === 'All' || f.type === filterChip.toLowerCase();
    const matchSearch = !search || f.name.toLowerCase().includes(search.toLowerCase());
    return matchChip && matchSearch;
  });

  async function handleUpload(formData) {
    if (!formData.file && !formData.description) {
      toast.show('Please select a file', 'error');
      return;
    }
    try {
      setLoading(true);
      await new Promise(r => setTimeout(r, 900));
      const newFile = {
        id: Date.now().toString(),
        name: formData.file?.name || 'Untitled.pdf',
        type: formData.file_type,
        size: formData.file ? `${(formData.file.size / 1024).toFixed(0)} KB` : '0 KB',
        uploaded: new Date().toISOString().split('T')[0],
        status: 'pending',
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
      <div className="bg-gradient-to-br from-blue-600 to-indigo-700 dark:from-blue-700 dark:to-indigo-800 rounded-2xl relative overflow-hidden shadow-xl px-8 pt-8 pb-6">
        <div className="absolute -right-12 -top-12 w-64 h-64 rounded-full bg-white/10" />
        <div className="absolute -right-4 bottom-0 w-40 h-40 rounded-full bg-white/10" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center gap-6">
          <div className="flex-1">
            <p className="text-white/70 text-xs font-semibold uppercase tracking-widest mb-1">HR Module</p>
            <h1 className="text-2xl font-bold text-white">My Files</h1>
            <p className="text-white/70 text-sm mt-1">
              {files.length} files &mdash; {verified.length} verified, {pending.length} pending review
            </p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {/* KPI tiles */}
            {[
              { label: 'Total Files',   value: files.length,    Icon: FolderOpen   },
              { label: 'Verified',      value: verified.length, Icon: CheckCircle2 },
              { label: 'Pending',       value: pending.length,  Icon: Clock        },
              { label: 'Storage Used',  value: storage,         Icon: HardDrive    },
            ].map(({ label, value, Icon }) => (
              <div key={label} className="bg-white/10 border border-white/20 backdrop-blur-sm rounded-2xl px-4 py-3 min-w-[90px]">
                <Icon className="w-4 h-4 mb-1.5 text-white/60" />
                <p className="text-xl font-bold text-white leading-none">{value}</p>
                <p className="text-[10px] text-white/70 mt-0.5">{label}</p>
              </div>
            ))}
            {/* Upload button */}
            <button
              onClick={() => setShowUploadModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-white text-blue-700 text-sm font-semibold rounded-xl shadow-sm hover:bg-blue-50 transition-colors"
            >
              <Plus className="w-4 h-4" /> Upload File
            </button>
          </div>
        </div>
      </div>

      {/* ── Content ── */}
      <div className="space-y-5">

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          {/* Filter chips */}
          <div className="flex flex-wrap gap-2">
            {FILTER_CHIPS.map(chip => (
              <button
                key={chip}
                onClick={() => setFilterChip(chip)}
                className={cn(
                  'px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all duration-150',
                  filterChip === chip
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:border-blue-300 dark:hover:border-blue-600'
                )}
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Spacer */}
          <div className="flex-1" />

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search files..."
              className="pl-9 pr-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 w-52"
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* View toggle */}
          <div className="flex items-center gap-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={cn('p-1.5 rounded-lg transition-colors', viewMode === 'grid' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300')}
              title="Grid view"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={cn('p-1.5 rounded-lg transition-colors', viewMode === 'list' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300')}
              title="List view"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Empty state */}
        {displayed.length === 0 && (
          <div className="text-center py-20">
            <FolderOpen className="w-14 h-14 mx-auto mb-4 text-gray-200 dark:text-gray-700" />
            <p className="text-gray-500 dark:text-gray-400 font-medium">No files found</p>
            <p className="text-xs text-gray-400 dark:text-gray-600 mt-1">Try adjusting your filter or search query</p>
          </div>
        )}

        {/* Grid mode */}
        {viewMode === 'grid' && displayed.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {displayed.map(file => (
              <FileCard key={file.id} file={file} onDelete={handleDelete} />
            ))}
          </div>
        )}

        {/* List mode */}
        {viewMode === 'list' && displayed.length > 0 && (
          <div className="space-y-2">
            {displayed.map(file => (
              <FileRow key={file.id} file={file} onDelete={handleDelete} />
            ))}
          </div>
        )}
      </div>

      {/* Upload Modal */}
      <UploadModal
        open={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        onUpload={handleUpload}
        loading={loading}
      />
    </div>
  );
}
