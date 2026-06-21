import { useState } from 'react';
import { X, Trash2, Plus, Minus, ShoppingBag, Loader2, Receipt } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { updateCartItem, removeCartItem, clearCart, checkoutCart, CartResponse } from '../services/cartService';
import api, { getFullImageUrl } from '../services/api';
import { paymentApi } from '../services/paymentService';

interface CartModalProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartResponse | null;
  setCart: (cart: CartResponse | null) => void;
  refreshCart: () => void;
}

export function CartModal({ isOpen, onClose, cart, setCart, refreshCart }: CartModalProps) {
  const { t, isRTL } = useLanguage();
  const [isLoading, setIsLoading] = useState(false);
  const [processingId, setProcessingId] = useState<number | null>(null);

  if (!isOpen) return null;

  const handleUpdateQuantity = async (itemId: number, newQuantity: number) => {
    if (newQuantity < 1) return;
    setProcessingId(itemId);
    try {
      await updateCartItem(itemId, newQuantity);
      refreshCart();
    } catch (error) {
      console.error('Failed to update quantity', error);
    } finally {
      setProcessingId(null);
    }
  };

  const handleRemoveItem = async (itemId: number) => {
    setProcessingId(itemId);
    try {
      await removeCartItem(itemId);
      refreshCart();
    } catch (error) {
      console.error('Failed to remove item', error);
    } finally {
      setProcessingId(null);
    }
  };

  const handleClearCart = async () => {
    setIsLoading(true);
    try {
      await clearCart();
      setCart(null);
      onClose();
    } catch (error) {
      console.error('Failed to clear cart', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCheckout = async () => {
    setIsLoading(true);
    try {
      // الخطوة 1: إنشاء الأوردر وجلب orderNumber
      const order = await checkoutCart();
      console.log('[CartModal] Checkout response:', order);

      const { orderNumber, totalAmount } = order;

      // الخطوة 2: بدء جلسة الدفع عبر ميسر
      console.log(`[CartModal] Initiating payment for orderNumber=${orderNumber}, amount=${totalAmount}`);
      const paymentPayload = {
        type: "ProductOrder",
        entityId: Number(orderNumber),
        bookingEntityType: null,
        startDate: null,
        endDate: null,
        noOfAdults: 0,
        noOfChildren: 0,
        noOfElderly: 0,
        notes: "",
        paymentMethod: "Online"
      };

      console.log("Sending Secured Payload to Initiate:", paymentPayload);
      const response = await api.post('/Payment/initiate', paymentPayload);
      const paymentResult = response.data;

      console.log('[CartModal] Payment initiate response:', paymentResult);

      // الخطوة 3: تحويل المستخدم لصفحة دفع ميسر
      const redirectUrl = paymentResult.url ?? paymentResult.transaction_url ?? null;

      if (redirectUrl) {
        console.log('[CartModal] Redirecting to Moyasar:', redirectUrl);
        // ملاحظة: السلة لا تُمسح هنا — تُمسح فقط عند نجاح الدفع في Callback
        onClose();
        window.location.href = redirectUrl;
      } else {
        console.error('[CartModal] No redirect URL in payment response:', paymentResult);
        throw new Error(isRTL ? 'لم يتم الحصول على رابط الدفع' : 'No payment URL returned');
      }
    } catch (error: any) {
      console.error('[CartModal] Checkout/Payment error:', error?.response?.data ?? error?.message);
      const msg = error?.response?.data?.message ?? error?.message;
      alert(
        typeof msg === 'string'
          ? msg
          : isRTL
          ? 'حدث خطأ أثناء إتمام الطلب.'
          : 'An error occurred during checkout.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  // ── Read from the new nested structure ──────────────────
  const items = cart?.cart?.cartItems || [];
  const totalBase    = cart?.totalBase    ?? 0;
  const totalVat     = cart?.totalVat     ?? 0;
  const grandTotal   = cart?.grandTotal   ?? 0;
  const vatPct       = cart?.vatPercentage ?? 0;

  return (
    <div className="fixed inset-0 z-[100] flex justify-end" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Full-screen Panel */}
      <div className="relative w-full h-full bg-white shadow-2xl flex flex-col animate-fade-in">

        {/* ── Header ── */}
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-100 w-full shrink-0">
          <div className="flex items-center gap-3">
            <h2 className="text-xl sm:text-2xl font-bold" style={{ color: '#2d5016', fontFamily: 'var(--font-serif)' }}>
              {isRTL ? 'سلة المشتريات' : 'Shopping Cart'}
            </h2>
            {items.length > 0 && (
              <button
                onClick={handleClearCart}
                disabled={isLoading}
                className="text-xs text-red-500 font-medium hover:underline disabled:opacity-50 flex items-center gap-1 bg-red-50 px-2 py-1 rounded-md transition-colors"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                <Trash2 className="w-3 h-3" />
                {isRTL ? 'إفراغ' : 'Clear'}
              </button>
            )}
          </div>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 transition-colors">
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        {/* ── Cart Items ── */}
        <div className="flex-1 overflow-y-auto p-6 bg-[#faf8f3]">
          <div className="max-w-5xl mx-auto w-full space-y-6">

            {items.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-400 space-y-4 pt-24">
                <ShoppingBag className="w-16 h-16 opacity-20" />
                <p className="text-lg font-medium" style={{ fontFamily: 'var(--font-sans)' }}>
                  {isRTL ? 'السلة فارغة' : 'Your cart is empty'}
                </p>
              </div>
            ) : (
              <>
                {/* Product rows */}
                {items.map((item) => (
                  <div key={item.id} className="flex gap-4 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                    {/* Product Image */}
                    <div className="w-20 h-20 bg-white rounded-xl overflow-hidden shrink-0 border border-gray-200">
                      {item.productImage ? (
                        <img
                          src={getFullImageUrl(item.productImage)}
                          alt={isRTL ? item.productNameAr : item.productNameEn}
                          className="w-full h-full object-cover"
                          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                        />
                      ) : (
                        <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                          <ShoppingBag className="w-8 h-8 text-gray-300" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="font-bold text-gray-900 line-clamp-1" style={{ fontFamily: 'var(--font-serif)' }}>
                          {isRTL ? item.productNameAr : item.productNameEn}
                        </h3>
                        <p className="text-[#d4af37] font-black mt-1 text-sm sm:text-base" style={{ fontFamily: 'var(--font-sans)' }}>
                          {item.unitPrice} <span className="text-xs font-normal text-gray-500">{isRTL ? 'ر.س' : 'SAR'}</span>{' '}
                          <span className="text-xs font-normal text-gray-400">
                            {isRTL ? 'للقطعة' : 'per piece'}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center justify-between mt-3">
                        <div className="flex items-center bg-white rounded-lg border border-gray-200">
                          <button
                            onClick={() => handleUpdateQuantity(item.id, item.quantity - 1)}
                            disabled={item.quantity <= 1 || processingId === item.id}
                            className="p-1.5 hover:bg-gray-50 disabled:opacity-50 transition-colors"
                          >
                            <Minus className="w-4 h-4 text-gray-600" />
                          </button>
                          <span className="w-8 text-center font-bold text-sm">
                            {processingId === item.id
                              ? <Loader2 className="w-4 h-4 animate-spin mx-auto text-gray-400" />
                              : item.quantity}
                          </span>
                          <button
                            onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}
                            disabled={processingId === item.id}
                            className="p-1.5 hover:bg-gray-50 transition-colors"
                          >
                            <Plus className="w-4 h-4 text-gray-600" />
                          </button>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="font-bold text-gray-800 text-sm" style={{ fontFamily: 'var(--font-sans)' }}>
                            {item.itemTotal.toFixed(2)} <span className="text-[10px] text-gray-500">{isRTL ? 'ر.س' : 'SAR'}</span>
                          </span>
                          <button
                            onClick={() => handleRemoveItem(item.id)}
                            disabled={processingId === item.id}
                            className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {/* ── Invoice Summary ── */}
                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
                  <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-100 bg-gray-50">
                    <Receipt className="w-5 h-5 text-[#2d5016]" />
                    <h3 className="font-bold text-gray-800" style={{ fontFamily: 'var(--font-serif)' }}>
                      {isRTL ? 'تفاصيل الفاتورة' : 'Invoice Summary'}
                    </h3>
                  </div>
                  <div className="divide-y divide-gray-100">
                    {/* Total Base */}
                    <div className="flex items-center justify-between px-5 py-3">
                      <span className="text-gray-600 text-sm font-medium">
                        {isRTL ? 'المجموع المبدئي' : 'Subtotal'}
                      </span>
                      <span className="font-bold text-gray-900" style={{ fontFamily: 'var(--font-sans)' }}>
                        {totalBase.toFixed(2)} <span className="text-xs text-gray-500 font-normal">{isRTL ? 'ر.س' : 'SAR'}</span>
                      </span>
                    </div>

                    {/* VAT */}
                    <div className="flex items-center justify-between px-5 py-3">
                      <span className="text-gray-600 text-sm font-medium">
                        {isRTL
                          ? `ضريبة القيمة المضافة (${vatPct}%)`
                          : `VAT (${vatPct}%)`}
                      </span>
                      <span className="font-bold text-orange-500" style={{ fontFamily: 'var(--font-sans)' }}>
                        + {totalVat.toFixed(2)} <span className="text-xs text-orange-400 font-normal">{isRTL ? 'ر.س' : 'SAR'}</span>
                      </span>
                    </div>

                    {/* Grand Total */}
                    <div className="flex items-center justify-between px-5 py-4 bg-[#2d5016]/5">
                      <span className="text-[#2d5016] font-extrabold text-base">
                        {isRTL ? 'الإجمالي الشامل للضريبة' : 'Grand Total (incl. VAT)'}
                      </span>
                      <span className="text-[#2d5016] font-extrabold text-lg" style={{ fontFamily: 'var(--font-sans)' }}>
                        {grandTotal.toFixed(2)} <span className="text-sm font-bold opacity-80">{isRTL ? 'ر.س' : 'SAR'}</span>
                      </span>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* ── Sticky Bottom Bar ── */}
        {items.length > 0 && (
          <div className="border-t border-gray-200 bg-white p-4 shadow-[0_-4px_15px_rgba(0,0,0,0.05)] shrink-0">
            <div className="max-w-5xl mx-auto w-full flex items-center justify-between gap-4">
              <div className="flex flex-col">
                <span className="text-xs text-gray-500 font-semibold" style={{ fontFamily: 'var(--font-sans)' }}>
                  {isRTL ? 'الإجمالي الشامل' : 'Total Price'}
                </span>
                <span className="text-xl sm:text-2xl font-black text-[#2d5016]" style={{ fontFamily: 'var(--font-sans)' }}>
                  {grandTotal.toFixed(2)} <span className="text-sm font-bold opacity-80">{isRTL ? 'ر.س' : 'SAR'}</span>
                </span>
              </div>
              
              <button
                onClick={handleCheckout}
                disabled={isLoading}
                className="px-6 sm:px-10 py-3 sm:py-3.5 rounded-xl text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 hover:opacity-90 transition-all disabled:opacity-70 shadow-md bg-green-500 active:scale-95 shrink-0"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : (isRTL ? 'إتمام الطلب' : 'Checkout')}
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
