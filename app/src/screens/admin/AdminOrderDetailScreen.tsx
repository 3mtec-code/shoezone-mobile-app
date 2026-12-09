import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { extractErrorMessage } from '@/api/client';
import { adminService } from '@/api/services/adminService';
import { orderService } from '@/api/services/orderService';
import { OpenStreetMapPicker } from '@/components/map/OpenStreetMapPicker';
import { ErrorView } from '@/components/common/ErrorView';
import { LoadingView } from '@/components/common/LoadingView';
import { Chip } from '@/components/ui/Chip';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { IconButton } from '@/components/ui/IconButton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToast } from '@/context/ToastContext';
import { useFetch } from '@/hooks/useFetch';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius, shadow } from '@/theme/spacing';
import { Order, OrderStatus, PaymentStatus } from '@/types/models';
import { AdminOrdersStackParamList } from '@/types/navigation';
import {
  formatDate,
  formatPrice,
  getPaymentStatusColor,
  getPaymentStatusLabel,
  getStatusLabel,
} from '@/utils/format';
import { useResponsive } from '@/utils/responsive';

type Props = NativeStackScreenProps<AdminOrdersStackParamList, 'AdminOrderDetail'>;

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

const PAYMENT_STATUSES: PaymentStatus[] = [
  'unpaid',
  'pending_verification',
  'paid',
  'refunded',
];

