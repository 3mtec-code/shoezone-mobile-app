import { apiClient } from '@/api/client';
import { ApiResponse } from '@/types/api';
import { AppNotification } from '@/types/models';

export const notificationService = {
  async list(): Promise<ApiResponse<AppNotification[]>> {
    const res = await apiClient.get<ApiResponse<AppNotification[]>>('notifications/list.php');
    return res.data;
  },

  async unreadCount(): Promise<ApiResponse<{ unread_count: number }>> {
    const res = await apiClient.get<ApiResponse<{ unread_count: number }>>(
      'notifications/unread_count.php'
    );
    return res.data;
  },

  async markRead(id?: number): Promise<ApiResponse<null>> {
    const res = await apiClient.post<ApiResponse<null>>(
      'notifications/mark_read.php',
      id ? { id } : { all: true }
    );
    return res.data;
  },
};
