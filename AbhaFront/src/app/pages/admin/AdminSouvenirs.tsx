import { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { getAllSouvenirs, getDeletedSouvenirs, createSouvenir, updateSouvenir, deleteSouvenir, restoreSouvenir, Souvenir, CreateSouvenirDto } from '../../services/souvenirService';
import { Plus, MoreVertical, Edit2, Trash2, X, Image as ImageIcon, Loader2, RotateCcw, Archive } from 'lucide-react';
import { getFullImageUrl, isDeadImagePath } from '../../services/api';

/** Local placeholder shown whenever a souvenir has no valid image. */
const PLACEHOLDER_IMG = '/logo-icon.webp';

export default function AdminSouvenirs() {
  const [souvenirs, setSouvenirs] = useState<Souvenir[]>([]);
  const [deletedSouvenirs, setDeletedSouvenirs] = useState<Souvenir[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [activeDropdown, setActiveDropdown] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showDeleted, setShowDeleted] = useState(false);

  // File upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string>('');

  const initialFormState: CreateSouvenirDto = {
    titleAr: '',
    titleEn: '',
    price: 0,
    stock: 0,
    typeAr: '',
    typeEn: '',
  };

  const souvenirTypes = [
    { ar: 'هدايا تذكارية', en: 'Souvenirs' },
    { ar: 'حرف محلية', en: 'Local Crafts' },
    { ar: 'منتجات محلية', en: 'Local Products' }
  ];

  const [formData, setFormData] = useState<CreateSouvenirDto>(initialFormState);

  useEffect(() => {
    fetchSouvenirs();
  }, []);

  const fetchSouvenirs = async () => {
    try {
      setLoading(true);
      const [active, deleted] = await Promise.all([
        getAllSouvenirs(),
        getDeletedSouvenirs().catch(() => [] as Souvenir[])
      ]);
      setSouvenirs(active);
      setDeletedSouvenirs(deleted);
    } catch (error) {
      console.error('Failed to fetch souvenirs', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (souvenir?: Souvenir) => {
    if (souvenir) {
      setEditingId(souvenir.id);
      setFormData({
        titleAr: souvenir.titleAr,
        titleEn: souvenir.titleEn,
        price: souvenir.price,
        stock: souvenir.stock,
        typeAr: souvenir.typeAr,
        typeEn: souvenir.typeEn,
      });
      setFilePreview(souvenir.mainImage || '');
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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? Number(value) : value
    }));
  };

  const handleTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedAr = e.target.value;
    const selectedEn = souvenirTypes.find(t => t.ar === selectedAr)?.en || '';
    setFormData(prev => ({
      ...prev,
      typeAr: selectedAr,
      typeEn: selectedEn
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
        await updateSouvenir(editingId, formData, selectedFile);
        window.alert('تم تعديل المنتج بنجاح');
      } else {
        if (!selectedFile) {
          window.alert('يجب اختيار صورة للمنتج');
          setSubmitting(false);
          return;
        }
        await createSouvenir(formData, selectedFile);
        window.alert('تمت إضافة المنتج بنجاح');
      }
      await fetchSouvenirs();
      handleCloseModal();
    } catch (error: any) {
      console.error('Failed to save souvenir', error);
      const errorMsg = error.response?.data?.message || error.response?.data?.title || error.message || 'حدث خطأ غير معروف';
      window.alert('فشل الحفظ: ' + errorMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('هل أنت متأكد من حذف هذا العنصر؟')) {
      try {
        setLoading(true);
        await deleteSouvenir(id);
        await fetchSouvenirs();
      } catch (error) {
        console.error('Failed to delete souvenir', error);
        setLoading(false);
      }
    }
    setActiveDropdown(null);
  };

  const handleRestore = async (id: number) => {
    if (window.confirm('هل تريد استعادة هذا المنتج؟')) {
      try {
        setLoading(true);
        await restoreSouvenir(id);
        await fetchSouvenirs();
      } catch (error) {
        console.error('Failed to restore souvenir', error);
        setLoading(false);
      }
    }
  };

  // Filter out deleted IDs from the active list so products don't appear in both
  const deletedIds = new Set(deletedSouvenirs.map(s => s.id));
  const activeSouvenirs = souvenirs.filter(s => !deletedIds.has(s.id));
  const displayList = showDeleted ? deletedSouvenirs : activeSouvenirs;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-1 font-serif">
            متجر الهدايا التذكارية
          </h1>
          <p className="text-gray-500 text-sm">
            إدارة المنتجات والهدايا التذكارية
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Toggle Active / Deleted */}
          <button
            onClick={() => setShowDeleted(!showDeleted)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition-all border ${
              showDeleted
                ? 'bg-red-50 text-red-600 border-red-200'
                : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
            }`}
          >
            <Archive className="w-4 h-4" />
            <span>{showDeleted ? 'المنتجات المحذوفة' : 'المحذوفات'} ({deletedSouvenirs.length})</span>
          </button>

          {!showDeleted && (
            <button
              onClick={() => handleOpenModal()}
              className="flex items-center gap-2 bg-[var(--luxury-gold)] text-black px-5 py-2.5 rounded-xl font-bold hover:scale-105 transition-all shadow-md"
            >
              <Plus className="w-5 h-5" />
              <span>إضافة منتج جديد</span>
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-20">
          <Loader2 className="w-10 h-10 animate-spin text-[var(--luxury-gold)]" />
        </div>
      ) : displayList.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <p className="text-lg">{showDeleted ? 'لا توجد منتجات محذوفة' : 'لا توجد منتجات حالياً'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {displayList.map(souvenir => (
            <div key={souvenir.id} className={`bg-white rounded-2xl shadow-sm border hover:shadow-lg transition-all group relative ${showDeleted ? 'border-red-200 opacity-75' : 'border-gray-100'}`}>
              
              {/* Image Section */}
              <div className="relative h-48 bg-gray-100 flex items-center justify-center overflow-hidden rounded-t-2xl">
                {!isDeadImagePath(souvenir.mainImage) && souvenir.mainImage?.toLowerCase().match(/\.(mp4|webm|ogg|mov)$/) ? (
                  <video
                    src={getFullImageUrl(souvenir.mainImage)}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    muted autoPlay loop playsInline
                  />
                ) : (
                  <img
                    src={isDeadImagePath(souvenir.mainImage) ? PLACEHOLDER_IMG : getFullImageUrl(souvenir.mainImage)}
                    alt={souvenir.titleAr}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    onError={(e) => { (e.currentTarget as HTMLImageElement).src = PLACEHOLDER_IMG; }}
                  />
                )}
                
                <div className="absolute bottom-3 left-3 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-lg font-bold text-[var(--luxury-gold)] shadow-sm text-sm">
                  {souvenir.price} SAR
                </div>
              </div>
              
              {/* 3 Dots Menu (for active products) */}
              {!showDeleted && (
                <div className="absolute top-3 left-3 z-20">
                  <button 
                    onClick={() => setActiveDropdown(activeDropdown === souvenir.id ? null : souvenir.id)}
                    className="p-1.5 bg-white/90 backdrop-blur-sm rounded-lg text-gray-700 hover:text-black hover:bg-white shadow-sm transition-all"
                  >
                    <MoreVertical className="w-5 h-5" />
                  </button>
                  
                  {activeDropdown === souvenir.id && (
                    <div className={`absolute top-full mt-1 left-0 w-36 bg-white rounded-xl shadow-xl border border-gray-100 py-1 z-30 overflow-hidden`}>
                      <button 
                        onClick={() => handleOpenModal(souvenir)}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                      >
                        <Edit2 className="w-4 h-4 text-blue-500" />
                        <span>تعديل</span>
                      </button>
                      <button 
                        onClick={() => handleDelete(souvenir.id)}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>حذف</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Restore button (for deleted products) */}
              {showDeleted && (
                <div className="absolute top-3 left-3 z-20">
                  <button
                    onClick={() => handleRestore(souvenir.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-green-500 text-white rounded-lg text-sm font-bold hover:bg-green-600 transition-all shadow-md"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>استعادة</span>
                  </button>
                </div>
              )}
              
              {/* Content Section */}
              <div className="p-5">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-bold text-gray-900 line-clamp-1">
                    {souvenir.titleAr}
                  </h3>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">
                    المخزون: <strong className={`font-bold ${souvenir.stock > 10 ? 'text-green-600' : 'text-red-500'}`}>{souvenir.stock}</strong>
                  </span>
                  <span className="bg-gray-100 text-gray-600 px-2.5 py-1 rounded-md text-xs font-medium">
                    {souvenir.typeAr}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="flex justify-between items-center p-6 border-b border-gray-100 bg-gray-50">
              <h2 className="text-xl font-bold text-gray-900 font-serif">
                {editingId ? 'تعديل المنتج' : 'إضافة منتج جديد'}
              </h2>
              <button 
                onClick={handleCloseModal}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded-full transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6">
              <form id="souvenirForm" onSubmit={handleSubmit} className="space-y-6">
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Titles */}
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">العنوان بالعربية (Title AR) *</label>
                    <input required type="text" name="titleAr" value={formData.titleAr} onChange={handleChange} maxLength={50} className="w-full border border-gray-300 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-[var(--luxury-gold)] focus:border-transparent outline-none" />
                    {formData.titleAr.length >= 50 && <span className="text-red-500 text-xs mt-1 block">الحد الأقصى 50 حرف</span>}
                  </div>
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">Title (EN) *</label>
                    <input required type="text" name="titleEn" value={formData.titleEn} onChange={handleChange} maxLength={50} className="w-full border border-gray-300 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-[var(--luxury-gold)] focus:border-transparent outline-none" dir="ltr" />
                    {formData.titleEn.length >= 50 && <span className="text-red-500 text-xs mt-1 block">Maximum 50 characters</span>}
                  </div>

                  {/* Type Selection */}
                  <div className="md:col-span-2 space-y-2">
                    <label className="block text-sm font-medium text-gray-700">نوع المنتج (Product Type) *</label>
                    <select 
                      required 
                      name="typeAr" 
                      value={formData.typeAr} 
                      onChange={handleTypeChange}
                      className="w-full border border-gray-300 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-[var(--luxury-gold)] focus:border-transparent outline-none bg-white"
                    >
                      <option value="">اختر النوع...</option>
                      {souvenirTypes.map((type) => (
                        <option key={type.ar} value={type.ar}>
                          {type.ar} / {type.en}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Price & Stock */}
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">السعر (Price) *</label>
                    <input required type="number" step="0.01" min="0" name="price" value={formData.price} onChange={handleChange} className="w-full border border-gray-300 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-[var(--luxury-gold)] focus:border-transparent outline-none" dir="ltr" />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">المخزون (Stock) *</label>
                    <input required type="number" min="0" name="stock" value={formData.stock} onChange={handleChange} className="w-full border border-gray-300 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-[var(--luxury-gold)] focus:border-transparent outline-none" dir="ltr" />
                  </div>
                </div>



                {/* Image Upload */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    {editingId ? 'تحميل صورة جديدة (اختياري)' : 'تحميل صورة المنتج *'}
                  </label>
                  <input 
                    type="file" 
                    accept="image/*" 
                    onChange={handleFileUpload} 
                    className="w-full border border-gray-300 rounded-xl px-4 py-2 focus:ring-2 focus:ring-[var(--luxury-gold)] focus:border-transparent outline-none file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-bold file:bg-[var(--luxury-gold)] file:text-black hover:file:bg-[#b8952b] cursor-pointer" 
                    dir="ltr" 
                  />
                  {filePreview && (
                    <div className="mt-4 rounded-xl overflow-hidden border border-gray-200 w-32 h-32 relative group bg-black">
                      {(selectedFile?.type?.startsWith('video/') || filePreview.toLowerCase().match(/\.(mp4|webm|ogg|mov)$/)) ? (
                        <video src={getFullImageUrl(filePreview)} className="w-full h-full object-contain" muted autoPlay loop playsInline />
                      ) : (
                        <img
                          src={isDeadImagePath(filePreview) ? PLACEHOLDER_IMG : getFullImageUrl(filePreview)}
                          alt="Preview"
                          className="w-full h-full object-cover"
                          onError={(e) => { (e.currentTarget as HTMLImageElement).src = PLACEHOLDER_IMG; }}
                        />
                      )}
                      <button 
                        type="button" 
                        onClick={() => { setSelectedFile(null); setFilePreview(''); }} 
                        className="absolute inset-0 bg-black/50 text-white font-bold flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        إزالة
                      </button>
                    </div>
                  )}
                </div>

              </form>
            </div>
            
            <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
              <button 
                type="button" 
                onClick={handleCloseModal}
                className="px-6 py-2.5 rounded-xl text-gray-700 font-medium hover:bg-gray-200 transition-colors"
              >
                إلغاء
              </button>
              <button 
                type="submit" 
                form="souvenirForm"
                disabled={submitting}
                className="px-6 py-2.5 rounded-xl bg-[#1e293b] text-white font-bold hover:shadow-lg hover:scale-105 transition-all disabled:opacity-70 disabled:hover:scale-100 flex items-center gap-2"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                حفظ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
