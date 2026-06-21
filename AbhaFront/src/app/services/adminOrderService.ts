import api from './api';

/** Matches the actual API response shape */
export interface OrderItem {
  productId: number;
  productNameAr: string;
  productNameEn: string;
  productImage: string | null;
  price: number;
  quantity: number;
}

export interface PendingOrder {
  orderNumber: number;       // API returns a number, not a string
  orderStatus: string;
  paymentStatus: string;
  grandTotal: number;
  customerName: string;
  customerPhone: string;
  items: OrderItem[];        // API field is "items", not "products"
}

/** GET /api/AdminOrders/pending-orders — token auto-attached by axios interceptor */
export async function getPendingOrders(): Promise<PendingOrder[]> {
  const response = await api.get<PendingOrder[]>('/AdminOrders/pending-orders');
  return response.data;
}

/** PUT /api/AdminOrders/update-status/{orderNumber} */
export async function updateOrderStatus(
  orderNumber: number,
  newStatus: 'Completed' | 'Canceled'
): Promise<void> {
  await api.put(`/AdminOrders/update-status/${orderNumber}`, { newStatus });
}
