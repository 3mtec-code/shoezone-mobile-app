import React, { useCallback } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DrawerScreenProps } from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import { extractErrorMessage } from '@/api/client';
import { notificationService } from '@/api/services/notificationService';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorView } from '@/components/common/ErrorView';
import { LoadingView } from '@/components/common/LoadingView';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { IconButton } from '@/components/ui/IconButton';
import { useNotifications } from '@/context/NotificationContext';
import { useToast } from '@/context/ToastContext';
import { useFetch } from '@/hooks/useFetch';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius, shadow } from '@/theme/spacing';
import { AppNotification } from '@/types/models';
import { AdminDrawerParamList } from '@/types/navigation';
import { formatDate } from '@/utils/format';
import { useResponsive } from '@/utils/responsive';

type Props = DrawerScreenProps<AdminDrawerParamList, 'Alerts'>;

export const AdminAlertsScreen: React.FC<Props> = ({ navigation }) => {
  const { horizontalPadding, contentWidth } = useResponsive();
  const { refreshUnreadCount } = useNotifications();
  const { showToast } = useToast();

  const fetchNotifications = useCallback(async (): Promise<AppNotification[]> => {
    const res = await notificationService.list();
    return res.data ?? [];
  }, []);

  const {
    data: items,
    loading,
    refreshing,
    error,
    refetch,
    setData,
  } = useFetch<AppNotification[]>(fetchNotifications);

  const handleMarkRead = async (item: AppNotification) => {
    if (item.is_read) return;
    try {
      await notificationService.markRead(item.id);
      setData((prev) =>
        prev ? prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n)) : prev
      );
      await refreshUnreadCount();
    } catch (err: unknown) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleMarkAll = async () => {
    try {
      await notificationService.markRead();
      setData((prev) => (prev ? prev.map((n) => ({ ...n, is_read: true })) : prev));
      await refreshUnreadCount();
      showToast('All seller alerts marked as read.', 'success');
    } catch (err: unknown) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const hasUnread = (items ?? []).some((n) => !n.is_read);

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={[styles.container, { maxWidth: Math.min(contentWidth, 640) }]}>
          <View style={[styles.header, { paddingHorizontal: horizontalPadding }]}>
            <IconButton icon="menu" onPress={() => navigation.openDrawer()} />
            <Text style={styles.title}>Seller Alerts</Text>
            {hasUnread ? (
              <Pressable onPress={() => void handleMarkAll()} hitSlop={8}>
                <Text style={styles.markAll}>Mark all read</Text>
              </Pressable>
            ) : (
              <View style={{ width: 72 }} />
            )}
          </View>

          {loading ? (
            <LoadingView message="Loading seller alerts..." />
          ) : error ? (
            <View style={{ paddingHorizontal: horizontalPadding }}>
              <ErrorView message={error} onRetry={() => void refetch(false)} />
            </View>
          ) : (
            <FlatList
              data={items ?? []}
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
                    icon="notifications-off-outline"
                    title="No seller alerts yet"
                    message="When customers add shoes to their cart or place orders, alerts appear here."
                  />
                </View>
              }
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => void handleMarkRead(item)}
                  style={[
                    styles.card,
                    shadow.card,
                    !item.is_read && styles.unreadCard,
                  ]}
                >
                  <View
                    style={[
                      styles.iconCircle,
                      !item.is_read && { backgroundColor: colors.primary },
                    ]}
                  >
                    <Ionicons
                      name={
                        item.title.toLowerCase().includes('cart')
                          ? 'cart-outline'
                          : 'receipt-outline'
                      }
                      size={20}
                      color={item.is_read ? colors.primary : colors.white}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.titleRow}>
                      <Text style={styles.notifTitle}>{item.title}</Text>
                      {!item.is_read && <View style={styles.unreadDot} />}
                    </View>
                    <Text style={styles.notifBody}>{item.message}</Text>
                    <Text style={styles.notifDate}>{formatDate(item.created_at)}</Text>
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
  markAll: {
    fontFamily: fontFamily.semibold,
    fontSize: 13,
    color: colors.primary,
  },
  emptyWrap: { flex: 1, justifyContent: 'center' },
  card: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: 15,
    marginBottom: 10,
    gap: 12,
  },
  unreadCard: {
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1.5,
    borderColor: colors.accent,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: colors.surfaceMintCard,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  notifTitle: {
    flex: 1,
    fontFamily: fontFamily.bold,
    fontSize: 14.5,
    color: colors.text,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent,
  },
  notifBody: {
    fontFamily: fontFamily.regular,
    fontSize: 13.5,
    lineHeight: 19,
    color: colors.textSecondary,
    marginTop: 4,
  },
  notifDate: {
    fontFamily: fontFamily.medium,
    fontSize: 11.5,
    color: colors.textMuted,
    marginTop: 6,
  },
});
