import { useState, useEffect, useCallback } from 'react';
import {
  getPendingOrders,
  updateOrderStatus,
  PendingOrder,
  OrderItem,
} from '../../services/adminOrderService';
import { getFullImageUrl } from '../../services/api';
import {
  Loader2,
  RefreshCw,
  ShoppingBag,
  Phone,
  User,
  Hash,
  CheckCircle2,
  XCircle,
  Package,
  AlertCircle,
} from 'lucide-react';

/* ─────────────────────────────────────────────────────── */
/* Product thumbnail inside each order card                */
/* ─────────────────────────────────────────────────────── */
function ProductThumb({ item }: { item: OrderItem }) {
  const [imgError, setImgError] = useState(false);
  const src = getFullImageUrl(item.productImage);

  return (
    <div className="flex items-center gap-3 bg-gray-50 border border-gray-100 rounded-xl p-3">
      {/* Image */}
      <div className="w-14 h-14 rounded-lg overflow-hidden flex-shrink-0 bg-gray-200 flex items-center justify-center">
        {src && !imgError ? (
          <img
            src={src}
            alt={item.productNameAr}
            className="w-full h-full object-cover"
            onError={() => setImgError(true)}
          />
        ) : (
          <Package className="w-6 h-6 text-gray-400" />
        )}
      </div>

      {/* Name + Quantity */}
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-gray-800 text-sm line-clamp-1">{item.productNameAr}</p>
        {item.productNameEn && (
          <p className="text-xs text-gray-400 line-clamp-1" dir="ltr">{item.productNameEn}</p>
        )}
        <div className="flex items-center gap-1 mt-1">
          <span className="text-xs text-gray-500">الكمية:</span>
          <span className="text-xs font-extrabold bg-[#1e293b]/10 text-[#1e293b] px-2 py-0.5 rounded-full">
            × {item.quantity}
          </span>
        </div>
      </div>

      {/* Price */}
      <div className="flex-shrink-0 text-left">
        <span className="text-sm font-bold text-[var(--luxury-gold)] block">
          {item.price.toFixed(2)} ر.س
        </span>
        {item.quantity > 1 && (
          <span className="text-xs text-gray-400">
            الإجمالي: {(item.price * item.quantity).toFixed(2)}
          </span>
        )}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────── */
/* Single order card                                       */
/* ─────────────────────────────────────────────────────── */
interface OrderCardProps {
  order: PendingOrder;
  onAction: (orderNumber: number, status: 'Completed' | 'Canceled') => Promise<void>;
  processing: boolean;
}

function OrderCard({ order, onAction, processing }: OrderCardProps) {
  return (
    <div
      className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden flex flex-col"
      style={{ animation: 'fadeInUp 0.4s ease both' }}
    >
      {/* ── Header ── */}
      <div className="bg-gradient-to-l from-[#1e293b]/10 to-[var(--luxury-gold)]/10 px-5 py-4 border-b border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Hash className="w-4 h-4 text-[var(--luxury-gold)]" />
          <span className="font-bold text-gray-900 text-sm tracking-wide">
            طلب رقم: {order.orderNumber}
          </span>
        </div>
        <div className="bg-[var(--luxury-gold)] text-black text-sm font-extrabold px-3 py-1 rounded-full">
          {order.grandTotal.toFixed(2)} ر.س
        </div>
      </div>

      {/* ── Body ── */}
      <div className="p-5 flex-1 space-y-4">

        {/* Customer info */}
        <div className="flex flex-col gap-2">
          <h3 className="text-xs uppercase tracking-widest text-gray-400 font-semibold mb-1">
            بيانات العميل
          </h3>
          <div className="flex items-center gap-3 bg-blue-50 border border-blue-100 rounded-xl px-4 py-2.5">
            <User className="w-4 h-4 text-blue-500 flex-shrink-0" />
            <span className="text-sm font-semibold text-gray-800">{order.customerName}</span>
          </div>
          <div className="flex gap-2">
            <a
              href={`tel:${order.customerPhone}`}
              className="flex-1 flex items-center gap-3 bg-green-50 border border-green-100 rounded-xl px-4 py-2.5 hover:bg-green-100 transition-colors group"
            >
              <Phone className="w-4 h-4 text-green-600 flex-shrink-0" />
              <span className="text-sm font-semibold text-slate-800 group-hover:underline" dir="ltr">
                {order.customerPhone}
              </span>
            </a>
            <a
              href={`https://wa.me/${(order.customerPhone || '').replace(/\D/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-[42px] h-[42px] flex-shrink-0 flex items-center justify-center bg-[#25D366] hover:bg-[#1DA851] rounded-full text-white transition-all hover:scale-105 shadow-sm"
              title="تواصل عبر واتساب"
            >
              <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/>
              </svg>
            </a>
          </div>
        </div>

        {/* Items list — uses order.items (correct API field) */}
        <div>
          <h3 className="text-xs uppercase tracking-widest text-gray-400 font-semibold mb-2">
            المنتجات المطلوبة ({order.items?.length ?? 0})
          </h3>
          <div className="space-y-2 max-h-52 overflow-y-auto pl-1">
            {Array.isArray(order.items) && order.items.length > 0 ? (
              order.items.map((item) => (
                <ProductThumb key={item.productId} item={item} />
              ))
            ) : (
              <p className="text-sm text-gray-400 text-center py-4">لا توجد منتجات</p>
            )}
          </div>
        </div>
      </div>

      {/* ── Action Buttons ── */}
      <div className="px-5 pb-5 pt-2 grid grid-cols-2 gap-3">
        <button
          id={`complete-order-${order.orderNumber}`}
          onClick={() => onAction(order.orderNumber, 'Completed')}
          disabled={processing}
          className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 text-white font-bold text-sm hover:brightness-110 hover:scale-[1.03] transition-all disabled:opacity-60 disabled:hover:scale-100 shadow-sm"
        >
          {processing ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <CheckCircle2 className="w-4 h-4" />
          )}
          تم التسليم
        </button>

        <button
          id={`cancel-order-${order.orderNumber}`}
          onClick={() => onAction(order.orderNumber, 'Canceled')}
          disabled={processing}
          className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-500 text-white font-bold text-sm hover:bg-red-600 hover:scale-[1.03] transition-all disabled:opacity-60 disabled:hover:scale-100 shadow-sm"
        >
          {processing ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <XCircle className="w-4 h-4" />
          )}
          إلغاء الطلب
        </button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────── */
/* Main page component                                     */
/* ─────────────────────────────────────────────────────── */
export default function AdminOrders() {
  const [orders, setOrders] = useState<PendingOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingOrder, setProcessingOrder] = useState<number | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getPendingOrders();
      setOrders(data);
    } catch (err: any) {
      console.error('Failed to fetch pending orders', err);
      setError(
        err?.response?.data?.message || 'فشل تحميل الطلبات. تحقق من الاتصال بالخادم.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleAction = async (orderNumber: number, status: 'Completed' | 'Canceled') => {
    const label = status === 'Completed' ? 'تسليم' : 'إلغاء';
    if (!window.confirm(`هل أنت متأكد من ${label} الطلب رقم ${orderNumber}؟`)) return;

    try {
      setProcessingOrder(orderNumber);
      await updateOrderStatus(orderNumber, status);
      setOrders(prev => prev.filter(o => o.orderNumber !== orderNumber));
      showToast(
        status === 'Completed'
          ? `✅ تم تأكيد تسليم الطلب ${orderNumber}`
          : `❌ تم إلغاء الطلب ${orderNumber}`,
        status === 'Completed' ? 'success' : 'error'
      );
    } catch (err: any) {
      console.error('Failed to update order status', err);
      showToast(
        err?.response?.data?.message || `فشل تحديث حالة الطلب ${orderNumber}`,
        'error'
      );
    } finally {
      setProcessingOrder(null);
    }
  };

  return (
    <div className="space-y-6">

      {/* ── Toast ── */}
      {toast && (
        <div
          className={`fixed top-6 left-1/2 -translate-x-1/2 z-[9999] px-6 py-3 rounded-2xl shadow-2xl text-white font-bold text-sm flex items-center gap-2 ${
            toast.type === 'success' ? 'bg-green-600' : 'bg-red-600'
          }`}
          style={{ animation: 'fadeInDown 0.3s ease' }}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5" />
          ) : (
            <XCircle className="w-5 h-5" />
          )}
          {toast.message}
        </div>
      )}

      {/* ── Page Header ── */}
      <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-1 font-serif flex items-center gap-2">
            <ShoppingBag className="w-6 h-6 text-[var(--luxury-gold)]" />
            إدارة الطلبات
          </h1>
          <p className="text-gray-500 text-sm">
            الطلبات المدفوعة المعلقة بانتظار الشحن أو التسليم
          </p>
        </div>

        <div className="flex items-center gap-3">
          {!loading && !error && (
            <span className="bg-[var(--luxury-gold)]/15 text-[var(--luxury-gold)] font-extrabold px-4 py-2 rounded-xl text-sm border border-[var(--luxury-gold)]/30">
              {orders.length} طلب معلق
            </span>
          )}
          <button
            id="refresh-orders-btn"
            onClick={fetchOrders}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-medium text-sm transition-all disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            تحديث
          </button>
        </div>
      </div>

      {/* ── Loading ── */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <Loader2 className="w-12 h-12 animate-spin text-[var(--luxury-gold)]" />
          <p className="text-gray-500 font-medium">جارٍ تحميل الطلبات...</p>
        </div>

      /* ── Error ── */
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
          <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center">
            <AlertCircle className="w-8 h-8 text-red-500" />
          </div>
          <p className="text-red-600 font-semibold">{error}</p>
          <button
            onClick={fetchOrders}
            className="mt-2 px-6 py-2.5 bg-[#1e293b] text-white rounded-xl font-bold hover:brightness-110 transition-all"
          >
            إعادة المحاولة
          </button>
        </div>

      /* ── Empty ── */
      ) : orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
          <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center">
            <ShoppingBag className="w-10 h-10 text-gray-300" />
          </div>
          <p className="text-xl font-bold text-gray-400">لا توجد طلبات معلقة حالياً</p>
          <p className="text-gray-400 text-sm">
            ستظهر هنا الطلبات المدفوعة التي تحتاج إلى معالجة
          </p>
        </div>

      /* ── Cards Grid ── */
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {orders.map(order => (
            <OrderCard
              key={order.orderNumber}
              order={order}
              onAction={handleAction}
              processing={processingOrder === order.orderNumber}
            />
          ))}
        </div>
      )}

      {/* Animations */}
      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeInDown {
          from { opacity: 0; transform: translate(-50%, -10px); }
          to   { opacity: 1; transform: translate(-50%, 0); }
        }
      `}</style>
    </div>
  );
}
