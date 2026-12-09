import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  createDrawerNavigator,
  DrawerContentComponentProps,
  DrawerContentScrollView,
  DrawerItemList,
} from '@react-navigation/drawer';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useAuth } from '@/context/AuthContext';
import { AdminAlertsScreen } from '@/screens/admin/AdminAlertsScreen';
import { AdminOrderDetailScreen } from '@/screens/admin/AdminOrderDetailScreen';
import { AdminOrdersScreen } from '@/screens/admin/AdminOrdersScreen';
import { CategoriesScreen } from '@/screens/admin/CategoriesScreen';
import { DashboardScreen } from '@/screens/admin/DashboardScreen';
import { ProductFormScreen } from '@/screens/admin/ProductFormScreen';
import { ProductsScreen } from '@/screens/admin/ProductsScreen';
import { UsersScreen } from '@/screens/admin/UsersScreen';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius } from '@/theme/spacing';
import {
  AdminDrawerParamList,
  AdminOrdersStackParamList,
  AdminProductsStackParamList,
} from '@/types/navigation';
import { getInitials } from '@/utils/format';

const Drawer = createDrawerNavigator<AdminDrawerParamList>();
const ProductsStack = createNativeStackNavigator<AdminProductsStackParamList>();
const OrdersStack = createNativeStackNavigator<AdminOrdersStackParamList>();

function AdminProductsStack() {
  return (
    <ProductsStack.Navigator screenOptions={{ headerShown: false }}>
      <ProductsStack.Screen name="AdminProductsList" component={ProductsScreen} />
      <ProductsStack.Screen name="ProductForm" component={ProductFormScreen} />
    </ProductsStack.Navigator>
  );
}

function AdminOrdersStack() {
  return (
    <OrdersStack.Navigator screenOptions={{ headerShown: false }}>
      <OrdersStack.Screen name="AdminOrdersList" component={AdminOrdersScreen} />
      <OrdersStack.Screen name="AdminOrderDetail" component={AdminOrderDetailScreen} />
    </OrdersStack.Navigator>
  );
}

const CustomDrawerContent: React.FC<DrawerContentComponentProps> = (props) => {
  const { user, logout } = useAuth();
  const [confirmLogout, setConfirmLogout] = useState<boolean>(false);
  const [loggingOut, setLoggingOut] = useState<boolean>(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
      setConfirmLogout(false);
    }
  };

  return (
    <View style={styles.drawerWrap}>
      <DrawerContentScrollView {...props} contentContainerStyle={styles.drawerScroll}>
        <View style={styles.drawerHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{getInitials(user?.full_name ?? 'Admin')}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.adminBadge}>SHOEZONE ADMIN</Text>
            <Text style={styles.adminName} numberOfLines={1}>
              {user?.full_name ?? 'Admin'}
            </Text>
            <Text style={styles.adminEmail} numberOfLines={1}>
              {user?.email ?? ''}
            </Text>
          </View>
        </View>

        <View style={styles.itemsWrap}>
          <DrawerItemList {...props} />
        </View>
      </DrawerContentScrollView>

      <Pressable
        onPress={() => setConfirmLogout(true)}
        style={({ pressed }) => [styles.logoutBtn, pressed && { opacity: 0.85 }]}
      >
        <Ionicons name="log-out-outline" size={20} color={colors.danger} />
        <Text style={styles.logoutText}>Logout</Text>
      </Pressable>

      <ConfirmDialog
        visible={confirmLogout}
        title="Log Out"
        message="Are you sure you want to log out of the Admin Console?"
        confirmLabel="Logout"
        destructive
        loading={loggingOut}
        onConfirm={() => void handleLogout()}
        onCancel={() => setConfirmLogout(false)}
      />
    </View>
  );
};

export const AdminDrawer: React.FC = () => {
  return (
    <Drawer.Navigator
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        drawerActiveBackgroundColor: colors.primary,
        drawerActiveTintColor: colors.white,
        drawerInactiveTintColor: colors.text,
        drawerLabelStyle: {
          fontFamily: fontFamily.semibold,
          fontSize: 14.5,
        },
        drawerItemStyle: {
          borderRadius: 14,
          marginHorizontal: 8,
        },
      }}
    >
      <Drawer.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          drawerIcon: ({ color, size }) => (
            <Ionicons name="stats-chart-outline" size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen
        name="Alerts"
        component={AdminAlertsScreen}
        options={{
          title: 'Cart & Order Alerts',
          drawerIcon: ({ color, size }) => (
            <Ionicons name="notifications-outline" size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen
        name="Products"
        component={AdminProductsStack}
        options={{
          drawerIcon: ({ color, size }) => (
            <Ionicons name="footsteps-outline" size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen
        name="Categories"
        component={CategoriesScreen}
        options={{
          drawerIcon: ({ color, size }) => (
            <Ionicons name="pricetags-outline" size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen
        name="Orders"
        component={AdminOrdersStack}
        options={{
          drawerIcon: ({ color, size }) => (
            <Ionicons name="receipt-outline" size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen
        name="Users"
        component={UsersScreen}
        options={{
          drawerIcon: ({ color, size }) => (
            <Ionicons name="people-outline" size={size} color={color} />
          ),
        }}
      />
    </Drawer.Navigator>
  );
};

const styles = StyleSheet.create({
  drawerWrap: {
    flex: 1,
    backgroundColor: colors.mintTop,
  },
  drawerScroll: {
    paddingTop: 18,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 18,
    marginHorizontal: 12,
    marginBottom: 14,
    backgroundColor: colors.white,
    borderRadius: radius.xl,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: fontFamily.bold,
    fontSize: 17,
    color: colors.white,
  },
  adminBadge: {
    fontFamily: fontFamily.bold,
    fontSize: 10,
    color: colors.accent,
    letterSpacing: 0.8,
  },
  adminName: {
    fontFamily: fontFamily.bold,
    fontSize: 15.5,
    color: colors.text,
  },
  adminEmail: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.textSecondary,
  },
  itemsWrap: {
    flex: 1,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    margin: 16,
    padding: 14,
    borderRadius: 14,
    backgroundColor: colors.white,
  },
  logoutText: {
    fontFamily: fontFamily.bold,
    fontSize: 14.5,
    color: colors.danger,
  },
});
