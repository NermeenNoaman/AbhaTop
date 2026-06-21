/**
 * CartContext — single source of truth for the shopping cart.
 *
 * Both <Header> (badge count) and <FullStore> (add-to-cart handler) consume
 * this context so that any mutation anywhere instantly reflects in the header
 * badge without a page reload.
 */

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { getMyCart, CartResponse } from '../services/cartService';

interface CartContextValue {
  cart: CartResponse | null;
  setCart: (cart: CartResponse | null) => void;
  refreshCart: () => Promise<void>;
  cartItemCount: number;
}

const CartContext = createContext<CartContextValue>({
  cart: null,
  setCart: () => {},
  refreshCart: async () => {},
  cartItemCount: 0,
});

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartResponse | null>(null);

  // Only fetch for logged-in non-admin/employee users
  const shouldLoadCart = () => {
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    const role = (localStorage.getItem('userRole') || '').trim().toLowerCase();
    return isLoggedIn && role !== 'admin' && role !== 'employee';
  };

  const refreshCart = useCallback(async () => {
    if (!shouldLoadCart()) return;
    try {
      const data = await getMyCart();
      setCart(data);
    } catch (err) {
      console.error('[CartContext] Failed to load cart:', err);
    }
  }, []);

  // Load once on mount
  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const cartItemCount = cart?.cart?.cartItems?.length ?? 0;

  return (
    <CartContext.Provider value={{ cart, setCart, refreshCart, cartItemCount }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
