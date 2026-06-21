import { useState, useEffect, useCallback } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import {
  getAllHeritageStays,
  getDeletedHeritageStays,
  createHeritageStay,
  updateHeritageStay,
  deleteHeritageStay,
  restoreHeritageStay,
  getStayPhotos,
  uploadStayMedia,
  triggerViewsJob,
  HeritageStayResponseDto,
  CreateHeritageStayDto,
  StayPhotoItem,
  HeritageStayQueryParameters,
} from '../../services/heritageStayService';
import {
  Plus, MoreVertical, Edit2, Trash2, X, Image as ImageIcon,
  Loader2, Search, Filter, ArchiveRestore, Undo2,
  Images, UploadCloud, RefreshCw, Play,
} from 'lucide-react';
import { getFullImageUrl } from '../../services/api';

// ─── Helpers ──────────────────────────────────────────────────────────────────
const safeStr  = (v: unknown) => (v !== undefined && v !== null ? String(v) : undefined);
const roleKey  = () =>
  (localStorage.getItem('userRole') || localStorage.getItem('userRoleRaw') || '')
    .toLowerCase()
    .trim();

// ─── Component ────────────────────────────────────────────────────────────────
export default function AdminHeritageStays() {
  const { isRTL } = useLanguage();

  // ── Data & Loading ──
  const [stays, setStays]           = useState<HeritageStayResponseDto[]>([]);
  const [loading, setLoading]       = useState(true);
  const [showDeleted, setShowDeleted] = useState(false);

  // ── Filters ──
  const [searchTerm, setSearchTerm]         = useState('');
  const [selectedLocation, setSelectedLocation] = useState('all');
  const [minPrice, setMinPrice]             = useState('');
  const [maxPrice, setMaxPrice]             = useState('');

  // ── CRUD Modal ──
  const [isModalOpen, setIsModalOpen]   = useState(false);
  const [editingId, setEditingId]       = useState<number | null>(null);
  const [activeDropdown, setActiveDropdown] = useState<number | null>(null);
  const [submitting, setSubmitting]     = useState(false);

  // ── Delete Confirm ──
  const [deletingId, setDeletingId]     = useState<number | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleting, setDeleting]         = useState(false);

  // ── Gallery Manager ──
  const [galleryStay, setGalleryStay]   = useState<HeritageStayResponseDto | null>(null);
  const [galleryOpen, setGalleryOpen]   = useState(false);
  const [galleryItems, setGalleryItems] = useState<StayPhotoItem[]>([]);
  const [galleryLoading, setGalleryLoading] = useState(false);
  const [galleryFile, setGalleryFile]   = useState<File | null>(null);
  const [galleryTitle, setGalleryTitle] = useState('');
  const [galleryDesc, setGalleryDesc]   = useState('');
  const [galleryUploading, setGalleryUploading] = useState(false);

  // ── Views Job ──
  const [viewsJobRunning, setViewsJobRunning] = useState(false);

  // ── Alert inline (native — no Radix SlotClone) ──
  const [alertMsg, setAlertMsg]   = useState<string | null>(null);
  const [alertType, setAlertType] = useState<'success' | 'error'>('success');
  const flash = (msg: string, type: 'success' | 'error' = 'success') => {
    setAlertMsg(msg); setAlertType(type);
    setTimeout(() => setAlertMsg(null), 4000);
  };

  // ─── Initial Form ─────────────────────────────────────────────────────────
  const emptyForm = (): CreateHeritageStayDto => ({
    titleAr: '', titleEn: '',
    descriptionAr: '', descriptionEn: '',
    locationAr: '', locationEn: '',
    pricePerNight: 0,
    isAvailable: true,
    maxGuests: 1,
  });

  const [formData, setFormData] = useState<CreateHeritageStayDto>(emptyForm());
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview]   = useState('');

  // ─── Fetch Stays ──────────────────────────────────────────────────────────
  const fetchStays = useCallback(async () => {
    try {
      setLoading(true);
      if (showDeleted) {
        setStays(await getDeletedHeritageStays());
      } else {
        const params: HeritageStayQueryParameters = { pageSize: 100 };
        if (searchTerm) params.searchTerm = searchTerm;
        if (selectedLocation !== 'all') params.location = selectedLocation;
        if (minPrice) params.minPrice = Number(minPrice);
        if (maxPrice) params.maxPrice = Number(maxPrice);
        const res = await getAllHeritageStays(params);
        setStays(res.data);
      }
    } catch {
      flash('فشل تحميل النزل الريفية', 'error');
    } finally {
      setLoading(false);
    }
  }, [showDeleted, searchTerm, selectedLocation, minPrice, maxPrice]);

  useEffect(() => { fetchStays(); }, [showDeleted]);

  // ─── CRUD Handlers ────────────────────────────────────────────────────────
  const handleOpenModal = (stay?: HeritageStayResponseDto) => {
    if (stay) {
      setEditingId(stay.id);
      setFormData({
        titleAr:       stay.titleAr       ?? '',
        titleEn:       stay.titleEn       ?? '',
        descriptionAr: stay.descriptionAr ?? '',
        descriptionEn: stay.descriptionEn ?? '',
        locationAr:    stay.locationAr    ?? '',
        locationEn:    stay.locationEn    ?? '',
        pricePerNight: stay.pricePerNight ?? 0,
        isAvailable:   stay.isAvailable   ?? true,
        maxGuests:     stay.maxGuests     ?? 1,
      });
      setFilePreview(stay.mainImage || '');
    } else {
      setEditingId(null);
      setFormData(emptyForm());
      setFilePreview('');
    }
    setSelectedFile(null);
    setIsModalOpen(true);
    setActiveDropdown(null);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setFormData(emptyForm());
    setSelectedFile(null);
    setFilePreview('');
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number'
        // ✅ Always store a number — never '' — to prevent the
        //   'uncontrolled to controlled input' React warning.
        ? (value === '' ? 0 : Number(value))
        : type === 'checkbox'
          ? (e.target as HTMLInputElement).checked
          : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      if (editingId) {
        // ── PUT /api/HeritageStays/{id} ──
        // buildHeritageStayFormData handles all safe String() guards
        await updateHeritageStay(editingId, formData, selectedFile);
        flash('تم تعديل النزل بنجاح ✓');
      } else {
        if (!selectedFile) { flash('يجب اختيار صورة للنزل', 'error'); return; }
        await createHeritageStay(formData, selectedFile);
        flash('تمت إضافة النزل بنجاح ✓');
      }
      await fetchStays();
      handleCloseModal();
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'حدث خطأ غير معروف';
      flash(`فشل الحفظ: ${msg}`, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Delete (native confirm — no Radix SlotClone) ──
  const promptDelete = (id: number) => {
    setDeletingId(id);
    setDeleteConfirmOpen(true);
    setActiveDropdown(null);
  };

  const confirmDelete = async () => {
    if (!deletingId) return;
    try {
      setDeleting(true);
      await deleteHeritageStay(deletingId);
      setStays(prev => prev.filter(s => s.id !== deletingId));
      flash('تم حذف النزل بنجاح ✓');
    } catch {
      flash('فشل الحذف. تحقق من صلاحياتك.', 'error');
    } finally {
      setDeleting(false);
      setDeleteConfirmOpen(false);
      setDeletingId(null);
    }
  };

  // ── Restore ──
  const handleRestore = async (id: number) => {
    if (!window.confirm('هل أنت متأكد من استرجاع هذا النزل؟')) return;
    try {
      setLoading(true);
      await restoreHeritageStay(id);
      await fetchStays();
      flash('تم استرجاع النزل بنجاح ✓');
    } catch {
      flash('فشل الاسترجاع', 'error');
      setLoading(false);
    }
    setActiveDropdown(null);
  };

  // ─── Gallery Manager ──────────────────────────────────────────────────────
  const openGallery = async (stay: HeritageStayResponseDto) => {
    setGalleryStay(stay);
    setGalleryOpen(true);
    setActiveDropdown(null);
    try {
      setGalleryLoading(true);
      const photos = await getStayPhotos(stay.id);
      setGalleryItems(Array.isArray(photos) ? photos : []);
    } catch { setGalleryItems([]); }
    finally { setGalleryLoading(false); }
  };

  const handleUploadGallery = async () => {
    if (!galleryStay || !galleryFile) return;
    try {
      setGalleryUploading(true);
      // POST /api/HeritageStays/{id}/media — keys: File, Title, Description
      await uploadStayMedia(galleryStay.id, galleryFile, galleryTitle, galleryDesc);
      setGalleryFile(null); setGalleryTitle(''); setGalleryDesc('');
      const photos = await getStayPhotos(galleryStay.id);
      setGalleryItems(Array.isArray(photos) ? photos : []);
      flash('تم رفع الملف بنجاح ✓');
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'فشل الرفع';
      flash(`خطأ: ${msg}`, 'error');
    } finally { setGalleryUploading(false); }
  };

  // ─── Views Job ────────────────────────────────────────────────────────────
  const handleViewsJob = async () => {
    try {
      setViewsJobRunning(true);
      await triggerViewsJob();
      flash('تم تحديث بيانات المشاهدات بنجاح ✓');
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'فشل تحديث البيانات';
      flash(`خطأ: ${msg}`, 'error');
    } finally { setViewsJobRunning(false); }
  };

  // ─── JSX ──────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6" dir={isRTL ? 'rtl' : 'ltr'}>

      {/* ── Inline Alert Banner ── */}
      {alertMsg && (
        <div className={`fixed top-6 left-1/2 -translate-x-1/2 z-[200] px-6 py-3 rounded-2xl shadow-xl font-bold text-white text-sm flex items-center gap-3 transition-all ${alertType === 'success' ? 'bg-emerald-600' : 'bg-red-600'}`}>
          {alertMsg}
          <button onClick={() => setAlertMsg(null)} className="opacity-70 hover:opacity-100"><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* ── Header ── */}
      <div className="flex flex-col md:flex-row justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100 gap-4">
        <div className="text-right w-full md:w-auto">
          <h1 className="text-2xl font-bold text-[#1e293b] mb-1 font-serif">
            {showDeleted ? 'النزل الريفية المحذوفة' : 'إدارة النزل الريفية'}
          </h1>
          <p className="text-gray-500 text-sm">
            {showDeleted ? 'عرض واسترجاع النزل المحذوفة' : 'أضف، عدّل، أو احذف النزل الريفية والتراثية'}
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap justify-end">
          {/* Views Job Button */}
          <button
            onClick={handleViewsJob}
            disabled={viewsJobRunning}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold border-2 border-blue-100 bg-blue-50 text-blue-600 hover:bg-blue-100 transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${viewsJobRunning ? 'animate-spin' : ''}`} />
            <span className="text-sm">تحديث المشاهدات</span>
          </button>

          <button
            onClick={() => setShowDeleted(!showDeleted)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold transition-all shadow-md border-2 ${showDeleted ? 'bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-200' : 'bg-red-50 text-red-600 border-red-100 hover:bg-red-100'}`}
          >
            <ArchiveRestore className="w-5 h-5" />
            <span>{showDeleted ? 'عرض النزل النشطة' : 'سلة المحذوفات'}</span>
          </button>

          {!showDeleted && (
            <button
              onClick={() => handleOpenModal()}
              className="flex items-center gap-2 bg-[#d4af37] text-white px-5 py-2.5 rounded-xl font-bold hover:bg-[#b8860b] transition-all shadow-md"
            >
              <Plus className="w-5 h-5" />
              <span>إضافة نزل جديد</span>
            </button>
          )}
        </div>
      </div>

      {/* ── Filter Bar ── */}
      {!showDeleted && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 mb-4 text-[#1e293b]">
            <Filter className="w-5 h-5" />
            <h3 className="font-bold">فلاتر البحث</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-500">بحث بالاسم</label>
              <input type="text" placeholder="اسم النزل..." value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:border-[#d4af37] outline-none" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-500">المنطقة</label>
              <select value={selectedLocation} onChange={e => setSelectedLocation(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:border-[#d4af37] outline-none">
                <option value="all">كل المناطق</option>
                <option value="Asir">عسير</option>
                <option value="Al-Baha">الباحة</option>
                <option value="Jazan">جازان</option>
                <option value="Najran">نجران</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-500">سعر من</label>
                <input type="number" value={minPrice} onChange={e => setMinPrice(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:border-[#d4af37] outline-none" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-500">إلى</label>
                <input type="number" value={maxPrice} onChange={e => setMaxPrice(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:border-[#d4af37] outline-none" />
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={fetchStays}
                className="flex-1 bg-[#1e293b] text-white rounded-lg py-2 font-bold hover:bg-[#0f172a] transition flex justify-center items-center gap-2">
                <Search className="w-4 h-4" />بحث
              </button>
              <button onClick={() => { setSearchTerm(''); setSelectedLocation('all'); setMinPrice(''); setMaxPrice(''); }}
                className="flex-1 bg-gray-100 text-gray-700 rounded-lg py-2 font-bold hover:bg-gray-200 transition">
                تحديث
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Cards Grid ── */}
      {loading ? (
        <div className="flex justify-center items-center py-20">
          <Loader2 className="w-10 h-10 animate-spin text-[#d4af37]" />
        </div>
      ) : stays.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-gray-100">
          <p className="text-gray-500">لا توجد نزل ريفية حالياً.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {stays.map(stay => (
            <div key={stay.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-lg transition-all group relative flex flex-col">

              {/* Image */}
              <div className="relative h-48 bg-gray-100 overflow-hidden rounded-t-2xl flex-shrink-0">
                {stay.mainImage ? (
                  /\.(mp4|webm|ogg|mov)$/i.test(stay.mainImage) ? (
                    <video src={getFullImageUrl(stay.mainImage)} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" muted autoPlay loop playsInline />
                  ) : (
                    <img src={getFullImageUrl(stay.mainImage)} alt={stay.titleAr} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  )
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <ImageIcon className="w-12 h-12 text-gray-300" />
                  </div>
                )}
                <div className="absolute bottom-3 left-3 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-lg font-bold text-[#d4af37] shadow-sm text-sm">
                  {stay.pricePerNight} SAR / ليلة
                </div>
                <div className="absolute top-3 right-3">
                  <span className="bg-green-100/90 text-slate-800 px-2 py-0.5 rounded text-xs font-bold backdrop-blur-sm">
                    {stay.locationAr}
                  </span>
                </div>
              </div>

              {/* 3-dots Menu */}
              <div className="absolute top-3 left-3 z-20">
                <button
                  onClick={() => setActiveDropdown(activeDropdown === stay.id ? null : stay.id)}
                  className="p-1.5 bg-white/90 backdrop-blur-sm rounded-lg text-gray-700 hover:bg-white shadow-sm transition-all"
                >
                  <MoreVertical className="w-5 h-5" />
                </button>

                {activeDropdown === stay.id && (
                  <div className="absolute top-full mt-1 left-0 w-40 bg-white rounded-xl shadow-xl border border-gray-100 py-1 z-30">
                    <button onClick={() => handleOpenModal(stay)}
                      className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors">
                      <Edit2 className="w-4 h-4 text-blue-500" /><span>تعديل</span>
                    </button>
                    <button onClick={() => openGallery(stay)}
                      className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-[#d4af37] hover:bg-amber-50 transition-colors">
                      <Images className="w-4 h-4" /><span>معرض الصور</span>
                    </button>
                    {showDeleted ? (
                      <button onClick={() => handleRestore(stay.id)}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-green-600 hover:bg-green-50 transition-colors">
                        <Undo2 className="w-4 h-4" /><span>استرجاع</span>
                      </button>
                    ) : (
                      <button onClick={() => promptDelete(stay.id)}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors">
                        <Trash2 className="w-4 h-4" /><span>حذف</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Content */}
              <div className="p-5 flex-1 flex flex-col">
                <h3 className="font-bold text-[#1e293b] line-clamp-1 mb-1">{stay.titleAr}</h3>
                <p className="text-gray-500 text-sm line-clamp-2 mb-4 flex-1">{stay.descriptionAr}</p>
                <div className="flex items-center justify-between text-xs text-gray-500 border-t pt-3">
                  <span>أقصى عدد للضيوف: {stay.maxGuests}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════
           DELETE CONFIRM DIALOG — native <button> tags (no SlotClone)
          ════════════════════════════════════════════════════════════ */}
      {deleteConfirmOpen && (
        <div className="fixed inset-0 z-[150] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-8 h-8 text-red-500" />
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">تأكيد الحذف</h3>
            <p className="text-gray-500 text-sm mb-6">هل أنت متأكد من حذف هذا النزل؟ لا يمكن التراجع عن هذا الإجراء.</p>
            <div className="flex gap-3">
              {/* ✅ Native <button> — no Radix SlotClone ref conflict */}
              <button
                onClick={() => { setDeleteConfirmOpen(false); setDeletingId(null); }}
                className="flex-1 py-3 rounded-2xl font-bold border-2 border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
              >
                إلغاء
              </button>
              <button
                onClick={confirmDelete}
                disabled={deleting}
                className="flex-1 py-3 rounded-2xl font-bold bg-red-600 text-white hover:bg-red-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
                حذف
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════
           CREATE / EDIT MODAL
          ════════════════════════════════════════════════════════════ */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex justify-center items-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl">
            {/* Modal Header */}
            <div className="sticky top-0 bg-white/90 backdrop-blur-md px-6 py-4 border-b flex justify-between items-center z-10">
              <h2 className="text-xl font-bold text-[#1e293b]">
                {editingId ? 'تعديل النزل' : 'إضافة نزل جديد'}
              </h2>
              <button onClick={handleCloseModal} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                {/* Image Upload */}
                <div className="md:col-span-2 space-y-2">
                  <label className="block text-sm font-bold text-gray-700">الصورة الرئيسية للنزل</label>
                  <div className="border-2 border-dashed border-gray-300 rounded-xl p-4 text-center hover:bg-gray-50 transition-colors">
                    {filePreview ? (
                      <div className="relative w-full h-48 rounded-lg overflow-hidden group bg-black">
                        {(selectedFile?.type?.startsWith('video/') || /\.(mp4|webm|ogg|mov)$/i.test(filePreview)) ? (
                          <video src={getFullImageUrl(filePreview)} className="w-full h-full object-contain" muted autoPlay loop playsInline />
                        ) : (
                          <img src={getFullImageUrl(filePreview)} alt="Preview" className="w-full h-full object-contain" />
                        )}
                        <div className="absolute inset-0 bg-black/50 hidden group-hover:flex items-center justify-center">
                          <span className="text-white font-medium cursor-pointer"
                            onClick={() => { setSelectedFile(null); setFilePreview(''); }}>
                            إزالة الملف
                          </span>
                        </div>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center py-8 cursor-pointer">
                        <ImageIcon className="w-10 h-10 text-gray-400 mb-2" />
                        <span className="text-gray-500 text-sm">اضغط لرفع الصورة</span>
                        <input type="file" accept="image/*,video/*" className="hidden"
                          onChange={e => {
                            const f = e.target.files?.[0];
                            if (f) { setSelectedFile(f); setFilePreview(URL.createObjectURL(f)); }
                          }} />
                      </label>
                    )}
                  </div>
                </div>

                <Field label="الاسم (عربي) *">
                  <input required name="titleAr" value={formData.titleAr} onChange={handleChange} maxLength={100}
                    className={inputCls} />
                  {formData.titleAr.length >= 100 && <span className="text-red-500 text-xs mt-1 block">الحد الأقصى 100 حرف</span>}
                </Field>
                <Field label="الاسم (إنجليزي) *">
                  <input required name="titleEn" value={formData.titleEn} onChange={handleChange} dir="ltr" maxLength={100}
                    className={inputCls} />
                  {formData.titleEn.length >= 100 && <span className="text-red-500 text-xs mt-1 block">Maximum 100 characters</span>}
                </Field>
                <Field label="المنطقة (عربي) *">
                  <select required name="locationAr" value={formData.locationAr} onChange={handleChange} className={inputCls}>
                    <option value="">اختر المنطقة...</option>
                    <option value="جازان">جازان</option>
                    <option value="فرسان">فرسان</option>
                    <option value="رجال ألمع">رجال ألمع</option>
                    <option value="الباحة">الباحة</option>
                    <option value="الطائف">الطائف</option>
                    <option value="مكة المكرمة">مكة المكرمة</option>
                    <option value="المدينة المنورة">المدينة المنورة</option>
                    <option value="العلا">العلا</option>
                    <option value="حائل">حائل</option>
                    <option value="تبوك">تبوك</option>
                    <option value="الأحساء">الأحساء</option>
                    <option value="الدرعية">الدرعية</option>
                    <option value="نجران">نجران</option>
                  </select>
                </Field>
                <Field label="المنطقة (إنجليزي) *">
                  <select required name="locationEn" value={formData.locationEn} onChange={handleChange} dir="ltr" className={inputCls}>
                    <option value="">Select Region...</option>
                    <option value="Jazan">Jazan</option>
                    <option value="Farasan">Farasan</option>
                    <option value="Rijal Almaa">Rijal Almaa</option>
                    <option value="Al-Baha">Al-Baha</option>
                    <option value="Taif">Taif</option>
                    <option value="Makkah">Makkah</option>
                    <option value="Madinah">Madinah</option>
                    <option value="Al-Ula">Al-Ula</option>
                    <option value="Hail">Hail</option>
                    <option value="Tabuk">Tabuk</option>
                    <option value="Al-Ahsa">Al-Ahsa</option>
                    <option value="Diriyah">Diriyah</option>
                    <option value="Najran">Najran</option>
                  </select>
                </Field>
                <Field label="الوصف (عربي) *" full>
                  <textarea required name="descriptionAr" value={formData.descriptionAr} onChange={handleChange}
                    rows={3} className={inputCls} />
                </Field>
                <Field label="الوصف (إنجليزي) *" full>
                  <textarea required name="descriptionEn" value={formData.descriptionEn} onChange={handleChange}
                    rows={3} dir="ltr" className={inputCls} />
                </Field>
                <Field label="السعر لليلة الواحدة (SAR) *">
                  <input required type="number" min="0" name="pricePerNight"
                    value={String(formData.pricePerNight ?? 0)}
                    onChange={handleChange} className={inputCls} />
                </Field>
                <Field label="أقصى عدد للضيوف *">
                  <input required type="number" min="1" name="maxGuests"
                    value={String(formData.maxGuests ?? 1)}
                    onChange={handleChange} className={inputCls} />
                </Field>

                {/* IsAvailable toggle */}
                <div className="md:col-span-2 flex items-center gap-3">
                  <input type="checkbox" id="isAvailable" name="isAvailable"
                    checked={formData.isAvailable ?? true}
                    onChange={e => setFormData(prev => ({ ...prev, isAvailable: e.target.checked }))}
                    className="w-5 h-5 accent-[#1e293b]" />
                  <label htmlFor="isAvailable" className="text-sm font-bold text-gray-700 cursor-pointer">
                    النزل متاح للحجز حالياً
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-6 border-t">
                <button type="button" onClick={handleCloseModal}
                  className="px-6 py-2.5 rounded-xl font-bold text-gray-600 hover:bg-gray-100 transition-colors">
                  إلغاء
                </button>
                <button type="submit" disabled={submitting}
                  className="px-6 py-2.5 rounded-xl font-bold text-white bg-[#1e293b] hover:bg-[#0f172a] transition-colors flex items-center gap-2">
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingId ? 'حفظ التعديلات' : 'إضافة النزل'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════
           GALLERY MANAGER MODAL
           GET  /api/HeritageStays/{id}/photos
           POST /api/HeritageStays/{id}/media  (keys: File, Title, Description)
          ════════════════════════════════════════════════════════════ */}
      {galleryOpen && galleryStay && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-3xl my-8 overflow-hidden shadow-2xl">

            {/* Gallery Header */}
            <div className="px-7 pt-7 pb-5 border-b border-gray-100 flex items-center justify-between bg-slate-50">
              <div>
                <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                  <Images className="w-5 h-5 text-[#d4af37]" />
                  معرض صور وفيديوهات النُزل
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">{galleryStay.titleAr}</p>
              </div>
              <button onClick={() => { setGalleryOpen(false); setGalleryStay(null); setGalleryItems([]); }}
                className="w-8 h-8 rounded-full hover:bg-gray-200 flex items-center justify-center text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Upload Dropzone */}
            <div className="px-7 py-6 border-b border-gray-100 bg-white">
              <label className="block w-full border-2 border-dashed border-[#d4af37]/40 rounded-2xl p-5 text-center cursor-pointer hover:bg-[#d4af37]/5 transition-colors">
                <UploadCloud className="w-7 h-7 text-[#d4af37] mx-auto mb-2" />
                {galleryFile ? (
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-700 truncate">{galleryFile.name}</p>
                    <span className={`inline-flex items-center px-3 py-0.5 rounded-full text-xs font-bold ${galleryFile.type.startsWith('video/') ? 'bg-purple-100 text-purple-700' : 'bg-emerald-100 text-slate-800'}`}>
                      {galleryFile.type.startsWith('video/') ? 'فيديو' : 'صورة'}
                    </span>
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">اسحب صورة أو فيديو هنا</p>
                )}
                <p className="text-xs text-slate-400 mt-1">JPG, PNG, MP4, MOV</p>
                <input type="file" accept="image/*,video/*" className="hidden"
                  onChange={e => setGalleryFile(e.target.files?.[0] ?? null)} />
              </label>

              {galleryFile && (
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-500 block mb-1">العنوان</label>
                    <input value={galleryTitle} onChange={e => setGalleryTitle(e.target.value)}
                      maxLength={50}
                      className={`w-full px-3 py-2 rounded-xl border text-sm outline-none focus:border-[#d4af37] ${galleryTitle.length >= 50 ? 'border-red-400' : 'border-gray-200'}`}
                      placeholder="اختياري" />
                    {galleryTitle.length >= 50 && <span className="text-red-500 text-xs mt-1 block">الحد الأقصى 50 حرف</span>}
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-500 block mb-1">الوصف</label>
                    <input value={galleryDesc} onChange={e => setGalleryDesc(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-[#d4af37]"
                      placeholder="اختياري" />
                  </div>
                </div>
              )}

              {/* ✅ Native <button> — avoids SlotClone ref warning */}
              <button
                onClick={handleUploadGallery}
                disabled={!galleryFile || galleryUploading}
                className="mt-4 w-full py-2.5 rounded-xl text-white text-sm font-semibold bg-gradient-to-r from-[#c5a45e] to-[#d4b26f] hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {galleryUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
                رفع وحفظ في المعرض
              </button>
            </div>

            {/* Photos Grid — GET /api/HeritageStays/{id}/photos */}
            <div className="px-7 py-6">
              {galleryLoading ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="w-8 h-8 animate-spin text-[#d4af37]" />
                </div>
              ) : galleryItems.length === 0 ? (
                <div className="text-center py-10 text-gray-400 text-sm">
                  لا توجد صور أو فيديوهات في المعرض بعد
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {galleryItems.map(item => {
                    const url = getFullImageUrl(item.photoUrl);
                    const isVid = item.mediaType === 1 || /\.(mp4|mov|webm|ogg)$/i.test(item.photoUrl || '');
                    return (
                      <div key={item.id}
                        className="relative group rounded-2xl overflow-hidden shadow border-2 border-white"
                        style={{ aspectRatio: '16/9' }}>
                        {isVid ? (
                          <div className="relative w-full h-full bg-black">
                            <video src={url} className="w-full h-full object-cover" muted preload="metadata"
                              onMouseOver={e => e.currentTarget.play()}
                              onMouseOut={e => { e.currentTarget.pause(); e.currentTarget.currentTime = 0; }} />
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                              <div className="w-9 h-9 rounded-full bg-black/50 flex items-center justify-center">
                                <Play className="w-4 h-4 text-white" />
                              </div>
                            </div>
                          </div>
                        ) : (
                          <img src={url} alt={item.title || ''} loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                        )}
                        {item.title && (
                          <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-[10px] px-2 py-1 truncate">
                            {item.title}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────
const inputCls = 'w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-[#d4af37] outline-none';

function Field({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <div className={`space-y-2 ${full ? 'md:col-span-2' : ''}`}>
      <label className="block text-sm font-bold text-gray-700">{label}</label>
      {children}
    </div>
  );
}
