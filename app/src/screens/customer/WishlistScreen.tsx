import React, { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CompositeScreenProps } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { extractErrorMessage } from '@/api/client';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingView } from '@/components/common/LoadingView';
import { ProductCard } from '@/components/home/ProductCard';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useLanguage } from '@/context/LanguageContext';
import { useToast } from '@/context/ToastContext';
import { useWishlist } from '@/context/WishlistContext';
import { navigateToAuth } from '@/navigation/RootNavigator';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { spacing } from '@/theme/spacing';
import { ProductListItem } from '@/types/models';
import { CustomerTabParamList, WishlistStackParamList } from '@/types/navigation';
import { useResponsive } from '@/utils/responsive';

type Props = CompositeScreenProps<
  NativeStackScreenProps<WishlistStackParamList, 'WishlistMain'>,
  BottomTabScreenProps<CustomerTabParamList>
>;

export const WishlistScreen: React.FC<Props> = ({ navigation }) => {
  const { horizontalPadding, numColumns, gridCardWidth, gridGap, contentWidth } = useResponsive();
  const { user } = useAuth();
  const { items, loading, load, toggle, isWishlisted } = useWishlist();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const { t } = useLanguage();
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await load();
    } catch (err: unknown) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setRefreshing(false);
    }
  };

  const handleToggle = async (productId: number) => {
    try {
      const added = await toggle(productId);
      showToast(added ? 'Saved to wishlist' : 'Removed from wishlist', 'info');
    } catch (err: unknown) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleQuickAdd = async (item: ProductListItem) => {
    if (item.colors_count > 1 || item.sizes.length > 1) {
      navigation.navigate('ProductDetail', { productId: item.id });
      return;
    }
    try {
      await addToCart(item.id, item.default_color_id, item.sizes[0] ?? '8.5', 1);
      showToast(`${item.name} added to cart`, 'success');
    } catch (err: unknown) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={[styles.container, { maxWidth: contentWidth }]}>
          <View style={[styles.header, { paddingHorizontal: horizontalPadding }]}>
            <Text style={styles.title}>{t('wishlistTitle')}</Text>
            <Text style={styles.subtitle}>
              {items.length} {items.length === 1 ? 'pair' : 'pairs'}
            </Text>
          </View>

          {!user ? (
            <View style={[styles.emptyWrap, { paddingHorizontal: horizontalPadding }]}>
              <EmptyState
                icon="heart-outline"
                title="Sign in to view your wishlist"
                message="Save your favorite pairs across devices once you sign in."
                actionLabel="Sign In / Register"
                onAction={navigateToAuth}
              />
            </View>
          ) : loading && items.length === 0 ? (
            <LoadingView message="Loading wishlist..." />
          ) : (
            <FlatList
              key={`wish-grid-${numColumns}`}
              data={items}
              numColumns={numColumns}
              keyExtractor={(item) => String(item.id)}
              showsVerticalScrollIndicator={false}
              columnWrapperStyle={{ gap: gridGap, marginBottom: gridGap }}
              contentContainerStyle={{
                paddingHorizontal: horizontalPadding,
                paddingBottom: spacing.tabBarClearance,
                paddingTop: 4,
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
                    icon="heart-outline"
                    title={t('emptyWishlistTitle')}
                    message={t('emptyWishlistSub')}
                    actionLabel={t('discoverShoes')}
                    onAction={() =>
                      navigation.navigate('HomeTab', { screen: 'HomeMain' })
                    }
                  />
                </View>
              }
              renderItem={({ item }) => (
                <ProductCard
                  product={item}
                  width={gridCardWidth}
                  wishlisted={isWishlisted(item.id)}
                  onPress={() =>
                    navigation.navigate('ProductDetail', { productId: item.id })
                  }
                  onToggleWishlist={() => void handleToggle(item.id)}
                  onQuickAdd={() => void handleQuickAdd(item)}
                />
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
    paddingTop: 10,
    paddingBottom: 14,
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
});
