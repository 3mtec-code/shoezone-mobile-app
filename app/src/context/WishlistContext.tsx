import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { wishlistService } from '@/api/services/wishlistService';
import { useAuth } from '@/context/AuthContext';
import { WishlistItem } from '@/types/models';

interface WishlistContextValue {
  ids: Set<number>;
  items: WishlistItem[];
  loading: boolean;
  load: () => Promise<void>;
  toggle: (productId: number) => Promise<boolean>;
  isWishlisted: (productId: number) => boolean;
}

const WishlistContext = createContext<WishlistContextValue | undefined>(undefined);

export const WishlistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, role } = useAuth();
  const [ids, setIds] = useState<Set<number>>(new Set());
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const load = useCallback(async () => {
    if (!user || role !== 'customer') {
      setIds(new Set());
      setItems([]);
      return;
    }
    setLoading(true);
    try {
      const res = await wishlistService.list();
      if (res.success && res.data) {
        setItems(res.data.items);
        setIds(new Set(res.data.ids));
      }
    } finally {
      setLoading(false);
    }
  }, [role, user]);

  useEffect(() => {
    if (user && role === 'customer') {
      void load().catch(() => {
        // Handled on screen when user interacts
      });
    } else {
      setIds(new Set());
      setItems([]);
    }
  }, [load, role, user]);

  const toggle = useCallback(
    async (productId: number): Promise<boolean> => {
      const res = await wishlistService.toggle(productId);
      const wishlisted = Boolean(res.data?.wishlisted);
      setIds((prev) => {
        const next = new Set(prev);
        if (wishlisted) {
          next.add(productId);
        } else {
          next.delete(productId);
        }
        return next;
      });
      await load();
      return wishlisted;
    },
    [load]
  );

  const isWishlisted = useCallback((productId: number) => ids.has(productId), [ids]);

  return (
    <WishlistContext.Provider
      value={{
        ids,
        items,
        loading,
        load,
        toggle,
        isWishlisted,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return ctx;
}
