import { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { 
  getAllFestivals, 
  getDeletedFestivals,
  createFestival, 
  updateFestival, 
  deleteFestival, 
  restoreFestival,
  FestivalResponseDto, 
  CreateFestivalDto,
  FestivalQueryParameters,
  FestivalMediaDto,
  getFestivalGallery,
  uploadFestivalMedia,
  deleteFestivalMedia
} from '../../services/festivalService';
import api, { getFullImageUrl } from '../../services/api';
import { Plus, MoreVertical, Edit2, Trash2, X, Image as ImageIcon, Loader2, Search, Filter, ArchiveRestore, Undo2 } from 'lucide-react';

export default function AdminFestivals() {
  const { isRTL } = useLanguage();
  
  // ── Data & Loading ──
  const [festivals, setFestivals] = useState<FestivalResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDeleted, setShowDeleted] = useState(false);
  
  // ── Modal & UI ──
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [activeDropdown, setActiveDropdown] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string>('');

  // ── Gallery State ──
  const [gallery, setGallery] = useState<FestivalMediaDto[]>([]);
  const [galleryLoading, setGalleryLoading] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaTitle, setMediaTitle] = useState('');
  const [mediaDesc, setMediaDesc] = useState('');
  const [isGalleryModalOpen, setIsGalleryModalOpen] = useState(false);
  const [galleryFestivalId, setGalleryFestivalId] = useState<number | null>(null);

  // ── Filters ──
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const initialFormState: CreateFestivalDto = {
    titleAr: '',
    titleEn: '',
    descriptionAr: '',
    descriptionEn: '',
    locationAr: '',
    locationEn: '',
    ageRange: '',
    ticketPrice: '' as any,
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  };

  const [formData, setFormData] = useState<CreateFestivalDto>(initialFormState);

  useEffect(() => {
    fetchFestivals();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showDeleted]);

  const fetchFestivals = async () => {
    try {
      setLoading(true);
      if (showDeleted) {
        const result = await getDeletedFestivals();
        setFestivals(result);
      } else {
        const params: FestivalQueryParameters = {
          pageSize: 100 // fetch a lot for admin dashboard
        };
        
        if (searchTerm) params.searchTerm = searchTerm;
        if (selectedLocation && selectedLocation !== 'all') params.location = selectedLocation;
        if (minPrice) params.minPrice = Number(minPrice);
        if (maxPrice) params.maxPrice = Number(maxPrice);

        const result = await getAllFestivals(params);
        setFestivals(result.data);
      }
    } catch (error) {
      console.error('Failed to fetch festivals', error);
      window.alert('حدث خطأ أثناء تحميل المهرجانات. يرجى التأكد من أن الخادم يعمل.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedLocation('all');
    setMinPrice('');
    setMaxPrice('');
    // We can't immediately fetch here if state hasn't updated, 
    // so we pass empty params directly.
    handleGetAllWithoutFilters();
  };

  const handleGetAllWithoutFilters = async () => {
    try {
      setLoading(true);
      const result = await getAllFestivals({ pageSize: 100 });
      setFestivals(result.data);
    } catch (error) {
      console.error('Failed to fetch', error);
    } finally {
      setLoading(false);
    }
  };

  // ── Gallery Handlers ──
  const fetchGallery = async (id: number) => {
    try {
      setGalleryLoading(true);
      const data = await getFestivalGallery(id);
      setGallery(data);
    } catch (err) {
      console.error('Failed to fetch gallery', err);
    } finally {
      setGalleryLoading(false);
    }
  };

  const handleGalleryUpload = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    if (!mediaFile) {
      alert("يرجى اختيار ملف أولاً");
      return;
    }

    if (!mediaTitle.trim()) {
      alert("يرجى إدخال عنوان للملف قبل الرفع");
      return;
    }

    if (!galleryFestivalId) return;

    // 🎯 DEBUGGING STEP: Log this to ensure it outputs a native File object instance (not an object path or string)
    console.log("File to upload instance:", mediaFile);

    const formData = new FormData();
    
    // CRITICAL: Keys must match the backend C# DTO Properties exactly (Case-Sensitive)
    formData.append("File", mediaFile); // Must be a native binary File object
    formData.append("Title", mediaTitle ? mediaTitle.trim() : "");
    formData.append("Description", mediaDesc ? mediaDesc.trim() : "");

    try {
      setUploadingMedia(true);
      await api.post(`/Festivals/${galleryFestivalId}/media`, formData);
      alert("تم رفع الميديا إلى المعرض بنجاح!");
      setMediaFile(null);
      setMediaTitle('');
      setMediaDesc('');
      fetchGallery(galleryFestivalId); // Reload gallery grid
    } catch (err: any) {
      // Check your DevTools Network response tab for the explicit validation array error
      console.error("Server validation failed:", err.response?.data);
      alert("فشل الرفع: " + (err.response?.data?.title || err.message || "خطأ في البيانات المرسلة"));
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleMediaDelete = async (mediaId: number) => {
    if (!galleryFestivalId) return;
    if (window.confirm('هل أنت متأكد من حذف هذا الملف نهائياً؟')) {
      try {
        await deleteFestivalMedia(galleryFestivalId, mediaId);
        setGallery(prev => prev.filter(item => item.id !== mediaId));
      } catch (err) {
        console.error('Delete failed', err);
        window.alert('فشل حذف الملف');
      }
    }
  };

  const handleOpenGallery = (id: number) => {
    setGalleryFestivalId(id);
    setIsGalleryModalOpen(true);
    fetchGallery(id);
    setActiveDropdown(null);
  };

  const handleCloseGallery = () => {
    setIsGalleryModalOpen(false);
    setGalleryFestivalId(null);
    setGallery([]);
    setMediaFile(null);
    setMediaTitle('');
    setMediaDesc('');
  };

  // ── Handlers ──
  const handleOpenModal = (festival?: FestivalResponseDto) => {
    if (festival) {
      setEditingId(festival.id);
      setFormData({
        titleAr: festival.titleAr || '',
        titleEn: festival.titleEn || '',
        descriptionAr: festival.descriptionAr || '',
        descriptionEn: festival.descriptionEn || '',
        locationAr: festival.locationAr || '',
        locationEn: festival.locationEn || '',
        ageRange: festival.ageRange || '',
        ticketPrice: festival.ticketPrice ?? ('' as any),
        startDate: festival.startDate ? festival.startDate.split('T')[0] : new Date().toISOString().split('T')[0],
        endDate: festival.endDate ? festival.endDate.split('T')[0] : new Date().toISOString().split('T')[0]
      });
      setFilePreview(festival.image || '');
      setSelectedFile(null);
      fetchGallery(festival.id);
    } else {
      setEditingId(null);
      setFormData(initialFormState);
      setFilePreview('');
      setSelectedFile(null);
      setGallery([]);
      setMediaFile(null);
    }
    setIsModalOpen(true);
    setActiveDropdown(null);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setFormData(initialFormState);
    setSelectedFile(null);
    setFilePreview('');
    setGallery([]);
    setMediaFile(null);
    setMediaTitle('');
    setMediaDesc('');
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? Number(value) : value
    }));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setFilePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      if (editingId) {
        await updateFestival(editingId, formData, selectedFile || undefined);
        window.alert('تم تعديل المهرجان بنجاح');
      } else {
        if (!selectedFile) {
          window.alert('يرجى اختيار صورة أو فيديو للمهرجان');
          setSubmitting(false);
          return;
        }
        await createFestival(formData, selectedFile);
        window.alert('تمت إضافة المهرجان بنجاح');
      }
      await fetchFestivals();
      handleCloseModal();
    } catch (error: any) {
      console.error('Failed to save festival', error);
      const errorMsg = error.response?.data?.message || error.message || 'حدث خطأ غير معروف';
      window.alert('فشل الحفظ: ' + errorMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('هل أنت متأكد من حذف هذا المهرجان؟')) {
      try {
        setLoading(true);
        await deleteFestival(id);
        await fetchFestivals();
      } catch (error) {
        console.error('Failed to delete festival', error);
        window.alert('فشل الحذف. يرجى التأكد من صلاحياتك.');
        setLoading(false);
      }
    }
    setActiveDropdown(null);
  };

  const handleRestore = async (id: number) => {
    if (window.confirm('هل أنت متأكد من استرجاع هذا المهرجان؟')) {
      try {
        setLoading(true);
        await restoreFestival(id);
        await fetchFestivals();
      } catch (error) {
        console.error('Failed to restore festival', error);
        window.alert('فشل الاسترجاع. يرجى المحاولة مرة أخرى.');
        setLoading(false);
      }
    }
    setActiveDropdown(null);
  };

  return (
    <div className="space-y-6" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100 gap-4">
        <div className="text-right w-full md:w-auto">
          <h1 className="text-2xl font-bold text-[#1e293b] mb-1 font-serif">
            {showDeleted ? 'المهرجانات المحذوفة' : 'إدارة المهرجانات'}
          </h1>
          <p className="text-gray-500 text-sm">
            {showDeleted ? 'عرض واسترجاع المهرجانات التي تم حذفها' : 'أضف، عدّل، أو احذف المهرجانات والفعاليات'}
          </p>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto flex-col sm:flex-row">
          <button
            onClick={() => setShowDeleted(!showDeleted)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold transition-all shadow-md w-full sm:w-auto justify-center border-2 ${showDeleted ? 'bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-200' : 'bg-red-50 text-red-600 border-red-100 hover:bg-red-100'}`}
          >
            <ArchiveRestore className="w-5 h-5" />
            <span>{showDeleted ? 'عرض المهرجانات النشطة' : 'سلة المحذوفات'}</span>
          </button>
          {!showDeleted && (
            <button
              onClick={() => handleOpenModal()}
              className="flex items-center gap-2 bg-[#d4af37] text-white px-5 py-2.5 rounded-xl font-bold hover:bg-[#b8860b] transition-all shadow-md w-full sm:w-auto justify-center"
            >
              <Plus className="w-5 h-5" />
              <span>إضافة مهرجان جديد</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      {!showDeleted && (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 mb-4 text-[#1e293b]">
            <Filter className="w-5 h-5" />
            <h3 className="font-bold">فلاتر البحث</h3>
          </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-500">بحث بالاسم</label>
            <input 
              type="text" 
              placeholder="اسم المهرجان..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:border-[#d4af37] outline-none"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-500">المنطقة</label>
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:border-[#d4af37] outline-none"
            >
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
               <input 
                 type="number" 
                 value={minPrice}
                 onChange={(e) => setMinPrice(e.target.value)}
                 className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:border-[#d4af37] outline-none"
               />
             </div>
             <div className="space-y-1">
               <label className="text-xs font-bold text-gray-500">إلى</label>
               <input 
                 type="number" 
                 value={maxPrice}
                 onChange={(e) => setMaxPrice(e.target.value)}
                 className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:border-[#d4af37] outline-none"
               />
             </div>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={fetchFestivals}
              className="flex-1 bg-[#1e293b] text-white rounded-lg py-2 font-bold hover:bg-[#0f172a] transition flex justify-center items-center gap-2"
            >
              <Search className="w-4 h-4" />
              بحث
            </button>
            <button 
              onClick={handleResetFilters}
              className="flex-1 bg-gray-100 text-gray-700 rounded-lg py-2 font-bold hover:bg-gray-200 transition"
            >
              مسح وتحديث
            </button>
          </div>
        </div>
        </div>
      )}

      {/* Main Content */}
      {loading ? (
        <div className="flex justify-center items-center py-20">
          <Loader2 className="w-10 h-10 animate-spin text-[#d4af37]" />
        </div>
      ) : festivals.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-gray-100">
           <p className="text-gray-500">لا توجد مهرجانات حالياً تطابق بحثك.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {festivals.map(festival => (
            <div key={festival.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-lg transition-all group relative flex flex-col">
              
              {/* Image Section */}
              <div className="relative h-48 bg-gray-100 flex items-center justify-center overflow-hidden rounded-t-2xl flex-shrink-0">
                {festival.image ? (
                  festival.image.includes('/video/') || /\.(mp4|mov|webm)$/i.test(festival.image) ? (
                    <video src={getFullImageUrl(festival.image)} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" muted autoPlay loop playsInline />
                  ) : (
                    <img src={getFullImageUrl(festival.image)} alt={festival.titleAr} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  )
                ) : (
                  <ImageIcon className="w-12 h-12 text-gray-300" />
                )}
                
                <div className="absolute bottom-3 left-3 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-lg font-bold text-[#d4af37] shadow-sm text-sm">
                  {festival.ticketPrice && Number(festival.ticketPrice) > 0 ? `${festival.ticketPrice} SAR` : '-'}
                </div>
                <div className="absolute top-3 right-3 bg-green-100/90 text-slate-800 px-2 py-0.5 rounded text-xs font-bold backdrop-blur-sm">
                  {festival.locationAr}
                </div>
              </div>
              
              {/* 3 Dots Menu */}
              <div className="absolute top-3 left-3 z-20">
                <button 
                  onClick={() => setActiveDropdown(activeDropdown === festival.id ? null : festival.id)}
                  className="p-1.5 bg-white/90 backdrop-blur-sm rounded-lg text-gray-700 hover:text-black hover:bg-white shadow-sm transition-all"
                >
                  <MoreVertical className="w-5 h-5" />
                </button>
                
                {activeDropdown === festival.id && (
                  <div className={`absolute top-full mt-1 left-0 w-36 bg-white rounded-xl shadow-xl border border-gray-100 py-1 z-30 overflow-hidden`}>
                    <button 
                      onClick={() => handleOpenModal(festival)}
                      className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                    >
                      <Edit2 className="w-4 h-4 text-blue-500" />
                      <span>تعديل</span>
                    </button>
                    {!showDeleted && (
                      <button 
                        onClick={() => handleOpenGallery(festival.id)}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-amber-600 hover:bg-gray-50 transition-colors font-medium"
                      >
                        <ImageIcon className="w-4 h-4 text-amber-500" />
                        <span>معرض الصور</span>
                      </button>
                    )}
                    {showDeleted ? (
                      <button 
                        onClick={() => handleRestore(festival.id)}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-green-600 hover:bg-green-50 transition-colors"
                      >
                        <Undo2 className="w-4 h-4" />
                        <span>استرجاع</span>
                      </button>
                    ) : (
                      <button 
                        onClick={() => handleDelete(festival.id)}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>حذف</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
              
              {/* Content Section */}
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-bold text-[#1e293b] line-clamp-1">
                    {festival.titleAr}
                  </h3>
                </div>
                <p className="text-gray-500 text-sm line-clamp-2 mb-4 flex-1">
                  {festival.descriptionAr}
                </p>
                <div className="flex items-center justify-between text-xs text-gray-500 border-t pt-3">
                  <span>من: {festival.startDate ? festival.startDate.split('T')[0] : '—'}</span>
                  <span>إلى: {festival.endDate ? festival.endDate.split('T')[0] : '—'}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal for Create/Edit */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex justify-center items-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white/90 backdrop-blur-md px-6 py-4 border-b flex justify-between items-center z-10">
              <h2 className="text-xl font-bold text-[#1e293b]">
                {editingId ? 'تعديل المهرجان' : 'إضافة مهرجان جديد'}
              </h2>
              <button onClick={handleCloseModal} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* File Upload (Image / Video) */}
                <div className="md:col-span-2 space-y-2">
                  <label className="block text-sm font-bold text-gray-700">صورة أو فيديو المهرجان</label>
                  <div className="border-2 border-dashed border-gray-300 rounded-xl p-4 text-center hover:bg-gray-50 transition-colors">
                    {filePreview ? (
                      <div className="relative w-full h-48 rounded-lg overflow-hidden group">
                        {(selectedFile?.type?.startsWith('video/') || /\.(mp4|mov|webm)$/i.test(filePreview) || filePreview.includes('/video/')) ? (
                          <video src={getFullImageUrl(filePreview)} className="w-full h-full object-contain" muted autoPlay loop playsInline />
                        ) : (
                          <img src={getFullImageUrl(filePreview)} alt="Preview" className="w-full h-full object-contain" />
                        )}
                        <div className="absolute inset-0 bg-black/50 hidden group-hover:flex items-center justify-center">
                          <span className="text-white font-medium cursor-pointer" onClick={() => { setSelectedFile(null); setFilePreview(''); }}>إزالة الملف</span>
                        </div>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center py-8 cursor-pointer">
                        <ImageIcon className="w-10 h-10 text-gray-400 mb-2" />
                        <span className="text-gray-500 text-sm">اضغط لرفع صورة أو فيديو المهرجان</span>
                        <input type="file" accept="image/*,video/*" className="hidden" onChange={handleFileUpload} />
                      </label>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-bold text-gray-700">الاسم (عربي) *</label>
                  <input required name="titleAr" value={formData.titleAr} onChange={handleChange} maxLength={100} className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-[#d4af37] outline-none" />
                  {formData.titleAr.length >= 100 && <span className="text-red-500 text-xs mt-1 block">الحد الأقصى 100 حرف</span>}
                </div>
                
                <div className="space-y-2">
                  <label className="block text-sm font-bold text-gray-700">الاسم (إنجليزي) *</label>
                  <input required name="titleEn" value={formData.titleEn} onChange={handleChange} maxLength={50} dir="ltr" className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-[#d4af37] outline-none" />
                  {formData.titleEn.length >= 50 && <span className="text-red-500 text-xs mt-1 block">Maximum 50 characters allowed</span>}
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-bold text-gray-700">المنطقة (عربي) *</label>
                  <select 
                    name="locationAr"
                    value={formData.locationAr}
                    onChange={handleChange}
                    className="w-full bg-white border border-gray-300 px-4 py-3 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 text-right"
                    required
                  >
                    <option value="">اختر المنطقة/المسار...</option>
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
                </div>
                
                <div className="space-y-2">
                  <label className="block text-sm font-bold text-gray-700">المنطقة (إنجليزي) *</label>
                  <select 
                    name="locationEn"
                    value={formData.locationEn}
                    onChange={handleChange}
                    className="w-full bg-white border border-gray-300 px-4 py-3 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 text-left"
                    dir="ltr"
                    required
                  >
                    <option value="">Select Region/Trail...</option>
                    <option value="Jazan">Jazan</option>
                    <option value="Farasan">Farasan</option>
                    <option value="Rijal Almaa">Rijal Almaa</option>
                    <option value="Al Baha">Al Baha</option>
                    <option value="Taif">Taif</option>
                    <option value="Makkah">Makkah</option>
                    <option value="Madinah">Madinah</option>
                    <option value="Al Ula">Al Ula</option>
                    <option value="Hail">Hail</option>
                    <option value="Tabuk">Tabuk</option>
                    <option value="Al Ahsa">Al Ahsa</option>
                    <option value="Diriyah">Diriyah</option>
                    <option value="Najran">Najran</option>
                  </select>
                </div>

                <div className="md:col-span-2 space-y-2">
                  <label className="block text-sm font-bold text-gray-700">الوصف (عربي) *</label>
                  <textarea required name="descriptionAr" value={formData.descriptionAr} onChange={handleChange} rows={3} className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-[#d4af37] outline-none" />
                </div>

                <div className="md:col-span-2 space-y-2">
                  <label className="block text-sm font-bold text-gray-700">الوصف (إنجليزي) *</label>
                  <textarea required name="descriptionEn" value={formData.descriptionEn} onChange={handleChange} dir="ltr" rows={3} className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-[#d4af37] outline-none" />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-bold text-gray-700">
                    الفئة العمرية (Age Range)
                    <span className="mr-2 text-xs font-semibold text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">اختياري</span>
                  </label>
                  <input name="ageRange" placeholder="مثال: +12" value={formData.ageRange} onChange={handleChange} maxLength={50} className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-[#d4af37] outline-none" />
                  {formData.ageRange.length >= 50 && <span className="text-red-500 text-xs mt-1 block">الحد الأقصى 50 حرف / Max 50 characters</span>}
                </div>
                
                <div className="space-y-2">
                  <label className="block text-sm font-bold text-gray-700">
                    سعر التذكرة (SAR)
                    <span className="mr-2 text-xs font-semibold text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">اختياري</span>
                  </label>
                  <input type="number" min="0" name="ticketPrice" value={formData.ticketPrice} onChange={handleChange} placeholder="اتركه فارغاً إذا كان مجاني" className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-[#d4af37] outline-none" />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-bold text-gray-700">تاريخ البداية *</label>
                  <input required type="date" name="startDate" value={formData.startDate} onChange={handleChange} className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-[#d4af37] outline-none" />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-bold text-gray-700">تاريخ النهاية *</label>
                  <input required type="date" name="endDate" value={formData.endDate} onChange={handleChange} className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-[#d4af37] outline-none" />
                </div>
              </div>



              <div className="flex justify-end gap-3 pt-6 border-t">
                <button type="button" onClick={handleCloseModal} className="px-6 py-2.5 rounded-xl font-bold text-gray-600 hover:bg-gray-100 transition-colors">
                  إلغاء
                </button>
                <button disabled={submitting} type="submit" className="px-6 py-2.5 rounded-xl font-bold text-white bg-[#1e293b] hover:bg-[#0f172a] transition-colors flex items-center gap-2">
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingId ? 'حفظ التعديلات' : 'إضافة المهرجان'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Gallery Modal */}
      {isGalleryModalOpen && galleryFestivalId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex justify-center items-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl">
            <div className="sticky top-0 bg-white/90 backdrop-blur-md px-6 py-4 border-b flex justify-between items-center z-10 rounded-t-2xl">
              <h2 className="text-xl font-bold text-[#1e293b]">معرض الصور والفيديوهات</h2>
              <button onClick={handleCloseGallery} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto">
              {/* Upload Form */}
              <div className="bg-gray-50 p-5 rounded-xl border border-gray-200 mb-6 space-y-4">
                <h4 className="font-bold text-gray-700">رفع ملف جديد</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="block text-sm font-bold text-gray-700">الملف</label>
                    <input 
                      type="file" 
                      accept="image/*,video/*" 
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setMediaFile(e.target.files[0]);
                        }
                      }} 
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-[#d4af37] outline-none bg-white" 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-sm font-bold text-gray-700">
                      العنوان <span className="text-red-500">*</span>
                    </label>
                    <input 
                      value={mediaTitle} 
                      onChange={(e) => setMediaTitle(e.target.value)} 
                      placeholder="عنوان الصورة أو الفيديو (مطلوب)" 
                      maxLength={50}
                      className={`w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-[#d4af37] outline-none ${mediaTitle.length >= 50 ? 'border-red-400' : 'border-gray-300'}`} 
                    />
                    {mediaTitle.length >= 50 && <span className="text-red-500 text-xs mt-1 block">الحد الأقصى 50 حرف</span>}
                  </div>
                  <div className="md:col-span-2 space-y-2">
                    <label className="block text-sm font-bold text-gray-700">الوصف (اختياري)</label>
                    <textarea value={mediaDesc} onChange={(e) => setMediaDesc(e.target.value)} rows={2} placeholder="وصف قصير للمحتوى" className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-[#d4af37] outline-none" />
                  </div>
                  <div className="md:col-span-2 flex justify-end">
                    <button type="button" onClick={handleGalleryUpload} disabled={uploadingMedia || !mediaFile} className="px-6 py-2.5 rounded-xl font-bold text-white bg-[#d4af37] hover:bg-[#b8860b] transition-colors flex items-center gap-2 shadow-md disabled:opacity-50">
                      {uploadingMedia && <Loader2 className="w-4 h-4 animate-spin" />}
                      رفع إلى المعرض
                    </button>
                  </div>
                </div>
              </div>

              {/* Gallery Grid */}
              {galleryLoading ? (
                <div className="flex justify-center py-8"><Loader2 className="w-8 h-8 animate-spin text-[#d4af37]" /></div>
              ) : gallery.length === 0 ? (
                <div className="text-center py-8 bg-gray-50 rounded-xl border border-dashed border-gray-300">
                  <ImageIcon className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                  <p className="text-gray-500 font-medium">لا توجد ملفات في المعرض حالياً.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {gallery.map(item => (
                    <div key={item.id} className="relative rounded-xl overflow-hidden border border-gray-200 group bg-gray-100 aspect-square flex items-center justify-center shadow-sm hover:shadow-md transition-all">
                      {item.mediaType === 1 || item.photoUrl.includes('/video/') || /\.(mp4|mov|webm)$/i.test(item.photoUrl) ? (
                        <video src={getFullImageUrl(item.photoUrl)} controls className="w-full h-full object-cover" />
                      ) : (
                        <img src={getFullImageUrl(item.photoUrl)} alt={item.title || 'Media'} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      )}
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
                      <button type="button" onClick={() => handleMediaDelete(item.id)} className="absolute top-2 right-2 p-2 bg-red-600 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-all hover:bg-red-700 shadow-lg translate-y-[-10px] group-hover:translate-y-0" title="حذف الملف">
                        <Trash2 className="w-4 h-4" />
                      </button>
                      {(item.title || item.description) && (
                        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-3 opacity-0 group-hover:opacity-100 transition-opacity">
                          {item.title && <p className="text-white font-bold text-sm truncate">{item.title}</p>}
                          {item.description && <p className="text-gray-200 text-xs line-clamp-2 mt-0.5">{item.description}</p>}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
