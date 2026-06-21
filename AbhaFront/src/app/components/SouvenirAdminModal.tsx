import { useState, useEffect } from 'react';
import { X, Loader2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { createSouvenir, updateSouvenir, CreateSouvenirDto, Souvenir } from '../services/souvenirService';

interface SouvenirAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  souvenirToEdit?: Souvenir | null;
  onSuccess: () => void;
}

export function SouvenirAdminModal({ isOpen, onClose, souvenirToEdit, onSuccess }: SouvenirAdminModalProps) {
  const { t, isRTL } = useLanguage();
  const [isLoading, setIsLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string>('');
  
  const [formData, setFormData] = useState<CreateSouvenirDto>({
    titleAr: '',
    titleEn: '',
    price: 0,
    stock: 0,
    typeAr: '',
    typeEn: '',
  });

  const souvenirTypes = [
    { ar: 'هدايا تذكارية', en: 'Souvenirs' },
    { ar: 'حرف محلية', en: 'Local Crafts' },
    { ar: 'منتجات محلية', en: 'Local Products' }
  ];

  useEffect(() => {
    if (souvenirToEdit) {
      setFormData({
        titleAr: souvenirToEdit.titleAr,
        titleEn: souvenirToEdit.titleEn,
        price: souvenirToEdit.price,
        stock: souvenirToEdit.stock,
        typeAr: souvenirToEdit.typeAr,
        typeEn: souvenirToEdit.typeEn,
      });
      setFilePreview(souvenirToEdit.mainImage || '');
    } else {
      setFormData({
        titleAr: '',
        titleEn: '',
        price: 0,
        stock: 0,
        typeAr: '',
        typeEn: '',
      });
      setFilePreview('');
    }
    setSelectedFile(null);
  }, [souvenirToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!souvenirToEdit && !selectedFile) {
      alert(isRTL ? 'يجب اختيار صورة للمنتج' : 'Please select a product image');
      return;
    }
    setIsLoading(true);
    try {
      if (souvenirToEdit) {
        await updateSouvenir(souvenirToEdit.id, formData, selectedFile);
      } else {
        await createSouvenir(formData, selectedFile);
      }
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Failed to save souvenir', error);
      alert(isRTL ? 'حدث خطأ أثناء حفظ المنتج.' : 'Error saving product.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'price' || name === 'stock' ? Number(value) : value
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

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl relative z-10 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-100 sticky top-0 bg-white z-20">
          <h2 className="text-2xl font-bold" style={{ color: '#2d5016', fontFamily: 'var(--font-serif)' }}>
            {souvenirToEdit ? (isRTL ? 'تعديل المنتج' : 'Edit Product') : (isRTL ? 'إضافة منتج جديد' : 'Add New Product')}
          </h2>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 transition-colors">
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700">{isRTL ? 'الاسم (عربي)' : 'Title (Arabic)'}</label>
              <input required type="text" name="titleAr" value={formData.titleAr} onChange={handleChange} className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-[#d4af37]" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700">{isRTL ? 'الاسم (إنجليزي)' : 'Title (English)'}</label>
              <input required type="text" name="titleEn" value={formData.titleEn} onChange={handleChange} className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-[#d4af37]" />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700">{isRTL ? 'نوع المنتج' : 'Product Type'}</label>
            <select 
              required 
              name="typeAr" 
              value={formData.typeAr} 
              onChange={handleTypeChange}
              className={`w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-[#d4af37] ${isRTL ? 'text-right' : ''}`}
            >
              <option value="">{isRTL ? 'اختر النوع...' : 'Select Type...'}</option>
              {souvenirTypes.map((type) => (
                <option key={type.ar} value={type.ar}>
                  {isRTL ? type.ar : type.en}
                </option>
              ))}
            </select>
          </div>

          {/* Image Upload */}
          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700">
              {souvenirToEdit 
                ? (isRTL ? 'تحميل صورة جديدة (اختياري)' : 'Upload new image (optional)') 
                : (isRTL ? 'صورة المنتج *' : 'Product Image *')}
            </label>
            <input 
              type="file" 
              accept="image/*" 
              onChange={handleFileUpload} 
              className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-[#d4af37] file:mr-4 file:py-1.5 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-bold file:bg-[#d4af37] file:text-black cursor-pointer" 
            />
            {filePreview && (
              <div className="mt-3 rounded-xl overflow-hidden border border-gray-200 w-28 h-28 relative group">
                <img src={filePreview} alt="Preview" className="w-full h-full object-cover" />
                <button 
                  type="button" 
                  onClick={() => { setSelectedFile(null); setFilePreview(''); }} 
                  className="absolute inset-0 bg-black/50 text-white text-xs font-bold flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  {isRTL ? 'إزالة' : 'Remove'}
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700">{isRTL ? 'السعر' : 'Price'}</label>
              <input required type="number" min="0" name="price" value={formData.price} onChange={handleChange} className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-[#d4af37]" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700">{isRTL ? 'الكمية' : 'Stock'}</label>
              <input required type="number" min="0" name="stock" value={formData.stock} onChange={handleChange} className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:border-[#d4af37]" />
            </div>
          </div>



          <div className="pt-4 flex justify-end gap-3 sticky bottom-0 bg-white">
            <button type="button" onClick={onClose} className="px-6 py-3 rounded-xl border border-gray-200 font-bold hover:bg-gray-50 transition-colors">
              {isRTL ? 'إلغاء' : 'Cancel'}
            </button>
            <button type="submit" disabled={isLoading} className="px-8 py-3 rounded-xl text-white font-bold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-70" style={{ backgroundColor: '#d4af37' }}>
              {isLoading && <Loader2 className="w-5 h-5 animate-spin" />}
              {isRTL ? 'حفظ المنتج' : 'Save Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
