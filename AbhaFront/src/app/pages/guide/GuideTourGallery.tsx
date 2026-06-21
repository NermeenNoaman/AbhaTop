import { useState, useEffect, useRef } from 'react';
import {
  Images, Plus, Trash2, Upload, Loader2, X,
  AlertCircle, CheckCircle2, Play, RefreshCw, Video,
  Pencil, Save
} from 'lucide-react';
import {
  getMyGallery, uploadTourMedia, deleteTourMedia,
  updateTourMedia, TourMediaItem
} from '../../services/tourMediaService';
import { getFullImageUrl } from '../../services/api';

// ─── Edit Modal ───────────────────────────────────────────────────────────────
interface EditModalProps {
  item: TourMediaItem;
  onClose: () => void;
  onSuccess: (updated: TourMediaItem) => void;
}

function EditModal({ item, onClose, onSuccess }: EditModalProps) {
  const [title, setTitle] = useState(item.title || '');
  const [description, setDescription] = useState(item.description || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSave = async () => {
    if (!title.trim()) { setError('يرجى إدخال عنوان'); return; }
    setError(null);
    setLoading(true);
    try {
      await updateTourMedia(item.id, { title, description });
      setDone(true);
      setTimeout(() => {
        onSuccess({ ...item, title, description });
        onClose();
      }, 1200);
    } catch (e: any) {
      const msg = e?.response?.data?.message || e?.response?.data || e?.message || 'حدث خطأ';
      setError(typeof msg === 'string' ? msg : 'حدث خطأ أثناء التعديل');
    } finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" dir="rtl">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden"
        style={{ animation: 'pop-in 0.3s cubic-bezier(0.175,0.885,0.32,1.275) both' }}>

        {/* Header */}
        <div className="px-7 pt-7 pb-5 border-b border-gray-100"
          style={{ background: 'linear-gradient(135deg,#f0fdf4,#fafff7)' }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#1e293b] flex items-center justify-center shadow">
                <Pencil className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-black text-[#1e293b]">تعديل الميديا</h2>
                <p className="text-xs text-gray-500">عدّل العنوان أو الوصف</p>
              </div>
            </div>
            <button onClick={onClose} className="w-9 h-9 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="px-7 py-6 space-y-4">
          {done ? (
            <div className="flex flex-col items-center gap-4 py-8">
              <div className="w-16 h-16 rounded-full bg-[#fef9eb] flex items-center justify-center">
                <CheckCircle2 className="w-9 h-9 text-[#d4af37]" />
              </div>
              <p className="text-base font-black text-slate-800">تم حفظ التعديل بنجاح!</p>
            </div>
          ) : (
            <>
              {/* Preview thumbnail */}
              <div className="rounded-xl overflow-hidden border border-gray-100 bg-gray-50" style={{ maxHeight: 120 }}>
                {item.mediaType === 'Video' ? (
                  <video src={getFullImageUrl(item.photo)} className="w-full h-28 object-cover" />
                ) : (
                  <img src={getFullImageUrl(item.photo)} className="w-full h-28 object-cover" alt="" />
                )}
              </div>

              {/* Title */}
              <div>
                <label className="text-xs font-black text-[#1e293b] uppercase tracking-wider mb-1.5 block">العنوان *</label>
                <input type="text" value={title} onChange={e => setTitle(e.target.value)}
                  maxLength={50}
                  className={`w-full px-4 py-3 rounded-xl border-2 outline-none focus:border-[#1e293b] transition-all font-bold bg-gray-50 text-gray-800 ${title.length >= 50 ? 'border-red-400' : 'border-gray-100'}`}
                  placeholder="عنوان الجولة..." />
                {title.length >= 50 && <span className="text-red-500 text-xs mt-1 block">الحد الأقصى 50 حرف</span>}
              </div>

              {/* Description */}
              <div>
                <label className="text-xs font-black text-[#1e293b] uppercase tracking-wider mb-1.5 block">الوصف (اختياري)</label>
                <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3}
                  className="w-full px-4 py-3 rounded-xl border-2 border-gray-100 outline-none focus:border-[#1e293b] transition-all font-bold bg-gray-50 text-gray-800 resize-none"
                  placeholder="وصف قصير..." />
              </div>

              {error && (
                <div className="flex items-start gap-2 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /><p className="font-bold">{error}</p>
                </div>
              )}

              <div className="flex gap-3 pt-1">
                <button onClick={handleSave} disabled={loading}
                  className="flex-1 py-3.5 rounded-2xl text-white font-black flex items-center justify-center gap-2 shadow-lg hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-60"
                  style={{ background: 'linear-gradient(135deg,#1e293b,#0f172a)' }}>
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                  {loading ? 'جاري الحفظ...' : 'حفظ التعديل'}
                </button>
                <button onClick={onClose}
                  className="px-5 py-3.5 rounded-2xl border-2 border-gray-200 font-bold text-gray-600 hover:bg-gray-50 transition-colors">
                  إلغاء
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Upload Modal ─────────────────────────────────────────────────────────────
interface UploadModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

function UploadModal({ onClose, onSuccess }: UploadModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (f: File) => { setFile(f); setPreview(URL.createObjectURL(f)); };

  const handleSubmit = async () => {
    if (!file) { setError('يرجى اختيار ملف (صورة أو فيديو)'); return; }
    if (!title.trim()) { setError('يرجى إدخال عنوان'); return; }
    setError(null);
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('title', title);
      fd.append('description', description);
      await uploadTourMedia(fd);
      setDone(true);
      setTimeout(() => { onSuccess(); onClose(); }, 1500);
    } catch (e: any) {
      const msg = e?.response?.data?.message || e?.response?.data || e?.message || 'حدث خطأ أثناء الرفع';
      setError(typeof msg === 'string' ? msg : 'حدث خطأ');
    } finally { setLoading(false); }
  };

  const isVideo = file?.type.startsWith('video/');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" dir="rtl">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden"
        style={{ animation: 'pop-in 0.3s cubic-bezier(0.175,0.885,0.32,1.275) both' }}>

        <div className="px-7 pt-7 pb-5 border-b border-gray-100"
          style={{ background: 'linear-gradient(135deg,#f0fdf4,#fafff7)' }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#1e293b] flex items-center justify-center shadow">
                <Upload className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-black text-[#1e293b]">إضافة ميديا جديدة</h2>
                <p className="text-xs text-gray-500">صور وفيديوهات من جولاتك السابقة</p>
              </div>
            </div>
            <button onClick={onClose} className="w-9 h-9 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400 transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="px-7 py-6 space-y-4">
          {done ? (
            <div className="flex flex-col items-center gap-4 py-8">
              <div className="w-16 h-16 rounded-full bg-[#fef9eb] flex items-center justify-center">
                <CheckCircle2 className="w-9 h-9 text-[#d4af37]" />
              </div>
              <p className="text-base font-black text-slate-800">تم رفع الميديا بنجاح!</p>
            </div>
          ) : (
            <>
              <div className="border-2 border-dashed border-gray-200 rounded-2xl p-4 cursor-pointer hover:border-[#1e293b] transition-colors text-center"
                onClick={() => fileRef.current?.click()}>
                {preview ? (
                  isVideo ? (
                    <video src={preview} className="max-h-40 mx-auto rounded-xl object-contain" controls />
                  ) : (
                    <img src={preview} className="max-h-40 mx-auto rounded-xl object-contain" alt="" />
                  )
                ) : (
                  <div className="flex flex-col items-center gap-2 py-4">
                    <div className="w-12 h-12 rounded-2xl bg-gray-50 flex items-center justify-center">
                      <Plus className="w-6 h-6 text-gray-400" />
                    </div>
                    <p className="text-sm font-bold text-gray-500">اضغط لاختيار صورة أو فيديو</p>
                    <p className="text-xs text-gray-400">JPG, PNG, MP4, MOV</p>
                  </div>
                )}
                <input ref={fileRef} type="file" accept="image/*,video/*" className="hidden"
                  onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])} />
              </div>

              <div>
                <label className="text-xs font-black text-[#1e293b] uppercase tracking-wider mb-1.5 block">العنوان *</label>
                <input type="text" value={title} onChange={e => setTitle(e.target.value)}
                  maxLength={50}
                  className={`w-full px-4 py-3 rounded-xl border-2 outline-none focus:border-[#1e293b] transition-all font-bold bg-gray-50 text-gray-800 ${title.length >= 50 ? 'border-red-400' : 'border-gray-100'}`}
                  placeholder="مثال: رحلة جبال السودة" />
                {title.length >= 50 && <span className="text-red-500 text-xs mt-1 block">الحد الأقصى 50 حرف</span>}
              </div>

              <div>
                <label className="text-xs font-black text-[#1e293b] uppercase tracking-wider mb-1.5 block">الوصف (اختياري)</label>
                <textarea value={description} onChange={e => setDescription(e.target.value)} rows={2}
                  className="w-full px-4 py-3 rounded-xl border-2 border-gray-100 outline-none focus:border-[#1e293b] transition-all font-bold bg-gray-50 text-gray-800 resize-none"
                  placeholder="وصف قصير للجولة..." />
              </div>

              {error && (
                <div className="flex items-start gap-2 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /><p className="font-bold">{error}</p>
                </div>
              )}

              <div className="flex gap-3 pt-1">
                <button onClick={handleSubmit} disabled={loading}
                  className="flex-1 py-3.5 rounded-2xl text-white font-black flex items-center justify-center gap-2 shadow-lg hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-60"
                  style={{ background: 'linear-gradient(135deg,#1e293b,#0f172a)' }}>
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
                  {loading ? 'جاري الرفع...' : 'رفع الميديا'}
                </button>
                <button onClick={onClose}
                  className="px-5 py-3.5 rounded-2xl border-2 border-gray-200 font-bold text-gray-600 hover:bg-gray-50 transition-colors">
                  إلغاء
                </button>
              </div>
            </>
          )}
        </div>
      </div>
      <style>{`@keyframes pop-in { 0%{transform:scale(0.85);opacity:0} 100%{transform:scale(1);opacity:1} }`}</style>
    </div>
  );
}

// ─── Media Card ───────────────────────────────────────────────────────────────
interface MediaCardProps {
  item: TourMediaItem;
  onDelete: () => void;
  onEdit: () => void;
}

function MediaCard({ item, onDelete, onEdit }: MediaCardProps) {
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      setTimeout(() => setConfirmDelete(false), 3000);
      return;
    }
    setDeleting(true);
    try {
      await deleteTourMedia(item.id);
      onDelete();
    } catch (e: any) {
      alert(e?.response?.data?.message || 'حدث خطأ أثناء الحذف');
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const src = getFullImageUrl(item.photo);

  return (
    <div className="group relative bg-white rounded-2xl overflow-hidden shadow-md border border-gray-100 hover:shadow-xl transition-all duration-300">

      {/* Media Preview */}
      <div className="aspect-[4/3] bg-gray-100 overflow-hidden">
        {item.mediaType === 'Video' ? (
          <video src={src} controls className="w-full h-full object-cover" />
        ) : (
          <img src={src} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        )}
      </div>

      {/* Type badge */}
      <div className="absolute top-3 right-3">
        <span className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black text-white shadow
          ${item.mediaType === 'Video' ? 'bg-purple-600' : 'bg-[#1e293b]'}`}>
          {item.mediaType === 'Video' ? <Play className="w-3 h-3" /> : <Images className="w-3 h-3" />}
          {item.mediaType === 'Video' ? 'فيديو' : 'صورة'}
        </span>
      </div>

      {/* Info */}
      <div className="p-4 text-right pr-4 pl-4">
        {item.title && <p className="font-black text-gray-800 text-sm mb-0.5 truncate">{item.title}</p>}
        {item.description && <p className="text-xs text-gray-400 line-clamp-1">{item.description}</p>}
        {!item.title && !item.description && <p className="text-xs text-gray-300 italic">بدون عنوان</p>}
      </div>

      {/* Action buttons */}
      <div className="absolute top-3 left-3 flex flex-col gap-1.5">
        {/* Edit button */}
        <button onClick={onEdit}
          className="w-9 h-9 rounded-full bg-white/90 text-[#1e293b] hover:bg-[#1e293b] hover:text-white flex items-center justify-center shadow transition-all">
          <Pencil className="w-4 h-4" />
        </button>

        {/* Delete button */}
        <button onClick={handleDelete} disabled={deleting}
          className={`w-9 h-9 rounded-full flex items-center justify-center shadow transition-all
            ${confirmDelete ? 'bg-red-600 text-white scale-110 ring-2 ring-red-300' : 'bg-white/90 text-red-500 hover:bg-red-600 hover:text-white'}
            disabled:opacity-50`}>
          {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Confirm delete hint */}
      {confirmDelete && (
        <div className="absolute bottom-0 left-0 right-0 bg-red-600 text-white text-center text-xs font-black py-1.5">
          اضغط مرة أخرى للحذف النهائي
        </div>
      )}
    </div>
  );
}

// ─── Main: Guide Tour Gallery Management ─────────────────────────────────────
export default function GuideTourGallery() {
  const [media, setMedia] = useState<TourMediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [editItem, setEditItem] = useState<TourMediaItem | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getMyGallery(); // uses Bearer Token — no guideId needed
      setMedia(data);
    } catch (e: any) {
      setError('تعذّر تحميل معرض الجولات. يرجى المحاولة مرة أخرى.');
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleUpdated = (updated: TourMediaItem) => {
    setMedia(prev => prev.map(m => m.id === updated.id ? updated : m));
  };

  const videoCount = media.filter(m => m.mediaType === 'Video').length;
  const imageCount = media.filter(m => m.mediaType === 'Image').length;

  return (
    <div className="space-y-6" dir="rtl">

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#1e293b] flex items-center justify-center shadow">
              <Images className="w-5 h-5 text-white" />
            </div>
            معرض جولاتي
          </h1>
          <p className="text-sm text-gray-500 mt-1">أضف صور وفيديوهات من جولاتك السابقة لتعزيز مصداقيتك</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={load}
            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 text-sm font-bold transition-colors">
            <RefreshCw className="w-4 h-4" />تحديث
          </button>
          <button onClick={() => setShowUpload(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-black shadow-lg hover:brightness-110 active:scale-[0.98] transition-all"
            style={{ background: 'linear-gradient(135deg,#1e293b,#0f172a)' }}>
            <Plus className="w-4 h-4" />إضافة ميديا
          </button>
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-10 h-10 animate-spin text-[#1e293b]" />
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="flex items-center gap-3 px-6 py-5 rounded-2xl bg-red-50 border border-red-200 text-red-700">
          <AlertCircle className="w-6 h-6 shrink-0" />
          <p className="font-bold">{error}</p>
          <button onClick={load} className="mr-auto text-sm underline">إعادة المحاولة</button>
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && media.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 gap-4 text-center bg-white rounded-3xl border-2 border-dashed border-gray-200">
          <div className="w-20 h-20 rounded-full bg-[#1e293b]/5 flex items-center justify-center">
            <Video className="w-10 h-10 text-[#1e293b]/30" />
          </div>
          <h3 className="text-xl font-black text-gray-600">لا يوجد ميديا بعد</h3>
          <p className="text-gray-400 text-sm">ابدأ بإضافة صور وفيديوهات من جولاتك!</p>
          <button onClick={() => setShowUpload(true)}
            className="mt-2 flex items-center gap-2 px-6 py-3 rounded-2xl text-white font-black shadow"
            style={{ background: 'linear-gradient(135deg,#1e293b,#0f172a)' }}>
            <Plus className="w-4 h-4" />إضافة أول ميديا
          </button>
        </div>
      )}

      {/* Stats + Grid */}
      {!loading && !error && media.length > 0 && (
        <>
          {/* Stats row */}
          <div className="flex items-center gap-4 flex-wrap text-sm">
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gray-100 font-bold text-gray-600">
              <Images className="w-3.5 h-3.5" />
              <span className="font-black text-[#1e293b]">{media.length}</span> عنصر
            </span>
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1e293b]/10 font-bold text-[#1e293b]">
              <Images className="w-3.5 h-3.5" />
              {imageCount} صورة
            </span>
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-purple-100 font-bold text-purple-700">
              <Play className="w-3.5 h-3.5" />
              {videoCount} فيديو
            </span>
          </div>

          {/* Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {media.map(item => (
              <MediaCard
                key={item.id}
                item={item}
                onDelete={() => setMedia(prev => prev.filter(m => m.id !== item.id))}
                onEdit={() => setEditItem(item)}
              />
            ))}
          </div>
        </>
      )}

      {/* Upload Modal */}
      {showUpload && (
        <UploadModal onClose={() => setShowUpload(false)} onSuccess={load} />
      )}

      {/* Edit Modal */}
      {editItem && (
        <EditModal
          item={editItem}
          onClose={() => setEditItem(null)}
          onSuccess={updated => { handleUpdated(updated); setEditItem(null); }}
        />
      )}
    </div>
  );
}