export const AdminOrderDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { orderId } = route.params;
  const { horizontalPadding, contentWidth } = useResponsive();
  const { showToast } = useToast();
  const [updatingStatus, setUpdatingStatus] = useState<boolean>(false);
  const [updatingPayment, setUpdatingPayment] = useState<boolean>(false);

  const fetchOrder = useCallback(async (): Promise<Order> => {
    const res = await orderService.detail(orderId);
    return res.data;
  }, [orderId]);

  const { data: order, loading, refreshing, error, refetch } = useFetch<Order>(fetchOrder);

  const handleStatusChange = async (nextStatus: OrderStatus) => {
    if (!order || order.status === nextStatus) return;
    setUpdatingStatus(true);
    try {
      await adminService.updateOrderStatus(order.id, nextStatus);
      showToast(`Order #${order.id} updated to ${getStatusLabel(nextStatus)}.`, 'success');
      await refetch(true);
    } catch (err: unknown) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handlePaymentStatusChange = async (nextPay: PaymentStatus) => {
    if (!order || order.payment_status === nextPay) return;
    setUpdatingPayment(true);
    try {
      await adminService.updatePaymentStatus(order.id, nextPay);
      showToast(
        `Payment marked as ${getPaymentStatusLabel(nextPay)}.`,
        'success'
      );
      await refetch(true);
    } catch (err: unknown) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setUpdatingPayment(false);
    }
  };

  const nextStatuses = order ? ALLOWED_TRANSITIONS[order.status] : [];

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={[styles.container, { maxWidth: Math.min(contentWidth, 620) }]}>
          <View style={[styles.header, { paddingHorizontal: horizontalPadding }]}>
            <IconButton icon="chevron-back" onPress={() => navigation.goBack()} />
            <Text style={styles.title}>Order #{orderId}</Text>
            <View style={{ width: 44 }} />
          </View>

          {loading ? (
            <LoadingView message="Loading order..." />
          ) : error || !order ? (
            <View style={{ paddingHorizontal: horizontalPadding }}>
              <ErrorView
                message={error ?? 'Order not found.'}
                onRetry={() => void refetch(false)}
              />
            </View>
          ) : (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                paddingHorizontal: horizontalPadding,
                paddingBottom: 32,
              }}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => void refetch(true)}
                  tintColor={colors.primary}
                />
              }
            >
              {/* Status Picker Card */}
              <View style={[styles.card, shadow.card]}>
                <View style={styles.topRow}>
                  <View>
                    <Text style={styles.date}>{formatDate(order.created_at)}</Text>
                    <Text style={styles.total}>{formatPrice(order.total_amount)}</Text>
                  </View>
                  <StatusBadge status={order.status} />
                </View>

                <Text style={styles.subTitle}>Next Order Status</Text>
                {nextStatuses.length === 0 ? (
                  <Text style={styles.finalNote}>
                    This order is in a final state ({getStatusLabel(order.status)}) and can no longer be changed.
                  </Text>
                ) : (
                  <View style={styles.chipWrap}>
                    {nextStatuses.map((st) => (
                      <Chip
                        key={st}
                        label={`Mark ${getStatusLabel(st)}`}
                        selected={false}
                        onPress={() => {
                          if (!updatingStatus) {
                            void handleStatusChange(st);
                          }
                        }}
                      />
                    ))}
                  </View>
                )}
              </View>

              {/* Payment Verification */}
              <View style={[styles.card, shadow.card]}>
                <View style={styles.topRow}>
                  <Text style={[styles.subTitle, { marginBottom: 0 }]}>Payment Status</Text>
                  <View
                    style={[
                      styles.payBadge,
                      { backgroundColor: getPaymentStatusColor(order.payment_status).bg },
                    ]}
                  >
                    <Text
                      style={[
                        styles.payBadgeText,
                        { color: getPaymentStatusColor(order.payment_status).text },
                      ]}
                    >
                      {getPaymentStatusLabel(order.payment_status)}
                    </Text>
                  </View>
                </View>
                {order.transaction_ref && (
                  <Text style={styles.infoLine}>
                    Telebirr Ref: {order.transaction_ref}
                  </Text>
                )}
                <View style={styles.chipWrap}>
                  {PAYMENT_STATUSES.map((ps) => (
                    <Chip
                      key={ps}
                      label={getPaymentStatusLabel(ps)}
                      selected={order.payment_status === ps}
                      onPress={() => {
                        if (!updatingPayment) {
                          void handlePaymentStatusChange(ps);
                        }
                      }}
                    />
                  ))}
                </View>
              </View>

              {/* Customer Info */}
              <View style={[styles.card, shadow.card]}>
                <Text style={styles.subTitle}>Customer & Delivery</Text>
                <Text style={styles.infoLine}>
                  Name: {order.customer_name ?? 'Customer'}
                </Text>
                <Text style={styles.infoLine}>Email: {order.customer_email ?? ''}</Text>
                <Text style={styles.infoLine}>Phone: {order.phone}</Text>
                <Text style={styles.infoLine}>Address: {order.shipping_address}</Text>
                <Text style={styles.infoLine}>
                  Payment: {order.payment_method === 'telebirr' ? 'Telebirr' : 'Cash on Delivery'}
                </Text>
                {typeof order.latitude === 'number' && typeof order.longitude === 'number' && (
                  <OpenStreetMapPicker
                    latitude={order.latitude}
                    longitude={order.longitude}
                    editable={false}
                    height={170}
                  />
                )}
              </View>

              {/* Items */}
              <View style={[styles.card, shadow.card]}>
                <Text style={styles.subTitle}>Order Items</Text>
                {(order.items ?? []).map((item) => (
                  <View key={item.id} style={styles.itemRow}>
                    <View style={styles.thumbBox}>
                      {item.image_url ? (
                        <Image
                          source={{ uri: item.image_url }}
                          contentFit="cover"
                          style={styles.thumbImg}
                        />
                      ) : (
                        <Ionicons name="footsteps-outline" size={22} color={colors.textMuted} />
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemName}>{item.product_name}</Text>
                      <Text style={styles.itemMeta}>
                        {item.color_name} • Size {item.size} • Qty {item.quantity}
                      </Text>
                    </View>
                    <Text style={styles.itemPrice}>
                      {formatPrice(item.unit_price * item.quantity)}
                    </Text>
                  </View>
                ))}
              </View>
            </ScrollView>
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
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: 18,
    marginBottom: 14,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  date: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    color: colors.textSecondary,
  },
  total: {
    fontFamily: fontFamily.bold,
    fontSize: 21,
    color: colors.primary,
  },
  subTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 15.5,
    color: colors.text,
    marginBottom: 10,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  finalNote: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    color: colors.textSecondary,
  },
  payBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  payBadgeText: {
    fontFamily: fontFamily.semibold,
    fontSize: 12,
  },
  infoLine: {
    fontFamily: fontFamily.regular,
    fontSize: 13.5,
    color: colors.text,
    marginBottom: 6,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceMuted,
  },
  thumbBox: {
    width: 50,
    height: 50,
    borderRadius: 12,
    backgroundColor: colors.surfaceMintCard,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbImg: { width: '100%', height: '100%' },
  itemName: {
    fontFamily: fontFamily.semibold,
    fontSize: 14,
    color: colors.text,
  },
  itemMeta: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.textSecondary,
  },
  itemPrice: {
    fontFamily: fontFamily.bold,
    fontSize: 14,
    color: colors.primary,
  },
});
