import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { extractErrorMessage } from '@/api/client';
import { orderService } from '@/api/services/orderService';
import { OpenStreetMapPicker } from '@/components/map/OpenStreetMapPicker';
import { ErrorView } from '@/components/common/ErrorView';
import { LoadingView } from '@/components/common/LoadingView';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { IconButton } from '@/components/ui/IconButton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useCart } from '@/context/CartContext';
import { useLanguage } from '@/context/LanguageContext';
import { useNotifications } from '@/context/NotificationContext';
import { useToast } from '@/context/ToastContext';
import { useFetch } from '@/hooks/useFetch';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius, shadow } from '@/theme/spacing';
import { Order, OrderStatus } from '@/types/models';
import { ProfileStackParamList } from '@/types/navigation';
import {
  formatDate,
  formatPrice,
  getPaymentStatusColor,
  getPaymentStatusLabel,
} from '@/utils/format';
import { useResponsive } from '@/utils/responsive';

type Props = NativeStackScreenProps<ProfileStackParamList, 'OrderDetail'>;

const TIMELINE_STEPS: Array<{ key: OrderStatus; label: string }> = [
  { key: 'pending', label: 'Pending' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
];

export const OrderDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { orderId } = route.params;
  const { horizontalPadding, contentWidth } = useResponsive();
  const { showToast } = useToast();
  const { loadCart } = useCart();
  const { refreshUnreadCount } = useNotifications();
  const { language, t } = useLanguage();

  const [confirmCancel, setConfirmCancel] = useState<boolean>(false);
  const [cancelling, setCancelling] = useState<boolean>(false);
  const [reordering, setReordering] = useState<boolean>(false);

  const fetchDetail = useCallback(async (): Promise<Order> => {
    const res = await orderService.detail(orderId);
    return res.data;
  }, [orderId]);

  const { data: order, loading, refreshing, error, refetch } = useFetch<Order>(fetchDetail);

  const handleCancelOrder = async () => {
    setCancelling(true);
    try {
      await orderService.cancel(orderId);
      showToast('Order cancelled.', 'info');
      setConfirmCancel(false);
      await refetch(true);
      await refreshUnreadCount();
    } catch (err: unknown) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setCancelling(false);
    }
  };

  const handleReorder = async () => {
    setReordering(true);
    try {
      const res = await orderService.reorder(orderId);
      await loadCart();
      showToast(res.message || 'Items added to cart!', 'success');
    } catch (err: unknown) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setReordering(false);
    }
  };

  const activeStepIndex = order
    ? TIMELINE_STEPS.findIndex((s) => s.key === order.status)
    : -1;

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={[styles.container, { maxWidth: contentWidth }]}>
          <View style={[styles.header, { paddingHorizontal: horizontalPadding }]}>
            <IconButton icon="chevron-back" onPress={() => navigation.goBack()} />
            <Text style={styles.title}>Order #{orderId}</Text>
            <View style={{ width: 44 }} />
          </View>

          {loading ? (
            <LoadingView message="Loading order details..." />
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
              {/* Amazon-style Package Tracking & Vertical Timeline */}
              <View style={[styles.card, shadow.card]}>
                <View style={styles.statusHeader}>
                  <View>
                    <Text style={styles.dateText}>{formatDate(order.created_at)}</Text>
                    <Text style={styles.totalTop}>{formatPrice(order.total_amount)}</Text>
                  </View>
                  <StatusBadge status={order.status} />
                </View>

                <View style={styles.trackingMetaBar}>
                  <View style={styles.trackingMetaCol}>
                    <Text style={styles.trackingMetaLabel}>{t('trackingId')}</Text>
                    <Text style={styles.trackingMetaVal}>
                      {order.tracking_number ?? `SZ-TRK-${String(order.id).padStart(5, '0')}`}
                    </Text>
                  </View>
                  <View style={styles.trackingMetaCol}>
                    <Text style={styles.trackingMetaLabel}>{t('estimatedDelivery')}</Text>
                    <Text style={styles.trackingMetaVal}>
                      {order.status === 'cancelled'
                        ? t('orderCancelled')
                        : order.estimated_delivery
                          ? formatDate(order.estimated_delivery)
                          : '2 Days'}
                    </Text>
                  </View>
                </View>

                {order.status !== 'cancelled' ? (
                  <View style={styles.verticalTimeline}>
                    {(
                      [
                        {
                          key: 'pending' as OrderStatus,
                          title: t('orderPlaced'),
                          hub: 'Addis Ababa Storefront',
                        },
                        {
                          key: 'confirmed' as OrderStatus,
                          title: t('orderConfirmed'),
                          hub: 'ShoeZone Fulfillment Center',
                        },
                        {
                          key: 'shipped' as OrderStatus,
                          title: t('orderShipped'),
                          hub: 'ShoeZone Express Courier',
                        },
                        {
                          key: 'delivered' as OrderStatus,
                          title: t('orderDelivered'),
                          hub: order.shipping_address,
                        },
                      ] as const
                    ).map((step, idx) => {
                      const done = activeStepIndex >= idx;
                      const isCurrent = activeStepIndex === idx;
                      return (
                        <View key={step.key} style={styles.vStepRow}>
                          <View style={styles.vRail}>
                            <View
                              style={[
                                styles.vDot,
                                done ? styles.stepDotActive : styles.stepDotIdle,
                                isCurrent && styles.vDotCurrent,
                              ]}
                            >
                              {done && (
                                <Ionicons name="checkmark" size={12} color={colors.white} />
                              )}
                            </View>
                            {idx < 3 && (
                              <View
                                style={[
                                  styles.vLine,
                                  activeStepIndex > idx && styles.stepLineActive,
                                ]}
                              />
                            )}
                          </View>
                          <View style={styles.vContent}>
                            <Text
                              style={[
                                styles.vTitle,
                                done && { color: colors.primary, fontFamily: fontFamily.bold },
                              ]}
                            >
                              {step.title}
                            </Text>
                            <Text style={styles.vHub} numberOfLines={1}>
                              {step.hub}
                            </Text>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                ) : (
                  <View style={styles.cancelledNotice}>
                    <Ionicons name="close-circle-outline" size={18} color={colors.danger} />
                    <Text style={styles.cancelledText}>
                      This order was cancelled and stock was restored.
                    </Text>
                  </View>
                )}
              </View>

              {/* Items */}
              <View style={[styles.card, shadow.card]}>
                <Text style={styles.sectionTitle}>Items</Text>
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
                        <Ionicons name="footsteps-outline" size={24} color={colors.textMuted} />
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

              {/* Shipping & Payment */}
              <View style={[styles.card, shadow.card]}>
                <Text style={styles.sectionTitle}>Delivery & Payment</Text>
                <View style={styles.infoRow}>
                  <Ionicons name="location-outline" size={18} color={colors.primary} />
                  <Text style={styles.infoText}>{order.shipping_address}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Ionicons name="call-outline" size={18} color={colors.primary} />
                  <Text style={styles.infoText}>{order.phone}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Ionicons name="wallet-outline" size={18} color={colors.primary} />
                  <Text style={styles.infoText}>
                    {order.payment_method === 'telebirr' ? 'Telebirr' : 'Cash on Delivery'}
                    {order.transaction_ref ? ` (Ref: ${order.transaction_ref})` : ''}
                  </Text>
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
                      {getPaymentStatusLabel(order.payment_status, language)}
                    </Text>
                  </View>
                </View>
                {typeof order.latitude === 'number' && typeof order.longitude === 'number' && (
                  <OpenStreetMapPicker
                    latitude={order.latitude}
                    longitude={order.longitude}
                    editable={false}
                    height={170}
                  />
                )}
              </View>

              <View style={styles.bottomActions}>
                <Button
                  title={t('reorderItems')}
                  variant="secondary"
                  icon="repeat-outline"
                  loading={reordering}
                  onPress={() => void handleReorder()}
                  fullWidth
                />
                {order.status === 'pending' && (
                  <Button
                    title={t('cancelOrder')}
                    variant="danger"
                    icon="close-circle-outline"
                    onPress={() => setConfirmCancel(true)}
                    fullWidth
                  />
                )}
              </View>
            </ScrollView>
          )}
        </View>

        <ConfirmDialog
          visible={confirmCancel}
          title="Cancel Order"
          message="Are you sure you want to cancel this pending order?"
          confirmLabel="Yes, Cancel"
          destructive
          loading={cancelling}
          onConfirm={() => void handleCancelOrder()}
          onCancel={() => setConfirmCancel(false)}
        />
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
  statusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  dateText: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    color: colors.textSecondary,
  },
  totalTop: {
    fontFamily: fontFamily.bold,
    fontSize: 21,
    color: colors.primary,
    marginTop: 2,
  },
  trackingMetaBar: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceSoft,
    borderRadius: radius.md,
    padding: 12,
    marginBottom: 16,
    gap: 12,
  },
  trackingMetaCol: {
    flex: 1,
  },
  trackingMetaLabel: {
    fontFamily: fontFamily.medium,
    fontSize: 11,
    color: colors.textSecondary,
  },
  trackingMetaVal: {
    fontFamily: fontFamily.bold,
    fontSize: 13,
    color: colors.text,
    marginTop: 2,
  },
  verticalTimeline: {
    paddingLeft: 4,
  },
  vStepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    minHeight: 52,
    gap: 12,
  },
  vRail: {
    alignItems: 'center',
    width: 26,
  },
  vDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vDotCurrent: {
    borderWidth: 2.5,
    borderColor: colors.primary,
  },
  vLine: {
    width: 2,
    height: 30,
    backgroundColor: colors.border,
    marginVertical: 2,
  },
  vContent: {
    flex: 1,
    paddingBottom: 10,
  },
  vTitle: {
    fontFamily: fontFamily.semibold,
    fontSize: 14,
    color: colors.text,
  },
  vHub: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  timeline: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  timelineStep: {
    flex: 1,
    alignItems: 'center',
  },
  timelineDotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    justifyContent: 'center',
  },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  stepDotActive: {
    backgroundColor: colors.accent,
  },
  stepDotIdle: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  stepLine: {
    position: 'absolute',
    left: '58%',
    right: '-42%',
    height: 2,
    backgroundColor: colors.border,
    zIndex: 1,
  },
  stepLineActive: {
    backgroundColor: colors.accent,
  },
  stepLabel: {
    marginTop: 6,
    fontFamily: fontFamily.medium,
    fontSize: 11,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  cancelledNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.dangerSoft,
    padding: 12,
    borderRadius: radius.md,
  },
  cancelledText: {
    flex: 1,
    fontFamily: fontFamily.medium,
    fontSize: 13,
    color: colors.danger,
  },
  sectionTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 16,
    color: colors.text,
    marginBottom: 12,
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
    width: 54,
    height: 54,
    borderRadius: 12,
    backgroundColor: colors.surfaceMintCard,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  itemName: {
    fontFamily: fontFamily.semibold,
    fontSize: 14,
    color: colors.text,
  },
  itemMeta: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  itemPrice: {
    fontFamily: fontFamily.bold,
    fontSize: 14,
    color: colors.primary,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  infoText: {
    flex: 1,
    fontFamily: fontFamily.regular,
    fontSize: 14,
    color: colors.text,
  },
  payBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  payBadgeText: {
    fontFamily: fontFamily.semibold,
    fontSize: 11.5,
  },
  bottomActions: {
    gap: 10,
  },
});
