import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { FloatingTabBar } from '@/navigation/FloatingTabBar';
import { CartScreen } from '@/screens/customer/CartScreen';
import { ChangePasswordScreen } from '@/screens/customer/ChangePasswordScreen';
import { CheckoutScreen } from '@/screens/customer/CheckoutScreen';
import { EditProfileScreen } from '@/screens/customer/EditProfileScreen';
import { HomeScreen } from '@/screens/customer/HomeScreen';
import { NotificationsScreen } from '@/screens/customer/NotificationsScreen';
import { OrderDetailScreen } from '@/screens/customer/OrderDetailScreen';
import { OrdersScreen } from '@/screens/customer/OrdersScreen';
import { ProductDetailScreen } from '@/screens/customer/ProductDetailScreen';
import { ProductListScreen } from '@/screens/customer/ProductListScreen';
import { ProfileScreen } from '@/screens/customer/ProfileScreen';
import { SearchScreen } from '@/screens/customer/SearchScreen';
import { WishlistScreen } from '@/screens/customer/WishlistScreen';
import {
  CartStackParamList,
  CustomerTabParamList,
  HomeStackParamList,
  ProfileStackParamList,
  SearchStackParamList,
  WishlistStackParamList,
} from '@/types/navigation';

const Tab = createBottomTabNavigator<CustomerTabParamList>();
const HomeStackNav = createNativeStackNavigator<HomeStackParamList>();
const SearchStackNav = createNativeStackNavigator<SearchStackParamList>();
const CartStackNav = createNativeStackNavigator<CartStackParamList>();
const WishlistStackNav = createNativeStackNavigator<WishlistStackParamList>();
const ProfileStackNav = createNativeStackNavigator<ProfileStackParamList>();

function HomeStackScreen() {
  return (
    <HomeStackNav.Navigator screenOptions={{ headerShown: false }}>
      <HomeStackNav.Screen name="HomeMain" component={HomeScreen} />
      <HomeStackNav.Screen name="ProductDetail" component={ProductDetailScreen} />
      <HomeStackNav.Screen name="ProductList" component={ProductListScreen} />
      <HomeStackNav.Screen name="Checkout" component={CheckoutScreen} />
      <HomeStackNav.Screen name="Orders" component={OrdersScreen} />
      <HomeStackNav.Screen name="OrderDetail" component={OrderDetailScreen} />
      <HomeStackNav.Screen name="Notifications" component={NotificationsScreen} />
      <HomeStackNav.Screen name="EditProfile" component={EditProfileScreen} />
      <HomeStackNav.Screen name="ChangePassword" component={ChangePasswordScreen} />
    </HomeStackNav.Navigator>
  );
}

function SearchStackScreen() {
  return (
    <SearchStackNav.Navigator screenOptions={{ headerShown: false }}>
      <SearchStackNav.Screen name="SearchMain" component={SearchScreen} />
      <SearchStackNav.Screen name="ProductDetail" component={ProductDetailScreen} />
      <SearchStackNav.Screen name="ProductList" component={ProductListScreen} />
      <SearchStackNav.Screen name="Checkout" component={CheckoutScreen} />
      <SearchStackNav.Screen name="Orders" component={OrdersScreen} />
      <SearchStackNav.Screen name="OrderDetail" component={OrderDetailScreen} />
      <SearchStackNav.Screen name="Notifications" component={NotificationsScreen} />
      <SearchStackNav.Screen name="EditProfile" component={EditProfileScreen} />
      <SearchStackNav.Screen name="ChangePassword" component={ChangePasswordScreen} />
    </SearchStackNav.Navigator>
  );
}

function CartStackScreen() {
  return (
    <CartStackNav.Navigator screenOptions={{ headerShown: false }}>
      <CartStackNav.Screen name="CartMain" component={CartScreen} />
      <CartStackNav.Screen name="ProductDetail" component={ProductDetailScreen} />
      <CartStackNav.Screen name="ProductList" component={ProductListScreen} />
      <CartStackNav.Screen name="Checkout" component={CheckoutScreen} />
      <CartStackNav.Screen name="Orders" component={OrdersScreen} />
      <CartStackNav.Screen name="OrderDetail" component={OrderDetailScreen} />
      <CartStackNav.Screen name="Notifications" component={NotificationsScreen} />
      <CartStackNav.Screen name="EditProfile" component={EditProfileScreen} />
      <CartStackNav.Screen name="ChangePassword" component={ChangePasswordScreen} />
    </CartStackNav.Navigator>
  );
}

function WishlistStackScreen() {
  return (
    <WishlistStackNav.Navigator screenOptions={{ headerShown: false }}>
      <WishlistStackNav.Screen name="WishlistMain" component={WishlistScreen} />
      <WishlistStackNav.Screen name="ProductDetail" component={ProductDetailScreen} />
      <WishlistStackNav.Screen name="ProductList" component={ProductListScreen} />
      <WishlistStackNav.Screen name="Checkout" component={CheckoutScreen} />
      <WishlistStackNav.Screen name="Orders" component={OrdersScreen} />
      <WishlistStackNav.Screen name="OrderDetail" component={OrderDetailScreen} />
      <WishlistStackNav.Screen name="Notifications" component={NotificationsScreen} />
      <WishlistStackNav.Screen name="EditProfile" component={EditProfileScreen} />
      <WishlistStackNav.Screen name="ChangePassword" component={ChangePasswordScreen} />
    </WishlistStackNav.Navigator>
  );
}

function ProfileStackScreen() {
  return (
    <ProfileStackNav.Navigator screenOptions={{ headerShown: false }}>
      <ProfileStackNav.Screen name="ProfileMain" component={ProfileScreen} />
      <ProfileStackNav.Screen name="ProductDetail" component={ProductDetailScreen} />
      <ProfileStackNav.Screen name="ProductList" component={ProductListScreen} />
      <ProfileStackNav.Screen name="Checkout" component={CheckoutScreen} />
      <ProfileStackNav.Screen name="Orders" component={OrdersScreen} />
      <ProfileStackNav.Screen name="OrderDetail" component={OrderDetailScreen} />
      <ProfileStackNav.Screen name="Notifications" component={NotificationsScreen} />
      <ProfileStackNav.Screen name="EditProfile" component={EditProfileScreen} />
      <ProfileStackNav.Screen name="ChangePassword" component={ChangePasswordScreen} />
    </ProfileStackNav.Navigator>
  );
}

export const CustomerTabs: React.FC = () => {
  return (
    <Tab.Navigator
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="HomeTab" component={HomeStackScreen} />
      <Tab.Screen name="SearchTab" component={SearchStackScreen} />
      <Tab.Screen name="CartTab" component={CartStackScreen} />
      <Tab.Screen name="WishlistTab" component={WishlistStackScreen} />
      <Tab.Screen name="ProfileTab" component={ProfileStackScreen} />
    </Tab.Navigator>
  );
};
