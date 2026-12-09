import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CompositeScreenProps, useFocusEffect } from '@react-navigation/native';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { extractErrorMessage } from '@/api/client';
import { productService } from '@/api/services/productService';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorView } from '@/components/common/ErrorView';
import { ProductCardSkeleton } from '@/components/common/Skeleton';
import { CategoryPills } from '@/components/home/CategoryPills';
import { HeroBanner } from '@/components/home/HeroBanner';
import { ProductCard } from '@/components/home/ProductCard';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { IconButton } from '@/components/ui/IconButton';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useLanguage } from '@/context/LanguageContext';
import { useNotifications } from '@/context/NotificationContext';
import { useToast } from '@/context/ToastContext';
import { useWishlist } from '@/context/WishlistContext';
import { navigateToAuth } from '@/navigation/RootNavigator';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius, shadow, spacing } from '@/theme/spacing';
import { ProductFilterKey, ProductListItem } from '@/types/models';
import { CustomerTabParamList, HomeStackParamList } from '@/types/navigation';
import { getInitials } from '@/utils/format';
import { useResponsive } from '@/utils/responsive';

type Props = CompositeScreenProps<
  NativeStackScreenProps<HomeStackParamList, 'HomeMain'>,
  BottomTabScreenProps<CustomerTabParamList>
>;

