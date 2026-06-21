import { useLanguage } from '../context/LanguageContext';
import { Clock } from 'lucide-react';

export default function GuideWaiting() {
  const { isRTL } = useLanguage();
  const fontSans = { fontFamily: 'var(--font-sans)' };

  return (
    <div className="min-h-screen flex items-center justify-center bg-white p-4" dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="text-center max-w-md animate-in fade-in zoom-in duration-500">
        <div className="w-20 h-20 bg-neutral-50 text-neutral-400 border border-neutral-100 rounded-full flex items-center justify-center mx-auto mb-8 shadow-sm">
          <Clock className="w-10 h-10" />
        </div>
        
        <h2 className="text-2xl font-bold text-gray-900 mb-4" style={{ fontFamily: 'var(--font-serif)' }}>
          {isRTL ? 'بانتظار موافقة الإدارة' : 'Waiting for Admin Approval'}
        </h2>
        
        <p className="text-gray-500 leading-relaxed text-lg" style={fontSans}>
          {isRTL
            ? 'شكراً لك، لقد تم استلام بياناتك ودفعك بنجاح. حسابك حالياً قيد المراجعة من قبل الإدارة وسنقوم بتفعيله قريباً.'
            : 'Thank you, your data and payment have been received successfully. Your account is currently under review by the administration and will be activated shortly.'}
        </p>

        <div className="mt-12">
          <p className="text-sm text-neutral-400 italic" style={fontSans}>
            {isRTL ? 'سيتم تحويلك للوحة التحكم فور الموافقة' : 'You will be redirected to the dashboard once approved'}
          </p>
        </div>
      </div>
    </div>
  );
}
