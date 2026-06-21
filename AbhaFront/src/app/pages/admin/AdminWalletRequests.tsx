import { useState, useEffect } from 'react';
import {
  Banknote, Loader2, CheckCircle2, AlertCircle,
  RefreshCw, Clock, User, Phone, Mail, CreditCard, Check
} from 'lucide-react';
import {
  getPendingWithdrawRequests, approveWithdrawRequest,
  PendingWithdrawRequest
} from '../../services/walletService';

const fmt = (n: number) =>
  n.toLocaleString('ar-SA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString('ar-SA', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });

export default function AdminWalletRequests() {
  const [requests, setRequests] = useState<PendingWithdrawRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [approvingId, setApprovingId] = useState<number | null>(null);
  const [successId, setSuccessId] = useState<number | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getPendingWithdrawRequests();
      setRequests(data);
    } catch (e: any) {
      setError('تعذّر تحميل طلبات السحب. يرجى المحاولة مرة أخرى.');
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleApprove = async (req: PendingWithdrawRequest) => {
    if (!window.confirm(`هل أنت متأكد من الموافقة على تحويل ${fmt(req.amount)} ريال للمرشد ${req.guideName}؟`)) return;
    setApprovingId(req.requestId);
    try {
      await approveWithdrawRequest(req.requestId);
      setSuccessId(req.requestId);
      setTimeout(() => {
        setRequests(prev => prev.filter(r => r.requestId !== req.requestId));
        setSuccessId(null);
      }, 1500);
    } catch (e: any) {
      const msg = e?.response?.data?.message || e?.message || 'حدث خطأ';
      alert(typeof msg === 'string' ? msg : 'حدث خطأ أثناء الموافقة');
    } finally { setApprovingId(null); }
  };

  return (
    <div className="space-y-6" dir="rtl">

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#1e293b] flex items-center justify-center shadow">
              <Banknote className="w-5 h-5 text-white" />
            </div>
            طلبات سحب الرصيد المعلقة
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {!loading && !error && (
              <span className="font-bold text-[#1e293b]">{requests.length}</span>
            )}{' '}
            {!loading && !error && 'طلب بانتظار الموافقة والتحويل'}
          </p>
        </div>
        <button onClick={load}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 text-sm font-bold transition-colors">
          <RefreshCw className="w-4 h-4" />تحديث
        </button>
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-10 h-10 animate-spin text-[#1e293b]" />
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="flex items-center gap-3 px-6 py-5 rounded-2xl bg-red-50 border border-red-200 text-red-700">
          <AlertCircle className="w-6 h-6 shrink-0" />
          <p className="font-bold">{error}</p>
          <button onClick={load} className="mr-auto text-sm underline">إعادة المحاولة</button>
        </div>
      )}

      {/* Empty */}
      {!loading && !error && requests.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
          <div className="w-20 h-20 rounded-full bg-green-50 flex items-center justify-center">
            <CheckCircle2 className="w-10 h-10 text-green-500" />
          </div>
          <h3 className="text-xl font-black text-gray-700">لا توجد طلبات معلقة</h3>
          <p className="text-gray-400 text-sm">جميع طلبات سحب الرصيد تمت الموافقة عليها ✅</p>
        </div>
      )}

      {/* Table */}
      {!loading && !error && requests.length > 0 && (
        <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ background: 'linear-gradient(135deg,#1e293b,#0f172a)' }}>
                  {['المرشد', 'رقم الجوال', 'البريد الإلكتروني', 'المبلغ', 'البنك', 'الآيبان', 'تاريخ الطلب', 'الإجراء'].map(h => (
                    <th key={h} className="px-4 py-4 text-right text-xs font-black text-white/90 whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {requests.map((req, idx) => {
                  const isApproving = approvingId === req.requestId;
                  const isDone = successId === req.requestId;
                  return (
                    <tr key={req.requestId}
                      className={`transition-all ${isDone ? 'bg-green-50' : idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/40'} hover:bg-[#f0fdf4]`}>

                      {/* Guide Name */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-[#1e293b]/10 flex items-center justify-center shrink-0">
                            <User className="w-4 h-4 text-[#1e293b]" />
                          </div>
                          <span className="font-bold text-gray-800">{req.guideName}</span>
                        </div>
                      </td>

                      {/* Phone */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-gray-600">
                          <Phone className="w-3.5 h-3.5 text-gray-400" />
                          <span dir="ltr" className="font-mono text-xs">{req.phoneNumber}</span>
                        </div>
                      </td>

                      {/* Email */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-gray-600">
                          <Mail className="w-3.5 h-3.5 text-gray-400" />
                          <span className="text-xs">{req.guideEmail}</span>
                        </div>
                      </td>

                      {/* Amount */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className="text-base font-black text-[#1e293b]">{fmt(req.amount)}</span>
                        <span className="text-xs text-gray-400 mr-1">ريال</span>
                      </td>

                      {/* Bank */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <CreditCard className="w-3.5 h-3.5 text-gray-400" />
                          <span className="font-semibold text-gray-700">{req.bankName}</span>
                        </div>
                      </td>

                      {/* IBAN */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span dir="ltr" className="font-mono text-xs text-gray-600 bg-gray-100 px-2 py-1 rounded-lg tracking-wider">
                          {req.iban}
                        </span>
                      </td>

                      {/* Date */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-gray-500 text-xs">
                          <Clock className="w-3.5 h-3.5" />
                          {fmtDate(req.requestDate)}
                        </div>
                      </td>

                      {/* Action */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        <button
                          onClick={() => handleApprove(req)}
                          disabled={isApproving || isDone}
                          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-black transition-all shadow-md
                            ${isDone
                              ? 'bg-green-100 text-slate-800 cursor-default'
                              : 'bg-[#1e293b] text-white hover:bg-[#0f172a] hover:scale-105 active:scale-95 disabled:opacity-60'}`}>
                          {isApproving
                            ? <Loader2 className="w-4 h-4 animate-spin" />
                            : isDone
                            ? <><Check className="w-4 h-4" />تمت الموافقة</>
                            : <><CheckCircle2 className="w-4 h-4" />تأكيد التحويل</>}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Summary Footer */}
          <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 flex items-center gap-4 flex-wrap">
            <span className="text-xs text-gray-500 font-semibold">
              إجمالي المبالغ المطلوبة:
            </span>
            <span className="text-base font-black text-[#1e293b]">
              {fmt(requests.reduce((s, r) => s + r.amount, 0))} ريال
            </span>
            <span className="text-xs text-gray-400 mr-auto">({requests.length} طلب معلق)</span>
          </div>
        </div>
      )}
    </div>
  );
}
