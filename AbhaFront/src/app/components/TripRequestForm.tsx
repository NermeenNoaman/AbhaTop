import { useState } from 'react';
import { 
  Users, 
  Calendar, 
  MessageCircle, 
  User, 
  Plus, 
  Minus, 
  Utensils, 
  Car, 
  Compass, 
  Tent,
  ExternalLink,
  ChevronDown,
  X
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAlert } from '../context/AlertContext';

interface TripRequestFormProps {
  itemName?: string;
  embedded?: boolean;
}

export function TripRequestForm({ itemName, embedded = false }: TripRequestFormProps) {
  const { t, isRTL } = useLanguage();
  const { showAlert } = useAlert();
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    date: '',
    activityType: itemName || 'جولة سياحية',
    notes: '',
    dietary: '',
    extraServices: {
      transport: false,
      guide: false,
      gear: false
    }
  });

  const [counts, setCounts] = useState({
    adults: 2,
    children: 0,
    elderly: 0
  });

  const [agreed, setAgreed] = useState(false);
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);

  const updateCount = (type: 'adults' | 'children' | 'elderly', delta: number) => {
    setCounts(prev => ({
      ...prev,
      [type]: Math.max(0, prev[type] + delta)
    }));
  };

  const handleToggle = (service: 'transport' | 'guide' | 'gear') => {
    setFormData(prev => ({
      ...prev,
      extraServices: {
        ...prev.extraServices,
        [service]: !prev.extraServices[service]
      }
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreed) {
      showAlert({
        titleAr: 'تنبيه',
        titleEn: 'Alert',
        messageAr: 'يرجى الموافقة على الشروط والأحكام للمتابعة',
        messageEn: 'Please agree to the Terms & Conditions to proceed',
        type: 'warning'
      });
      return;
    }

    // Example WhatsApp Submission
    const message = isRTL ? `طلب رحلة جديدة:
الاسم: ${formData.name}
الواتساب: ${formData.phone}
التاريخ: ${formData.date}
النشاط: ${formData.activityType}
العدد: ${counts.adults} بالغين، ${counts.children} أطفال، ${counts.elderly} كبار سن
الخدمات الإضافية:
- تنقل: ${formData.extraServices.transport ? 'نعم' : 'لا'}
- مرشد: ${formData.extraServices.guide ? 'نعم' : 'لا'}
- معدات: ${formData.extraServices.gear ? 'نعم' : 'لا'}
الملاحظات: ${formData.notes}
الاحتياجات الغذائية: ${formData.dietary}` : 
`New Trip Request:
Name: ${formData.name}
WhatsApp: ${formData.phone}
Date: ${formData.date}
Activity: ${formData.activityType}
Guests: ${counts.adults} Adults, ${counts.children} Children, ${counts.elderly} Elderly
Extra Services:
- Transport: ${formData.extraServices.transport ? 'Yes' : 'No'}
- Guide: ${formData.extraServices.guide ? 'Yes' : 'No'}
- Gear: ${formData.extraServices.gear ? 'Yes' : 'No'}
Notes: ${formData.notes}
Dietary: ${formData.dietary}`;

    const encodedMessage = encodeURIComponent(message);
    window.open(`https://wa.me/966537537213?text=${encodedMessage}`, '_blank');
  };

  const content = (
    <div 
      className={`bg-white shadow-2xl overflow-hidden border-t-8 ${embedded ? 'rounded-2xl' : 'rounded-[32px]'}`}
      style={{ borderColor: '#d4af37' }}
    >
      <div className={embedded ? 'p-6 md:p-8' : 'p-8 md:p-12'}>
        <div className="text-center mb-8">
          <h2 className={`${embedded ? 'text-2xl md:text-3xl' : 'text-3xl md:text-4xl'} font-bold mb-4`} style={{ color: '#2d5016', fontFamily: 'var(--font-serif)' }}>
            {t('form.title')}
          </h2>
          <p className="text-gray-600 text-sm" style={{ fontFamily: 'var(--font-sans)' }}>
            {t('form.subtitle')}
          </p>
        </div>

            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Personal Info Group */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="flex items-center gap-2 text-gray-700 font-bold mb-3">
                    <User className="w-5 h-5 text-[#f97316]" /> {t('form.fullName')}
                  </label>
                  <input
                    type="text"
                    required
                    className="w-full px-6 py-4 bg-gray-50 border-2 border-transparent focus:border-[#d4af37] outline-none transition-all rounded-2xl"
                    placeholder={t('form.placeholders.name')}
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                  />
                </div>
                <div>
                  <label className="flex items-center gap-2 text-gray-700 font-bold mb-3">
                    <MessageCircle className="w-5 h-5 text-[#f97316]" /> {t('form.whatsapp')}
                  </label>
                  <input
                    type="tel"
                    required
                    className="w-full px-6 py-4 bg-gray-50 border-2 border-transparent focus:border-[#d4af37] outline-none transition-all rounded-2xl"
                    placeholder={t('form.placeholders.phone')}
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  />
                </div>
              </div>

              {/* Trip Details Group */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="flex items-center gap-2 text-gray-700 font-bold mb-3">
                    <Calendar className="w-5 h-5 text-[#f97316]" /> {t('form.date')}
                  </label>
                  <input
                    type="date"
                    required
                    className="w-full px-6 py-4 bg-gray-50 border-2 border-transparent focus:border-[#d4af37] outline-none transition-all rounded-2xl"
                    value={formData.date}
                    onChange={(e) => setFormData({...formData, date: e.target.value})}
                  />
                </div>
                <div>
                  <label className="flex items-center gap-2 text-gray-700 font-bold mb-3">
                    <ChevronDown className="w-5 h-5 text-[#f97316]" /> {t('form.activity')}
                  </label>
                  <select
                    className="w-full px-6 py-4 bg-gray-50 border-2 border-transparent focus:border-[#d4af37] outline-none transition-all rounded-2xl appearance-none"
                    value={formData.activityType}
                    onChange={(e) => setFormData({...formData, activityType: e.target.value})}
                  >
                    <option value="جولة سياحية">{isRTL ? 'جولة سياحية عامة' : 'General Tour'}</option>
                    <option value="مغامرة جبلية">{isRTL ? 'مغامرة جبلية' : 'Mountain Adventure'}</option>
                    <option value="زيارة تراثية">{isRTL ? 'زيارة تراثية' : 'Heritage Visit'}</option>
                    <option value="تخييم">{isRTL ? 'تخييم' : 'Camping'}</option>
                  </select>
                </div>
              </div>

              {/* Counts Breakdown */}
              <div className="bg-gray-50 p-8 rounded-[24px]">
                <label className="flex items-center gap-2 text-[#2d5016] font-bold mb-6 text-xl">
                  <Users className="w-6 h-6" /> {t('form.guests')}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
                  {/* Adults */}
                  <div className="flex flex-col items-center gap-3">
                    <span className="font-bold text-gray-600">{t('form.adults')}</span>
                    <div className="flex items-center gap-4 bg-white p-2 rounded-xl shadow-sm border border-gray-100">
                      <button type="button" onClick={() => updateCount('adults', -1)} className="w-10 h-10 rounded-lg flex items-center justify-center bg-gray-50 hover:bg-gray-100 text-gray-500 transition-colors">
                        <Minus className="w-5 h-5" />
                      </button>
                      <span className="text-xl font-bold w-6 text-center">{counts.adults}</span>
                      <button type="button" onClick={() => updateCount('adults', 1)} className="w-10 h-10 rounded-lg flex items-center justify-center bg-[#f97316] text-white hover:opacity-90 transition-colors">
                        <Plus className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                  {/* Children */}
                  <div className="flex flex-col items-center gap-3">
                    <span className="font-bold text-gray-600">{t('form.children')}</span>
                    <div className="flex items-center gap-4 bg-white p-2 rounded-xl shadow-sm border border-gray-100">
                      <button type="button" onClick={() => updateCount('children', -1)} className="w-10 h-10 rounded-lg flex items-center justify-center bg-gray-50 hover:bg-gray-100 text-gray-500 transition-colors">
                        <Minus className="w-5 h-5" />
                      </button>
                      <span className="text-xl font-bold w-6 text-center">{counts.children}</span>
                      <button type="button" onClick={() => updateCount('children', 1)} className="w-10 h-10 rounded-lg flex items-center justify-center bg-[#f97316] text-white hover:opacity-90 transition-colors">
                        <Plus className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                  {/* Elderly */}
                  <div className="flex flex-col items-center gap-3">
                    <span className="font-bold text-gray-600">{t('form.elderly')}</span>
                    <div className="flex items-center gap-4 bg-white p-2 rounded-xl shadow-sm border border-gray-100">
                      <button type="button" onClick={() => updateCount('elderly', -1)} className="w-10 h-10 rounded-lg flex items-center justify-center bg-gray-50 hover:bg-gray-100 text-gray-500 transition-colors">
                        <Minus className="w-5 h-5" />
                      </button>
                      <span className="text-xl font-bold w-6 text-center">{counts.elderly}</span>
                      <button type="button" onClick={() => updateCount('elderly', 1)} className="w-10 h-10 rounded-lg flex items-center justify-center bg-[#f97316] text-white hover:opacity-90 transition-colors">
                        <Plus className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Extra Services Toggle Section */}
              <div className="space-y-4">
                <label className="block text-gray-700 font-bold mb-4">{t('form.extraServices')}</label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Transport */}
                  <div 
                    onClick={() => handleToggle('transport')}
                    className={`p-6 rounded-2xl border-2 transition-all cursor-pointer flex flex-col gap-3 group ${formData.extraServices.transport ? 'border-[#d4af37] bg-amber-50' : 'border-gray-100 bg-white hover:border-gray-200'}`}
                  >
                    <div className="flex items-center justify-between">
                      <Car className={`w-8 h-8 ${formData.extraServices.transport ? 'text-[#d4af37]' : 'text-gray-400'}`} />
                      <a href="/cars" target="_blank" onClick={(e) => e.stopPropagation()} className="text-xs text-[#2d5016] flex items-center gap-1 hover:underline">
                        {t('form.browse')} <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <span className={`font-bold ${formData.extraServices.transport ? 'text-amber-900' : 'text-gray-500'}`}>{t('form.transport')}</span>
                  </div>

                  {/* Guide */}
                  <div 
                    onClick={() => handleToggle('guide')}
                    className={`p-6 rounded-2xl border-2 transition-all cursor-pointer flex flex-col gap-3 group ${formData.extraServices.guide ? 'border-[#d4af37] bg-amber-50' : 'border-gray-100 bg-white hover:border-gray-200'}`}
                  >
                    <div className="flex items-center justify-between">
                      <Compass className={`w-8 h-8 ${formData.extraServices.guide ? 'text-[#d4af37]' : 'text-gray-400'}`} />
                      <a href="/guides" target="_blank" onClick={(e) => e.stopPropagation()} className="text-xs text-[#2d5016] flex items-center gap-1 hover:underline">
                        {t('form.browse')} <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <span className={`font-bold ${formData.extraServices.guide ? 'text-amber-900' : 'text-gray-500'}`}>{t('form.guide')}</span>
                  </div>

                  {/* Gear */}
                  <div 
                    onClick={() => handleToggle('gear')}
                    className={`p-6 rounded-2xl border-2 transition-all cursor-pointer flex flex-col gap-3 group ${formData.extraServices.gear ? 'border-[#d4af37] bg-amber-50' : 'border-gray-100 bg-white hover:border-gray-200'}`}
                  >
                    <div className="flex items-center justify-between">
                      <Tent className={`w-8 h-8 ${formData.extraServices.gear ? 'text-[#d4af37]' : 'text-gray-400'}`} />
                      <a href="/gear" target="_blank" onClick={(e) => e.stopPropagation()} className="text-xs text-[#2d5016] flex items-center gap-1 hover:underline">
                        {t('form.browse')} <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <span className={`font-bold ${formData.extraServices.gear ? 'text-amber-900' : 'text-gray-500'}`}>{t('form.gear')}</span>
                  </div>
                </div>
              </div>

              {/* Notes & Dietary */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="flex items-center gap-2 text-gray-700 font-bold mb-3">
                    <Utensils className="w-5 h-5 text-[#f97316]" /> {t('form.dietary')}
                  </label>
                  <textarea
                    rows={3}
                    className="w-full px-6 py-4 bg-gray-50 border-2 border-transparent focus:border-[#d4af37] outline-none transition-all rounded-2xl resize-none"
                    placeholder={t('form.placeholders.dietary')}
                    value={formData.dietary}
                    onChange={(e) => setFormData({...formData, dietary: e.target.value})}
                  />
                </div>
                <div>
                  <label className="flex items-center gap-2 text-gray-700 font-bold mb-3">
                    <MessageCircle className="w-5 h-5 text-[#f97316]" /> {t('form.notes')}
                  </label>
                  <textarea
                    rows={3}
                    className="w-full px-6 py-4 bg-gray-50 border-2 border-transparent focus:border-[#d4af37] outline-none transition-all rounded-2xl resize-none"
                    placeholder={t('form.placeholders.notes')}
                    value={formData.notes}
                    onChange={(e) => setFormData({...formData, notes: e.target.value})}
                  />
                </div>
              </div>

              {/* Terms and Submit */}
              <div className="pt-6">
                <div className="flex items-center gap-3 mb-8">
                  <input
                    type="checkbox"
                    id="terms"
                    className="w-6 h-6 rounded-lg text-[#f97316] border-gray-300 focus:ring-[#f97316] cursor-pointer"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                  />
                  <label htmlFor="terms" className="text-gray-600 cursor-pointer select-none">
                    {isRTL ? 'أوافق على ' : 'I agree to '} <button type="button" onClick={() => setIsTermsModalOpen(true)} className="text-[#2d5016] font-bold underline">{isRTL ? 'الشروط والأحكام' : 'Terms & Conditions'}</button>
                  </label>
                </div>

                {/* Terms Modal */}
                {isTermsModalOpen && (
                  <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-white rounded-[32px] w-full max-w-2xl max-h-[80vh] overflow-y-auto relative shadow-2xl border-t-8 border-[#d4af37]">
                      <button 
                        onClick={() => setIsTermsModalOpen(false)}
                        className="absolute top-6 left-6 p-2 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
                      >
                        <X className="w-6 h-6 text-gray-600" />
                      </button>
                      
                      <div className="p-8 md:p-12 text-left">
                        <h3 className="text-3xl font-bold mb-8 text-[#2d5016]" style={{ fontFamily: 'var(--font-serif)' }}>{isRTL ? 'الشروط والأحكام' : 'Terms & Conditions'}</h3>
                        
                        <div className="space-y-6 text-gray-700 leading-relaxed font-medium" style={{ fontFamily: 'var(--font-sans)' }}>
                          <section>
                            <h4 className="text-xl font-bold mb-2 text-[#2d5016]">{isRTL ? '1. تأكيد الحجز' : '1. Booking Confirmation'}</h4>
                            <p>{isRTL ? 'يعتبر الحجز مؤكداً بقرار من فريقنا بعد مراجعة الطلب ودفع العربون المتفق عليه (إن وجد).' : 'Booking is considered confirmed after our team reviews your request and the agreed deposit (if any) is paid.'}</p>
                          </section>

                          <section>
                            <h4 className="text-xl font-bold mb-2 text-[#2d5016]">{isRTL ? '2. سياسة الإلغاء' : '2. Cancellation Policy'}</h4>
                            <ul className="list-disc list-inside space-y-2">
                              <li>{isRTL ? 'إلغاء قبل 48 ساعة من الرحلة: استرداد كامل المبلغ.' : 'Cancellation more than 48 hours before the trip: Full refund.'}</li>
                              <li>{isRTL ? 'إلغاء بعد 48 ساعة من الرحلة: يتم استرداد 50% من المبلغ.' : 'Cancellation after 48 hours: 50% refund.'}</li>
                            </ul>
                          </section>

                          <section>
                            <h4 className="text-xl font-bold mb-2 text-[#2d5016]">{isRTL ? '3. الظروف الجوية' : '3. Weather Conditions'}</h4>
                            <p>{isRTL ? 'في حال إلغاء الرحلة من طرفنا بسبب سوء الأحوال الجوية لضمان سلامتكم، يتم تخيير العميل بين استرداد كامل المبلغ أو اختيار موعد آخر للرحلة.' : 'In case of cancellation by us due to bad weather for your safety, customers can choose between a full refund or a different date.'}</p>
                          </section>

                          <section>
                            <h4 className="text-xl font-bold mb-2 text-[#2d5016]">{isRTL ? '4. المسؤولية والسلامة' : '4. Responsibility & Safety'}</h4>
                            <ul className="list-disc list-inside space-y-2">
                              <li>{isRTL ? 'يلتزم العميل باتباع كافة تعليمات المرشد السياحي لضمان سلامة الجميع.' : 'The customer must follow all guide instructions to ensure safety.'}</li>
                              <li>{isRTL ? 'أبها توب غير مسؤولة عن فقدان المقتنيات الشخصية أو الإصابات الناتجة عن مخالفة تعليمات السلامة.' : 'Abha Top is not responsible for loss of personal items or injuries resulting from non-compliance with safety rules.'}</li>
                            </ul>
                          </section>
                        </div>

                        <button 
                          onClick={() => setIsTermsModalOpen(false)}
                          className="w-full mt-10 py-4 bg-[#2d5016] text-white rounded-2xl font-bold hover:opacity-90 transition-opacity"
                        >
                          {isRTL ? 'إغلاق' : 'Close'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-6 rounded-[20px] text-white text-2xl font-bold shadow-xl hover:scale-[1.02] transition-all flex items-center justify-center gap-3 group"
                  style={{ 
                    background: 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)',
                    fontFamily: 'var(--font-sans)'
                  }}
                >
                  <span>{t('form.submit')}</span>
                  <MessageCircle className="w-7 h-7 group-hover:rotate-12 transition-transform" />
                </button>
              </div>
            </form>
          </div>
        </div>
      );

  if (embedded) {
    return (
      <div>
        {content}
      </div>
    );
  }

  return (
    <section className="py-16 md:py-20 bg-[#faf8f3]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {content}
      </div>
    </section>
  );
}