export const HomeScreen: React.FC<Props> = ({ navigation }) => {
  const { user } = useAuth();
  const { addToCart } = useCart();
  const { isWishlisted, toggle } = useWishlist();
  const { unreadCount } = useNotifications();
  const { showToast } = useToast();
  const { language, toggleLanguage, t } = useLanguage();
  const { horizontalPadding, homeCardWidth, contentWidth } = useResponsive();

  const [selectedFilter, setSelectedFilter] = useState<ProductFilterKey>('popular');
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [featuredBanner, setFeaturedBanner] = useState<ProductListItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [menuVisible, setMenuVisible] = useState<boolean>(false);

  const fetchProducts = useCallback(
    async (filter: ProductFilterKey, isRefresh = false, silent = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else if (!silent) {
        setLoading(true);
      }
      if (!silent) setError(null);
      try {
        const res = await productService.list({ filter, limit: 12 });
        if (res.success && res.data) {
          setProducts(res.data.items);
          if (filter === 'popular') {
            setFeaturedBanner(res.data.items.slice(0, 3));
          }
        }
      } catch (err: unknown) {
        if (!silent) setError(extractErrorMessage(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    void fetchProducts(selectedFilter, false, false);
  }, [fetchProducts, selectedFilter]);

  useFocusEffect(
    useCallback(() => {
      void fetchProducts(selectedFilter, false, true);
    }, [fetchProducts, selectedFilter])
  );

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
    // If product has multiple colors or sizes, let user browse ProductDetail first
    if (item.colors_count > 1 || item.sizes.length > 1) {
      navigation.navigate('ProductDetail', { productId: item.id });
      return;
    }

    if (!user) {
      showToast('Please sign in to add items to your cart.', 'info');
      navigateToAuth();
      return;
    }

    const defaultSize = item.sizes[0] ?? '8.5';
    try {
      await addToCart(item.id, item.default_color_id, defaultSize, 1);
      showToast(`${item.name} added to cart`, 'success');
    } catch (err: unknown) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleShopNow = (filter: ProductFilterKey) => {
    setSelectedFilter(filter);
  };

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: spacing.tabBarClearance },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void fetchProducts(selectedFilter, true)}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
        >
          <View style={[styles.centeredContainer, { maxWidth: contentWidth }]}>
            {/* Top Bar */}
            <View style={[styles.topBar, { paddingHorizontal: horizontalPadding }]}>
              <IconButton
                icon="menu"
                onPress={() => setMenuVisible(true)}
                accessibilityLabel="Open menu"
              />
              <View style={styles.centerBarRow}>
                <View style={styles.brandPill}>
                  <Text style={styles.brandText}>{t('appName')}</Text>
                </View>
                <Pressable
                  onPress={() => void toggleLanguage()}
                  style={[styles.langPill, shadow.card]}
                  accessibilityLabel="Switch language"
                >
                  <Text style={styles.langPillText}>
                    {language === 'en' ? 'አማ' : 'EN'}
                  </Text>
                </Pressable>
              </View>
              <IconButton
                icon="notifications-outline"
                onPress={() => {
                  if (!user) {
                    showToast('Sign in to view notifications.', 'info');
                    navigateToAuth();
                  } else {
                    navigation.navigate('Notifications');
                  }
                }}
                badgeCount={unreadCount}
                accessibilityLabel="Notifications"
              />
            </View>

            {/* Hero Banner */}
            <View style={styles.heroSection}>
              <HeroBanner
                featuredProducts={featuredBanner}
                onPressShopNow={handleShopNow}
                onPressProduct={(productId) =>
                  navigation.navigate('ProductDetail', { productId })
                }
              />
            </View>

            {/* Category Row */}
            <View style={styles.categorySection}>
              <CategoryPills selected={selectedFilter} onSelect={setSelectedFilter} />
            </View>

            {/* Top Picks Header */}
            <View style={{ paddingHorizontal: horizontalPadding, marginTop: 12 }}>
              <SectionHeader
                title={t('topPicks')}
                actionLabel={t('viewAll')}
                onActionPress={() =>
                  navigation.navigate('ProductList', {
                    title: t('browseAllShoes'),
                    filter: selectedFilter,
                  })
                }
              />
            </View>

            {/* Products Carousel */}
            {loading ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={[
                  styles.cardsList,
                  { paddingHorizontal: horizontalPadding },
                ]}
              >
                {[1, 2, 3].map((k) => (
                  <ProductCardSkeleton key={k} width={homeCardWidth} />
                ))}
              </ScrollView>
            ) : error ? (
              <View style={{ paddingHorizontal: horizontalPadding }}>
                <ErrorView
                  message={error}
                  onRetry={() => void fetchProducts(selectedFilter, false)}
                />
              </View>
            ) : products.length === 0 ? (
              <View style={{ paddingHorizontal: horizontalPadding }}>
                <EmptyState
                  icon="footsteps-outline"
                  title="No shoes in this filter"
                  message="Try selecting another category or view all shoes."
                  actionLabel="View All"
                  onAction={() =>
                    navigation.navigate('ProductList', { title: 'All Shoes' })
                  }
                />
              </View>
            ) : (
              <FlatList
                data={products}
                horizontal
                keyExtractor={(item) => String(item.id)}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={[
                  styles.cardsList,
                  { paddingHorizontal: horizontalPadding },
                ]}
                renderItem={({ item }) => (
                  <ProductCard
                    product={item}
                    width={homeCardWidth}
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
        </ScrollView>

        {/* Customer Quick Navigation Modal */}
        <Modal
          visible={menuVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setMenuVisible(false)}
          statusBarTranslucent
        >
          <Pressable style={styles.modalBackdrop} onPress={() => setMenuVisible(false)}>
            <Pressable style={[styles.menuSheet, shadow.floating]} onPress={() => {}}>
              <View style={styles.menuUserRow}>
                <View style={styles.avatarCircle}>
                  <Text style={styles.avatarText}>
                    {getInitials(user?.full_name ?? 'SZ')}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.menuUserName} numberOfLines={1}>
                    {user?.full_name ?? t('guestShopper')}
                  </Text>
                  <Text style={styles.menuUserEmail} numberOfLines={1}>
                    {user?.email ?? t('guestPrompt')}
                  </Text>
                </View>
                <IconButton icon="close" onPress={() => setMenuVisible(false)} />
              </View>

              <View style={styles.menuDivider} />

              {[
                {
                  label: t('browseAllShoes'),
                  icon: 'grid-outline' as const,
                  onPress: () => {
                    setMenuVisible(false);
                    navigation.navigate('ProductList', { title: t('browseAllShoes') });
                  },
                },
                {
                  label: t('searchAndFilters'),
                  icon: 'search-outline' as const,
                  onPress: () => {
                    setMenuVisible(false);
                    navigation.navigate('SearchTab', { screen: 'SearchMain' });
                  },
                },
                {
                  label: user ? t('myOrders') : t('signInRegister'),
                  icon: user ? ('receipt-outline' as const) : ('log-in-outline' as const),
                  onPress: () => {
                    setMenuVisible(false);
                    if (!user) {
                      navigateToAuth();
                    } else {
                      navigation.navigate('Orders');
                    }
                  },
                },
                {
                  label: t('myWishlist'),
                  icon: 'heart-outline' as const,
                  onPress: () => {
                    setMenuVisible(false);
                    navigation.navigate('WishlistTab', { screen: 'WishlistMain' });
                  },
                },
                {
                  label: t('notifications'),
                  icon: 'notifications-outline' as const,
                  onPress: () => {
                    setMenuVisible(false);
                    navigation.navigate('Notifications');
                  },
                },
                {
                  label: t('myProfile'),
                  icon: 'person-outline' as const,
                  onPress: () => {
                    setMenuVisible(false);
                    navigation.navigate('ProfileTab', { screen: 'ProfileMain' });
                  },
                },
              ].map((row) => (
                <Pressable
                  key={row.label}
                  onPress={row.onPress}
                  style={({ pressed }) => [
                    styles.menuRow,
                    pressed && { backgroundColor: colors.surfaceMintCard },
                  ]}
                >
                  <View style={styles.menuIconWrap}>
                    <Ionicons name={row.icon} size={20} color={colors.primary} />
                  </View>
                  <Text style={styles.menuRowText}>{row.label}</Text>
                  <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </Pressable>
              ))}
            </Pressable>
          </Pressable>
        </Modal>
      </SafeAreaView>
    </GradientBackground>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
  },
  centeredContainer: {
    width: '100%',
    alignSelf: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    paddingBottom: 14,
  },
  brandPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.65)',
  },
  centerBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  langPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
  },
  langPillText: {
    fontFamily: fontFamily.bold,
    fontSize: 12,
    color: colors.primary,
  },
  brandText: {
    fontFamily: fontFamily.bold,
    fontSize: 15,
    color: colors.primary,
    letterSpacing: 0.3,
  },
  heroSection: {
    marginBottom: 16,
  },
  categorySection: {
    marginBottom: 8,
  },
  cardsList: {
    gap: 14,
    paddingVertical: 6,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    padding: 20,
  },
  menuSheet: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: 18,
    maxWidth: 420,
    width: '100%',
    alignSelf: 'center',
  },
  menuUserRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: fontFamily.bold,
    fontSize: 16,
    color: colors.white,
  },
  menuUserName: {
    fontFamily: fontFamily.bold,
    fontSize: 16,
    color: colors.text,
  },
  menuUserEmail: {
    fontFamily: fontFamily.regular,
    fontSize: 12.5,
    color: colors.textSecondary,
  },
  menuDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 14,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: radius.md,
    gap: 12,
  },
  menuIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.surfaceMintCard,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuRowText: {
    flex: 1,
    fontFamily: fontFamily.semibold,
    fontSize: 14.5,
    color: colors.text,
  },
});
