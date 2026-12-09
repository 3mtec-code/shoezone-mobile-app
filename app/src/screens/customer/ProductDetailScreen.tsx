import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Ionicons } from '@expo/vector-icons';
import { extractErrorMessage } from '@/api/client';
import { productService } from '@/api/services/productService';
import { reviewService } from '@/api/services/reviewService';
import { ErrorView } from '@/components/common/ErrorView';
import { LoadingView } from '@/components/common/LoadingView';
import { ColorSelector } from '@/components/product/ColorSelector';
import { RatingBreakdown } from '@/components/product/RatingBreakdown';
import { RatingStars } from '@/components/product/RatingStars';
import { SizeSelector } from '@/components/product/SizeSelector';
import { Button } from '@/components/ui/Button';
import { GradientBackground } from '@/components/ui/GradientBackground';
import { IconButton } from '@/components/ui/IconButton';
import { FormInput } from '@/components/ui/Input';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useLanguage } from '@/context/LanguageContext';
import { useToast } from '@/context/ToastContext';
import { useWishlist } from '@/context/WishlistContext';
import { navigateToAuth } from '@/navigation/RootNavigator';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius, shadow } from '@/theme/spacing';
import { Product, ProductColor } from '@/types/models';
import { HomeStackParamList } from '@/types/navigation';
import { formatDate, formatPrice } from '@/utils/format';
import { useResponsive } from '@/utils/responsive';
import { ReviewFormValues, reviewSchema } from '@/utils/validation';

type Props = NativeStackScreenProps<HomeStackParamList, 'ProductDetail'>;

