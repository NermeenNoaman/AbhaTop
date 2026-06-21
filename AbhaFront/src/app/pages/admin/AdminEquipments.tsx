import { useState, useEffect, useCallback } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { 
  getAllEquipments, 
  getEquipmentById,
  createEquipment, 
  updateEquipment, 
  deleteEquipment, 
  getDeletedEquipments,
  restoreEquipment,
  EquipmentResponseDto, 
  CreateEquipmentDto,
  EquipmentQueryParameters
} from '../../services/equipmentService';

import { Plus, MoreVertical, Edit2, Trash2, X, Image as ImageIcon, Loader2, Search, Filter, ArchiveRestore, Undo2, Wrench, ShieldCheck, Clock } from 'lucide-react';
import { useAlert } from '../../context/AlertContext';
import { getFullImageUrl } from '../../services/api';

export default function AdminEquipments() {
  const { isRTL } = useLanguage();
  const { showAlert } = useAlert();
  
  // ── Data & Loading ──
  const [items, setItems] = useState<EquipmentResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDeleted, setShowDeleted] = useState(false);
  
  // ── Modal & UI ──
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [activeDropdown, setActiveDropdown] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // ── Filters ──
  const [searchTerm, setSearchTerm] = useState('');
  const [usingTypeFilter, setUsingTypeFilter] = useState('all');
  const [isActiveFilter, setIsActiveFilter] = useState('all');

  const initialFormState: CreateEquipmentDto = {
    titleAr: '',
    titleEn: '',
    shortDescriptionAr: '',
    shortDescriptionEn: '',
    usingTypeAr: '',
    usingTypeEn: '',
    hourlyRate: 0,
    dailyRate: 0,
    insuranceAmount: 0,
    isActive: true
  };

  const [formData, setFormData] = useState<CreateEquipmentDto>(initialFormState);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string>('');

  // ─── Fetch (accepts explicit params to avoid stale-closure freezes after edit) ─
  const fetchEquipments = useCallback(async (
    opts: { search?: string; useType?: string; active?: string; deleted?: boolean } = {}
  ) => {
    const search  = opts.search  !== undefined ? opts.search  : searchTerm;
    const useType = opts.useType !== undefined ? opts.useType : usingTypeFilter;
    const active  = opts.active  !== undefined ? opts.active  : isActiveFilter;
    const deleted = opts.deleted !== undefined ? opts.deleted : showDeleted;
    try {
      setLoading(true);
      if (deleted) {
        const result = await getDeletedEquipments();
        setItems(result);
      } else {
        // Build query params — matches backend FromQuery EquipmentQueryParameters
        const params: EquipmentQueryParameters = { pageSize: 100 };
        if (search.trim())     params.searchTerm = search.trim();
        if (useType !== 'all') params.usingType  = useType;
        if (active  !== 'all') params.isActive   = active === 'true';

        const result = await getAllEquipments(params);
        setItems(result.data);
      }
    } catch (error) {
      console.error('Failed to fetch equipments', error);
      showAlert({
        messageAr: 'حدث خطأ أثناء تحميل المعدات.',
        messageEn: 'Failed to fetch equipments.',
        type: 'error'
      });
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showDeleted, searchTerm, usingTypeFilter, isActiveFilter]);

  // ─── Live filter debounce (300 ms) — instant for deleted-view toggle ──────────
  useEffect(() => {
    if (showDeleted) {
      fetchEquipments({ deleted: true });
      return;
    }
    const timer = setTimeout(() => {
      fetchEquipments({ search: searchTerm, useType: usingTypeFilter, active: isActiveFilter });
    }, 300);
    return () => clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showDeleted, searchTerm, usingTypeFilter, isActiveFilter]);

  const handleResetFilters = () => {
    setSearchTerm('');
    setUsingTypeFilter('all');
    setIsActiveFilter('all');
    // Pass reset values directly — React state updates are async
    fetchEquipments({ search: '', useType: 'all', active: 'all' });
  };

  // ── Handlers ──
  const handleOpenModal = (item?: EquipmentResponseDto) => {
    if (item) {
      setEditingId(item.id);
      setFormData({
        titleAr: item.titleAr,
        titleEn: item.titleEn,
        shortDescriptionAr: item.shortDescriptionAr,
        shortDescriptionEn: item.shortDescriptionEn || '',
        usingTypeAr: item.usingTypeAr || '',
        usingTypeEn: item.usingTypeEn || '',
        hourlyRate: item.hourlyRate || 0,
        dailyRate: item.dailyRate || 0,
        insuranceAmount: item.insuranceAmount,
        isActive: item.isActive
      });
      setFilePreview(item.mainImage || '');
    } else {
      setEditingId(null);
      setFormData(initialFormState);
      setFilePreview('');
    }
    setSelectedFile(null);
    setIsModalOpen(true);
    setActiveDropdown(null);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setFormData(initialFormState);
    setSelectedFile(null);
    setFilePreview('');
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' 
        ? Number(value) 
        : (type === 'checkbox' ? (e.target as HTMLInputElement).checked : value)
    }));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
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
        await updateEquipment(editingId, formData, selectedFile);
        showAlert({
          messageAr: 'تم تعديل المعدات بنجاح',
          messageEn: 'Equipment updated successfully',
          type: 'success'
        });
      } else {
        if (!selectedFile) {
           showAlert({
             messageAr: 'يجب اختيار صورة للمعدات',
             messageEn: 'You must select an image for the equipment',
             type: 'error'
           });
           setSubmitting(false);
           return;
        }
        await createEquipment(formData, selectedFile);
        showAlert({
          messageAr: 'تمت إضافة المعدات بنجاح',
          messageEn: 'Equipment added successfully',
          type: 'success'
        });
      }
      // Pass current filter values explicitly — avoids stale closure after edit
      await fetchEquipments({ search: searchTerm, useType: usingTypeFilter, active: isActiveFilter });
      handleCloseModal();
    } catch (error: any) {
      console.error('Failed to save equipment', error);
      const errorMsg = error.response?.data?.message || error.message || 'حدث خطأ غير معروف';
      showAlert({
        titleAr: 'خطأ في الحفظ',
        titleEn: 'Save Error',
        messageAr: `فشل الحفظ: ${errorMsg}`,
        messageEn: `Failed to save: ${errorMsg}`,
        type: 'error'
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    showAlert({
      titleAr: 'تأكيد الحذف',
      titleEn: 'Confirm Delete',
      messageAr: 'هل أنت متأكد من حذف هذه المعدات؟',
      messageEn: 'Are you sure you want to delete this equipment?',
      type: 'warning',
      showCancel: true,
      onConfirm: async () => {
        try {
          setLoading(true);
          await deleteEquipment(id);
          await fetchEquipments();
        } catch (error) {
          console.error('Failed to delete equipment', error);
          showAlert({
            messageAr: 'فشل الحذف.',
            messageEn: 'Delete failed.',
            type: 'error'
          });
          setLoading(false);
        }
      }
    });
    setActiveDropdown(null);
  };

  const handleRestore = async (id: number) => {
    showAlert({
      titleAr: 'تأكيد الاسترجاع',
      titleEn: 'Confirm Restore',
      messageAr: 'هل أنت متأكد من استرجاع هذه المعدات؟',
      messageEn: 'Are you sure you want to restore this equipment?',
      type: 'info',
      showCancel: true,
      onConfirm: async () => {
        try {
          setLoading(true);
          await restoreEquipment(id);
          await fetchEquipments();
        } catch (error) {
          console.error('Failed to restore equipment', error);
          showAlert({
            messageAr: 'فشل الاسترجاع.',
            messageEn: 'Restore failed.',
            type: 'error'
          });
          setLoading(false);
        }
      }
    });
    setActiveDropdown(null);
  };

  return (
    <div className="space-y-6" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100 gap-4">
        <div className="text-right w-full md:w-auto">
          <h1 className="text-2xl font-bold text-[#1e293b] mb-1 font-serif flex items-center gap-2">
            <Wrench className="w-7 h-7 text-[#d4af37]" />
            {showDeleted ? 'المعدات المحذوفة' : 'إدارة المعدات والتجهيزات'}
          </h1>
          <p className="text-gray-500 text-sm">
            {showDeleted ? 'عرض واسترجاع المعدات التي تم حذفها' : 'أضف، عدّل، أو احذف المعدات المتاحة للتأجير'}
          </p>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto flex-col sm:flex-row">
          <button
            onClick={() => setShowDeleted(!showDeleted)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold transition-all shadow-md w-full sm:w-auto justify-center border-2 ${showDeleted ? 'bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-200' : 'bg-red-50 text-red-600 border-red-100 hover:bg-red-100'}`}
          >
            <ArchiveRestore className="w-5 h-5" />
            <span>{showDeleted ? 'عرض المعدات النشطة' : 'سلة المحذوفات'}</span>
          </button>
          {!showDeleted && (
            <button
              onClick={() => handleOpenModal()}
              className="flex items-center gap-2 bg-[#d4af37] text-white px-5 py-2.5 rounded-xl font-bold hover:bg-[#b8860b] transition-all shadow-md w-full sm:w-auto justify-center"
            >
              <Plus className="w-5 h-5" />
              <span>إضافة معدات جديدة</span>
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
                placeholder="اسم المعدات..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:border-[#d4af37] outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-500">نوع الاستخدام</label>
              <select
                value={usingTypeFilter}
                onChange={(e) => setUsingTypeFilter(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:border-[#d4af37] outline-none"
              >
                <option value="all">الكل</option>
                <option value="تخييم">تخييم</option>
                <option value="هايكنج">هايكنج</option>
                <option value="تصوير">تصوير</option>
                <option value="سلامة">سلامة</option>
                <option value="تنزه">تنزه</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-500">حالة التنشيط</label>
              <select
                value={isActiveFilter}
                onChange={(e) => setIsActiveFilter(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:border-[#d4af37] outline-none"
              >
                <option value="all">الكل</option>
                <option value="true">نشط</option>
                <option value="false">غير نشط</option>
              </select>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={fetchEquipments}
                className="flex-1 bg-[#1e293b] text-white rounded-lg py-2 font-bold hover:bg-[#0f172a] transition flex justify-center items-center gap-2"
              >
                <Search className="w-4 h-4" />
                بحث
              </button>
              <button 
                onClick={handleResetFilters}
                className="flex-1 bg-gray-100 text-gray-700 rounded-lg py-2 font-bold hover:bg-gray-200 transition"
              >
                تحديث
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
      ) : items.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-gray-100">
           <p className="text-gray-500">لا توجد معدات حالياً.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {items.map(item => (
            <div key={item.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-lg transition-all group relative flex flex-col">
              
              {/* Image Section */}
              <div className="relative h-48 bg-gray-100 flex items-center justify-center overflow-hidden rounded-t-2xl flex-shrink-0">
                {item.mainImage ? (
                  item.mainImage.toLowerCase().match(/\.(mp4|webm|ogg|mov)$/) ? (
                    <video src={getFullImageUrl(item.mainImage)} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" muted autoPlay loop playsInline />
                  ) : (
                    <img src={getFullImageUrl(item.mainImage)} alt={item.titleAr} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  )
                ) : (
                  <ImageIcon className="w-12 h-12 text-gray-300" />
                )}
                
                <div className="absolute bottom-3 left-3 flex flex-col gap-1">
                  {item.hourlyRate !== undefined && (
                     <div className="bg-white/90 backdrop-blur-sm px-2 py-0.5 rounded font-bold text-[#1e293b] shadow-sm text-[10px]">
                       {item.hourlyRate} SAR / ساعة
                     </div>
                  )}
                  {item.dailyRate !== undefined && (
                     <div className="bg-[#d4af37]/90 backdrop-blur-sm px-2 py-0.5 rounded font-bold text-white shadow-sm text-[10px]">
                       {item.dailyRate} SAR / يوم
                     </div>
                  )}
                </div>

                <div className="absolute top-3 right-3 flex flex-col gap-2">
                  <span className="bg-green-100/90 text-slate-800 px-2 py-0.5 rounded text-xs font-bold backdrop-blur-sm">
                    {item.usingTypeAr}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-xs font-bold backdrop-blur-sm ${item.isActive ? 'bg-blue-100/90 text-blue-700' : 'bg-red-100/90 text-red-700'}`}>
                    {item.isActive ? 'نشط' : 'غير نشط'}
                  </span>
                </div>
              </div>
              
              {/* 3 Dots Menu */}
              <div className="absolute top-3 left-3 z-20">
                <button 
                  onClick={() => setActiveDropdown(activeDropdown === item.id ? null : item.id)}
                  className="p-1.5 bg-white/90 backdrop-blur-sm rounded-lg text-gray-700 hover:text-black hover:bg-white shadow-sm transition-all"
                >
                  <MoreVertical className="w-5 h-5" />
                </button>
                
                {activeDropdown === item.id && (
                  <div className={`absolute top-full mt-1 left-0 w-36 bg-white rounded-xl shadow-xl border border-gray-100 py-1 z-30 overflow-hidden`}>
                    <button 
                      onClick={() => handleOpenModal(item)}
                      className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                    >
                      <Edit2 className="w-4 h-4 text-blue-500" />
                      <span>تعديل</span>
                    </button>
                    {showDeleted ? (
                      <button 
                        onClick={() => handleRestore(item.id)}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-green-600 hover:bg-green-50 transition-colors"
                      >
                        <Undo2 className="w-4 h-4" />
                        <span>استرجاع</span>
                      </button>
                    ) : (
                      <button 
                        onClick={() => handleDelete(item.id)}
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
                    {item.titleAr}
                  </h3>
                </div>
                <p className="text-gray-500 text-sm line-clamp-2 mb-4 flex-1">
                  {item.shortDescriptionAr}
                </p>
                <div className="flex items-center justify-between text-xs text-gray-400 border-t pt-3">
                  <div className="flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-[#d4af37]" />
                    <span>تأمين: {item.insuranceAmount} SAR</span>
                  </div>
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
                {editingId ? 'تعديل المعدات' : 'إضافة معدات جديدة'}
              </h2>
              <button onClick={handleCloseModal} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Image Upload */}
                <div className="md:col-span-2 space-y-2">
                  <label className="block text-sm font-bold text-gray-700">صورة المعدات</label>
                  <div className="border-2 border-dashed border-gray-300 rounded-xl p-4 text-center hover:bg-gray-50 transition-colors">
                    {filePreview ? (
                      <div className="relative w-full h-48 rounded-lg overflow-hidden group bg-black">
                        {(selectedFile?.type?.startsWith('video/') || filePreview.toLowerCase().match(/\.(mp4|webm|ogg|mov)$/)) ? (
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
                        <span className="text-gray-500 text-sm">اضغط لرفع الصورة</span>
                        <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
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
                  <input required name="titleEn" value={formData.titleEn} onChange={handleChange} dir="ltr" maxLength={100} className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-[#d4af37] outline-none" />
                  {formData.titleEn.length >= 100 && <span className="text-red-500 text-xs mt-1 block">Maximum 100 characters</span>}
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-bold text-gray-700">نوع الاستخدام (عربي) *</label>
                  <select required name="usingTypeAr" value={formData.usingTypeAr} onChange={handleChange} className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-[#d4af37] outline-none">
                    <option value="">اختر الفئة...</option>
                    <option value="تخييم">تخييم</option>
                    <option value="هايكنج">هايكنج</option>
                    <option value="تصوير">تصوير</option>
                    <option value="سلامة">سلامة</option>
                    <option value="تنزه">تنزه</option>
                  </select>
                </div>
                
                <div className="space-y-2">
                  <label className="block text-sm font-bold text-gray-700">نوع الاستخدام (إنجليزي) *</label>
                  <select required name="usingTypeEn" value={formData.usingTypeEn} onChange={handleChange} dir="ltr" className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-[#d4af37] outline-none">
                    <option value="">Select Category...</option>
                    <option value="Camping">Camping</option>
                    <option value="Hiking">Hiking</option>
                    <option value="Photography">Photography</option>
                    <option value="Safety">Safety</option>
                    <option value="Picnic">Picnic</option>
                  </select>
                </div>

                <div className="md:col-span-2 space-y-2">
                  <label className="block text-sm font-bold text-gray-700">وصف مختصر (عربي) *</label>
                  <textarea required name="shortDescriptionAr" value={formData.shortDescriptionAr} onChange={handleChange} rows={2} className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-[#d4af37] outline-none" />
                </div>

                <div className="md:col-span-2 space-y-2">
                  <label className="block text-sm font-bold text-gray-700">وصف مختصر (إنجليزي)</label>
                  <textarea name="shortDescriptionEn" value={formData.shortDescriptionEn} onChange={handleChange} dir="ltr" rows={2} className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-[#d4af37] outline-none" />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-bold text-gray-700">السعر بالساعة (SAR)</label>
                  <input type="number" step="0.01" name="hourlyRate" value={formData.hourlyRate} onChange={handleChange} className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-[#d4af37] outline-none" />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-bold text-gray-700">السعر باليوم (SAR)</label>
                  <input type="number" step="0.01" name="dailyRate" value={formData.dailyRate} onChange={handleChange} className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-[#d4af37] outline-none" />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-bold text-gray-700">مبلغ التأمين المسترد (SAR) *</label>
                  <input required type="number" step="0.01" name="insuranceAmount" value={formData.insuranceAmount} onChange={handleChange} className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-[#d4af37] outline-none" />
                </div>

                <div className="flex items-center gap-3 bg-gray-50 p-4 rounded-xl border border-gray-100 self-end">
                  <input 
                    type="checkbox" 
                    id="isActive"
                    name="isActive" 
                    checked={formData.isActive} 
                    onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
                    className="w-5 h-5 accent-[#d4af37]"
                  />
                  <label htmlFor="isActive" className="font-bold text-[#1e293b] cursor-pointer">
                    تنشيط المعدات (Is Active)
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-6 border-t">
                <button type="button" onClick={handleCloseModal} className="px-6 py-2.5 rounded-xl font-bold text-gray-600 hover:bg-gray-100 transition-colors">
                  إلغاء
                </button>
                <button disabled={submitting} type="submit" className="px-6 py-2.5 rounded-xl font-bold text-white bg-[#1e293b] hover:bg-[#0f172a] transition-colors flex items-center gap-2">
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingId ? 'حفظ التعديلات' : 'إضافة المعدات'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
