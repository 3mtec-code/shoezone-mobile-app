import { apiClient } from '@/api/client';
import { ApiResponse } from '@/types/api';
import { Category } from '@/types/models';

export const categoryService = {
  async list(): Promise<ApiResponse<Category[]>> {
    const res = await apiClient.get<ApiResponse<Category[]>>('categories/list.php');
    return res.data;
  },

  async create(name: string): Promise<ApiResponse<Category>> {
    const res = await apiClient.post<ApiResponse<Category>>('categories/create.php', { name });
    return res.data;
  },

  async update(id: number, name: string): Promise<ApiResponse<Category>> {
    const res = await apiClient.post<ApiResponse<Category>>('categories/update.php', {
      id,
      name,
    });
    return res.data;
  },

  async remove(id: number): Promise<ApiResponse<null>> {
    const res = await apiClient.post<ApiResponse<null>>('categories/delete.php', { id });
    return res.data;
  },
};
