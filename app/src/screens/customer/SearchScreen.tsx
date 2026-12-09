import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { extractErrorMessage } from '@/api/client';
import { categoryService } from '@/api/services/categoryService';
import { productService } from '@/api/services/productService';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorView } from '@/components/common/ErrorView';
import { ProductCardSkeleton } from '@/components/common/Skeleton';
import { ProductCard } from '@/components/home/ProductCard';
import { VisualSearchModal } from '@/components/search/VisualSearchModal';
import { VoiceSearchModal } from '@/components/search/VoiceSearchModal';
import { Chip } from '@/components/ui/Chip';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useLanguage } from '@/context/LanguageContext';
import { useToast } from '@/context/ToastContext';
import { useWishlist } from '@/context/WishlistContext';
import { useDebounce } from '@/hooks/useDebounce';
import { navigateToAuth } from '@/navigation/RootNavigator';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius, shadow, spacing } from '@/theme/spacing';
import { Category, ProductListItem, VisualSearchResult } from '@/types/models';
import { SearchStackParamList } from '@/types/navigation';
import { useResponsive } from '@/utils/responsive';
import { ParsedVoiceSearch } from '@/utils/voiceQueryParser';

type Props = NativeStackScreenProps<SearchStackParamList, 'SearchMain'>;

type SortType = 'newest' | 'price_asc' | 'price_desc';

interface PriceRangeOption {
  label: string;
  min?: number;
  max?: number;
}

const PAGE_SIZE = 10;

