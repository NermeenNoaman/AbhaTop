import { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { 
  abroadDestinationService, 
  AbroadDestination,
  AbroadDestinationMedia
} from '../../services/abroadDestinationService';
import { getFullImageUrl } from '../../services/api';
import { Plus, MoreVertical, Edit2, Trash2, X, Image as ImageIcon, Loader2, Search, CheckCircle, XCircle, ShieldAlert, ArchiveRestore, Trash } from 'lucide-react';

function TagsInput({ 
  tags, setTags, placeholder, isRTL 
}: { 
  tags: string[], setTags: (t: string[]) => void, placeholder: string, isRTL?: boolean 
}) {
  const [input, setInput] = useState('');
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const val = input.trim();
      if (val && !tags.includes(val)) {
        setTags([...tags, val]);
      }
      setInput('');
    }
  };
  return (
    <div className={`w-full px-4 py-3 rounded-xl border border-gray-200 focus-within:ring-2 focus-within:ring-[var(--luxury-gold)] focus-within:border-transparent transition-all bg-gray-50 focus-within:bg-white flex flex-wrap gap-2 items-center ${!isRTL ? 'text-left' : ''}`} dir={isRTL ? 'rtl' : 'ltr'}>
      {tags.map((tag, idx) => (
        <span key={idx} className="px-3 py-1 bg-white rounded-lg border border-gray-200 text-sm font-bold text-gray-700 flex items-center gap-2 shadow-sm">
          {tag}
          <button type="button" onClick={() => setTags(tags.filter((_, i) => i !== idx))} className="text-red-500 hover:text-red-700">
            <X className="w-3 h-3" />
          </button>
        </span>
      ))}
      <input 
        type="text" 
        value={input} 
        onChange={e => setInput(e.target.value)} 
        onKeyDown={handleKeyDown} 
        placeholder={tags.length === 0 ? placeholder : (isRTL ? 'اضغط Enter لإضافة المزيد' : 'Press Enter to add more')} 
        className={`flex-1 min-w-[120px] bg-transparent outline-none text-sm ${!isRTL ? 'text-left' : ''}`}
        dir={isRTL ? 'rtl' : 'ltr'}
      />
    </div>
  );
}

