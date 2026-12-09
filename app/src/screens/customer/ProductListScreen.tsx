import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { extractErrorMessage } from '@/api/client';
import { productService } from '@/api/services/productService';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorView } from '@/components/common/ErrorView';
import { ProductCardSkeleton } from '@/components/common/Skeleton';
import { ProductCard } from '@/components/home/ProductCard';
import { Chip } from '@/components/ui/Chip';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import { useWishlist } from '@/context/WishlistContext';
import { navigateToAuth } from '@/navigation/RootNavigator';
import { useDebounce } from '@/hooks/useDebounce';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { ProductListItem } from '@/types/models';
import { HomeStackParamList } from '@/types/navigation';
import { useResponsive } from '@/utils/responsive';

type Props = NativeStackScreenProps<HomeStackParamList, 'ProductList'>;

type SortKey = 'newest' | 'price_asc' | 'price_desc' | 'popular';

const SORT_OPTIONS: Array<{ key: SortKey; label: string }> = [
  { key: 'newest', label: 'Newest' },
  { key: 'popular', label: 'Popular' },
  { key: 'price_asc', label: 'Price: Low' },
  { key: 'price_desc', label: 'Price: High' },
];

export const ProductListScreen: React.FC<Props> = ({ navigation, route }) => {
  const { horizontalPadding, numColumns, gridCardWidth, gridGap, contentWidth } = useResponsive();
  const { user } = useAuth();
  const { isWishlisted, toggle } = useWishlist();
  const { addToCart } = useCart();
  const { showToast } = useToast();

  const [query, setQuery] = useState<string>('');
  const debouncedQuery = useDebounce(query, 350);
  const [sort, setSort] = useState<SortKey>('newest');
  const [items, setItems] = useState<ProductListItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const res = await productService.list({
          q: debouncedQuery.trim() || undefined,
          filter: route.params?.filter,
          sort,
          limit: 40,
        });
        if (res.success && res.data) {
          setItems(res.data.items);
        }
      } catch (err: unknown) {
        setError(extractErrorMessage(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [debouncedQuery, route.params?.filter, sort]
  );

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  const handleToggleWishlist = async (productId: number) => {
    if (!user) {
      showToast('Please sign in to save shoes to your wishlist.', 'info');
      navigateToAuth();
      return;
    }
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
    if (!user) {
      showToast('Please sign in to add items to your cart.', 'info');
      navigateToAuth();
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
            <IconButton icon="chevron-back" onPress={() => navigation.goBack()} />
            <Text style={styles.title}>{route.params?.title ?? 'All Shoes'}</Text>
            <View style={{ width: 44 }} />
          </View>

          <View style={{ paddingHorizontal: horizontalPadding }}>
            <Input
              placeholder="Search shoes, brands..."
              leftIcon="search-outline"
              value={query}
              onChangeText={setQuery}
              containerStyle={{ marginBottom: 10 }}
            />
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[
              styles.sortRow,
              { paddingHorizontal: horizontalPadding },
            ]}
            style={styles.sortScroll}
          >
            {SORT_OPTIONS.map((opt) => (
              <Chip
                key={opt.key}
                label={opt.label}
                selected={sort === opt.key}
                onPress={() => setSort(opt.key)}
              />
            ))}
          </ScrollView>

          {loading ? (
            <View
              style={[
                styles.skeletonGrid,
                { paddingHorizontal: horizontalPadding, gap: gridGap },
              ]}
            >
              {[1, 2, 3, 4].map((k) => (
                <ProductCardSkeleton key={k} width={gridCardWidth} />
              ))}
            </View>
          ) : error ? (
            <View style={{ paddingHorizontal: horizontalPadding }}>
              <ErrorView message={error} onRetry={() => void loadData(false)} />
            </View>
          ) : (
            <FlatList
              key={`grid-${numColumns}`}
              data={items}
              numColumns={numColumns}
              keyExtractor={(item) => String(item.id)}
              showsVerticalScrollIndicator={false}
              columnWrapperStyle={{ gap: gridGap, marginBottom: gridGap }}
              contentContainerStyle={{
                paddingHorizontal: horizontalPadding,
                paddingBottom: 32,
                paddingTop: 4,
              }}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => void loadData(true)}
                  tintColor={colors.primary}
                />
              }
              ListEmptyComponent={
                <EmptyState
                  icon="search-outline"
                  title="No matching shoes"
                  message="Try a different keyword or sort option."
                />
              }
              renderItem={({ item }) => (
                <ProductCard
                  product={item}
                  width={gridCardWidth}
                  wishlisted={isWishlisted(item.id)}
                  onPress={() =>
                    navigation.navigate('ProductDetail', { productId: item.id })
                  }
                  onToggleWishlist={() => void handleToggleWishlist(item.id)}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: 19,
    color: colors.text,
  },
  sortScroll: {
    flexGrow: 0,
    flexShrink: 0,
    minHeight: 44,
    marginBottom: 8,
  },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingTop: 6,
  },
});