export const SearchScreen: React.FC<Props> = ({ navigation }) => {
  const { horizontalPadding, numColumns, gridCardWidth, gridGap, contentWidth } = useResponsive();
  const { user } = useAuth();
  const { isWishlisted, toggle } = useWishlist();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const { t } = useLanguage();

  const priceRanges: PriceRangeOption[] = [
    { label: t('anyPrice') },
    { label: '< 3,500', max: 3500 },
    { label: '3,500 - 4,500', min: 3500, max: 4500 },
    { label: '4,500+', min: 4500 },
  ];

  const sortOptions: Array<{ key: SortType; label: string }> = [
    { key: 'newest', label: t('newest') },
    { key: 'price_asc', label: t('priceLowHigh') },
    { key: 'price_desc', label: t('priceHighLow') },
  ];

  const [query, setQuery] = useState<string>('');
  const debouncedQuery = useDebounce(query, 400);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number>(0);
  const [priceIndex, setPriceIndex] = useState<number>(0);
  const [customMaxPrice, setCustomMaxPrice] = useState<number | undefined>(undefined);
  const [sort, setSort] = useState<SortType>('newest');

  const [items, setItems] = useState<ProductListItem[]>([]);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [voiceVisible, setVoiceVisible] = useState<boolean>(false);
  const [visualVisible, setVisualVisible] = useState<boolean>(false);
  const [visualState, setVisualState] = useState<{
    previewUri: string;
    detectedHex: string;
    items: ProductListItem[];
  } | null>(null);

  useEffect(() => {
    void categoryService
      .list()
      .then((res) => {
        if (res.success && res.data) {
          setCategories(res.data);
        }
      })
      .catch(() => {
        // Categories filter falls back to All
      });
  }, []);

  const fetchPage = useCallback(
    async (pageNum: number, mode: 'initial' | 'refresh' | 'more') => {
      if (visualState) {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
        return;
      }

      if (mode === 'initial') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      if (mode === 'more') setLoadingMore(true);
      if (mode !== 'more') setError(null);

      const range = priceRanges[priceIndex] ?? priceRanges[0];

      try {
        const res = await productService.list({
          q: debouncedQuery.trim() || undefined,
          category_id: selectedCategoryId > 0 ? selectedCategoryId : undefined,
          min_price: range.min,
          max_price: customMaxPrice ?? range.max,
          sort,
          page: pageNum,
          limit: PAGE_SIZE,
        });
        if (res.success && res.data) {
          setTotalPages(res.data.pagination.total_pages);
          setPage(pageNum);
          if (mode === 'more') {
            setItems((prev) => {
              const seen = new Set(prev.map((p) => p.id));
              const incoming = res.data.items.filter((p) => !seen.has(p.id));
              return [...prev, ...incoming];
            });
          } else {
            setItems(res.data.items);
          }
        }
      } catch (err: unknown) {
        if (mode !== 'more') {
          setError(extractErrorMessage(err));
        } else {
          showToast(extractErrorMessage(err), 'error');
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [customMaxPrice, debouncedQuery, priceIndex, selectedCategoryId, showToast, sort, visualState]
  );

  useEffect(() => {
    void fetchPage(1, 'initial');
  }, [fetchPage]);

  const handleLoadMore = () => {
    if (!visualState && !loading && !loadingMore && page < totalPages) {
      void fetchPage(page + 1, 'more');
    }
  };

  const handleApplyVoiceQuery = (parsed: ParsedVoiceSearch, rawText: string) => {
    setVisualState(null);
    setQuery(parsed.query);
    if (parsed.maxPrice !== undefined) {
      setCustomMaxPrice(parsed.maxPrice);
      setPriceIndex(0);
    } else {
      setCustomMaxPrice(undefined);
    }
    if (parsed.sort) {
      setSort(parsed.sort);
    }
    showToast(`Voice: "${rawText}"`, 'info');
  };

  const handleVisualResults = (result: VisualSearchResult, previewUri: string) => {
    setVisualState({
      previewUri,
      detectedHex: result.detected_hex,
      items: result.items,
    });
    showToast(`${result.items.length} visual matches found`, 'success');
  };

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

  const displayedItems = visualState ? visualState.items : items;

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={[styles.container, { maxWidth: contentWidth }]}>
          <View style={[styles.header, { paddingHorizontal: horizontalPadding }]}>
            <Text style={styles.title}>{t('searchTitle')}</Text>
            <Text style={styles.subtitle}>{t('searchSubtitle')}</Text>
          </View>

          {/* Amazon-style Search Row + Voice Mic + Visual Camera */}
          <View style={[styles.searchRow, { paddingHorizontal: horizontalPadding }]}>
            <View style={{ flex: 1 }}>
              <Input
                placeholder={t('searchPlaceholder')}
                leftIcon="search-outline"
                value={query}
                onChangeText={(txt) => {
                  setVisualState(null);
                  setCustomMaxPrice(undefined);
                  setQuery(txt);
                }}
                containerStyle={{ marginBottom: 0 }}
              />
            </View>
            <Pressable
              onPress={() => setVoiceVisible(true)}
              style={({ pressed }) => [
                styles.smartBtn,
                shadow.card,
                pressed && { opacity: 0.85 },
              ]}
              accessibilityLabel="Voice search"
            >
              <Ionicons name="mic-outline" size={22} color={colors.primary} />
            </Pressable>
            <Pressable
              onPress={() => setVisualVisible(true)}
              style={({ pressed }) => [
                styles.smartBtn,
                styles.cameraBtn,
                shadow.card,
                pressed && { opacity: 0.85 },
              ]}
              accessibilityLabel="Visual search"
            >
              <Ionicons name="camera-outline" size={22} color={colors.white} />
            </Pressable>
          </View>

          {/* Visual Search Active Banner */}
          {visualState ? (
            <View
              style={[
                styles.visualBanner,
                shadow.card,
                { marginHorizontal: horizontalPadding },
              ]}
            >
              <Image
                source={{ uri: visualState.previewUri }}
                contentFit="cover"
                style={styles.visualThumb}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.visualTitle}>{t('visualMatchesTitle')}</Text>
                <View style={styles.colorMatchRow}>
                  <View
                    style={[
                      styles.detectedDot,
                      { backgroundColor: visualState.detectedHex },
                    ]}
                  />
                  <Text style={styles.visualSub}>
                    {visualState.items.length} shoes matched
                  </Text>
                </View>
              </View>
              <Pressable
                onPress={() => setVisualState(null)}
                style={styles.clearVisualBtn}
              >
                <Text style={styles.clearVisualText}>{t('clearVisualSearch')}</Text>
              </Pressable>
            </View>
          ) : (
            <>
              {/* Category Filter Chips */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.filterStrip}
                contentContainerStyle={[
                  styles.chipRow,
                  { paddingHorizontal: horizontalPadding },
                ]}
              >
                <Chip
                  label={t('allCategories')}
                  selected={selectedCategoryId === 0}
                  onPress={() => setSelectedCategoryId(0)}
                />
                {categories.map((cat) => (
                  <Chip
                    key={cat.id}
                    label={cat.name}
                    selected={selectedCategoryId === cat.id}
                    onPress={() => setSelectedCategoryId(cat.id)}
                  />
                ))}
              </ScrollView>

              {/* Price + Sort Chips */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.filterStrip}
                contentContainerStyle={[
                  styles.chipRow,
                  { paddingHorizontal: horizontalPadding },
                ]}
              >
                {sortOptions.map((opt) => (
                  <Chip
                    key={opt.key}
                    label={opt.label}
                    selected={sort === opt.key}
                    onPress={() => setSort(opt.key)}
                  />
                ))}
                <View style={styles.chipSeparator} />
                {customMaxPrice !== undefined && (
                  <Chip
                    label={`≤ ${customMaxPrice}`}
                    selected
                    onPress={() => setCustomMaxPrice(undefined)}
                  />
                )}
                {priceRanges.map((range, idx) => (
                  <Chip
                    key={range.label}
                    label={range.label}
                    selected={customMaxPrice === undefined && priceIndex === idx}
                    onPress={() => {
                      setCustomMaxPrice(undefined);
                      setPriceIndex(idx);
                    }}
                  />
                ))}
              </ScrollView>
            </>
          )}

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
              <ErrorView message={error} onRetry={() => void fetchPage(1, 'initial')} />
            </View>
          ) : (
            <FlatList
              key={`search-grid-${numColumns}`}
              data={displayedItems}
              numColumns={numColumns}
              keyExtractor={(item) => String(item.id)}
              showsVerticalScrollIndicator={false}
              columnWrapperStyle={{ gap: gridGap, marginBottom: gridGap }}
              contentContainerStyle={{
                paddingHorizontal: horizontalPadding,
                paddingTop: 6,
                paddingBottom: spacing.tabBarClearance,
              }}
              onEndReached={handleLoadMore}
              onEndReachedThreshold={0.4}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => void fetchPage(1, 'refresh')}
                  tintColor={colors.primary}
                />
              }
              ListEmptyComponent={
                <EmptyState
                  icon="search-outline"
                  title={t('noResultsTitle')}
                  message={t('noResultsSub')}
                  actionLabel={t('resetFilters')}
                  onAction={() => {
                    setVisualState(null);
                    setQuery('');
                    setSelectedCategoryId(0);
                    setPriceIndex(0);
                    setCustomMaxPrice(undefined);
                    setSort('newest');
                  }}
                />
              }
              ListFooterComponent={
                loadingMore ? (
                  <View style={styles.footerLoader}>
                    <ActivityIndicator size="small" color={colors.primary} />
                  </View>
                ) : undefined
              }
              renderItem={({ item }) => (
                <View>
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
                  {item.match_percent !== undefined && (
                    <View style={styles.matchBadge}>
                      <Text style={styles.matchText}>
                        {item.match_percent}% {t('visualMatchBadge')}
                      </Text>
                    </View>
                  )}
                </View>
              )}
            />
          )}
        </View>

        <VoiceSearchModal
          visible={voiceVisible}
          onClose={() => setVoiceVisible(false)}
          onApplyVoiceQuery={handleApplyVoiceQuery}
        />

        <VisualSearchModal
          visible={visualVisible}
          onClose={() => setVisualVisible(false)}
          onResults={handleVisualResults}
        />
      </SafeAreaView>
    </GradientBackground>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1, width: '100%', alignSelf: 'center' },
  header: {
    paddingTop: 10,
    paddingBottom: 10,
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: 25,
    color: colors.text,
  },
  subtitle: {
    fontFamily: fontFamily.regular,
    fontSize: 13.5,
    color: colors.textSecondary,
    marginTop: 2,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  smartBtn: {
    width: 50,
    height: 50,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraBtn: {
    backgroundColor: colors.primary,
  },
  visualBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 10,
    gap: 10,
    marginBottom: 10,
  },
  visualThumb: {
    width: 46,
    height: 46,
    borderRadius: 12,
  },
  visualTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 13.5,
    color: colors.text,
  },
  colorMatchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  detectedDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: colors.border,
  },
  visualSub: {
    fontFamily: fontFamily.regular,
    fontSize: 12,
    color: colors.textSecondary,
  },
  clearVisualBtn: {
    backgroundColor: colors.dangerSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  clearVisualText: {
    fontFamily: fontFamily.semibold,
    fontSize: 11.5,
    color: colors.danger,
  },
  filterStrip: {
    flexGrow: 0,
    flexShrink: 0,
    minHeight: 42,
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
    gap: 8,
  },
  chipSeparator: {
    width: 1,
    height: 20,
    backgroundColor: colors.border,
    marginHorizontal: 2,
  },
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingTop: 6,
  },
  footerLoader: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  matchBadge: {
    position: 'absolute',
    top: 44,
    left: 14,
    backgroundColor: colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  matchText: {
    fontFamily: fontFamily.bold,
    fontSize: 10,
    color: colors.white,
  },
});
