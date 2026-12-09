import { apiClient } from '@/api/client';
import { ApiResponse } from '@/types/api';
import { Review } from '@/types/models';

export interface CreateReviewPayload {
  product_id: number;
  rating: number;
  comment: string;
}

export const reviewService = {
  async create(payload: CreateReviewPayload): Promise<ApiResponse<Review>> {
    const res = await apiClient.post<ApiResponse<Review>>('reviews/create.php', payload);
    return res.data;
  },
};
