import { NavigatorScreenParams } from '@react-navigation/native';
import { ProductFilterKey } from './models';

export type RootStackParamList = {
  CustomerMain: undefined;
  AuthModal: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  ResetPassword: { email?: string; demoCode?: string } | undefined;
};

export type CustomerSharedStackParams = {
  ProductDetail: { productId: number };
  ProductList: { title?: string; filter?: ProductFilterKey } | undefined;
  Checkout: undefined;
  Orders: undefined;
  OrderDetail: { orderId: number };
  Notifications: undefined;
  EditProfile: undefined;
  ChangePassword: undefined;
};

export type HomeStackParamList = {
  HomeMain: undefined;
} & CustomerSharedStackParams;

export type SearchStackParamList = {
  SearchMain: { initialFilter?: ProductFilterKey } | undefined;
} & CustomerSharedStackParams;

export type CartStackParamList = {
  CartMain: undefined;
} & CustomerSharedStackParams;

export type WishlistStackParamList = {
  WishlistMain: undefined;
} & CustomerSharedStackParams;

export type ProfileStackParamList = {
  ProfileMain: undefined;
} & CustomerSharedStackParams;

export type CustomerTabParamList = {
  HomeTab: NavigatorScreenParams<HomeStackParamList>;
  SearchTab: NavigatorScreenParams<SearchStackParamList>;
  CartTab: NavigatorScreenParams<CartStackParamList>;
  WishlistTab: NavigatorScreenParams<WishlistStackParamList>;
  ProfileTab: NavigatorScreenParams<ProfileStackParamList>;
};

export type AdminProductsStackParamList = {
  AdminProductsList: undefined;
  ProductForm: { productId?: number } | undefined;
};

export type AdminOrdersStackParamList = {
  AdminOrdersList: undefined;
  AdminOrderDetail: { orderId: number };
};

export type AdminDrawerParamList = {
  Dashboard: undefined;
  Alerts: undefined;
  Products: NavigatorScreenParams<AdminProductsStackParamList>;
  Categories: undefined;
  Orders: NavigatorScreenParams<AdminOrdersStackParamList>;
  Users: undefined;
};
