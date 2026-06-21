import { useState, useEffect } from 'react';
import { guideApi, AdminGuideItem } from '../../services/guideService';
import { Loader2, User, Phone, Globe, MapPin, Award, FileText, Eye, X, Calendar, Download } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { getFullImageUrl } from '../../services/api';

const toArr = (v: string[] | string | undefined): string[] => {
  if (!v) return [];
  if (Array.isArray(v)) return v;
  // Handle both English comma (,) and Arabic comma (،)
  const delimiters = [',', '،'];
  let result = [v];
  delimiters.forEach(d => {
    if (v.includes(d)) {
      result = v.split(d).map(s => s.trim()).filter(s => s !== '');
    }
  });
  return result;
};

const fmtDate = (d?: string) => {
  if (!d) return '—';
  try { return new Date(d).toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' }); }
  catch { return d; }
};

export default function AdminAllGuides() {
  const [guides, setGuides] = useState<AdminGuideItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedGuide, setSelectedGuide] = useState<AdminGuideItem | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filter states
  const [filters, setFilters] = useState({
    name: '',
    language: '',
    specialization: '',
    onlyAvailable: false
  });

  const fetchGuides = async () => {
    setLoading(true);
    try {
      // Use filter API if any filter is set, otherwise get all
      const hasFilter = filters.name || filters.language || filters.specialization || filters.onlyAvailable;
      const data = hasFilter 
        ? await guideApi.filterGuides({
            name: filters.name,
            language: filters.language,
            specialization: filters.specialization,
            onlyAvailable: filters.onlyAvailable
          })
        : await guideApi.getAllGuides();
      
      let safeData = [];
      if (Array.isArray(data)) {
        safeData = data;
      } else if (data && Array.isArray((data as any).data)) {
        safeData = (data as any).data;
      }
      
      setGuides(safeData);
    } catch {
      setError('فشل في تحميل قائمة المرشدين');
    } finally { setLoading(false); }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchGuides();
    }, 400); // Debounce search
    return () => clearTimeout(timer);
  }, [filters]);

  const openGuideDetail = async (guide: AdminGuideItem) => {
    setSelectedGuide(guide);
    if (guide.guideId) {
      setProfileLoading(true);
      try {
        const full = await guideApi.getProfile(guide.guideId);
        setSelectedGuide(full as any);
      } catch { }
      finally { setProfileLoading(false); }
    }
  };

  const handleDelete = async (guideId: number) => {
    if (!window.confirm(`هل أنت متأكد من حذف المرشد؟ هذا الإجراء لا يمكن التراجع عنه.`)) return;
    try {
      await guideApi.adminDeleteGuide(guideId);
      setGuides(prev => prev.filter(g => g.guideId !== guideId));
      if (selectedGuide?.guideId === guideId) setSelectedGuide(null);
    } catch {
      alert('فشل في حذف المرشد، يرجى المحاولة لاحقاً');
    }
  };

  const { language } = useLanguage();

  // ─── Client-side safety filter — in case the server doesn't support onlyAvailable ───
  const filteredGuides = filters.onlyAvailable
    ? guides.filter(g =>
        (g as any).isAvailable === true ||
        (g as any).IsAvailable === true ||
        (g as any).status === true
      )
    : guides;

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 font-serif">المرشدين السياحيين</h1>
          <p className="text-gray-500 mt-1 text-sm">جميع المرشدين المعتمدين في المنصة</p>
        </div>
        <span className="bg-green-100 text-slate-800 px-4 py-2 rounded-xl font-bold text-sm">
          {filteredGuides.length} مرشد معتمد
        </span>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm mb-8 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Name Search */}
          <div className="relative">
            <input 
              type="text" 
              placeholder="البحث بالاسم..."
              className="w-full pl-4 pr-10 py-3 bg-gray-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-green-500 transition-all"
              value={filters.name}
              onChange={(e) => setFilters(prev => ({ ...prev, name: e.target.value }))}
            />
            <User className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          </div>

          {/* Language Filter */}
          <select 
            className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-green-500 transition-all appearance-none cursor-pointer"
            value={filters.language}
            onChange={(e) => setFilters(prev => ({ ...prev, language: e.target.value }))}
          >
            <option value="">كل اللغات</option>
            <option value="الإنجليزية">الإنجليزية</option>
            <option value="الصينية">الصينية</option>
            <option value="الإسبانية">الإسبانية</option>
            <option value="العربية">العربية</option>
            <option value="الهندية">الهندية</option>
            <option value="الفرنسية">الفرنسية</option>
            <option value="البنغالية">البنغالية</option>
            <option value="البرتغالية">البرتغالية</option>
            <option value="الروسية">الروسية</option>
            <option value="الأردية">الأردية</option>
            <option value="الإندونيسية">الإندونيسية</option>
            <option value="الألمانية">الألمانية</option>
            <option value="اليابانية">اليابانية</option>
            <option value="السواحيلية">السواحيلية</option>
            <option value="الماراثية">الماراثية</option>
            <option value="التيلجو">التيلجو</option>
            <option value="التركية">التركية</option>
            <option value="التاميلية">التاميلية</option>
            <option value="الكورية">الكورية</option>
            <option value="الفيتنامية">الفيتنامية</option>
          </select>

          {/* Specialization Filter */}
          <select 
            className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-green-500 transition-all appearance-none cursor-pointer"
            value={filters.specialization}
            onChange={(e) => setFilters(prev => ({ ...prev, specialization: e.target.value }))}
          >
            <option value="">كل التخصصات</option>
            <option value="تاريخ إسلامي">تاريخ إسلامي</option>
            <option value="آثار قديمة">آثار قديمة</option>
            <option value="غوص">غوص</option>
            <option value="سفاري">سفاري</option>
            <option value="تخييم">تخييم</option>
            <option value="سياحة تاريخية">سياحة تاريخية</option>
            <option value="مغامرات جبلية">مغامرات جبلية</option>
            <option value="تصوير">تصوير</option>
            <option value="طبيعة">طبيعة</option>
          </select>

          {/* Availability Filter */}
          <div className="flex items-center justify-center gap-3 bg-gray-50 rounded-xl px-4 py-3">
             <span className="text-sm font-medium text-gray-600">متاح الآن</span>
             <button 
               onClick={(e) => { e.currentTarget.blur(); setFilters(prev => ({ ...prev, onlyAvailable: !prev.onlyAvailable })); }}
               className={`w-12 h-6 rounded-full transition-colors relative ${filters.onlyAvailable ? 'bg-green-500' : 'bg-gray-300'}`}
             >
               <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${filters.onlyAvailable ? 'right-7' : 'right-1'}`} />
             </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 mb-6 text-sm">{error}</div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-[#1e293b]" />
        </div>
      ) : filteredGuides.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-gray-100">
          <User className="w-16 h-16 text-gray-200 mx-auto mb-4" />
          <p className="text-gray-500 text-lg font-medium">لا يوجد مرشدون معتمدون حالياً</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {Array.isArray(filteredGuides) && filteredGuides.map(guide => (
            <div key={guide.guideId} className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center gap-5">
                <div className="relative shrink-0">
                  <div className="w-16 h-16 rounded-xl bg-gray-100 flex items-center justify-center overflow-hidden">
                    {guide.profilePhoto ? (
                      <img src={getFullImageUrl(guide.profilePhoto)} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-8 h-8 text-green-600" />
                    )}
                  </div>
                  {/* Status Indicator Dot */}
                  <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white shadow-sm ${
                    (guide as any).status === true ? 'bg-green-500' : 'bg-gray-400'
                  }`} title={(guide as any).status === true ? 'متاح' : 'مشغول'}></div>
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-gray-900 text-lg">
                    {language === 'ar' ? (guide.nameAr || guide.nameEn) : (guide.nameEn || guide.nameAr) || '—'}
                  </h3>
                  <div className="flex flex-wrap gap-3 mt-1.5 text-xs text-gray-500">
                    {guide.userPhone && <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" />{guide.userPhone}</span>}
                    <span className="px-2 py-0.5 bg-green-50 text-slate-800 rounded-lg text-[10px] font-bold">مرشد معتمد</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={(e) => { e.currentTarget.blur(); openGuideDetail(guide); }}
                    className="p-2 hover:bg-gray-50 rounded-xl text-gray-400 hover:text-[#1e293b] transition-colors">
                    <Eye className="w-5 h-5" />
                  </button>
                  {localStorage.getItem('userRole')?.toLowerCase() === 'admin' && (
                    <button onClick={(e) => { e.currentTarget.blur(); handleDelete(guide.guideId!); }}
                      className="p-2 hover:bg-red-50 rounded-xl text-gray-400 hover:text-red-600 transition-colors">
                      <X className="w-5 h-5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      {selectedGuide && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setSelectedGuide(null)}>
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="p-8">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-900 font-serif">بيانات المرشد</h2>
                <button onClick={() => setSelectedGuide(null)} className="p-2 rounded-xl hover:bg-gray-100"><X className="w-5 h-5" /></button>
              </div>

              {profileLoading ? (
                <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-[#1e293b]" /></div>
              ) : (
                <div className="space-y-5">
                  {/* Profile + ID photos */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center">
                      <p className="text-gray-400 text-xs mb-2">الصورة الشخصية</p>
                      <div className="relative inline-block">
                        {selectedGuide.profilePhoto ? (
                          <img src={getFullImageUrl(selectedGuide.profilePhoto)} alt="" className="w-28 h-28 rounded-2xl object-cover border-4 border-gray-100 shadow-md mx-auto" />
                        ) : (
                          <div className="w-28 h-28 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto"><User className="w-10 h-10 text-gray-300" /></div>
                        )}
                        {/* Status Indicator Dot (Large) */}
                        <div className={`absolute bottom-1 right-1 w-6 h-6 rounded-full border-4 border-white shadow-md ${
                          (selectedGuide as any).status === true ? 'bg-green-500' : 'bg-gray-400'
                        }`} title={(selectedGuide as any).status === true ? 'متاح' : 'مشغول'}></div>
                      </div>
                    </div>
                    <div className="text-center">
                      <p className="text-gray-400 text-xs mb-2">رخصة السياحة</p>
                      {selectedGuide.tourismlicensePDF ? (
                        <div className="flex flex-col items-center gap-2">
                           <div className="w-28 h-28 rounded-2xl bg-amber-50 border-4 border-amber-100 flex flex-col items-center justify-center mx-auto">
                              <FileText className="w-10 h-10 text-amber-600 mb-1" />
                              <span className="text-[10px] font-bold text-amber-700">ملف الرخصة</span>
                            </div>
                            <a href={getFullImageUrl(selectedGuide.tourismlicensePDF)} target="_blank" rel="noreferrer" download 
                               className="flex items-center gap-1.5 px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-[10px] font-bold transition-colors">
                              <Download className="w-3.5 h-3.5" /> تحميل الملف
                            </a>
                        </div>
                      ) : (
                        <div className="w-28 h-28 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto"><Award className="w-10 h-10 text-gray-300" /></div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="bg-gray-50 rounded-xl p-3">
                      <p className="text-gray-400 text-xs mb-1 flex items-center gap-1"><User className="w-3 h-3" />الاسم بالعربي</p>
                      <p className="text-gray-900 font-medium">{(selectedGuide as any).nameAr || (selectedGuide as any).NameAr || '—'}</p>
                    </div>
                    <div className="bg-gray-50 rounded-xl p-3">
                      <p className="text-gray-400 text-xs mb-1 flex items-center gap-1"><Phone className="w-3 h-3" />رقم الهاتف</p>
                      <p className="text-gray-900 font-medium">{(selectedGuide as any).userPhone || (selectedGuide as any).UserPhone || '—'}</p>
                    </div>
                  </div>

                  {/* ID Number - Moved here under Name/Phone */}
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-gray-400 text-xs mb-1 flex items-center gap-1"><FileText className="w-3 h-3" />رقم الهوية / الجواز</p>
                    <p className="text-gray-900 font-medium font-mono">
                      {(selectedGuide as any).idNumber || (selectedGuide as any).IDnumber || (selectedGuide as any).iDnumber || (selectedGuide as any).idnumber || (selectedGuide as any).Idphoto || 'غير متوفر'}
                    </p>
                  </div>

                  {((selectedGuide as any).tourismLicense || (selectedGuide as any).tourismlicense || (selectedGuide as any).Tourismlicense) && (
                    <div className="bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200 rounded-xl p-4">
                      <p className="text-amber-500 text-xs mb-1 flex items-center gap-1 font-bold"><Award className="w-3 h-3" />رقم رخصة السياحة</p>
                      <p className="text-amber-800 font-black text-xl">
                        {(selectedGuide as any).tourismLicense || (selectedGuide as any).tourismlicense || (selectedGuide as any).Tourismlicense}
                      </p>
                    </div>
                  )}

                  {((selectedGuide as any).bioAr || (selectedGuide as any).BioAr) && (
                    <div className="bg-gray-50 rounded-xl p-4">
                      <p className="text-gray-400 text-xs mb-1 flex items-center gap-1"><FileText className="w-3 h-3" />النبذة</p>
                      <p className="text-gray-700 text-sm leading-relaxed">{(selectedGuide as any).bioAr || (selectedGuide as any).BioAr}</p>
                    </div>
                  )}

                  {/* Languages */}
                  {((selectedGuide as any).languagesAr || (selectedGuide as any).LanguagesAr || (selectedGuide as any).languages || (selectedGuide as any).Languages) && toArr((selectedGuide as any).languagesAr || (selectedGuide as any).LanguagesAr || (selectedGuide as any).languages || (selectedGuide as any).Languages).length > 0 && (
                    <div className="bg-gray-50 rounded-xl p-3">
                      <p className="text-gray-400 text-xs mb-2 flex items-center gap-1"><Globe className="w-3 h-3" />🗣️ اللغات التي يجيدها</p>
                      <div className="flex flex-wrap gap-1.5">
                        {toArr((selectedGuide as any).languagesAr || (selectedGuide as any).LanguagesAr || (selectedGuide as any).languages || (selectedGuide as any).Languages).map((l, i) => (
                          <span key={i} className="px-2.5 py-1 bg-green-100 text-slate-800 rounded-lg text-xs font-medium">{l}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Coverage Areas */}
                  {((selectedGuide as any).coverageAreaAr || (selectedGuide as any).CoverageAreaAr || (selectedGuide as any).coverageArea || (selectedGuide as any).CoverageArea) && toArr((selectedGuide as any).coverageAreaAr || (selectedGuide as any).CoverageAreaAr || (selectedGuide as any).coverageArea || (selectedGuide as any).CoverageArea).length > 0 && (
                    <div className="bg-gray-50 rounded-xl p-3">
                      <p className="text-gray-400 text-xs mb-2 flex items-center gap-1"><MapPin className="w-3 h-3" />📍 مناطق الإشراف والتغطية</p>
                      <div className="flex flex-wrap gap-1.5">
                        {toArr((selectedGuide as any).coverageAreaAr || (selectedGuide as any).CoverageAreaAr || (selectedGuide as any).coverageArea || (selectedGuide as any).CoverageArea).map((a, i) => (
                          <span key={i} className="px-2.5 py-1 bg-blue-100 text-blue-700 rounded-lg text-xs font-medium">{a}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Specializations */}
                  {((selectedGuide as any).specializationsAr || (selectedGuide as any).SpecializationsAr || (selectedGuide as any).specializations || (selectedGuide as any).Specializations) && toArr((selectedGuide as any).specializationsAr || (selectedGuide as any).SpecializationsAr || (selectedGuide as any).specializations || (selectedGuide as any).Specializations).length > 0 && (
                    <div className="bg-gray-50 rounded-xl p-3">
                      <p className="text-gray-400 text-xs mb-2 flex items-center gap-1"><Award className="w-3 h-3" />🧗‍♂️ الأنشطة والتخصصات</p>
                      <div className="flex flex-wrap gap-1.5">
                        {toArr((selectedGuide as any).specializationsAr || (selectedGuide as any).SpecializationsAr || (selectedGuide as any).specializations || (selectedGuide as any).Specializations).map((s, i) => (
                          <span key={i} className="px-2.5 py-1 bg-purple-100 text-purple-700 rounded-lg text-xs font-medium">{s}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {((selectedGuide as any).startSubscription || (selectedGuide as any).StartSubscription) && (
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="bg-green-50 border border-green-200 rounded-xl p-3">
                        <p className="text-green-500 text-xs mb-1 flex items-center gap-1 font-bold"><Calendar className="w-3 h-3" />بداية الاشتراك</p>
                        <p className="text-slate-800 font-bold">{fmtDate((selectedGuide as any).startSubscription || (selectedGuide as any).StartSubscription)}</p>
                      </div>
                      <div className="bg-green-50 border border-green-200 rounded-xl p-3">
                        <p className="text-green-500 text-xs mb-1 flex items-center gap-1 font-bold"><Calendar className="w-3 h-3" />انتهاء الاشتراك</p>
                        <p className="text-slate-800 font-bold">{fmtDate((selectedGuide as any).subscriptionExpiry || (selectedGuide as any).SubscriptionExpiry)}</p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
