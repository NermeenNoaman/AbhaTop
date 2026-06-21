import { useState, useEffect } from 'react';
import {
  Wallet, Clock, ArrowUpRight, Loader2, X,
  Banknote, CreditCard, AlertCircle, RefreshCw,
  CheckCircle2, TrendingUp
} from 'lucide-react';
import {
  getMyWallet, submitWithdrawal,
  WalletData, WithdrawPayload,
} from '../../services/walletService';

// ─── Font injection (Cairo / Tajawal) ─────────────────────────────────────────
const FONT_STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;900&family=Tajawal:wght@400;500;700&display=swap');
  .wallet-root { font-family: 'Cairo', 'Tajawal', sans-serif !important; }
`;

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmt = (n: number) =>
  n.toLocaleString('ar-SA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ─── Shared classes ───────────────────────────────────────────────────────────
const inputCls =
  'w-full px-4 py-3 rounded-xl border border-gray-200 outline-none ' +
  'focus:border-[#d4b26f] focus:ring-2 focus:ring-[#d4b26f]/20 ' +
  'transition-all bg-gray-50 text-gray-800 font-medium text-sm';

const labelCls =
  'text-[11px] font-semibold text-slate-500 uppercase tracking-wider ' +
  'mb-1.5 flex items-center gap-1.5';

// ─── Withdraw Modal ───────────────────────────────────────────────────────────
interface WithdrawModalProps {
  availableBalance: number;
  onClose: () => void;
  onSuccess: () => void;
}

function WithdrawModal({ availableBalance, onClose, onSuccess }: WithdrawModalProps) {
  const [form, setForm] = useState<WithdrawPayload>({ amount: 0, bankName: '', iban: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const validate = (): string | null => {
    if (!form.bankName.trim()) return 'يرجى إدخال اسم البنك';
    if (!form.iban.trim())     return 'يرجى إدخال رقم الآيبان';
    if (form.amount <= 0)      return 'يرجى إدخال مبلغ صحيح';
    if (form.amount > availableBalance)
      return `المبلغ يتجاوز رصيدك المتاح (${fmt(availableBalance)} ر.س)`;
    return null;
  };

  const handleSubmit = async () => {
    const err = validate();
    if (err) { setError(err); return; }
    setError(null);
    setLoading(true);
    try {
      await submitWithdrawal(form);
      setSuccess(true);
      setTimeout(() => { onSuccess(); onClose(); }, 2200);
    } catch (e: any) {
      const msg = e?.response?.data?.message || e?.response?.data || e?.message || 'حدث خطأ';
      setError(typeof msg === 'string' ? msg : 'حدث خطأ، يرجى المحاولة مرة أخرى');
    } finally { setLoading(false); }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm wallet-root"
      dir="rtl"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <style>{FONT_STYLE}</style>
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
        style={{ animation: 'scaleIn .2s ease' }}
      >
        {/* Modal Header */}
        <div className="px-6 pt-6 pb-4 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#d4b26f]/10 flex items-center justify-center shrink-0">
                <Banknote className="w-5 h-5 text-[#d4b26f]" />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-800">طلب سحب رصيد</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  المتاح:{' '}
                  <span className="text-[#d4b26f] font-bold">{fmt(availableBalance)} ر.س</span>
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="px-6 py-5 space-y-4">
          {success ? (
            <div className="flex flex-col items-center gap-4 py-8">
              <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center">
                <CheckCircle2 className="w-9 h-9 text-[#d4af37]" />
              </div>
              <div className="text-center space-y-1">
                <p className="text-base font-bold text-gray-800">تم إرسال طلب السحب بنجاح</p>
                <p className="text-sm text-slate-400">سيتم مراجعة طلبك من قبل الإدارة وتحويل المبلغ قريباً</p>
              </div>
            </div>
          ) : (
            <>
              {/* Amount */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className={labelCls}>
                    <Banknote className="w-3.5 h-3.5 text-[#d4b26f]" />
                    المبلغ المراد سحبه (ر.س)
                  </label>
                  <span className="text-[11px] text-amber-600 font-semibold bg-amber-50 border border-amber-100 px-2 py-0.5 rounded-md">
                    بحد أقصى {fmt(availableBalance)} ر.س
                  </span>
                </div>
                <input
                  type="number" min={1} max={availableBalance}
                  className={inputCls}
                  placeholder=""
                  value={form.amount || ''}
                  onChange={e => setForm(f => ({ ...f, amount: parseFloat(e.target.value) || 0 }))}
                />
              </div>

              {/* Bank Name */}
              <div>
                <label className={labelCls}>
                  <CreditCard className="w-3.5 h-3.5 text-[#d4b26f]" />
                  اسم البنك
                </label>
                <input
                  type="text"
                  className={inputCls}
                  placeholder=""
                  value={form.bankName}
                  onChange={e => setForm(f => ({ ...f, bankName: e.target.value }))}
                />
              </div>

              {/* IBAN */}
              <div>
                <label className={labelCls}>
                  <CreditCard className="w-3.5 h-3.5 text-[#d4b26f]" />
                  رقم الآيبان (IBAN)
                </label>
                <input
                  type="text" dir="ltr"
                  className={`${inputCls} tracking-widest`}
                  placeholder=""
                  value={form.iban}
                  onChange={e => setForm(f => ({ ...f, iban: e.target.value.toUpperCase() }))}
                />
              </div>

              {/* Error */}
              {error && (
                <div className="flex items-start gap-2 px-4 py-3 rounded-xl bg-red-50 border border-red-100 text-red-600 text-sm">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p className="font-medium">{error}</p>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-1">
                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="flex-1 py-3 rounded-xl text-white font-semibold flex items-center justify-center gap-2
                    bg-gradient-to-r from-[#c5a45e] to-[#d4b26f]
                    hover:opacity-90 active:scale-[0.98] transition-all shadow-sm
                    disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading
                    ? <Loader2 className="w-4 h-4 animate-spin" />
                    : <Banknote className="w-4 h-4" />}
                  {loading ? 'جاري الإرسال...' : 'إرسال طلب السحب'}
                </button>
                <button
                  onClick={onClose}
                  className="px-5 py-3 rounded-xl border border-gray-200 font-medium text-gray-500 hover:bg-gray-50 text-sm transition-colors"
                >
                  إلغاء
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <style>{`
        @keyframes scaleIn {
          from { transform: scale(0.93); opacity: 0; }
          to   { transform: scale(1);    opacity: 1; }
        }
      `}</style>
    </div>
  );
}

// ─── Balance Card ─────────────────────────────────────────────────────────────
interface BalanceCardProps {
  label: string;
  sub: string;
  value: number;
  icon: React.ReactNode;
  iconBg: string;
}

function BalanceCard({ label, sub, value, icon, iconBg }: BalanceCardProps) {
  return (
    <div className="bg-white border border-gray-100 shadow-sm rounded-2xl p-6 flex flex-col justify-between transition-all hover:shadow-md group">
      <div className="flex items-start justify-between mb-5">
        <div>
          <p className="text-slate-500 font-medium text-sm mb-0.5">{label}</p>
          <p className="text-[11px] text-slate-400 font-normal">{sub}</p>
        </div>
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${iconBg} group-hover:scale-110 transition-transform`}>
          {icon}
        </div>
      </div>

      <div>
        <p className="text-[#d4b26f] text-3xl font-bold tracking-tight leading-none">
          {fmt(value)}
        </p>
        <p className="text-slate-400 text-xs font-normal mt-1">ريال سعودي</p>
      </div>
    </div>
  );
}

