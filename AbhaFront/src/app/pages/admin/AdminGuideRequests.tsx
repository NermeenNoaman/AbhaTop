import { useState, useEffect } from 'react';
import { guideApi, PendingGuide } from '../../services/guideService';
import { Loader2, CheckCircle, XCircle, User, Phone, Mail, MapPin, Globe, Award, FileText, Eye, X, Calendar, CreditCard, Download } from 'lucide-react';
import { getFullImageUrl } from '../../services/api';
import api from '../../services/api';



// Helper: convert value to array for safe rendering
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

// Helper: format date
const fmtDate = (d?: string) => {
  if (!d) return '—';
  try { return new Date(d).toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' }); }
  catch { return d; }
};

export default function AdminGuideRequests() {
  const [guides, setGuides] = useState<PendingGuide[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [selectedGuide, setSelectedGuide] = useState<PendingGuide | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  // ── Detailed profile fetched from /Guide/profile/:id on modal open ──────────
  const [detailedData, setDetailedData] = useState<any>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  /** Open the detail modal and immediately fetch the enriched profile */
  const openGuideDetail = async (guide: PendingGuide) => {
    setSelectedGuide(guide);
    setDetailedData(null);
    if (!guide.guideId) return;
    setDetailLoading(true);
    try {
      const res = await api.get(`/Guide/profile/${guide.guideId}`);
      setDetailedData(res.data);
    } catch (err) {
      console.warn('Could not fetch detailed guide profile:', err);
      // Non-fatal — modal still shows list data as fallback
    } finally {
      setDetailLoading(false);
    }
  };

  /** Close modal and reset detail state */
  const closeModal = () => {
    setSelectedGuide(null);
    setDetailedData(null);
  };


  const fetchGuides = async () => {
    setLoading(true);
    try {
      const data = await guideApi.getPendingGuides();
      setGuides(data);
    } catch {
      setError('فشل في تحميل طلبات المرشدين');
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchGuides(); }, []);

  const handleApprove = async (userId: string) => {
    setActionLoading(userId);
    try {
      await guideApi.approveGuide(userId);
      setGuides(prev => prev.filter(g => g.userId !== userId));
      setSelectedGuide(null);
    } catch { setError('فشل في قبول المرشد'); }
    finally { setActionLoading(null); }
  };

  const handleReject = async (userId: string) => {
    setActionLoading(userId);
    try {
      await guideApi.rejectGuide(userId);
      setGuides(prev => prev.filter(g => g.userId !== userId));
      setSelectedGuide(null);
    } catch { setError('فشل في رفض المرشد'); }
    finally { setActionLoading(null); }
  };

  const handleWhatsApp = (guide: PendingGuide) => {
    const phone = (guide.userPhone || guide.phoneNumber || '').replace(/\D/g, '');
    const msg = encodeURIComponent(
      `مرحباً بك كابتن ${guide.nameAr || guide.fullName}، يسعدنا إبلاغك بأنه تم تفعيل وقبول حسابك في منصة أبها توب السياحية بنجاح! 🗺️✨ يمكنك الآن تسجيل الدخول لتحديث جولاتك القادمة.`
    );
    window.open(`https://wa.me/${phone}?text=${msg}`, '_blank');
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 font-serif">طلبات المرشدين</h1>
          <p className="text-gray-500 mt-1 text-sm">المرشدين الذين دفعوا رسوم التسجيل وينتظرون الموافقة</p>
        </div>
        <span className="bg-yellow-100 text-yellow-700 px-4 py-2 rounded-xl font-bold text-sm">
          {guides.length} طلب معلق
        </span>
      </div>

      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 mb-6">
          <XCircle className="w-5 h-5 shrink-0" />
          <p className="text-sm font-medium">{error}</p>
          <button onClick={() => setError(null)} className="mr-auto text-red-400 hover:text-red-600"><X className="w-4 h-4" /></button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-[#1e293b]" />
        </div>
      ) : guides.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-gray-100">
          <CheckCircle className="w-16 h-16 text-green-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg font-medium">لا توجد طلبات معلقة حالياً</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {guides.map(guide => (
            <div key={guide.userId} className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center gap-5">
                <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-green-100 to-green-200 flex items-center justify-center shrink-0 overflow-hidden">
                  {guide.profilePhoto ? (
                    <img src={getFullImageUrl(guide.profilePhoto)} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-8 h-8 text-green-600" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-gray-900 text-lg">{guide.nameAr || guide.fullName}</h3>
                  <div className="flex flex-wrap gap-3 mt-2 text-xs text-gray-500">
                    <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" />{guide.userPhone || guide.phoneNumber}</span>
                    {guide.email && <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" />{guide.email}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {/* WhatsApp Button */}
                  <button
                    onClick={() => handleWhatsApp(guide)}
                    title="إرسال رسالة واتساب"
                    className="p-2.5 rounded-xl transition-all hover:scale-105 active:scale-95 flex items-center justify-center"
                    style={{ backgroundColor: '#25D366' }}
                  >
                    <svg className="w-5 h-5 fill-white" viewBox="0 0 24 24">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/>
                    </svg>
                  </button>
                  <button onClick={() => openGuideDetail(guide)}
                    className="p-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors" title="عرض التفاصيل">
                    <Eye className="w-5 h-5" />
                  </button>

                  <button onClick={() => handleApprove(guide.userId)} disabled={actionLoading === guide.userId}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:opacity-90 transition-all disabled:opacity-50 flex items-center gap-2">
                    {actionLoading === guide.userId ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                    قبول
                  </button>
                  <button onClick={() => handleReject(guide.userId)} disabled={actionLoading === guide.userId}
                    className="px-5 py-2.5 rounded-xl bg-red-500 text-white font-bold text-sm hover:opacity-90 transition-all disabled:opacity-50 flex items-center gap-2">
                    {actionLoading === guide.userId ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
                    رفض
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      {selectedGuide && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={closeModal}>
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="p-8">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-2xl font-bold text-gray-900 font-serif">تفاصيل المرشد</h2>
                <button onClick={closeModal} className="p-2 rounded-xl hover:bg-gray-100"><X className="w-5 h-5" /></button>
              </div>


              {/* ✅ Green payment banner - TOP ONLY */}
              <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-xl mb-6">
                <CreditCard className="w-5 h-5 text-green-600 shrink-0" />
                <p className="text-sm font-bold text-slate-800">
                  {selectedGuide.message || 'هذا المرشد أتم الدفع وبانتظار المراجعة النهائية لتفعيل حسابه.'}
                </p>
              </div>

              {/* ── Detail fetch loading indicator ─────────────────────────────── */}
              {detailLoading && (
                <div className="flex items-center gap-2 px-4 py-2 bg-blue-50 border border-blue-100 rounded-xl mb-4">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                  <span className="text-xs font-bold text-blue-600">جاري تحميل بيانات الملف الكاملة...</span>
                </div>
              )}

              <div className="space-y-5">
                {/* Profile Photo & License PDF */}

                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center">
                    <p className="text-gray-400 text-xs mb-2">الصورة الشخصية</p>
                    {selectedGuide.profilePhoto ? (
                      <img src={getFullImageUrl(selectedGuide.profilePhoto)} alt="" className="w-28 h-28 rounded-2xl object-cover border-4 border-gray-100 shadow-md mx-auto" />
                    ) : (
                      <div className="w-28 h-28 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto"><User className="w-10 h-10 text-gray-300" /></div>
                    )}
                  </div>
                  <div className="text-center">
                    <p className="text-gray-400 text-xs mb-2">رخصة السياحة <span className="text-gray-300">(PDF/صورة)</span></p>
                    {(() => {
                      // ── Priority: detailedData (from /Guide/profile/:id) ── fallback: list data
                      const rawPath =
                        detailedData?.tourismLicenseFile ||
                        detailedData?.TourismLicenseFile ||
                        selectedGuide.tourismLicensePDF ||
                        selectedGuide.tourismlicensePDF ||
                        (selectedGuide as any).tourismLicenseFile ||
                        null;

                      if (detailLoading) return (
                        <div className="w-28 h-28 rounded-2xl bg-gray-50 border-2 border-dashed border-gray-200 flex items-center justify-center mx-auto">
                          <Loader2 className="w-8 h-8 animate-spin text-gray-300" />
                        </div>
                      );
                      if (!rawPath) return (
                        <div className="w-28 h-28 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto">
                          <Award className="w-10 h-10 text-gray-300" />
                        </div>
                      );
                      // Build absolute URL using the known backend origin
                      const fullUrl = getFullImageUrl(rawPath);
                      const isPDF = rawPath.toLowerCase().includes('.pdf');
                      return (
                        <div className="flex flex-col items-center gap-2">
                          {isPDF ? (
                            <div className="w-28 h-28 rounded-2xl bg-amber-50 border-4 border-amber-100 flex flex-col items-center justify-center mx-auto">
                              <FileText className="w-10 h-10 text-amber-600 mb-1" />
                              <span className="text-[10px] font-bold text-amber-700">ملف PDF</span>
                            </div>
                          ) : (
                            <img
                              src={fullUrl}
                              alt="رخصة السياحة"
                              className="max-h-28 rounded-2xl object-cover border-4 border-gray-100 shadow-md mx-auto cursor-zoom-in hover:opacity-80 transition-all"
                              onClick={() => setZoomedImage(fullUrl)}
                            />
                          )}
                          {/* ── Download button ── */}
                          <a
                            href={fullUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-2 px-4 py-1.5 bg-[#1e293b] hover:opacity-90 text-white rounded-lg text-xs font-bold transition-colors shadow-sm"
                          >
                            <Download className="w-3.5 h-3.5" />
                            تحميل الوثيقة
                          </a>
                        </div>
                      );
                    })()}
                  </div>

                </div>

                {/* Name Arabic + Phone */}
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-gray-400 text-xs mb-1 flex items-center gap-1"><User className="w-3 h-3" />الاسم بالعربي</p>
                    <p className="text-gray-900 font-medium">{selectedGuide.nameAr || '—'}</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-gray-400 text-xs mb-1 flex items-center gap-1"><Phone className="w-3 h-3" />رقم الهاتف</p>
                    <p className="text-gray-900 font-medium">{selectedGuide.userPhone || selectedGuide.phoneNumber || '—'}</p>
                  </div>
                </div>

                {/* Tourism License Number & National ID */}
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200 rounded-xl p-3">
                    <p className="text-amber-500 text-xs mb-1 flex items-center gap-1 font-bold"><Award className="w-3 h-3" />رقم رخصة السياحة</p>
                    <p className="text-amber-800 font-black text-lg">
                      {detailedData?.tourismlicense ||
                       detailedData?.tourismLicense ||
                       selectedGuide.tourismlicense ||
                       selectedGuide.tourismLicense ||
                       '—'}
                    </p>

                  </div>
                     <div className="bg-gray-50 rounded-xl p-3">
                       <p className="text-gray-400 text-xs mb-1 flex items-center gap-1"><FileText className="w-3 h-3" />رقم الهوية</p>
                       <p className="text-gray-900 font-bold text-base">
                         {detailLoading
                           ? <Loader2 className="w-4 h-4 animate-spin text-gray-400 inline" />
                           : (detailedData?.idPhoto ||
                              detailedData?.IdPhoto ||
                              selectedGuide.idPhoto ||
                              selectedGuide.idNumber ||
                              selectedGuide.IDnumber ||
                              '—')
                         }
                       </p>
                     </div>



                </div>

                {/* Bio Arabic */}
                {selectedGuide.bioAr && (
                  <div className="bg-gray-50 rounded-xl p-4">
                    <p className="text-gray-400 text-xs mb-1 flex items-center gap-1"><FileText className="w-3 h-3" />النبذة بالعربي</p>
                    <p className="text-gray-700 text-sm leading-relaxed">{selectedGuide.bioAr}</p>
                  </div>
                )}

                {/* ✅ Languages */}
                {(selectedGuide.languages || selectedGuide.languagesAr) && toArr(selectedGuide.languages || selectedGuide.languagesAr).length > 0 && (
                  <div className="bg-gray-50 rounded-xl p-3 text-sm">
                    <p className="text-gray-400 text-xs mb-2 flex items-center gap-1"><Globe className="w-3 h-3" />اللغات</p>
                    <div className="flex flex-wrap gap-1.5">
                      {toArr(selectedGuide.languages || selectedGuide.languagesAr).map((l, i) => (
                        <span key={i} className="px-2.5 py-1 bg-green-100 text-slate-800 rounded-lg text-xs font-medium">{l}</span>
                      ))}
                    </div>
                  </div>
                )}

                {/* ✅ Coverage Areas */}
                {(selectedGuide.coverageArea || selectedGuide.coverageAreaAr) && toArr(selectedGuide.coverageArea || selectedGuide.coverageAreaAr).length > 0 && (
                  <div className="bg-gray-50 rounded-xl p-3 text-sm">
                    <p className="text-gray-400 text-xs mb-2 flex items-center gap-1"><MapPin className="w-3 h-3" />مناطق التغطية</p>
                    <div className="flex flex-wrap gap-1.5">
                      {toArr(selectedGuide.coverageArea || selectedGuide.coverageAreaAr).map((a, i) => (
                        <span key={i} className="px-2.5 py-1 bg-orange-100 text-orange-700 rounded-lg text-xs font-medium">{a}</span>
                      ))}
                    </div>
                  </div>
                )}

                {/* ✅ Specializations */}
                {(selectedGuide.specializations || selectedGuide.specializationsAr) && toArr(selectedGuide.specializations || selectedGuide.specializationsAr).length > 0 && (
                  <div className="bg-gray-50 rounded-xl p-3 text-sm">
                    <p className="text-gray-400 text-xs mb-2 flex items-center gap-1"><Award className="w-3 h-3" />التخصصات</p>
                    <div className="flex flex-wrap gap-1.5">
                      {toArr(selectedGuide.specializations || selectedGuide.specializationsAr).map((s, i) => (
                        <span key={i} className="px-2.5 py-1 bg-purple-100 text-purple-700 rounded-lg text-xs font-medium">{s}</span>
                      ))}
                    </div>
                  </div>
                )}

                {/* ✅ Subscription Dates - subscriptionExpiry (not expirySubscription) */}
                {(selectedGuide.startSubscription || selectedGuide.subscriptionExpiry) && (
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="bg-green-50 border border-green-200 rounded-xl p-3">
                      <p className="text-green-500 text-xs mb-1 flex items-center gap-1 font-bold"><Calendar className="w-3 h-3" />تاريخ الدفع</p>
                      <p className="text-slate-800 font-bold">{fmtDate(selectedGuide.startSubscription)}</p>
                    </div>
                    <div className="bg-green-50 border border-green-200 rounded-xl p-3">
                      <p className="text-green-500 text-xs mb-1 flex items-center gap-1 font-bold"><Calendar className="w-3 h-3" />انتهاء الاشتراك</p>
                      <p className="text-slate-800 font-bold">{fmtDate(selectedGuide.subscriptionExpiry)}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* WhatsApp + Approve + Reject in modal */}
              <div className="flex gap-3 mt-8 pt-6 border-t border-gray-100">
                <button
                  onClick={() => handleWhatsApp(selectedGuide)}
                  title="واتساب"
                  className="p-3 rounded-xl flex items-center justify-center hover:scale-105 active:scale-95 transition-all shrink-0"
                  style={{ backgroundColor: '#25D366' }}
                >
                  <svg className="w-5 h-5 fill-white" viewBox="0 0 24 24">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/>
                  </svg>
                </button>
                <button
                  onClick={() => handleApprove(selectedGuide.userId)}
                  disabled={actionLoading === selectedGuide.userId}
                  className="flex-1 py-3 rounded-xl bg-emerald-600 text-white font-bold hover:opacity-90 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {actionLoading === selectedGuide.userId ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-5 h-5" />}
                  قبول المرشد
                </button>
                <button
                  onClick={() => handleReject(selectedGuide.userId)}
                  disabled={actionLoading === selectedGuide.userId}
                  className="flex-1 py-3 rounded-xl bg-red-500 text-white font-bold hover:opacity-90 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {actionLoading === selectedGuide.userId ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-5 h-5" />}
                  رفض المرشد
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ✅ Image Zoom Lightbox */}
      {zoomedImage && (
        <div
          className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center z-[60] p-6"
          onClick={() => setZoomedImage(null)}
        >
          <button
            onClick={() => setZoomedImage(null)}
            className="absolute top-6 right-6 p-3 bg-white/20 hover:bg-white/40 rounded-full text-white transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={zoomedImage}
            alt="صورة الهوية"
            className="max-w-[90vw] max-h-[85vh] object-contain rounded-2xl shadow-2xl"
            onClick={e => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