export default function AdminAbroadDestinations() {
  const { isRTL } = useLanguage();
  
  // ── Data & Loading ──
  const [destinations, setDestinations] = useState<AbroadDestination[]>([]);
  const [loading, setLoading] = useState(true);
  
  // ── Modal & UI ──
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [activeDropdown, setActiveDropdown] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string>('');

  // ── Gallery State ──
  const [gallery, setGallery] = useState<AbroadDestinationMedia[]>([]);
  const [galleryLoading, setGalleryLoading] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaTitle, setMediaTitle] = useState('');
  const [mediaDesc, setMediaDesc] = useState('');
  const [isGalleryModalOpen, setIsGalleryModalOpen] = useState(false);
  const [galleryDestinationId, setGalleryDestinationId] = useState<number | null>(null);

  // ── Filters ──
  const [searchTerm, setSearchTerm] = useState('');

  // ── Recycle Bin ──
  const [showArchive, setShowArchive] = useState(false);
  const [deletedDestinations, setDeletedDestinations] = useState<AbroadDestination[]>([]);
  const [archiveLoading, setArchiveLoading] = useState(false);
  const [restoringId, setRestoringId] = useState<number | null>(null);

  const initialFormState = {
    titleAr: '',
    titleEn: '',
    descriptionAr: '',
    descriptionEn: '',
    countryAr: '',
    country: '',
    cityAr: '',
    city: '',
    price: '',
    durationDays: '',
    activitiesAr: [] as string[],
    activitiesEn: [] as string[],
    isActive: true
  };

  const [formData, setFormData] = useState(initialFormState);

  useEffect(() => {
    fetchDestinations();
  }, []);

  const fetchDestinations = async () => {
    try {
      setLoading(true);
      const result = await abroadDestinationService.getAll();
      const list = Array.isArray(result) ? result : (result as any)?.data ?? [];
      setDestinations(list);
    } catch (error) {
      console.error('Failed to fetch destinations', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDeletedDestinations = async () => {
    try {
      setArchiveLoading(true);
      const result = await abroadDestinationService.getDeletedDestinations();
      setDeletedDestinations(result);
    } catch (error) {
      console.error('Failed to fetch deleted destinations', error);
    } finally {
      setArchiveLoading(false);
    }
  };

  const handleRestore = async (id: number) => {
    try {
      setRestoringId(id);
      await abroadDestinationService.restoreDestination(id);
      setDeletedDestinations(prev => prev.filter(d => d.id !== id));
      fetchDestinations();
    } catch (err) {
      console.error('Restore failed', err);
      window.alert('فشل استرجاع الرحلة');
    } finally {
      setRestoringId(null);
    }
  };

  // ── Gallery Handlers ──
  const fetchGallery = async (id: number) => {
    try {
      setGalleryLoading(true);
      const data = await abroadDestinationService.getById(id);
      setGallery(data.mediaGallery || []);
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
    if (!galleryDestinationId) return;

    const fd = new FormData();
    fd.append("File", mediaFile);

    try {
      setUploadingMedia(true);
      await abroadDestinationService.addMedia(galleryDestinationId, fd);
      alert("تم رفع الميديا إلى المعرض بنجاح!");
      setMediaFile(null);
      fetchGallery(galleryDestinationId);
    } catch (err: any) {
      console.error("Server validation failed:", err.response?.data);
      alert("فشل الرفع");
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleMediaDelete = async (mediaId: number) => {
    if (!galleryDestinationId) return;
    if (window.confirm('هل أنت متأكد من حذف هذا الملف نهائياً؟')) {
      try {
        await abroadDestinationService.deleteMedia(galleryDestinationId, mediaId);
        setGallery(prev => prev.filter(item => item.id !== mediaId));
      } catch (err) {
        console.error('Delete failed', err);
        window.alert('فشل حذف الملف');
      }
    }
  };

  const handleOpenGallery = (id: number) => {
    setGalleryDestinationId(id);
    setIsGalleryModalOpen(true);
    fetchGallery(id);
    setActiveDropdown(null);
  };

  const handleCloseGallery = () => {
    setIsGalleryModalOpen(false);
    setGalleryDestinationId(null);
    setGallery([]);
    setMediaFile(null);
  };

  // ── Form Handlers ──
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    let finalValue = value;
    
    if (type === 'checkbox') {
      finalValue = (e.target as HTMLInputElement).checked as any;
    }

    setFormData(prev => ({
      ...prev,
      [name]: finalValue
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setFilePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!editingId && !selectedFile) {
      window.alert('صورة الرحلة الرئيسية مطلوبة');
      return;
    }

    if (formData.titleAr.length > 50 || formData.titleEn.length > 50) {
      window.alert('العنوان (عربي أو إنجليزي) يجب ألا يتجاوز 50 حرفاً');
      return;
    }

    try {
      setSubmitting(true);
      const fd = new FormData();
      const excludeKeys = ['activitiesAr', 'activitiesEn', 'countryAr', 'cityAr', 'country', 'city', 'isActive', 'durationDays'];
      Object.entries(formData).forEach(([key, value]) => {
        if (value !== null && value !== undefined && !excludeKeys.includes(key)) {
          fd.append(key, value.toString());
        }
      });
      
      if (formData.durationDays) {
        fd.append('DurationInDays', formData.durationDays.toString());
      }
      
      const locationArValue = `${formData.countryAr}، ${formData.cityAr}`;
      const locationEnValue = `${formData.country}, ${formData.city}`;
      fd.append('LocationAr', locationArValue);
      fd.append('LocationEn', locationEnValue);

      // إرسال الأنشطة العربية
      formData.activitiesAr.forEach((act) => {
          fd.append('ActivitiesAr', act);
      });

      // إرسال الأنشطة الإنجليزية
      formData.activitiesEn.forEach((act) => {
          fd.append('ActivitiesEn', act);
      });
      
      if (selectedFile) {
        fd.append('PhotoFile', selectedFile);
      }

      if (editingId) {
        await abroadDestinationService.update(editingId, fd);
        window.alert('تم التحديث بنجاح');
      } else {
        await abroadDestinationService.create(fd);
        window.alert('تمت الإضافة بنجاح');
      }
      
      setIsModalOpen(false);
      resetForm();
      fetchDestinations();
    } catch (error) {
      console.error('Save failed', error);
      window.alert('فشل حفظ البيانات. يرجى التأكد من تعبئة جميع الحقول المطلوبة بشكل صحيح.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('هل أنت متأكد من حذف هذه الرحلة؟ لا يمكن التراجع عن هذا الإجراء.')) {
      try {
        await abroadDestinationService.delete(id);
        fetchDestinations();
      } catch (error) {
        console.error('Delete failed', error);
        window.alert('فشل حذف الرحلة');
      }
    }
    setActiveDropdown(null);
  };

  const resetForm = () => {
    setFormData(initialFormState);
    setEditingId(null);
    setSelectedFile(null);
    setFilePreview('');
  };

  const openEditModal = (destination: AbroadDestination) => {
    setFormData({
      titleAr: destination.titleAr,
      titleEn: destination.titleEn,
      descriptionAr: destination.descriptionAr,
      descriptionEn: destination.descriptionEn,
      countryAr: (destination as any).locationAr ? (destination as any).locationAr.split('،')[0]?.trim() : (destination.countryAr || ''),
      country: (destination as any).locationEn ? (destination as any).locationEn.split(',')[0]?.trim() : (destination.country || ''),
      cityAr: (destination as any).locationAr ? (destination as any).locationAr.split('،')[1]?.trim() : (destination.cityAr || ''),
      city: (destination as any).locationEn ? (destination as any).locationEn.split(',')[1]?.trim() : (destination.city || ''),
      price: destination.price ? destination.price.toString() : '',
      durationDays: (destination as any).durationInDays ? (destination as any).durationInDays.toString() : (destination.durationDays ? destination.durationDays.toString() : ''),
      activitiesAr: destination.activitiesAr || [],
      activitiesEn: destination.activitiesEn || [],
      isActive: destination.isActive ?? false
    });
    setFilePreview(getFullImageUrl(destination.mainPhoto));
    setEditingId(destination.id);
    setIsModalOpen(true);
    setActiveDropdown(null);
  };

  const safeDestinations = Array.isArray(destinations) ? destinations : [];
  const filteredDestinations = safeDestinations.filter(d => 
    d.titleAr?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    d.titleEn?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6" dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <div>
          <h1 className="text-2xl font-black text-gray-900 font-serif">
            إدارة الرحلات الخارجية
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            إضافة وتعديل رحلات سياحية حول العالم
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => { setShowArchive(true); fetchDeletedDestinations(); }}
            className="flex items-center gap-2 bg-gray-100 text-gray-700 border border-gray-200 px-5 py-3 rounded-xl font-bold hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-all w-full md:w-auto justify-center"
          >
            <Trash className="w-5 h-5" />
            <span>أرشيف المحذوفات</span>
          </button>
          <button
            onClick={() => { resetForm(); setIsModalOpen(true); }}
            className="flex items-center gap-2 bg-[#1e293b] text-white px-6 py-3 rounded-xl font-bold hover:shadow-lg hover:-translate-y-0.5 transition-all w-full md:w-auto justify-center"
          >
            <Plus className="w-5 h-5" />
            <span>إضافة رحلة خارجية</span>
          </button>
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-wrap gap-4 items-center">
        <div className="flex-1 min-w-[250px] relative">
          <Search className={`absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5`} />
          <input
            type="text"
            placeholder="بحث عن رحلة خارجية..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={`w-full border-2 border-gray-100 rounded-xl py-3 ${isRTL ? 'pr-12 pl-4' : 'pl-12 pr-4'} focus:ring-2 focus:ring-[var(--luxury-gold)] focus:border-transparent outline-none transition-all`}
          />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-20 bg-white rounded-2xl shadow-sm border border-gray-100">
          <Loader2 className="w-10 h-10 animate-spin text-[var(--luxury-gold)]" />
        </div>
      ) : filteredDestinations.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center">
          <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <Search className="w-10 h-10 text-gray-400" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">لا توجد رحلات خارجية</h3>
          <p className="text-gray-500">جرب البحث بكلمات أخرى أو أضف رحلة جديدة.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredDestinations.map((destination) => (
            <div key={destination.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-lg transition-all group relative flex flex-col">
              {/* Image */}
              <div className="relative h-48 bg-gray-100 overflow-hidden rounded-t-2xl flex-shrink-0">
                {destination.mainPhoto ? (
                  /\.(mp4|webm|ogg|mov)$/i.test(destination.mainPhoto) ? (
                    <video src={getFullImageUrl(destination.mainPhoto)} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" muted autoPlay loop playsInline />
                  ) : (
                    <img src={getFullImageUrl(destination.mainPhoto)} alt={destination.titleEn} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  )
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <ImageIcon className="w-12 h-12 text-gray-300" />
                  </div>
                )}
                <div className="absolute bottom-3 left-3 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-lg font-bold text-[#d4af37] shadow-sm text-sm">
                  {destination.price} SAR / شخص أو رحلة
                </div>
                <div className="absolute top-3 right-3">
                  <span className="bg-green-100/90 text-slate-800 px-2 py-0.5 rounded text-xs font-bold backdrop-blur-sm">
                    {isRTL ? destination.countryAr : destination.country}
                  </span>
                </div>
              </div>

              {/* 3-dots Menu */}
              <div className="absolute top-3 left-3 z-20">
                <button
                  onClick={() => setActiveDropdown(activeDropdown === destination.id ? null : destination.id)}
                  className="p-1.5 bg-white/90 backdrop-blur-sm rounded-lg text-gray-700 hover:bg-white shadow-sm transition-all"
                >
                  <MoreVertical className="w-5 h-5" />
                </button>

                {activeDropdown === destination.id && (
                  <div className={`absolute top-full mt-1 w-40 bg-white rounded-xl shadow-xl border border-gray-100 py-1 z-30 ${isRTL ? 'left-0' : 'right-0'}`}>
                    <button onClick={() => openEditModal(destination)}
                      className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors">
                      <Edit2 className="w-4 h-4 text-blue-500" /><span>تعديل البيانات</span>
                    </button>
                    <button onClick={() => handleOpenGallery(destination.id)}
                      className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-[#d4af37] hover:bg-amber-50 transition-colors">
                      <ImageIcon className="w-4 h-4" /><span>معرض الصور</span>
                    </button>
                    <div className="h-px bg-gray-100 my-1 mx-2" />
                    <button onClick={() => handleDelete(destination.id)}
                      className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors">
                      <Trash2 className="w-4 h-4" /><span>حذف الرحلة</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Content */}
              <div className="p-5 flex-1 flex flex-col">
                <h3 className="font-bold text-[#1e293b] line-clamp-1 mb-1">{isRTL ? destination.titleAr : destination.titleEn}</h3>
                <p className="text-gray-500 text-sm line-clamp-2 mb-4 flex-1">{isRTL ? destination.descriptionAr : destination.descriptionEn}</p>
                <div className="flex items-center justify-between text-xs text-gray-500 border-t pt-3">
                  <span>المدينة: {isRTL ? destination.cityAr : destination.city}</span>
                  <span>المدة: {destination.durationInDays || destination.durationDays || '0'} أيام</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Main CRUD Modal ── */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl my-8 relative flex flex-col max-h-[90vh]">
            <div className="sticky top-0 z-10 flex items-center justify-between p-6 border-b border-gray-100 bg-white/80 backdrop-blur-md rounded-t-3xl">
              <h2 className="text-xl font-bold text-gray-900">
                {editingId ? 'تعديل الرحلة الخارجية' : 'إضافة رحلة خارجية جديدة'}
              </h2>
              <button 
                onClick={() => { setIsModalOpen(false); resetForm(); }}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-6 h-6 text-gray-500" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 custom-scrollbar">
              <form id="destinationForm" onSubmit={handleSubmit} className="space-y-8">
                {/* Image Upload */}
                <div className="bg-gray-50 p-6 rounded-2xl border-2 border-dashed border-gray-200 hover:border-[var(--luxury-gold)] transition-colors">
                  <div className="flex flex-col md:flex-row items-center gap-6">
                    <div className="w-32 h-32 rounded-2xl overflow-hidden bg-white border border-gray-200 shadow-sm shrink-0 relative group">
                      {filePreview ? (
                        (selectedFile ? selectedFile.type.startsWith('video/') : filePreview.match(/\.(mp4|webm|ogg|mov)$/i)) ? (
                          <video src={filePreview} muted controls className="w-full h-full object-cover" />
                        ) : (
                          <img src={filePreview} alt="Preview" className="w-full h-full object-cover" />
                        )
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <ImageIcon className="w-8 h-8 text-gray-300" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <ImageIcon className="w-8 h-8 text-white" />
                      </div>
                    </div>
                    <div className="flex-1 text-center md:text-start">
                      <h3 className="text-sm font-bold text-gray-900 mb-1">ملف الرحلة الرئيسي (صورة أو فيديو)</h3>
                      <p className="text-xs text-gray-500 mb-4">يفضل أن يكون بصيغة JPG, PNG أو فيديو MP4 بجودة عالية</p>
                      <input
                        type="file"
                        id="imageUpload"
                        accept="image/*,video/*"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                      <label 
                        htmlFor="imageUpload"
                        className="inline-block px-6 py-2.5 bg-white border border-gray-300 text-gray-700 rounded-xl text-sm font-bold hover:bg-gray-50 cursor-pointer transition-colors shadow-sm"
                      >
                        {filePreview ? 'تغيير الصورة' : 'اختيار صورة'}
                      </label>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Basic Info */}
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">العنوان (عربي) *</label>
                    <input required type="text" name="titleAr" value={formData.titleAr} onChange={handleInputChange} maxLength={50} className={`w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-[var(--luxury-gold)] focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white ${formData.titleAr.length >= 50 ? 'border-red-500' : 'border-gray-200'}`} />
                    {formData.titleAr.length >= 50 && (
                      <p className="text-red-500 text-xs mt-1 font-bold flex items-center gap-1">
                        <ShieldAlert className="w-4 h-4" /> العنوان يجب ألا يتجاوز 50 حرفاً
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">العنوان (إنجليزي) *</label>
                    <input required type="text" name="titleEn" value={formData.titleEn} onChange={handleInputChange} maxLength={50} className={`w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-[var(--luxury-gold)] focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white text-left ${formData.titleEn.length >= 50 ? 'border-red-500' : 'border-gray-200'}`} dir="ltr" />
                    {formData.titleEn.length >= 50 && (
                      <p className="text-red-500 text-xs mt-1 font-bold flex items-center gap-1 flex-row-reverse" dir="ltr">
                        <ShieldAlert className="w-4 h-4" /> Title cannot exceed 50 characters
                      </p>
                    )}
                  </div>

                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-bold text-gray-700">الوصف (عربي) *</label>
                    <textarea required name="descriptionAr" value={formData.descriptionAr} onChange={handleInputChange} rows={3} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[var(--luxury-gold)] focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white resize-none" />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-bold text-gray-700">الوصف (إنجليزي) *</label>
                    <textarea required name="descriptionEn" value={formData.descriptionEn} onChange={handleInputChange} rows={3} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[var(--luxury-gold)] focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white resize-none text-left" dir="ltr" />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">البلد (عربي) *</label>
                    <input required type="text" name="countryAr" value={formData.countryAr} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[var(--luxury-gold)] focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">البلد (إنجليزي) *</label>
                    <input required type="text" name="country" value={formData.country} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[var(--luxury-gold)] focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white text-left" dir="ltr" />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">المدينة (عربي) *</label>
                    <input required type="text" name="cityAr" value={formData.cityAr} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[var(--luxury-gold)] focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">المدينة (إنجليزي) *</label>
                    <input required type="text" name="city" value={formData.city} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[var(--luxury-gold)] focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white text-left" dir="ltr" />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">السعر (ريال) *</label>
                    <input required type="number" name="price" value={formData.price} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[var(--luxury-gold)] focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">المدة (بالأيام)</label>
                    <input type="number" name="durationDays" value={formData.durationDays} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[var(--luxury-gold)] focus:border-transparent outline-none transition-all bg-gray-50 focus:bg-white" />
                  </div>

                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-bold text-gray-700">الأنشطة (عربي)</label>
                    <TagsInput 
                      tags={formData.activitiesAr} 
                      setTags={(tags) => setFormData(prev => ({ ...prev, activitiesAr: tags }))} 
                      placeholder="اضغط Enter لإضافة نشاط عربي جديد" 
                      isRTL={true} 
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-bold text-gray-700">الأنشطة (إنجليزي)</label>
                    <TagsInput 
                      tags={formData.activitiesEn} 
                      setTags={(tags) => setFormData(prev => ({ ...prev, activitiesEn: tags }))} 
                      placeholder="Press Enter to add new English activity" 
                      isRTL={false} 
                    />
                  </div>

                </div>
              </form>
            </div>

            <div className="sticky bottom-0 z-10 p-6 border-t border-gray-100 bg-gray-50/80 backdrop-blur-md rounded-b-3xl flex items-center justify-end gap-3">
              <button 
                type="button" 
                onClick={() => { setIsModalOpen(false); resetForm(); }}
                className="px-6 py-2.5 text-gray-600 font-bold hover:bg-gray-100 rounded-xl transition-colors"
              >
                إلغاء
              </button>
              <button 
                type="submit" 
                form="destinationForm"
                disabled={submitting}
                className="px-8 py-2.5 bg-[var(--luxury-gold)] hover:bg-[#c5a030] text-black font-black rounded-xl shadow-lg shadow-yellow-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {submitting ? <><Loader2 className="w-5 h-5 animate-spin" /> جاري الحفظ...</> : 'حفظ البيانات'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Media Gallery Modal ── */}
      {isGalleryModalOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-900">معرض صور الرحلة الخارجية</h2>
              <button onClick={handleCloseGallery} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                <X className="w-6 h-6 text-gray-500" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 bg-gray-50">
              {/* Add New Media Form */}
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 mb-8">
                <h3 className="font-bold text-gray-900 mb-4">إضافة صورة جديدة</h3>
                <form onSubmit={handleGalleryUpload} className="flex flex-col md:flex-row gap-4 items-end">
                  <div className="flex-1 w-full">
                    <label className="block text-xs font-bold text-gray-500 mb-1">الصورة *</label>
                    <input 
                      type="file" 
                      accept="image/*"
                      onChange={(e) => setMediaFile(e.target.files?.[0] || null)}
                      className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-bold file:bg-[var(--luxury-gold)] file:text-black hover:file:bg-[#c5a030] transition-colors cursor-pointer"
                    />
                  </div>
                  <button 
                    type="submit" 
                    disabled={uploadingMedia || !mediaFile}
                    className="w-full md:w-auto px-8 py-2.5 bg-gray-900 text-white font-bold rounded-xl hover:bg-black transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {uploadingMedia ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                    رفع للصورة
                  </button>
                </form>
              </div>

              {/* Gallery Grid */}
              <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-[var(--luxury-gold)]" />
                الصور الحالية ({gallery.length})
              </h3>
              
              {galleryLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
                </div>
              ) : gallery.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-2xl border border-gray-100 border-dashed">
                  <ImageIcon className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 text-sm">المعرض فارغ حالياً. قم برفع صور للرحلة لتظهر هنا.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {gallery.map((media) => (
                    <div key={media.id} className="group relative aspect-square rounded-2xl overflow-hidden bg-white shadow-sm border border-gray-100">
                      <img 
                        src={getFullImageUrl(media.photoUrl)} 
                        alt={media.title || 'Gallery'} 
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" 
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-3">
                        <button
                          onClick={() => handleMediaDelete(media.id)}
                          className="self-end p-2 bg-red-600/90 text-white rounded-lg hover:bg-red-600 backdrop-blur-sm transition-colors"
                          title="حذف الصورة"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Recycle Bin Modal ── */}
      {showArchive && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl my-8 relative flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between p-6 border-b border-gray-100 bg-white/90 backdrop-blur-md rounded-t-3xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center">
                  <Trash className="w-5 h-5 text-red-500" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900">أرشيف الرحلات المحذوفة</h2>
                  <p className="text-xs text-gray-400 mt-0.5">يمكنك استرجاع أي رحلة محذوفة بضغطة واحدة</p>
                </div>
              </div>
              <button onClick={() => setShowArchive(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                <X className="w-6 h-6 text-gray-500" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto flex-1 custom-scrollbar">
              {archiveLoading ? (
                <div className="flex justify-center items-center py-20">
                  <Loader2 className="w-10 h-10 animate-spin text-[var(--luxury-gold)]" />
                </div>
              ) : deletedDestinations.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mb-4">
                    <CheckCircle className="w-10 h-10 text-green-400" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-700 mb-2">لا توجد رحلات محذوفة</h3>
                  <p className="text-gray-400 text-sm">جميع الرحلات الخارجية نشطة وظاهرة.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {deletedDestinations.map((dest) => (
                    <div key={dest.id} className="flex items-center gap-4 p-4 bg-gray-50 rounded-2xl border border-gray-100 hover:bg-red-50/30 hover:border-red-100 transition-all">
                      {/* Thumbnail */}
                      <div className="w-16 h-16 rounded-xl overflow-hidden bg-gray-200 shrink-0 border border-gray-200">
                        {dest.mainPhoto ? (
                          (/\.(mp4|mov|webm)$/i.test(dest.mainPhoto) || dest.mainPhoto.toLowerCase().includes('/video/')) ? (
                            <video src={getFullImageUrl(dest.mainPhoto)} className="w-full h-full object-cover" muted />
                          ) : (
                            <img src={getFullImageUrl(dest.mainPhoto)} alt={dest.titleAr} className="w-full h-full object-cover" />
                          )
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <ImageIcon className="w-6 h-6 text-gray-300" />
                          </div>
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-gray-800 line-clamp-1">{isRTL ? dest.titleAr : dest.titleEn}</h4>
                        <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">{isRTL ? dest.locationAr : dest.locationEn}</p>
                        <span className="inline-block mt-1 px-2 py-0.5 bg-red-100 text-red-600 text-xs font-bold rounded-full">
                          محذوفة
                        </span>
                      </div>

                      {/* Restore Button */}
                      <button
                        onClick={() => handleRestore(dest.id)}
                        disabled={restoringId === dest.id}
                        className="flex items-center gap-2 px-4 py-2.5 bg-green-600 text-white rounded-xl text-sm font-bold hover:bg-slate-800 hover:shadow-md transition-all disabled:opacity-60 disabled:cursor-not-allowed shrink-0"
                      >
                        {restoringId === dest.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <ArchiveRestore className="w-4 h-4" />
                        )}
                        <span>استرجاع الرحلة</span>
                      </button>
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