// ─── Main: Guide Wallet Page ──────────────────────────────────────────────────
export default function GuideWalletPage() {
  const [wallet, setWallet]     = useState<WalletData | null>(null);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);

  const loadWallet = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getMyWallet();
      setWallet(data);
    } catch {
      setError('تعذّر تحميل بيانات المحفظة. يرجى المحاولة مرة أخرى.');
    } finally { setLoading(false); }
  };

  useEffect(() => { loadWallet(); }, []);

  return (
    <div className="space-y-7 wallet-root" dir="rtl">
      <style>{FONT_STYLE}</style>

      {/* ── Page Header ── */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-800 flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#d4b26f]/10 flex items-center justify-center">
              <Wallet className="w-5 h-5 text-[#d4b26f]" />
            </div>
            المحفظة الرقمية
          </h1>
          <p className="text-sm text-slate-400 font-medium mt-1 mr-11">
            تابع رصيدك وأرسل طلبات السحب بكل سهولة
          </p>
        </div>

        {/* Refresh — minimalist outline icon button */}
        <button
          onClick={loadWallet}
          disabled={loading}
          title="تحديث البيانات"
          className="w-9 h-9 rounded-xl border border-gray-200 flex items-center justify-center text-slate-400
            hover:border-[#d4b26f] hover:text-[#d4b26f] transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* ── Loading skeleton ── */}
      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {[0, 1, 2].map(i => (
            <div key={i} className="bg-white border border-gray-100 rounded-2xl p-6 animate-pulse">
              <div className="flex justify-between mb-5">
                <div className="space-y-2">
                  <div className="h-3 w-28 bg-gray-100 rounded-full" />
                  <div className="h-2.5 w-20 bg-gray-100 rounded-full" />
                </div>
                <div className="w-11 h-11 rounded-xl bg-gray-100" />
              </div>
              <div className="h-8 w-32 bg-gray-100 rounded-xl mb-2" />
              <div className="h-2.5 w-16 bg-gray-100 rounded-full" />
            </div>
          ))}
        </div>
      )}

      {/* ── Error ── */}
      {!loading && error && (
        <div className="flex items-center gap-3 px-5 py-4 rounded-2xl bg-red-50 border border-red-100 text-red-600">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <p className="font-medium text-sm">{error}</p>
          <button
            onClick={loadWallet}
            className="mr-auto text-xs underline underline-offset-2 font-medium"
          >
            إعادة المحاولة
          </button>
        </div>
      )}

      {/* ── Balance Cards ── */}
      {!loading && wallet && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <BalanceCard
              label="إجمالي الرصيد"
              sub="إجمالي ما حققته حتى الآن"
              value={wallet.totalBalance}
              iconBg="bg-[#d4b26f]/10"
              icon={<TrendingUp className="w-5 h-5 text-[#d4b26f]" />}
            />
            <BalanceCard
              label="الرصيد المعلق"
              sub="في انتظار اكتمال فترة الحجوزات"
              value={wallet.pendingBalance}
              iconBg="bg-amber-50"
              icon={<Clock className="w-5 h-5 text-amber-500" />}
            />
            <BalanceCard
              label="الرصيد المتاح للسحب"
              sub="جاهز للتحويل البنكي الآن"
              value={wallet.availableBalance}
              iconBg="bg-slate-50"
              icon={<ArrowUpRight className="w-5 h-5 text-[#d4af37]" />}
            />
          </div>

          {/* ── Withdraw Action Banner ── */}
          <div className="bg-white border border-gray-100 shadow-sm rounded-2xl p-5 flex flex-col sm:flex-row items-center gap-5">
            {/* Left info */}
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-[#d4b26f]/10 flex items-center justify-center shrink-0">
                <ArrowUpRight className="w-5 h-5 text-[#d4b26f]" />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-700">استلام النقود</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  الرصيد المتاح:{' '}
                  <span className="text-[#d4b26f] font-bold">{fmt(wallet.availableBalance)} ر.س</span>
                </p>
              </div>
            </div>

            {/* Gold CTA button */}
            <button
              onClick={() => setShowModal(true)}
              disabled={wallet.availableBalance <= 0}
              className="sm:mr-auto flex items-center gap-2 px-5 py-3 rounded-xl text-white font-semibold text-sm
                bg-gradient-to-r from-[#c5a45e] to-[#d4b26f]
                shadow-sm hover:opacity-90 active:scale-[0.98] transition-all
                disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Banknote className="w-4 h-4" />
              طلب سحب رصيد
            </button>
          </div>

          {/* No balance hint */}
          {wallet.availableBalance <= 0 && (
            <p className="text-center text-xs text-slate-400 -mt-3 pb-1">
              💡 لا يوجد رصيد متاح للسحب حالياً. يمكنك السحب بمجرد اكتمال فترة الحجوزات.
            </p>
          )}
        </>
      )}

      {/* ── Withdraw Modal ── */}
      {showModal && wallet && (
        <WithdrawModal
          availableBalance={wallet.availableBalance}
          onClose={() => setShowModal(false)}
          onSuccess={loadWallet}
        />
      )}
    </div>
  );
}
