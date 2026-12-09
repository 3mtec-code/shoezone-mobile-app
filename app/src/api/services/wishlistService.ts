import { apiClient } from '@/api/client';
import { ApiResponse } from '@/types/api';
import { WishlistItem } from '@/types/models';

export interface WishlistListData {
  items: WishlistItem[];
  ids: number[];
}

export interface WishlistToggleData {
  product_id: number;
  wishlisted: boolean;
}

export const wishlistService = {
  async list(): Promise<ApiResponse<WishlistListData>> {
    const res = await apiClient.get<ApiResponse<WishlistListData>>('wishlist/list.php');
    return res.data;
  },

  async toggle(productId: number): Promise<ApiResponse<WishlistToggleData>> {
    const res = await apiClient.post<ApiResponse<WishlistToggleData>>('wishlist/toggle.php', {
      product_id: productId,
    });
    return res.data;
  },
};
