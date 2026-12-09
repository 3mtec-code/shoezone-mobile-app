import { apiClient } from '@/api/client';
import { ApiResponse } from '@/types/api';
import { Order, OrderStatus, PaymentMethod } from '@/types/models';

export interface CreateOrderPayload {
  shipping_address: string;
  phone: string;
  payment_method: PaymentMethod;
  transaction_ref?: string;
  latitude?: number | null;
  longitude?: number | null;
}

export interface CreateOrderData {
  order_id: number;
  total_amount: number;
  status: OrderStatus;
  payment_status?: string;
}

export interface ReorderData {
  added_count: number;
  skipped_items: string[];
}

export const orderService = {
  async create(payload: CreateOrderPayload): Promise<ApiResponse<CreateOrderData>> {
    const res = await apiClient.post<ApiResponse<CreateOrderData>>('orders/create.php', payload);
    return res.data;
  },

  async list(): Promise<ApiResponse<Order[]>> {
    const res = await apiClient.get<ApiResponse<Order[]>>('orders/list.php');
    return res.data;
  },

  async detail(id: number): Promise<ApiResponse<Order>> {
    const res = await apiClient.get<ApiResponse<Order>>('orders/detail.php', {
      params: { id },
    });
    return res.data;
  },

  async cancel(id: number): Promise<ApiResponse<{ id: number; status: OrderStatus }>> {
    const res = await apiClient.post<ApiResponse<{ id: number; status: OrderStatus }>>(
      'orders/cancel.php',
      { id }
    );
    return res.data;
  },

  async reorder(orderId: number): Promise<ApiResponse<ReorderData>> {
    const res = await apiClient.post<ApiResponse<ReorderData>>('orders/reorder.php', {
      order_id: orderId,
    });
    return res.data;
  },
};
