import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CompositeScreenProps, useFocusEffect } from '@react-navigation/native';
import { DrawerScreenProps } from '@react-navigation/drawer';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { extractErrorMessage } from '@/api/client';
import { adminService } from '@/api/services/adminService';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorView } from '@/components/common/ErrorView';
import { LoadingView } from '@/components/common/LoadingView';
import { Chip } from '@/components/ui/Chip';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { IconButton } from '@/components/ui/IconButton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius, shadow } from '@/theme/spacing';
import { Order, OrderStatus } from '@/types/models';
import { AdminDrawerParamList, AdminOrdersStackParamList } from '@/types/navigation';
import {
  formatDate,
  formatPrice,
  getPaymentStatusColor,
  getPaymentStatusLabel,
} from '@/utils/format';
import { useResponsive } from '@/utils/responsive';

type Props = CompositeScreenProps<
  NativeStackScreenProps<AdminOrdersStackParamList, 'AdminOrdersList'>,
  DrawerScreenProps<AdminDrawerParamList>
>;

const FILTER_STATUSES: Array<{ key: OrderStatus | ''; label: string }> = [
  { key: '', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
];

export const AdminOrdersScreen: React.FC<Props> = ({ navigation }) => {
  const { horizontalPadding, contentWidth } = useResponsive();
  const [statusFilter, setStatusFilter] = useState<OrderStatus | ''>('');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const res = await adminService.orders(statusFilter);
        if (res.success && res.data) {
          setOrders(res.data);
        }
      } catch (err: unknown) {
        setError(extractErrorMessage(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [statusFilter]
  );

  useFocusEffect(
    useCallback(() => {
      void loadOrders(false);
    }, [loadOrders])
  );

  useEffect(() => {
    void loadOrders(false);
  }, [loadOrders]);

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={[styles.container, { maxWidth: contentWidth }]}>
          <View style={[styles.header, { paddingHorizontal: horizontalPadding }]}>
            <IconButton icon="menu" onPress={() => navigation.openDrawer()} />
            <Text style={styles.title}>Manage Orders</Text>
            <View style={{ width: 44 }} />
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterStrip}
            contentContainerStyle={[
              styles.chipRow,
              { paddingHorizontal: horizontalPadding },
            ]}
          >
            {FILTER_STATUSES.map((st) => (
              <Chip
                key={st.label}
                label={st.label}
                selected={statusFilter === st.key}
                onPress={() => setStatusFilter(st.key)}
              />
            ))}
          </ScrollView>

          {loading ? (
            <LoadingView message="Loading orders..." />
          ) : error ? (
            <View style={{ paddingHorizontal: horizontalPadding }}>
              <ErrorView message={error} onRetry={() => void loadOrders(false)} />
            </View>
          ) : (
            <FlatList
              data={orders}
              keyExtractor={(item) => String(item.id)}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                paddingHorizontal: horizontalPadding,
                paddingBottom: 28,
                flexGrow: 1,
              }}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => void loadOrders(true)}
                  tintColor={colors.primary}
                />
              }
              ListEmptyComponent={
                <EmptyState
                  icon="receipt-outline"
                  title="No orders found"
                  message="No customer orders match this status filter."
                />
              }
              renderItem={({ item }) => (
                <Pressable
                  onPress={() =>
                    navigation.navigate('AdminOrderDetail', { orderId: item.id })
                  }
                  style={({ pressed }) => [
                    styles.card,
                    shadow.card,
                    pressed && { opacity: 0.9 },
                  ]}
                >
                  <View style={styles.topRow}>
                    <View>
                      <Text style={styles.orderId}>Order #{item.id}</Text>
                      <Text style={styles.customerName}>
                        {item.customer_name ?? 'Customer'}
                      </Text>
                    </View>
                    <StatusBadge status={item.status} />
                  </View>

                  <View style={styles.bottomRow}>
                    <View>
                      <Text style={styles.metaText}>
                        {formatDate(item.created_at)} • {item.item_count ?? 1} item(s)
                      </Text>
                      <View
                        style={[
                          styles.payPill,
                          { backgroundColor: getPaymentStatusColor(item.payment_status).bg },
                        ]}
                      >
                        <Text
                          style={[
                            styles.payPillText,
                            { color: getPaymentStatusColor(item.payment_status).text },
                          ]}
                        >
                          {item.payment_method === 'telebirr' ? 'Telebirr' : 'COD'} •{' '}
                          {getPaymentStatusLabel(item.payment_status)}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.priceRow}>
                      <Text style={styles.price}>{formatPrice(item.total_amount)}</Text>
                      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                    </View>
                  </View>
                </Pressable>
              )}
            />
          )}
        </View>
      </SafeAreaView>
    </GradientBackground>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1, width: '100%', alignSelf: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: 20,
    color: colors.text,
  },
  filterStrip: {
    flexGrow: 0,
    flexShrink: 0,
    minHeight: 44,
    marginBottom: 10,
  },
  chipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    gap: 8,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: 16,
    marginBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  orderId: {
    fontFamily: fontFamily.bold,
    fontSize: 16,
    color: colors.text,
  },
  customerName: {
    fontFamily: fontFamily.medium,
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  metaText: {
    fontFamily: fontFamily.regular,
    fontSize: 12.5,
    color: colors.textSecondary,
  },
  payPill: {
    alignSelf: 'flex-start',
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  payPillText: {
    fontFamily: fontFamily.semibold,
    fontSize: 11,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  price: {
    fontFamily: fontFamily.bold,
    fontSize: 15.5,
    color: colors.primary,
  },
});
