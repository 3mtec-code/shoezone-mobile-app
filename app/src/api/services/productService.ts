import { apiClient } from '@/api/client';
import { ApiResponse, PaginatedData } from '@/types/api';
import {
  Product,
  ProductFilterKey,
  ProductGender,
  ProductListItem,
  VisualSearchResult,
} from '@/types/models';

export interface ProductListParams {
  filter?: ProductFilterKey | '';
  q?: string;
  category_id?: number;
  min_price?: number;
  max_price?: number;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'popular';
  page?: number;
  limit?: number;
}

export interface ColorUploadInput {
  id?: number;
  name: string;
  hex: string;
  existing_image?: string;
  imageUri?: string;
  fileName?: string;
  mimeType?: string;
}

export interface ProductMutationPayload {
  id?: number;
  name: string;
  subtitle: string;
  brand: string;
  category_id: number;
  gender: ProductGender;
  type: string;
  description: string;
  price: number;
  stock: number;
  sizes: string;
  is_popular: boolean;
  is_new: boolean;
  colors: ColorUploadInput[];
}

interface MultipartFileValue {
  uri: string;
  name: string;
  type: string;
}

function buildProductFormData(payload: ProductMutationPayload): FormData {
  const form = new FormData();
  if (payload.id !== undefined) {
    form.append('id', String(payload.id));
  }
  form.append('name', payload.name);
  form.append('subtitle', payload.subtitle);
  form.append('brand', payload.brand);
  form.append('category_id', String(payload.category_id));
  form.append('gender', payload.gender);
  form.append('type', payload.type);
  form.append('description', payload.description);
  form.append('price', String(payload.price));
  form.append('stock', String(payload.stock));
  form.append('sizes', payload.sizes);
  form.append('is_popular', payload.is_popular ? '1' : '0');
  form.append('is_new', payload.is_new ? '1' : '0');

  payload.colors.forEach((color, idx) => {
    if (color.id !== undefined) {
      form.append(`colors[${idx}][id]`, String(color.id));
    }
    form.append(`colors[${idx}][name]`, color.name);
    form.append(`colors[${idx}][hex]`, color.hex);
    if (color.existing_image) {
      form.append(`colors[${idx}][existing_image]`, color.existing_image);
    }
    if (color.imageUri && !color.imageUri.startsWith('http')) {
      const filePart: MultipartFileValue = {
        uri: color.imageUri,
        name: color.fileName ?? `color_${idx}.png`,
        type: color.mimeType ?? 'image/png',
      };
      // React Native FormData expects { uri, name, type } cast via Blob interface
      form.append(`colors[${idx}][image]`, filePart as unknown as Blob);
    }
  });

  return form;
}

export const productService = {
  async list(params: ProductListParams = {}): Promise<ApiResponse<PaginatedData<ProductListItem>>> {
    const res = await apiClient.get<ApiResponse<PaginatedData<ProductListItem>>>(
      'products/list.php',
      { params }
    );
    return res.data;
  },

  async detail(id: number): Promise<ApiResponse<Product>> {
    const res = await apiClient.get<ApiResponse<Product>>('products/detail.php', {
      params: { id },
    });
    return res.data;
  },

  async create(
    payload: ProductMutationPayload
  ): Promise<ApiResponse<{ id: number; image_url: string | null }>> {
    const form = buildProductFormData(payload);
    const res = await apiClient.post<ApiResponse<{ id: number; image_url: string | null }>>(
      'products/create.php',
      form,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      }
    );
    return res.data;
  },

  async update(payload: ProductMutationPayload): Promise<ApiResponse<{ id: number }>> {
    const form = buildProductFormData(payload);
    const res = await apiClient.post<ApiResponse<{ id: number }>>(
      'products/update.php',
      form,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      }
    );
    return res.data;
  },

  async remove(id: number): Promise<ApiResponse<null>> {
    const res = await apiClient.post<ApiResponse<null>>('products/delete.php', { id });
    return res.data;
  },

  async visualSearch(
    imageUri: string,
    mimeType = 'image/jpeg',
    styleHint?: string
  ): Promise<ApiResponse<VisualSearchResult>> {
    const form = new FormData();
    const filePart: MultipartFileValue = {
      uri: imageUri,
      name: `visual_${Date.now()}.jpg`,
      type: mimeType,
    };
    form.append('image', filePart as unknown as Blob);
    if (styleHint) {
      form.append('style_hint', styleHint);
    }
    const res = await apiClient.post<ApiResponse<VisualSearchResult>>(
      'products/visual_search.php',
      form,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      }
    );
    return res.data;
  },
};
