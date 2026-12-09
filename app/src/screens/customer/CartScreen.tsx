import React, { useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CompositeScreenProps } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { extractErrorMessage } from '@/api/client';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingView } from '@/components/common/LoadingView';
import { QuantityStepper } from '@/components/product/QuantityStepper';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useLanguage } from '@/context/LanguageContext';
import { useToast } from '@/context/ToastContext';
import { navigateToAuth } from '@/navigation/RootNavigator';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius, shadow, spacing } from '@/theme/spacing';
import { CartItem } from '@/types/models';
import { CartStackParamList, CustomerTabParamList } from '@/types/navigation';
import { formatPrice } from '@/utils/format';
import { useResponsive } from '@/utils/responsive';

type Props = CompositeScreenProps<
  NativeStackScreenProps<CartStackParamList, 'CartMain'>,
  BottomTabScreenProps<CustomerTabParamList>
>;

export const CartScreen: React.FC<Props> = ({ navigation }) => {
  const { horizontalPadding, contentWidth } = useResponsive();
  const { user } = useAuth();
  const { items, subtotal, deliveryFee, total, loading, loadCart, updateQty, removeItem } =
    useCart();
  const { showToast } = useToast();
  const { t } = useLanguage();

  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [confirmItem, setConfirmItem] = useState<CartItem | null>(null);
  const [removing, setRemoving] = useState<boolean>(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await loadCart();
    } catch (err: unknown) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setRefreshing(false);
    }
  };

  const handleChangeQty = async (item: CartItem, nextQty: number) => {
    setBusyId(item.id);
    try {
      await updateQty(item.id, nextQty);
    } catch (err: unknown) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmRemove = async () => {
    if (!confirmItem) return;
    setRemoving(true);
    try {
      await removeItem(confirmItem.id);
      showToast('Removed from cart', 'info');
      setConfirmItem(null);
    } catch (err: unknown) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setRemoving(false);
    }
  };

  const hasUnavailableItems = items.some(
    (it) => it.is_available === false || it.stock <= 0 || it.quantity > it.stock
  );

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={[styles.container, { maxWidth: contentWidth }]}>
          <View style={[styles.header, { paddingHorizontal: horizontalPadding }]}>
            <Text style={styles.title}>{t('myCart')}</Text>
            <Text style={styles.subtitle}>
              {items.length} {items.length === 1 ? 'item' : 'items'}
            </Text>
          </View>

          {!user ? (
            <View style={[styles.emptyWrap, { paddingHorizontal: horizontalPadding }]}>
              <EmptyState
                icon="cart-outline"
                title="Sign in to view your cart"
                message="Browse freely as a guest, then sign in to save shoes and checkout."
                actionLabel="Sign In / Register"
                onAction={navigateToAuth}
              />
            </View>
          ) : loading && items.length === 0 ? (
            <LoadingView message="Loading your cart..." />
          ) : (
            <FlatList
              data={items}
              keyExtractor={(item) => String(item.id)}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                paddingHorizontal: horizontalPadding,
                paddingBottom: spacing.tabBarClearance + 16,
                flexGrow: 1,
              }}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => void handleRefresh()}
                  tintColor={colors.primary}
                />
              }
              ListEmptyComponent={
                <View style={styles.emptyWrap}>
                  <EmptyState
                    icon="cart-outline"
                    title={t('emptyCartTitle')}
                    message={t('emptyCartSub')}
                    actionLabel={t('exploreShoes')}
                    onAction={() =>
                      navigation.navigate('HomeTab', { screen: 'HomeMain' })
                    }
                  />
                </View>
              }
              renderItem={({ item }) => (
                <View style={[styles.itemCard, shadow.card]}>
                  <Pressable
                    onPress={() =>
                      navigation.navigate('ProductDetail', { productId: item.product_id })
                    }
                    style={styles.thumbBox}
                  >
                    {item.image_url ? (
                      <Image
                        source={{ uri: item.image_url }}
                        contentFit="cover"
                        style={styles.thumbImage}
                      />
                    ) : (
                      <Ionicons name="footsteps-outline" size={32} color={colors.textMuted} />
                    )}
                  </Pressable>

                  <View style={styles.itemBody}>
                    <View style={styles.itemTopRow}>
                      <Text style={styles.itemName} numberOfLines={1}>
                        {item.product_name}
                      </Text>
                      <Pressable
                        onPress={() => setConfirmItem(item)}
                        hitSlop={8}
                        accessibilityLabel="Remove item"
                      >
                        <Ionicons name="trash-outline" size={18} color={colors.danger} />
                      </Pressable>
                    </View>

                    <View style={styles.metaRow}>
                      <View
                        style={[
                          styles.colorDot,
                          { backgroundColor: item.color_hex || colors.primary },
                        ]}
                      />
                      <Text style={styles.metaText}>
                        {item.color_name} • Size {item.size}
                      </Text>
                    </View>

                    {(item.stock <= 0 || item.quantity > item.stock) && (
                      <Text style={styles.stockWarning}>
                        {item.stock <= 0
                          ? 'Out of stock — remove this item'
                          : `Only ${item.stock} left in stock — lower quantity`}
                      </Text>
                    )}

                    <View style={styles.itemBottomRow}>
                      <Text style={styles.itemPrice}>
                        {formatPrice(item.line_total)}
                      </Text>
                      <QuantityStepper
                        value={item.quantity}
                        max={item.stock}
                        disabled={busyId === item.id}
                        onChange={(q) => void handleChangeQty(item, q)}
                      />
                    </View>
                  </View>
                </View>
              )}
              ListFooterComponent={
                items.length > 0 ? (
                  <View style={[styles.summaryCard, shadow.card]}>
                    <Text style={styles.summaryTitle}>{t('orderSummary')}</Text>
                    <View style={styles.summaryRow}>
                      <Text style={styles.summaryLabel}>{t('subtotal')}</Text>
                      <Text style={styles.summaryVal}>{formatPrice(subtotal)}</Text>
                    </View>
                    <View style={styles.summaryRow}>
                      <Text style={styles.summaryLabel}>{t('deliveryFee')}</Text>
                      <Text style={styles.summaryVal}>{formatPrice(deliveryFee)}</Text>
                    </View>
                    <View style={styles.divider} />
                    <View style={styles.summaryRow}>
                      <Text style={styles.totalLabel}>{t('total')}</Text>
                      <Text style={styles.totalVal}>{formatPrice(total)}</Text>
                    </View>

                    <Button
                      title={
                        hasUnavailableItems
                          ? 'Adjust Out-of-Stock Items'
                          : t('proceedCheckout')
                      }
                      icon="arrow-forward"
                      disabled={hasUnavailableItems}
                      onPress={() => navigation.navigate('Checkout')}
                      fullWidth
                      style={styles.checkoutBtn}
                    />
                  </View>
                ) : undefined
              }
            />
          )}

          <ConfirmDialog
            visible={Boolean(confirmItem)}
            title="Remove Item"
            message={`Remove ${confirmItem?.product_name ?? 'this shoe'} from your cart?`}
            confirmLabel="Remove"
            destructive
            loading={removing}
            onConfirm={() => void handleConfirmRemove()}
            onCancel={() => setConfirmItem(null)}
          />
        </View>
      </SafeAreaView>
    </GradientBackground>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1, width: '100%', alignSelf: 'center' },
  header: {
    paddingTop: 10,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: 25,
    color: colors.text,
  },
  subtitle: {
    fontFamily: fontFamily.medium,
    fontSize: 13.5,
    color: colors.textSecondary,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  itemCard: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: 12,
    marginBottom: 12,
    gap: 12,
    alignItems: 'center',
  },
  thumbBox: {
    width: 86,
    height: 82,
    borderRadius: 16,
    backgroundColor: colors.surfaceMintCard,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  itemBody: {
    flex: 1,
  },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  itemName: {
    flex: 1,
    fontFamily: fontFamily.semibold,
    fontSize: 15,
    color: colors.text,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  colorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: colors.border,
  },
  metaText: {
    fontFamily: fontFamily.regular,
    fontSize: 12.5,
    color: colors.textSecondary,
  },
  stockWarning: {
    fontFamily: fontFamily.semibold,
    fontSize: 11.5,
    color: colors.danger,
    marginTop: 4,
  },
  itemBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  itemPrice: {
    fontFamily: fontFamily.bold,
    fontSize: 15.5,
    color: colors.primary,
  },
  summaryCard: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: 18,
    marginTop: 6,
  },
  summaryTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 17,
    color: colors.text,
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  summaryLabel: {
    fontFamily: fontFamily.regular,
    fontSize: 14,
    color: colors.textSecondary,
  },
  summaryVal: {
    fontFamily: fontFamily.semibold,
    fontSize: 14,
    color: colors.text,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 10,
  },
  totalLabel: {
    fontFamily: fontFamily.bold,
    fontSize: 16,
    color: colors.text,
  },
  totalVal: {
    fontFamily: fontFamily.bold,
    fontSize: 20,
    color: colors.primary,
  },
  checkoutBtn: {
    marginTop: 14,
  },
});
