import { apiClient } from '@/api/client';
import { ApiResponse } from '@/types/api';
import { CartSummary } from '@/types/models';

export interface AddToCartPayload {
  product_id: number;
  color_id?: number | null;
  size: string;
  quantity?: number;
}

export const cartService = {
  async list(): Promise<ApiResponse<CartSummary>> {
    const res = await apiClient.get<ApiResponse<CartSummary>>('cart/list.php');
    return res.data;
  },

  async add(payload: AddToCartPayload): Promise<ApiResponse<{ cart_item_id: number }>> {
    const res = await apiClient.post<ApiResponse<{ cart_item_id: number }>>(
      'cart/add.php',
      payload
    );
    return res.data;
  },

  async update(id: number, quantity: number): Promise<ApiResponse<{ id: number; quantity: number } | null>> {
    const res = await apiClient.post<ApiResponse<{ id: number; quantity: number } | null>>(
      'cart/update.php',
      { id, quantity }
    );
    return res.data;
  },

  async remove(id: number): Promise<ApiResponse<null>> {
    const res = await apiClient.post<ApiResponse<null>>('cart/remove.php', { id });
    return res.data;
  },

  async clear(): Promise<ApiResponse<null>> {
    const res = await apiClient.post<ApiResponse<null>>('cart/clear.php');
    return res.data;
  },
};
