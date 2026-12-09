export type UserRole = 'admin' | 'customer';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type PaymentMethod = 'cod' | 'telebirr';

export type PaymentStatus = 'unpaid' | 'pending_verification' | 'paid' | 'refunded';

export type ProductGender = 'men' | 'women' | 'unisex';

export type ProductFilterKey = 'popular' | 'men' | 'women' | 'trail' | 'new';

export interface User {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  role: UserRole;
  is_active: boolean;
  created_at?: string;
}

export interface Category {
  id: number;
  name: string;
  product_count?: number;
  created_at?: string;
}

export interface ProductColor {
  id: number;
  product_id: number;
  color_name: string;
  color_hex: string;
  image: string;
  image_url: string | null;
}

export interface ProductListItem {
  id: number;
  category_id: number;
  category_name: string;
  name: string;
  subtitle: string;
  brand: string;
  gender: ProductGender;
  type: string;
  price: number;
  stock: number;
  sizes: string[];
  is_popular: boolean;
  is_new: boolean;
  image_url: string | null;
  default_color_id: number | null;
  colors_count: number;
  rating: number;
  review_count: number;
  match_percent?: number;
  matched_color_name?: string;
}

export interface VisualSearchResult {
  detected_hex: string;
  items: ProductListItem[];
}

export interface Review {
  id: number;
  user_id: number;
  user_name: string;
  product_id: number;
  rating: number;
  comment: string;
  verified_purchase?: boolean;
  created_at: string;
}

export interface Product {
  id: number;
  category_id: number;
  category_name: string;
  name: string;
  subtitle: string;
  brand: string;
  gender: ProductGender;
  type: string;
  description: string;
  price: number;
  stock: number;
  sizes: string[];
  is_popular: boolean;
  is_new: boolean;
  image_url: string | null;
  colors: ProductColor[];
  reviews: Review[];
  rating: number;
  review_count: number;
  rating_breakdown?: Record<'1' | '2' | '3' | '4' | '5', number>;
  created_at?: string;
}

export interface CartItem {
  id: number;
  product_id: number;
  color_id: number | null;
  color_name: string;
  color_hex: string;
  size: string;
  quantity: number;
  product_name: string;
  product_subtitle: string;
  unit_price: number;
  line_total: number;
  stock: number;
  is_available?: boolean;
  stock_warning?: 'out_of_stock' | 'low_stock' | null;
  image_url: string | null;
}

export interface CartSummary {
  items: CartItem[];
  subtotal: number;
  delivery_fee: number;
  total: number;
  count: number;
}

export interface WishlistItem extends ProductListItem {}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  product_name: string;
  color_name: string;
  size: string;
  quantity: number;
  unit_price: number;
  image_url: string | null;
}

export interface Order {
  id: number;
  user_id: number;
  customer_name?: string;
  customer_email?: string;
  total_amount: number;
  delivery_fee: number;
  status: OrderStatus;
  payment_method: PaymentMethod;
  payment_status?: PaymentStatus;
  transaction_ref?: string | null;
  shipping_address: string;
  phone: string;
  latitude?: number | null;
  longitude?: number | null;
  tracking_number?: string;
  estimated_delivery?: string;
  item_count?: number;
  created_at: string;
  items?: OrderItem[];
}

export interface AppNotification {
  id: number;
  user_id: number;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface CartActivityItem {
  id: number;
  product_id: number;
  customer_name: string;
  customer_phone: string;
  product_name: string;
  color_name: string;
  size: string;
  quantity: number;
  price: number;
  image_url: string | null;
  created_at: string;
}

export interface AdminStats {
  stats: {
    total_users: number;
    total_products: number;
    total_orders: number;
    total_revenue: number;
    active_cart_items?: number;
  };
  orders_by_status: Record<OrderStatus, number>;
  low_stock_products: Array<{
    id: number;
    name: string;
    stock: number;
    price: number;
    image_url: string | null;
  }>;
  recent_cart_activity?: CartActivityItem[];
  unread_alerts?: number;
}
