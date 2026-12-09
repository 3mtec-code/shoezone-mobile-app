import React, { useCallback, useEffect } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DrawerScreenProps } from '@react-navigation/drawer';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { adminService } from '@/api/services/adminService';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorView } from '@/components/common/ErrorView';
import { LoadingView } from '@/components/common/LoadingView';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { IconButton } from '@/components/ui/IconButton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useLanguage } from '@/context/LanguageContext';
import { useNotifications } from '@/context/NotificationContext';
import { useFetch } from '@/hooks/useFetch';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius, shadow } from '@/theme/spacing';
import { AdminStats, OrderStatus } from '@/types/models';
import { AdminDrawerParamList } from '@/types/navigation';
import { formatDate, formatPrice } from '@/utils/format';
import { useResponsive } from '@/utils/responsive';

type Props = DrawerScreenProps<AdminDrawerParamList, 'Dashboard'>;

const ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'shipped',
  'delivered',
  'cancelled',
];

export const DashboardScreen: React.FC<Props> = ({ navigation }) => {
  const { horizontalPadding, contentWidth, gridGap, numColumns } = useResponsive();
  const { unreadCount } = useNotifications();
  const { t } = useLanguage();

  const fetchStats = useCallback(async (): Promise<AdminStats> => {
    const res = await adminService.dashboard();
    return res.data;
  }, []);

  const { data, loading, refreshing, error, refetch } = useFetch<AdminStats>(fetchStats);

  // Auto-refresh live dashboard when a new customer cart/order alert arrives
  useEffect(() => {
    if (unreadCount > 0) {
      void refetch(true);
    }
  }, [refetch, unreadCount]);

  const statCardWidth =
    (contentWidth - horizontalPadding * 2 - gridGap * (numColumns - 1)) / numColumns;

  const cartActivity = data?.recent_cart_activity ?? [];

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={[styles.container, { maxWidth: contentWidth }]}>
          <View style={[styles.header, { paddingHorizontal: horizontalPadding }]}>
            <IconButton icon="menu" onPress={() => navigation.openDrawer()} />
            <Text style={styles.title}>{t('sellerDashboard')}</Text>
            <IconButton
              icon="notifications-outline"
              badgeCount={unreadCount}
              onPress={() => navigation.navigate('Alerts')}
              accessibilityLabel="Seller alerts"
            />
          </View>

          {loading ? (
            <LoadingView message="Loading store overview..." />
          ) : error || !data ? (
            <View style={{ paddingHorizontal: horizontalPadding }}>
              <ErrorView
                message={error ?? 'Failed to load dashboard.'}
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
              {/* Stat Cards Grid */}
              <View style={[styles.statGrid, { gap: gridGap }]}>
                {[
                  {
                    label: 'Customers',
                    value: String(data.stats.total_users),
                    icon: 'people-outline' as const,
                    tint: colors.info,
                  },
                  {
                    label: 'Active Carts',
                    value: String(data.stats.active_cart_items ?? cartActivity.length),
                    icon: 'cart-outline' as const,
                    tint: colors.accent,
                  },
                  {
                    label: 'Total Orders',
                    value: String(data.stats.total_orders),
                    icon: 'receipt-outline' as const,
                    tint: colors.warning,
                  },
                  {
                    label: 'Revenue',
                    value: formatPrice(data.stats.total_revenue),
                    icon: 'cash-outline' as const,
                    tint: colors.primary,
                  },
                ].map((stat) => (
                  <View
                    key={stat.label}
                    style={[styles.statCard, shadow.card, { width: statCardWidth }]}
                  >
                    <View
                      style={[
                        styles.statIconWrap,
                        { backgroundColor: colors.surfaceMintCard },
                      ]}
                    >
                      <Ionicons name={stat.icon} size={22} color={stat.tint} />
                    </View>
                    <Text style={styles.statVal} numberOfLines={1} adjustsFontSizeToFit>
                      {stat.value}
                    </Text>
                    <Text style={styles.statLabel}>{stat.label}</Text>
                  </View>
                ))}
              </View>

              {/* Live Customer Cart Activity (Seller Detection) */}
              <View style={[styles.card, shadow.card]}>
                <View style={styles.sectionHeaderRow}>
                  <View style={styles.liveDotWrap}>
                    <View style={styles.liveDot} />
                    <Text style={styles.sectionTitle}>{t('liveCartActivity')}</Text>
                  </View>
                  <Text style={styles.countTag}>{cartActivity.length} items</Text>
                </View>

                {cartActivity.length === 0 ? (
                  <EmptyState
                    icon="cart-outline"
                    title="No items in customer carts"
                    message="Whenever a customer taps Add to Cart, it appears here immediately."
                  />
                ) : (
                  cartActivity.map((item) => (
                    <View key={item.id} style={styles.lowStockRow}>
                      <View style={styles.lowThumb}>
                        {item.image_url ? (
                          <Image
                            source={{ uri: item.image_url }}
                            contentFit="cover"
                            style={styles.lowImg}
                          />
                        ) : (
                          <Ionicons name="footsteps-outline" size={20} color={colors.textMuted} />
                        )}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.lowName} numberOfLines={1}>
                          {item.customer_name} added {item.product_name}
                        </Text>
                        <Text style={styles.cartMeta} numberOfLines={1}>
                          {item.color_name} • Size {item.size} • Qty {item.quantity} •{' '}
                          {formatDate(item.created_at)}
                        </Text>
                        <Text style={styles.lowPrice}>
                          {formatPrice(item.price * item.quantity)}
                        </Text>
                      </View>
                    </View>
                  ))
                )}
              </View>

              {/* Orders By Status */}
              <View style={[styles.card, shadow.card]}>
                <Text style={[styles.sectionTitle, { marginBottom: 12 }]}>
                  {t('ordersByStatus')}
                </Text>
                {ORDER_STATUSES.map((st) => (
                  <View key={st} style={styles.statusRow}>
                    <StatusBadge status={st} />
                    <Text style={styles.statusCount}>
                      {data.orders_by_status[st] ?? 0} orders
                    </Text>
                  </View>
                ))}
              </View>

              {/* Low Stock Products */}
              <View style={[styles.card, shadow.card]}>
                <Text style={[styles.sectionTitle, { marginBottom: 12 }]}>
                  {t('lowStockAlert')}
                </Text>
                {data.low_stock_products.length === 0 ? (
                  <EmptyState
                    icon="checkmark-done-outline"
                    title="Stock looks healthy"
                    message="All shoes currently have more than 10 pairs in inventory."
                  />
                ) : (
                  data.low_stock_products.map((prod) => (
                    <View key={prod.id} style={styles.lowStockRow}>
                      <View style={styles.lowThumb}>
                        {prod.image_url ? (
                          <Image
                            source={{ uri: prod.image_url }}
                            contentFit="cover"
                            style={styles.lowImg}
                          />
                        ) : (
                          <Ionicons name="footsteps-outline" size={20} color={colors.textMuted} />
                        )}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.lowName} numberOfLines={1}>
                          {prod.name}
                        </Text>
                        <Text style={styles.lowPrice}>{formatPrice(prod.price)}</Text>
                      </View>
                      <View
                        style={[
                          styles.stockPill,
                          prod.stock <= 5 && { backgroundColor: colors.dangerSoft },
                        ]}
                      >
                        <Text
                          style={[
                            styles.stockPillText,
                            prod.stock <= 5 && { color: colors.danger },
                          ]}
                        >
                          {prod.stock} left
                        </Text>
                      </View>
                    </View>
                  ))
                )}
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
    marginBottom: 8,
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: 20,
    color: colors.text,
  },
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 14,
  },
  statCard: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: 16,
  },
  statIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  statVal: {
    fontFamily: fontFamily.bold,
    fontSize: 21,
    color: colors.text,
  },
  statLabel: {
    fontFamily: fontFamily.medium,
    fontSize: 12.5,
    color: colors.textSecondary,
    marginTop: 2,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: 18,
    marginBottom: 14,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  liveDotWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  liveDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: colors.accent,
  },
  sectionTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 16.5,
    color: colors.text,
  },
  countTag: {
    fontFamily: fontFamily.semibold,
    fontSize: 12,
    color: colors.primary,
    backgroundColor: colors.surfaceMintCard,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceMuted,
  },
  statusCount: {
    fontFamily: fontFamily.semibold,
    fontSize: 14,
    color: colors.text,
  },
  lowStockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceMuted,
  },
  lowThumb: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.surfaceMintCard,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  lowImg: { width: '100%', height: '100%' },
  lowName: {
    fontFamily: fontFamily.semibold,
    fontSize: 14,
    color: colors.text,
  },
  cartMeta: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  lowPrice: {
    fontFamily: fontFamily.medium,
    fontSize: 12.5,
    color: colors.primary,
    marginTop: 2,
  },
  stockPill: {
    backgroundColor: colors.warningSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  stockPillText: {
    fontFamily: fontFamily.bold,
    fontSize: 12,
    color: colors.warning,
  },
});
