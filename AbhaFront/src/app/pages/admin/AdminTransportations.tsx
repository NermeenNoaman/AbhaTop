import { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { 
  getAllTransportations, 
  getTransportationById,
  createTransportation, 
  updateTransportation, 
  deleteTransportation, 
  TransportationResponseDto, 
  CreateTransportationDto,
  TransportationQueryParameters
} from '../../services/transportationService';

import { Plus, MoreVertical, Edit2, Trash2, X, Image as ImageIcon, Loader2, Search, Filter, ArchiveRestore, Undo2, Car, Users, ToggleLeft, ToggleRight } from 'lucide-react';
import { useAlert } from '../../context/AlertContext';
import { getFullImageUrl } from '../../services/api';

export default function AdminTransportations() {
  const { isRTL } = useLanguage();
  const { showAlert } = useAlert();
  
  // ── Data & Loading ──
  const [items, setItems] = useState<TransportationResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  
  // ── Modal & UI ──
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [activeDropdown, setActiveDropdown] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // ── Filters ──
  const [searchTerm, setSearchTerm] = useState('');
  const [withDriverFilter, setWithDriverFilter] = useState('all');
  const [isAvailableFilter, setIsAvailableFilter] = useState('all');

  const initialFormState: CreateTransportationDto = {
    titleAr: '',
    titleEn: '',
    capacity: 4,
    isWithDriver: false,
    vehcleTypeAr: '',
    vehcleTypeEn: '',
    isAvailable: true,
    isDeleted: false
  };

  const [formData, setFormData] = useState<CreateTransportationDto>(initialFormState);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string>('');

  useEffect(() => {
    fetchTransportations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchTransportations = async () => {
    try {
      setLoading(true);
      const params: TransportationQueryParameters = {
        pageSize: 100 
      };
      
      if (searchTerm) params.searchTerm = searchTerm;
      if (withDriverFilter !== 'all') params.isWithDriver = withDriverFilter === 'true';
      if (isAvailableFilter !== 'all') params.isAvailable = isAvailableFilter === 'true';

      const result = await getAllTransportations(params);
      setItems(result.data);
    } catch (error) {
      console.error('Failed to fetch transportations', error);
      showAlert({
        messageAr: 'حدث خطأ أثناء تحميل وسائل المواصلات.',
        messageEn: 'Failed to fetch transportations.',
        type: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setWithDriverFilter('all');
    setIsAvailableFilter('all');
    fetchTransportations();
  };

  // ── Handlers ──
  const handleOpenModal = (item?: TransportationResponseDto) => {
    if (item) {
      setEditingId(item.id);
      setFormData({
        titleAr: item.titleAr,
        titleEn: item.titleEn,
        capacity: item.capacity,
        isWithDriver: item.isWithDriver,
        vehcleTypeAr: item.vehcleTypeAr || '',
        vehcleTypeEn: item.vehcleTypeEn || '',
        isAvailable: item.isAvailable,
        isDeleted: item.isDeleted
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
        await updateTransportation(editingId, formData, selectedFile);
        showAlert({
          messageAr: 'تم تعديل وسيلة المواصلات بنجاح',
          messageEn: 'Transportation updated successfully',
          type: 'success'
        });
      } else {
        if (!selectedFile) {
           showAlert({
             messageAr: 'يجب اختيار صورة لوسيلة المواصلات',
             messageEn: 'You must select an image for the transportation',
             type: 'error'
           });
           setSubmitting(false);
           return;
        }
        await createTransportation(formData, selectedFile);
        showAlert({
          messageAr: 'تمت إضافة وسيلة المواصلات بنجاح',
          messageEn: 'Transportation added successfully',
          type: 'success'
        });
      }
      await fetchTransportations();
      handleCloseModal();
    } catch (error: any) {
      console.error('Failed to save transportation', error);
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
      messageAr: 'هل أنت متأكد من حذف وسيلة المواصلات هذه؟',
      messageEn: 'Are you sure you want to delete this transportation?',
      type: 'warning',
      showCancel: true,
      onConfirm: async () => {
        try {
          setLoading(true);
          await deleteTransportation(id);
          await fetchTransportations();
        } catch (error) {
          console.error('Failed to delete transportation', error);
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

  return (
    <div className="space-y-6" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100 gap-4">
        <div className="text-right w-full md:w-auto">
          <h1 className="text-2xl font-bold text-[#1e293b] mb-1 font-serif flex items-center gap-2">
            <Car className="w-7 h-7 text-[#d4af37]" />
            إدارة وسائل المواصلات
          </h1>
          <p className="text-gray-500 text-sm">
            إدارة السيارات والحافلات المتاحة للتنقل
          </p>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto flex-col sm:flex-row">
          <button
            onClick={(e) => { e.currentTarget.blur(); handleOpenModal(); }}
            className="flex items-center gap-2 bg-[#d4af37] text-white px-5 py-2.5 rounded-xl font-bold hover:bg-[#b8860b] transition-all shadow-md w-full sm:w-auto justify-center"
          >
            <Plus className="w-5 h-5" />
            <span>إضافة وسيلة جديدة</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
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
                placeholder="اسم السيارة..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:border-[#d4af37] outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-500">مع سائق؟</label>
              <select
                value={withDriverFilter}
                onChange={(e) => setWithDriverFilter(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:border-[#d4af37] outline-none"
              >
                <option value="all">الكل</option>
                <option value="true">مع سائق</option>
                <option value="false">بدون سائق</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-500">حالة التوفر</label>
              <select
                value={isAvailableFilter}
                onChange={(e) => setIsAvailableFilter(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-4 py-2 focus:border-[#d4af37] outline-none"
              >
                <option value="all">الكل</option>
                <option value="true">متاح</option>
                <option value="false">غير متاح</option>
              </select>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={fetchTransportations}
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

      {/* Main Content */}
      {loading ? (
        <div className="flex justify-center items-center py-20">
          <Loader2 className="w-10 h-10 animate-spin text-[#d4af37]" />
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-gray-100">
           <p className="text-gray-500">لا توجد وسائل مواصلات حالياً.</p>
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
                
                <div className="absolute top-3 right-3 flex flex-col gap-2">
                  <span className="bg-[#1e293b]/90 text-white px-2 py-0.5 rounded text-xs font-bold backdrop-blur-sm">
                    {item.vehcleTypeAr}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-xs font-bold backdrop-blur-sm ${item.isAvailable ? 'bg-blue-100/90 text-blue-700' : 'bg-red-100/90 text-red-700'}`}>
                    {item.isAvailable ? 'متاح' : 'غير متاح'}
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
                      onClick={(e) => { e.currentTarget.blur(); handleOpenModal(item); }}
                      className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                    >
                      <Edit2 className="w-4 h-4 text-blue-500" />
                      <span>تعديل</span>
                    </button>
                    <button 
                      onClick={(e) => { e.currentTarget.blur(); handleDelete(item.id); }}
                      className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>حذف</span>
                    </button>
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
                <div className="flex flex-col gap-2 mt-auto border-t pt-3">
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <div className="flex items-center gap-1">
                      <Users className="w-3 h-3 text-[#d4af37]" />
                      <span>السعة: {item.capacity} ركاب</span>
                    </div>
                    <div className="flex items-center gap-1">
                      {item.isWithDriver ? (
                        <span className="text-green-600 font-bold">مع سائق</span>
                      ) : (
                        <span className="text-gray-400">بدون سائق</span>
                      )}
                    </div>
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
                {editingId ? 'تعديل وسيلة المواصلات' : 'إضافة وسيلة مواصلات جديدة'}
              </h2>
              <button onClick={handleCloseModal} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Image Upload */}
                <div className="md:col-span-2 space-y-2">
                  <label className="block text-sm font-bold text-gray-700">صورة السيارة / الحافلة</label>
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
                  <input required name="titleAr" value={formData.titleAr} onChange={handleChange} maxLength={50} className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-[#d4af37] outline-none" />
                  {formData.titleAr.length >= 50 && <span className="text-red-500 text-xs mt-1 block">الحد الأقصى 50 حرف</span>}
                </div>
                
                <div className="space-y-2">
                  <label className="block text-sm font-bold text-gray-700">الاسم (إنجليزي) *</label>
                  <input required name="titleEn" value={formData.titleEn} onChange={handleChange} dir="ltr" maxLength={50} className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-[#d4af37] outline-none" />
                  {formData.titleEn.length >= 50 && <span className="text-red-500 text-xs mt-1 block">Maximum 50 characters</span>}
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-bold text-gray-700">نوع المركبة (عربي)</label>
                  <select name="vehcleTypeAr" value={formData.vehcleTypeAr} onChange={handleChange} className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-[#d4af37] outline-none text-right" required>
                    <option value="">اختر نوع المركبة...</option>
                    <option value="سيدان">سيدان (سيارة صغيرة)</option>
                    <option value="SUV">SUV (سيارة عائلية جبلية)</option>
                    <option value="حافلة صغيرة">حافلة صغيرة (فان)</option>
                    <option value="حافلة">حافلة سياحية (باص)</option>
                  </select>
                </div>
                
                <div className="space-y-2">
                  <label className="block text-sm font-bold text-gray-700">نوع المركبة (إنجليزي)</label>
                  <select name="vehcleTypeEn" value={formData.vehcleTypeEn} onChange={handleChange} dir="ltr" className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-[#d4af37] outline-none text-left" required>
                    <option value="">Select Vehicle Type...</option>
                    <option value="Sedan">Sedan</option>
                    <option value="SUV">SUV (4x4)</option>
                    <option value="Van">Van / Minivan</option>
                    <option value="Bus">Bus / Coach</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-bold text-gray-700">السعة (عدد الركاب) *</label>
                  <input required type="number" name="capacity" value={formData.capacity} onChange={handleChange} className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-[#d4af37] outline-none" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-3 bg-gray-50 p-4 rounded-xl border border-gray-100">
                    <input 
                      type="checkbox" 
                      id="isWithDriver"
                      name="isWithDriver" 
                      checked={formData.isWithDriver} 
                      onChange={(e) => setFormData(prev => ({ ...prev, isWithDriver: e.target.checked }))}
                      className="w-5 h-5 accent-[#d4af37]"
                    />
                    <label htmlFor="isWithDriver" className="font-bold text-[#1e293b] cursor-pointer text-sm">
                      مع سائق
                    </label>
                  </div>

                  <div className="flex items-center gap-3 bg-gray-50 p-4 rounded-xl border border-gray-100">
                    <input 
                      type="checkbox" 
                      id="isAvailable"
                      name="isAvailable" 
                      checked={formData.isAvailable} 
                      onChange={(e) => setFormData(prev => ({ ...prev, isAvailable: e.target.checked }))}
                      className="w-5 h-5 accent-[#d4af37]"
                    />
                    <label htmlFor="isAvailable" className="font-bold text-[#1e293b] cursor-pointer text-sm">
                      متاح حالياً
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-6 border-t">
                <button type="button" onClick={handleCloseModal} className="px-6 py-2.5 rounded-xl font-bold text-gray-600 hover:bg-gray-100 transition-colors">
                  إلغاء
                </button>
                <button disabled={submitting} type="submit" className="px-6 py-2.5 rounded-xl font-bold text-white bg-[#1e293b] hover:bg-[#0f172a] transition-colors flex items-center gap-2">
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingId ? 'حفظ التعديلات' : 'إضافة المواصلات'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
