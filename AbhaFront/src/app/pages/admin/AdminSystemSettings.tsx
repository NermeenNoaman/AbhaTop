import { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { systemSettingsService, SystemSettings } from '../../services/systemSettingsService';
import { Save, Loader2, Percent, Monitor, FileVideo, ImageIcon, AlertCircle, CreditCard, ToggleLeft, ToggleRight } from 'lucide-react';
import { getFullImageUrl } from '../../services/api';

export default function AdminSystemSettings() {
  const { t, isRTL } = useLanguage();
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [previewReady, setPreviewReady] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string>('');

  useEffect(() => {
    // Load from cache first for instant UI
    const cached = systemSettingsService.getCachedSettings();
    if (cached) {
      setSettings(cached);
      setFilePreview(cached.startScreen);
      setLoading(false);
    }
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const data = await systemSettingsService.getSettings();
      setSettings(data);
      setFilePreview(data.startScreen);
    } catch (error) {
      console.error('Failed to fetch settings', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    if (!settings) return;
    setSettings({
      ...settings,
      [name]: type === 'checkbox' ? checked : (name.includes('Rate') || name.includes('Percentage') || name.includes('Fee') ? Number(value) : value)
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !settings) return;

    setSelectedFile(file);
    setFilePreview(URL.createObjectURL(file));

    try {
      setUploading(true);
      const updatedSettings = await systemSettingsService.updateStartScreenMedia(file);
      setSettings(updatedSettings);
      window.alert(isRTL ? 'تم رفع وحفظ الوسائط بنجاح' : 'Media uploaded and saved successfully');
    } catch (error) {
      console.error('Failed to upload media', error);
      window.alert(isRTL ? 'فشل رفع الوسائط' : 'Failed to upload media');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;

    try {
      setSubmitting(true);
      const updatedSettings = await systemSettingsService.updateSettings(settings.id, settings);
      setSettings(updatedSettings);
      window.alert(isRTL ? 'تم حفظ الإعدادات بنجاح' : 'Settings saved successfully');
    } catch (error) {
      console.error('Failed to update settings', error);
      window.alert(isRTL ? 'فشل حفظ الإعدادات' : 'Failed to save settings');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <Loader2 className="w-10 h-10 animate-spin text-[var(--luxury-gold)]" />
      </div>
    );
  }

  if (!settings) return <div>No settings found.</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-8" dir="rtl">
      {/* Header */}
      <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
        <h1 className="text-3xl font-black text-gray-900 mb-2 font-serif">إعدادات النظام</h1>
        <p className="text-gray-500 font-medium">تحكم في نسب العمولات، الضرائب، والوسائط الترحيبية للموقع</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Financial Settings */}
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 space-y-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
              <Percent className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-gray-900">الإعدادات المالية</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-3">
              <label className="block text-sm font-bold text-gray-700">نسبة عمولة الموقع (%)</label>
              <div className="relative">
                <input 
                  type="number" 
                  name="commissionRate" 
                  value={settings.commissionRate} 
                  onChange={handleInputChange}
                  className="w-full border-2 border-gray-100 rounded-2xl px-5 py-4 focus:ring-2 focus:ring-[var(--luxury-gold)] focus:border-transparent outline-none font-bold text-lg transition-all"
                />
                <div className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 font-bold">%</div>
              </div>
              <p className="text-xs text-gray-400">هذه النسبة يتم خصمها من حجوزات المرشدين والخدمات</p>
            </div>

            <div className="space-y-3">
              <label className="block text-sm font-bold text-gray-700">نسبة ضريبة القيمة المضافة VAT (%)</label>
              <div className="relative">
                <input 
                  type="number" 
                  name="vatPercentage" 
                  value={settings.vatPercentage} 
                  onChange={handleInputChange}
                  className="w-full border-2 border-gray-100 rounded-2xl px-5 py-4 focus:ring-2 focus:ring-[var(--luxury-gold)] focus:border-transparent outline-none font-bold text-lg transition-all"
                />
                <div className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 font-bold">%</div>
              </div>
              <p className="text-xs text-gray-400">تُطبق هذه الضريبة على إجمالي الفاتورة النهائية للمستخدم</p>
            </div>
          </div>
        </div>

        {/* Guide Subscription Settings */}
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 space-y-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center text-orange-600">
              <CreditCard className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-gray-900">إعدادات اشتراكات المرشدين الجدد</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-3">
              <label className="block text-sm font-bold text-gray-700 flex items-center justify-between">
                <span>تفعيل الدفع الإجباري للمرشدين</span>
                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, isGuideSubscriptionRequired: !settings.isGuideSubscriptionRequired })}
                  className="focus:outline-none"
                >
                  {settings.isGuideSubscriptionRequired ? (
                    <ToggleRight className="w-8 h-8 text-[#1e293b]" />
                  ) : (
                    <ToggleLeft className="w-8 h-8 text-gray-400" />
                  )}
                </button>
              </label>
              <p className="text-xs text-gray-400">إذا تم التعطيل، سيكون تسجيل المرشدين مجانياً دون المرور ببوابة الدفع.</p>
            </div>

            <div className="space-y-3">
              <label className="block text-sm font-bold text-gray-700">مبلغ الاشتراك السنوي (ر.س)</label>
              <div className="relative">
                <input 
                  type="number" 
                  name="guideSubscriptionFee" 
                  value={settings.guideSubscriptionFee ?? 300} 
                  onChange={handleInputChange}
                  disabled={!settings.isGuideSubscriptionRequired}
                  className={`w-full border-2 border-gray-100 rounded-2xl px-5 py-4 focus:ring-2 focus:ring-[var(--luxury-gold)] focus:border-transparent outline-none font-bold text-lg transition-all ${!settings.isGuideSubscriptionRequired ? 'bg-gray-100 text-gray-400' : ''}`}
                />
                <div className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 font-bold">ر.س</div>
              </div>
              <p className="text-xs text-gray-400">هذا المبلغ سيتم طلبه من المرشد الجديد قبل تفعيل حسابه.</p>
            </div>
          </div>
        </div>

        {/* Start Screen Settings */}
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 space-y-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600">
              <Monitor className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-gray-900">شاشة الترحيب (Splash Screen)</h2>
          </div>

          <div className="space-y-6">
            <div className="p-6 bg-green-50 rounded-2xl border border-green-100 flex gap-4">
              <AlertCircle className="w-6 h-6 text-green-600 shrink-0" />
              <div className="text-sm text-slate-800 leading-relaxed">
                <p className="font-bold mb-1">تعليمات الوسائط:</p>
                <ul className="list-disc list-inside space-y-1 opacity-80">
                  <li>الصور: يفضل أن تكون بأبعاد 1920x1080 بكسل.</li>
                  <li>يفضل ألا يزيد الفيديو عن 20 ثانية لضمان تجربة سلسة للزوار.</li>
                  <li>يتم عرض هذه الوسائط للمستخدم عند أول دخول للموقع في كل جلسة.</li>
                </ul>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
              <div className="space-y-4">
                <label className="block text-sm font-bold text-gray-700">تغيير الوسائط (صورة أو فيديو)</label>
                <div className="flex gap-4">
                  <input 
                    type="file" 
                    id="mediaUpload"
                    accept="image/*,video/*" 
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <label 
                    htmlFor="mediaUpload"
                    className="flex-1 flex flex-col items-center justify-center gap-3 border-2 border-dashed border-gray-200 rounded-3xl p-8 hover:border-[var(--luxury-gold)] hover:bg-gray-50 transition-all cursor-pointer group"
                  >
                    <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 group-hover:bg-[var(--luxury-gold)] group-hover:text-black transition-all">
                      <ImageIcon className="w-6 h-6" />
                    </div>
                    <div className="text-center">
                      <p className="font-bold text-gray-700">اختر ملف</p>
                      <p className="text-xs text-gray-400 mt-1">اسحب الملف هنا أو انقر للتصفح</p>
                    </div>
                  </label>
                </div>
              </div>

              <div className="space-y-4">
                <label className="block text-sm font-bold text-gray-700">المعاينة الحالية</label>
                <div className="relative aspect-video rounded-3xl overflow-hidden border border-gray-200 bg-black flex items-center justify-center shadow-inner">
                  {filePreview ? (
                    !previewReady && filePreview.startsWith('http') && !filePreview.includes('cloudinary') && !filePreview.includes('localhost') ? (
                      <button 
                        type="button"
                        onClick={() => setPreviewReady(true)}
                        className="bg-white/10 hover:bg-white/20 text-white px-6 py-3 rounded-full backdrop-blur-sm border border-white/20 font-bold transition-all"
                      >
                        عرض المعاينة (ملف كبير)
                      </button>
                    ) : (
                      filePreview.includes('/video/') || filePreview.endsWith('.mp4') || filePreview.endsWith('.webm') ? (
                        <video src={getFullImageUrl(filePreview)} autoPlay muted loop className="w-full h-full object-cover" />
                      ) : (
                        <img src={getFullImageUrl(filePreview)} alt="Splash Preview" className="w-full h-full object-cover" />
                      )
                    )
                  ) : (
                    <div className="text-gray-500 text-sm">لا توجد وسائط مختارة</div>
                  )}
                  {uploading && (
                    <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center">
                      <Loader2 className="w-8 h-8 animate-spin text-white" />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex justify-end pt-4">
          <button 
            type="submit" 
            disabled={submitting}
            className="flex items-center gap-3 bg-[#1e293b] text-white px-12 py-5 rounded-2xl font-black text-lg hover:shadow-2xl hover:scale-105 transition-all disabled:opacity-70 disabled:hover:scale-100 shadow-xl"
          >
            {submitting ? <Loader2 className="w-6 h-6 animate-spin" /> : <Save className="w-6 h-6" />}
            <span>حفظ جميع الإعدادات</span>
          </button>
        </div>
      </form>
    </div>
  );
}
