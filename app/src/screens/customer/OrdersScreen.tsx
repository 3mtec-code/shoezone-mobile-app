import React, { useCallback } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { orderService } from '@/api/services/orderService';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorView } from '@/components/common/ErrorView';
import { LoadingView } from '@/components/common/LoadingView';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { IconButton } from '@/components/ui/IconButton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useLanguage } from '@/context/LanguageContext';
import { useFetch } from '@/hooks/useFetch';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius, shadow } from '@/theme/spacing';
import { Order } from '@/types/models';
import { ProfileStackParamList } from '@/types/navigation';
import {
  formatDate,
  formatPrice,
  getPaymentStatusColor,
  getPaymentStatusLabel,
} from '@/utils/format';
import { useResponsive } from '@/utils/responsive';

type Props = NativeStackScreenProps<ProfileStackParamList, 'Orders'>;

export const OrdersScreen: React.FC<Props> = ({ navigation }) => {
  const { horizontalPadding, contentWidth } = useResponsive();
  const { language, t } = useLanguage();

  const fetchOrders = useCallback(async (): Promise<Order[]> => {
    const res = await orderService.list();
    return res.data ?? [];
  }, []);

  const { data: orders, loading, refreshing, error, refetch } = useFetch<Order[]>(fetchOrders);

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={[styles.container, { maxWidth: contentWidth }]}>
          <View style={[styles.header, { paddingHorizontal: horizontalPadding }]}>
            <IconButton icon="chevron-back" onPress={() => navigation.goBack()} />
            <Text style={styles.title}>{t('myOrders')}</Text>
            <View style={{ width: 44 }} />
          </View>

          {loading ? (
            <LoadingView message="Loading your orders..." />
          ) : error ? (
            <View style={{ paddingHorizontal: horizontalPadding }}>
              <ErrorView message={error} onRetry={() => void refetch(false)} />
            </View>
          ) : (
            <FlatList
              data={orders ?? []}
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
                  onRefresh={() => void refetch(true)}
                  tintColor={colors.primary}
                />
              }
              ListEmptyComponent={
                <View style={styles.emptyWrap}>
                  <EmptyState
                    icon="receipt-outline"
                    title={t('noOrdersTitle')}
                    message={t('noOrdersSub')}
                  />
                </View>
              }
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => navigation.navigate('OrderDetail', { orderId: item.id })}
                  style={({ pressed }) => [
                    styles.card,
                    shadow.card,
                    pressed && { opacity: 0.9 },
                  ]}
                >
                  <View style={styles.topRow}>
                    <Text style={styles.orderId}>Order #{item.id}</Text>
                    <StatusBadge status={item.status} />
                  </View>

                  <View style={styles.metaRow}>
                    <View style={styles.metaItem}>
                      <Ionicons name="calendar-outline" size={14} color={colors.textSecondary} />
                      <Text style={styles.metaText}>{formatDate(item.created_at)}</Text>
                    </View>
                    <View style={styles.metaItem}>
                      <Ionicons name="cube-outline" size={14} color={colors.textSecondary} />
                      <Text style={styles.metaText}>
                        {item.item_count ?? 1} {(item.item_count ?? 1) === 1 ? 'item' : 'items'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.bottomRow}>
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
                        {getPaymentStatusLabel(item.payment_status, language)}
                      </Text>
                    </View>
                    <View style={styles.priceArrow}>
                      <Text style={styles.totalVal}>{formatPrice(item.total_amount)}</Text>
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
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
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
    alignItems: 'center',
    marginBottom: 10,
  },
  orderId: {
    fontFamily: fontFamily.bold,
    fontSize: 16,
    color: colors.text,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontFamily: fontFamily.regular,
    fontSize: 13,
    color: colors.textSecondary,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totalLabel: {
    fontFamily: fontFamily.medium,
    fontSize: 13.5,
    color: colors.textSecondary,
  },
  payPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  payPillText: {
    fontFamily: fontFamily.semibold,
    fontSize: 11.5,
  },
  priceArrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  totalVal: {
    fontFamily: fontFamily.bold,
    fontSize: 17,
    color: colors.primary,
  },
});
