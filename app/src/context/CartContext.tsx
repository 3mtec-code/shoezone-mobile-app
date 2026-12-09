import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { cartService } from '@/api/services/cartService';
import { useAuth } from '@/context/AuthContext';
import { CartItem } from '@/types/models';

interface CartContextValue {
  items: CartItem[];
  count: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
  loading: boolean;
  loadCart: () => Promise<void>;
  addToCart: (
    productId: number,
    colorId: number | null | undefined,
    size: string,
    qty?: number
  ) => Promise<void>;
  updateQty: (cartItemId: number, qty: number) => Promise<void>;
  removeItem: (cartItemId: number) => Promise<void>;
  clearCart: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, role } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [count, setCount] = useState<number>(0);
  const [subtotal, setSubtotal] = useState<number>(0);
  const [deliveryFee, setDeliveryFee] = useState<number>(0);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);

  const resetCartState = useCallback(() => {
    setItems([]);
    setCount(0);
    setSubtotal(0);
    setDeliveryFee(0);
    setTotal(0);
  }, []);

  const loadCart = useCallback(async () => {
    if (!user || role !== 'customer') {
      resetCartState();
      return;
    }
    setLoading(true);
    try {
      const res = await cartService.list();
      if (res.success && res.data) {
        setItems(res.data.items);
        setCount(res.data.count);
        setSubtotal(res.data.subtotal);
        setDeliveryFee(res.data.delivery_fee);
        setTotal(res.data.total);
      }
    } finally {
      setLoading(false);
    }
  }, [resetCartState, role, user]);

  useEffect(() => {
    if (user && role === 'customer') {
      void loadCart().catch(() => {
        // Initial background load failures are handled on CartScreen
      });
    } else {
      resetCartState();
    }
  }, [loadCart, resetCartState, role, user]);

  const addToCart = useCallback(
    async (
      productId: number,
      colorId: number | null | undefined,
      size: string,
      qty = 1
    ) => {
      await cartService.add({
        product_id: productId,
        color_id: colorId ?? null,
        size,
        quantity: qty,
      });
      await loadCart();
    },
    [loadCart]
  );

  const updateQty = useCallback(
    async (cartItemId: number, qty: number) => {
      await cartService.update(cartItemId, qty);
      await loadCart();
    },
    [loadCart]
  );

  const removeItem = useCallback(
    async (cartItemId: number) => {
      await cartService.remove(cartItemId);
      await loadCart();
    },
    [loadCart]
  );

  const clearCart = useCallback(async () => {
    await cartService.clear();
    resetCartState();
  }, [resetCartState]);

  return (
    <CartContext.Provider
      value={{
        items,
        count,
        subtotal,
        deliveryFee,
        total,
        loading,
        loadCart,
        addToCart,
        updateQty,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