export const ProductDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { productId } = route.params;
  const insets = useSafeAreaInsets();
  const { horizontalPadding, contentWidth, isSmallPhone } = useResponsive();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const { isWishlisted, toggle } = useWishlist();
  const { showToast } = useToast();
  const { t } = useLanguage();

  const [product, setProduct] = useState<Product | null>(null);
  const [selectedColor, setSelectedColor] = useState<ProductColor | null>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedStarFilter, setSelectedStarFilter] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [addingToCart, setAddingToCart] = useState<boolean>(false);
  const [submittingReview, setSubmittingReview] = useState<boolean>(false);
  const [reviewRating, setReviewRating] = useState<number>(5);

  const imageOpacity = useRef(new Animated.Value(1)).current;

  const { control, handleSubmit, reset, setValue } = useForm<ReviewFormValues>({
    resolver: yupResolver(reviewSchema),
    defaultValues: { rating: 5, comment: '' },
  });

  const loadProduct = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const res = await productService.detail(productId);
        if (res.success && res.data) {
          setProduct(res.data);
          setSelectedColor((prev) => {
            if (prev && res.data.colors.some((c) => c.id === prev.id)) {
              return prev;
            }
            return res.data.colors[0] ?? null;
          });
        }
      } catch (err: unknown) {
        setError(extractErrorMessage(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [productId]
  );

  useEffect(() => {
    void loadProduct(false);
  }, [loadProduct]);

  const handleSelectColor = (color: ProductColor) => {
    if (color.id === selectedColor?.id) return;
    Animated.timing(imageOpacity, {
      toValue: 0.25,
      duration: 120,
      useNativeDriver: true,
    }).start(() => {
      setSelectedColor(color);
      Animated.timing(imageOpacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
    });
  };

  const handleShare = async () => {
    if (!product) return;
    try {
      await Share.share({
        message: `Check out ${product.name} (${formatPrice(product.price)}) on ShoeZone!`,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  const handleToggleWishlist = async () => {
    if (!product) return;
    if (!user) {
      showToast('Sign in to save shoes to your wishlist.', 'info');
      navigateToAuth();
      return;
    }
    try {
      const added = await toggle(product.id);
      showToast(added ? 'Saved to wishlist' : 'Removed from wishlist', 'info');
    } catch (err: unknown) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleAddToCart = async () => {
    if (!product) return;
    if (!user) {
      showToast('Please sign in to add shoes to your cart.', 'info');
      navigateToAuth();
      return;
    }
    if (product.stock <= 0) {
      showToast('This shoe is currently out of stock.', 'error');
      return;
    }
    if (!selectedSize) {
      showToast('Please select a shoe size first.', 'error');
      return;
    }
    setAddingToCart(true);
    try {
      await addToCart(product.id, selectedColor?.id ?? null, selectedSize, 1);
      showToast('Added to cart', 'success');
    } catch (err: unknown) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setAddingToCart(false);
    }
  };

  const onSubmitReview = async (values: ReviewFormValues) => {
    if (!product) return;
    if (!user) {
      showToast('Sign in as a verified buyer to submit a review.', 'info');
      navigateToAuth();
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await reviewService.create({
        product_id: product.id,
        rating: values.rating,
        comment: values.comment.trim(),
      });
      showToast(res.message || 'Review submitted!', 'success');
      reset({ rating: 5, comment: '' });
      setReviewRating(5);
      await loadProduct(true);
    } catch (err: unknown) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const activeImageUrl = selectedColor?.image_url ?? product?.image_url ?? null;
  const wishlisted = product ? isWishlisted(product.id) : false;
  const outOfStock = (product?.stock ?? 0) <= 0;
  const stageHeight = isSmallPhone ? 210 : 250;

  return (
    <GradientBackground>
      <SafeAreaView style={styles.safe} edges={['top']}>
        {loading ? (
          <LoadingView message="Loading shoe details..." />
        ) : error || !product ? (
          <View style={[styles.errorWrap, { paddingHorizontal: horizontalPadding }]}>
            <View style={styles.topActions}>
              <IconButton icon="chevron-back" onPress={() => navigation.goBack()} />
            </View>
            <ErrorView
              message={error ?? 'Product not found.'}
              onRetry={() => void loadProduct(false)}
            />
          </View>
        ) : (
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.flex}
          >
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 110 + insets.bottom }}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => void loadProduct(true)}
                  tintColor={colors.primary}
                />
              }
            >
              <View style={[styles.centered, { maxWidth: contentWidth }]}>
                {/* Header Actions */}
                <View style={[styles.topActions, { paddingHorizontal: horizontalPadding }]}>
                  <IconButton
                    icon="chevron-back"
                    onPress={() => navigation.goBack()}
                    accessibilityLabel="Go back"
                  />
                  <IconButton
                    icon="share-outline"
                    onPress={() => void handleShare()}
                    accessibilityLabel="Share shoe"
                  />
                </View>

                {/* Title & Subtitle */}
                <View style={{ paddingHorizontal: horizontalPadding }}>
                  <Text style={[styles.title, isSmallPhone && { fontSize: 24 }]}>
                    {product.name}
                  </Text>
                  <Text style={styles.subtitle}>{product.subtitle || product.category_name}</Text>
                </View>

                {/* Hero Shoe Stage + Floating Price Card */}
                <View style={[styles.stageContainer, { height: stageHeight, paddingHorizontal: horizontalPadding }]}>
                  <Animated.View style={[styles.heroImageWrap, shadow.card, { opacity: imageOpacity }]}>
                    {activeImageUrl ? (
                      <Image
                        source={{ uri: activeImageUrl }}
                        contentFit="cover"
                        transition={200}
                        style={styles.heroImage}
                      />
                    ) : (
                      <Ionicons name="footsteps-outline" size={88} color={colors.textMuted} />
                    )}
                  </Animated.View>

                  {/* Notched White Price Card on bottom-left */}
                  <View
                    style={[
                      styles.priceCard,
                      shadow.card,
                      { left: horizontalPadding + 12 },
                    ]}
                  >
                    <Text style={styles.priceLabel}>{t('price')}</Text>
                    <Text style={styles.priceValue}>{formatPrice(product.price)}</Text>
                  </View>
                </View>

                {/* White Content Body */}
                <View style={[styles.sheetCard, { paddingHorizontal: horizontalPadding }]}>
                  {/* Description + Stars Row */}
                  <View style={styles.descHeaderRow}>
                    <Text style={styles.sectionTitle}>{t('description')}</Text>
                    <RatingStars
                      rating={product.rating}
                      reviewCount={product.review_count}
                      size={16}
                    />
                  </View>
                  <Text style={styles.descriptionText}>{product.description}</Text>

                  {/* Stock indicator */}
                  <View style={styles.stockRow}>
                    <View
                      style={[
                        styles.stockDot,
                        { backgroundColor: outOfStock ? colors.danger : colors.accent },
                      ]}
                    />
                    <Text
                      style={[
                        styles.stockText,
                        outOfStock && { color: colors.danger },
                      ]}
                    >
                      {outOfStock
                        ? t('outOfStock')
                        : product.stock <= 5
                          ? t('onlyLeft', { count: product.stock })
                          : `${t('inStock')} (${product.stock} ${t('available')})`}
                    </Text>
                  </View>

                  {/* Select Color */}
                  {product.colors.length > 0 && (
                    <View style={styles.selectorBlock}>
                      <Text style={styles.sectionTitle}>{t('selectColor')}</Text>
                      <ColorSelector
                        items={product.colors}
                        selectedId={selectedColor?.id ?? null}
                        onSelect={handleSelectColor}
                      />
                    </View>
                  )}

                  {/* Select Size */}
                  <View style={styles.selectorBlock}>
                    <Text style={styles.sectionTitle}>{t('selectSize')}</Text>
                    <SizeSelector
                      sizes={product.sizes}
                      selectedSize={selectedSize}
                      onSelect={setSelectedSize}
                    />
                  </View>

                  {/* Reviews & Add Review Form */}
                  <View style={styles.reviewsSection}>
                    <Text style={styles.sectionTitle}>
                      {t('customerReviews')} ({product.reviews.length})
                    </Text>

                    <RatingBreakdown
                      average={product.rating}
                      totalCount={product.review_count}
                      breakdown={product.rating_breakdown}
                      selectedStar={selectedStarFilter}
                      onSelectStar={setSelectedStarFilter}
                    />

                    {product.reviews.length === 0 ? (
                      <Text style={styles.noReviewsText}>{t('noReviewsYet')}</Text>
                    ) : (
                      product.reviews
                        .filter((rv) =>
                          selectedStarFilter === null ? true : rv.rating === selectedStarFilter
                        )
                        .map((rev) => (
                          <View key={rev.id} style={styles.reviewCard}>
                            <View style={styles.reviewTop}>
                              <View style={styles.reviewerRow}>
                                <Text style={styles.reviewerName}>{rev.user_name}</Text>
                                {rev.verified_purchase !== false && (
                                  <View style={styles.verifiedTag}>
                                    <Ionicons
                                      name="checkmark-circle"
                                      size={12}
                                      color={colors.primary}
                                    />
                                    <Text style={styles.verifiedText}>
                                      {t('verifiedPurchase')}
                                    </Text>
                                  </View>
                                )}
                              </View>
                              <RatingStars rating={rev.rating} size={13} />
                            </View>
                            <Text style={styles.reviewComment}>{rev.comment}</Text>
                            <Text style={styles.reviewDate}>{formatDate(rev.created_at)}</Text>
                          </View>
                        ))
                    )}

                    {/* Add Review Form */}
                    <View style={styles.addReviewCard}>
                      <Text style={styles.addReviewTitle}>{t('writeReview')}</Text>
                      <View style={styles.starPickerRow}>
                        <Text style={styles.starPickerLabel}>{t('yourRating')}</Text>
                        <RatingStars
                          rating={reviewRating}
                          size={22}
                          interactive
                          onChange={(r) => {
                            setReviewRating(r);
                            setValue('rating', r, { shouldValidate: true });
                          }}
                        />
                      </View>
                      <FormInput
                        control={control}
                        name="comment"
                        placeholder={t('reviewPlaceholder')}
                        multiline
                      />
                      <Button
                        title={t('submitReview')}
                        variant="secondary"
                        loading={submittingReview}
                        onPress={handleSubmit(onSubmitReview)}
                      />
                    </View>
                  </View>
                </View>
              </View>
            </ScrollView>

            {/* Fixed Bottom Action Bar */}
            <View
              style={[
                styles.bottomBar,
                {
                  paddingBottom: Math.max(insets.bottom, 12),
                  paddingHorizontal: horizontalPadding,
                },
              ]}
            >
              <View style={[styles.bottomInner, { maxWidth: contentWidth }]}>
                <IconButton
                  icon={wishlisted ? 'heart' : 'heart-outline'}
                  iconColor={wishlisted ? colors.danger : colors.text}
                  onPress={() => void handleToggleWishlist()}
                  style={styles.bottomHeartBtn}
                  accessibilityLabel="Toggle wishlist"
                />
                <Button
                  title={outOfStock ? t('outOfStock') : t('addToCart')}
                  icon="cart-outline"
                  disabled={outOfStock}
                  loading={addingToCart}
                  onPress={() => void handleAddToCart()}
                  style={styles.addToCartBtn}
                />
              </View>
            </View>
          </KeyboardAvoidingView>
        )}
      </SafeAreaView>
    </GradientBackground>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  centered: { width: '100%', alignSelf: 'center' },
  errorWrap: { flex: 1 },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    paddingBottom: 12,
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: 28,
    lineHeight: 34,
    color: colors.text,
  },
  subtitle: {
    fontFamily: fontFamily.regular,
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 2,
  },
  stageContainer: {
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 14,
  },
  heroImageWrap: {
    width: '100%',
    height: '100%',
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: colors.surfaceMintCard,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  priceCard: {
    position: 'absolute',
    bottom: 12,
    backgroundColor: colors.white,
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 11,
    minWidth: 132,
  },
  priceLabel: {
    fontFamily: fontFamily.medium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  priceValue: {
    fontFamily: fontFamily.bold,
    fontSize: 21,
    color: colors.primary,
    marginTop: 2,
  },
  sheetCard: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingTop: 22,
    paddingBottom: 24,
    marginTop: 6,
  },
  descHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sectionTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 16.5,
    color: colors.text,
    marginBottom: 8,
  },
  descriptionText: {
    fontFamily: fontFamily.regular,
    fontSize: 14,
    lineHeight: 21,
    color: colors.textSecondary,
  },
  stockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  stockDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  stockText: {
    fontFamily: fontFamily.medium,
    fontSize: 12.5,
    color: colors.primary,
  },
  selectorBlock: {
    marginTop: 20,
  },
  reviewsSection: {
    marginTop: 26,
    paddingTop: 18,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  noReviewsText: {
    fontFamily: fontFamily.regular,
    fontSize: 13.5,
    color: colors.textSecondary,
    marginBottom: 14,
  },
  reviewCard: {
    backgroundColor: colors.surfaceSoft,
    borderRadius: radius.md,
    padding: 14,
    marginBottom: 10,
  },
  reviewTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  reviewerName: {
    fontFamily: fontFamily.semibold,
    fontSize: 14,
    color: colors.text,
  },
  reviewerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    flexWrap: 'wrap',
  },
  verifiedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.surfaceMintCard,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  verifiedText: {
    fontFamily: fontFamily.semibold,
    fontSize: 10.5,
    color: colors.primary,
  },
  reviewComment: {
    fontFamily: fontFamily.regular,
    fontSize: 13.5,
    lineHeight: 19,
    color: colors.text,
  },
  reviewDate: {
    fontFamily: fontFamily.regular,
    fontSize: 11.5,
    color: colors.textMuted,
    marginTop: 6,
  },
  addReviewCard: {
    marginTop: 12,
    backgroundColor: colors.surfaceSoft,
    borderRadius: radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  addReviewTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 15,
    color: colors.text,
    marginBottom: 10,
  },
  starPickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  starPickerLabel: {
    fontFamily: fontFamily.medium,
    fontSize: 13.5,
    color: colors.textSecondary,
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
  },
  bottomInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '100%',
    alignSelf: 'center',
  },
  bottomHeartBtn: {
    width: 52,
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  addToCartBtn: {
    flex: 1,
    height: 52,
    borderRadius: 18,
  },
});
