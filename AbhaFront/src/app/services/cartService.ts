import api from './api';

export interface CartItem {
  id: number;
  entityId: number;
  entityType: string;
  productNameEn: string;
  productNameAr: string;
  unitPrice: number;
  quantity: number;
  productImage?: string;
  itemTotal: number;
}

export interface Cart {
  id: number;
  userId: number;
  cartItems: CartItem[];
  totalPrice: number;
}

/** Wrapper returned by GET /api/Cart/my-cart (new shape with VAT) */
export interface CartResponse {
  cart: Cart;
  totalBase: number;
  totalVat: number;
  grandTotal: number;
  vatPercentage: number;
}

// Get the current user's cart (returns the full wrapper with VAT info)
export const getMyCart = async (): Promise<CartResponse> => {
  const response = await api.get('/Cart/my-cart');
  return response.data;
};

export interface AddToCartDto {
  entityId: number;
  entityType: string;
  quantity: number;
  unitPrice: number;
  productNameAr: string;
  productNameEn: string;
  productImage: string;
}

// Add an item to the cart
export const addToCart = async (data: AddToCartDto): Promise<CartResponse> => {
  const response = await api.post('/Cart/add', data);
  return response.data;
};

// Update an item's quantity in the cart
export const updateCartItem = async (cartItemId: number, quantity: number): Promise<CartResponse> => {
  const response = await api.put(`/Cart/update-quantity/${cartItemId}?quantity=${quantity}`, { quantity });
  return response.data;
};

// Delete an item from the cart
export const removeCartItem = async (cartItemId: number): Promise<CartResponse> => {
  const response = await api.delete(`/Cart/item/${cartItemId}`);
  return response.data;
};

// Clear the entire cart
export const clearCart = async (): Promise<void> => {
  await api.delete('/Cart/clear');
};

// استجابة الـ Checkout من الـ Backend
export interface CheckoutResponse {
  message: string;
  orderNumber: number;
  totalAmount: number;
}

// Checkout — يُرسل paymentMethod=Online لتفعيل دورة الدفع عبر ميسر
export const checkoutCart = async (): Promise<CheckoutResponse> => {
  const response = await api.post<CheckoutResponse>('/Cart/checkout?paymentMethod=Online');
  return response.data;
};
