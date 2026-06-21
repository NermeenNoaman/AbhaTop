import { useState } from 'react';
import { Lock, Eye, EyeOff, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { changePassword } from '../../services/authService';

/**
 * Shared Change Password page — works for any authenticated role.
 * The `changePassword` service call automatically attaches the Bearer
 * token via the Axios interceptor in api.ts.
 */
export default function ChangePasswordPage() {
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleChange = (field: keyof typeof form, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
    // Clear feedback on typing
    setSuccessMsg('');
    setErrorMsg('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');

    if (form.newPassword !== form.confirmNewPassword) {
      setErrorMsg('كلمات المرور الجديدة غير متطابقة.');
      return;
    }

    setIsLoading(true);
    try {
      await changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
        confirmNewPassword: form.confirmNewPassword,
      });

      setSuccessMsg('تم تغيير كلمة المرور بنجاح.');
      setForm({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
    } catch (err: any) {
      let msg = 'حدث خطأ، يرجى المحاولة مجدداً.';

      if (err?.response?.data?.errors) {
        const firstKey = Object.keys(err.response.data.errors)[0];
        msg = err.response.data.errors[firstKey][0];
      } else if (
        Array.isArray(err?.response?.data) &&
        err.response.data.length > 0 &&
        err.response.data[0].description
      ) {
        msg = err.response.data[0].description;
      } else if (err?.response?.data?.message || typeof err?.response?.data === 'string') {
        msg = err?.response?.data?.message || err?.response?.data;
      }

      // Translate common ASP.NET Identity error phrases to Arabic
      const lower = msg.toLowerCase();
      if (lower.includes('minimum length')) msg = 'كلمة المرور يجب أن تكون 8 أحرف على الأقل.';
      else if (lower.includes('incorrect password')) msg = 'كلمة المرور الحالية غير صحيحة.';
      else if (lower.includes('non alphanumeric')) msg = 'كلمة المرور يجب أن تحتوي على رمز خاص (مثل @, #, $).';
      else if (lower.includes('one lowercase')) msg = 'كلمة المرور يجب أن تحتوي على حرف صغير (a-z).';
      else if (lower.includes('one uppercase')) msg = 'كلمة المرور يجب أن تحتوي على حرف كبير (A-Z).';
      else if (lower.includes('do not match')) msg = 'كلمات المرور غير متطابقة.';

      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const inputBase =
    'w-full bg-gray-50 border border-gray-200 text-gray-900 rounded-xl py-3.5 px-4 ' +
    'focus:outline-none focus:border-[#1e293b] focus:bg-white transition-all font-medium text-sm';

  const PasswordField = ({
    label,
    field,
    show,
    onToggle,
  }: {
    label: string;
    field: keyof typeof form;
    show: boolean;
    onToggle: () => void;
  }) => (
    <div className="space-y-2">
      <label className="block text-sm font-bold text-gray-700">{label}</label>
      <div className="relative">
        <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type={show ? 'text' : 'password'}
          required
          value={form[field]}
          onChange={e => handleChange(field, e.target.value)}
          className={`${inputBase} pr-10 pl-10`}
          placeholder="••••••••"
        />
        <button
          type="button"
          onClick={onToggle}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#1e293b] transition-colors"
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );

  return (
    <div dir="rtl" className="max-w-lg">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900" style={{ fontFamily: 'var(--font-serif)' }}>
          تغيير كلمة المرور
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          أدخل كلمة مرورك الحالية ثم اختر كلمة مرور جديدة قوية.
        </p>
      </div>

      {/* Success Banner */}
      {successMsg && (
        <div className="flex items-center gap-3 p-4 mb-6 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 animate-fade-in">
          <CheckCircle className="w-5 h-5 shrink-0" />
          <p className="text-sm font-medium">{successMsg}</p>
        </div>
      )}

      {/* Error Banner */}
      {errorMsg && (
        <div className="flex items-center gap-3 p-4 mb-6 bg-red-50 border border-red-200 rounded-xl text-red-700 animate-fade-in">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <p className="text-sm font-medium">{errorMsg}</p>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-gray-100 rounded-2xl p-8 shadow-sm space-y-6"
      >
        <PasswordField
          label="كلمة المرور الحالية"
          field="currentPassword"
          show={showCurrent}
          onToggle={() => setShowCurrent(v => !v)}
        />
        <PasswordField
          label="كلمة المرور الجديدة"
          field="newPassword"
          show={showNew}
          onToggle={() => setShowNew(v => !v)}
        />
        <PasswordField
          label="تأكيد كلمة المرور الجديدة"
          field="confirmNewPassword"
          show={showConfirm}
          onToggle={() => setShowConfirm(v => !v)}
        />

        {/* Match indicator */}
        {form.newPassword && form.confirmNewPassword && (
          <p
            className={`text-xs font-medium ${
              form.newPassword === form.confirmNewPassword
                ? 'text-[#d4af37]'
                : 'text-red-500'
            }`}
          >
            {form.newPassword === form.confirmNewPassword
              ? '✓ كلمات المرور متطابقة'
              : '✗ كلمات المرور غير متطابقة'}
          </p>
        )}

        <div className="pt-2">
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 rounded-xl font-bold text-white transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed hover:opacity-90 active:scale-95"
            style={{ backgroundColor: '#1e293b' }}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>جارٍ التغيير...</span>
              </>
            ) : (
              'تغيير كلمة المرور'
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
