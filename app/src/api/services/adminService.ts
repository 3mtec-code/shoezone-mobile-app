import { apiClient } from '@/api/client';
import { ApiResponse } from '@/types/api';
import { AdminStats, Order, OrderStatus, PaymentStatus, User, UserRole } from '@/types/models';

export interface UpdateUserPayload {
  user_id: number;
  role?: UserRole;
  is_active?: boolean;
}

export const adminService = {
  async dashboard(): Promise<ApiResponse<AdminStats>> {
    const res = await apiClient.get<ApiResponse<AdminStats>>('admin/dashboard.php');
    return res.data;
  },

  async orders(status?: OrderStatus | ''): Promise<ApiResponse<Order[]>> {
    const res = await apiClient.get<ApiResponse<Order[]>>('admin/orders.php', {
      params: status ? { status } : {},
    });
    return res.data;
  },

  async updateOrderStatus(
    orderId: number,
    status: OrderStatus
  ): Promise<ApiResponse<{ id: number; status: OrderStatus }>> {
    const res = await apiClient.post<ApiResponse<{ id: number; status: OrderStatus }>>(
      'admin/order_status.php',
      { order_id: orderId, status }
    );
    return res.data;
  },

  async updatePaymentStatus(
    orderId: number,
    paymentStatus: PaymentStatus
  ): Promise<ApiResponse<{ id: number; payment_status: PaymentStatus }>> {
    const res = await apiClient.post<ApiResponse<{ id: number; payment_status: PaymentStatus }>>(
      'admin/payment_status.php',
      { order_id: orderId, payment_status: paymentStatus }
    );
    return res.data;
  },

  async users(q?: string): Promise<ApiResponse<User[]>> {
    const res = await apiClient.get<ApiResponse<User[]>>('admin/users.php', {
      params: q ? { q } : {},
    });
    return res.data;
  },

  async updateUser(payload: UpdateUserPayload): Promise<ApiResponse<{ user: User }>> {
    const res = await apiClient.post<ApiResponse<{ user: User }>>(
      'admin/user_update.php',
      payload
    );
    return res.data;
  },

  async deleteUser(userId: number): Promise<ApiResponse<null>> {
    const res = await apiClient.post<ApiResponse<null>>('admin/user_delete.php', {
      user_id: userId,
    });
    return res.data;
  },
};
