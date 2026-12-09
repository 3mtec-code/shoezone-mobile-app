import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { IMAGE_BASE } from '@/config';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius, shadow } from '@/theme/spacing';
import { ProductFilterKey, ProductListItem } from '@/types/models';
import { formatPrice } from '@/utils/format';
import { useResponsive } from '@/utils/responsive';

export interface HeroSlide {
  id: string;
  title: string;
  subtitle: string;
  cta: string;
  filter: ProductFilterKey;
  productId?: number;
  imageUrl: string;
  gradient: [string, string, string];
}

const FALLBACK_SLIDES: HeroSlide[] = [
  {
    id: 'run-better',
    title: 'Run Better.\nBe Stronger.',
    subtitle: 'Performance Running\nShoes',
    cta: 'Shop Now',
    filter: 'popular',
    imageUrl: `${IMAGE_BASE}ultra_run_mint.jpg`,
    gradient: [colors.heroStart, colors.heroMiddle, colors.heroEnd],
  },
  {
    id: 'trail-power',
    title: 'Own Every\nTrail Run.',
    subtitle: 'Rugged All-Terrain\nGrip',
    cta: 'Explore Trail',
    filter: 'trail',
    imageUrl: `${IMAGE_BASE}apex_trail_forest.jpg`,
    gradient: ['#0A342B', '#145C4B', '#28A67D'],
  },
  {
    id: 'new-drops',
    title: 'Fresh Drops.\nPure Style.',
    subtitle: 'New Arrivals\nAt ShoeZone',
    cta: 'See New',
    filter: 'new',
    imageUrl: `${IMAGE_BASE}addis_chelsea_black.jpg`,
    gradient: ['#0D3B2E', '#197556', '#34C38F'],
  },
];

interface HeroBannerProps {
  featuredProducts?: ProductListItem[];
  onPressShopNow: (filter: ProductFilterKey) => void;
  onPressProduct?: (productId: number) => void;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
  featuredProducts,
  onPressShopNow,
  onPressProduct,
}) => {
  const { contentWidth, horizontalPadding, heroHeight, isSmallPhone } = useResponsive();
  const cardWidth = contentWidth - horizontalPadding * 2;
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [activeIndex, setActiveIndex] = useState<number>(0);

  const slides: HeroSlide[] = useMemo(() => {
    const withImages = (featuredProducts ?? []).filter((p) => Boolean(p.image_url));
    if (withImages.length === 0) {
      return FALLBACK_SLIDES;
    }

    const gradients: Array<[string, string, string]> = [
      [colors.heroStart, colors.heroMiddle, colors.heroEnd],
      ['#0A342B', '#145C4B', '#28A67D'],
      ['#0D3B2E', '#197556', '#34C38F'],
    ];

    return withImages.slice(0, 3).map((prod, idx) => ({
      id: `prod-${prod.id}`,
      title: idx === 0 ? 'Run Better.\nBe Stronger.' : prod.name,
      subtitle:
        idx === 0
          ? `${prod.name} • ${formatPrice(prod.price)}`
          : `${prod.subtitle || prod.category_name}\n${formatPrice(prod.price)}`,
      cta: 'Shop Now',
      filter: prod.is_new ? 'new' : 'popular',
      productId: prod.id,
      imageUrl: prod.image_url ?? `${IMAGE_BASE}ultra_run_mint.jpg`,
      gradient: gradients[idx % gradients.length],
    }));
  }, [featuredProducts]);

  useEffect(() => {
    setActiveIndex(0);
  }, [slides.length]);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % slides.length;
        scrollRef.current?.scrollTo({ x: next * cardWidth, animated: true });
        return next;
      });
    }, 4500);

    return () => clearInterval(timer);
  }, [cardWidth, slides.length]);

  const handleMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = e.nativeEvent.contentOffset.x;
    const idx = Math.round(offsetX / Math.max(cardWidth, 1));
    setActiveIndex(Math.min(Math.max(idx, 0), slides.length - 1));
  };

  return (
    <View style={[styles.outerWrap, { width: cardWidth }]}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleMomentumEnd}
        decelerationRate="fast"
      >
        {slides.map((slide) => (
          <View key={slide.id} style={{ width: cardWidth }}>
            <LinearGradient
              colors={slide.gradient}
              start={{ x: 0, y: 0.1 }}
              end={{ x: 1, y: 0.9 }}
              style={[styles.card, shadow.card, { height: heroHeight }]}
            >
              <View style={styles.glowCircle} />

              <View style={styles.leftCol}>
                <Text
                  style={[
                    styles.title,
                    isSmallPhone && { fontSize: 19, lineHeight: 24 },
                  ]}
                  numberOfLines={2}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                >
                  {slide.title}
                </Text>
                <Text
                  style={[styles.subtitle, isSmallPhone && { fontSize: 11.5 }]}
                  numberOfLines={2}
                >
                  {slide.subtitle}
                </Text>
                <Pressable
                  onPress={() => {
                    if (slide.productId && onPressProduct) {
                      onPressProduct(slide.productId);
                    } else {
                      onPressShopNow(slide.filter);
                    }
                  }}
                  style={({ pressed }) => [styles.ctaBtn, pressed && { opacity: 0.88 }]}
                >
                  <Text style={styles.ctaText}>{slide.cta}</Text>
                </Pressable>
              </View>

              <View
                style={[
                  styles.shoeFrame,
                  {
                    width: isSmallPhone ? cardWidth * 0.42 : cardWidth * 0.44,
                    height: heroHeight * 0.78,
                  },
                ]}
              >
                <Image
                  source={{ uri: slide.imageUrl }}
                  contentFit="cover"
                  transition={250}
                  style={styles.shoeImage}
                />
              </View>
            </LinearGradient>
          </View>
        ))}
      </ScrollView>

      <View style={styles.dotsRow} pointerEvents="none">
        {slides.map((slide, idx) => {
          const active = idx === activeIndex;
          return (
            <View
              key={slide.id}
              style={[styles.dot, active ? styles.dotActive : styles.dotInactive]}
            />
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outerWrap: {
    alignSelf: 'center',
    borderRadius: radius.xl,
    overflow: 'visible',
  },
  card: {
    borderRadius: radius.xl,
    paddingHorizontal: 18,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  glowCircle: {
    position: 'absolute',
    right: -18,
    bottom: -24,
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  leftCol: {
    flex: 1,
    zIndex: 2,
    justifyContent: 'center',
    paddingRight: 8,
  },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: 21,
    lineHeight: 26,
    color: colors.white,
    marginBottom: 6,
  },
  subtitle: {
    fontFamily: fontFamily.regular,
    fontSize: 12.5,
    lineHeight: 17,
    color: 'rgba(255,255,255,0.88)',
    marginBottom: 14,
  },
  ctaBtn: {
    alignSelf: 'flex-start',
    backgroundColor: colors.white,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  ctaText: {
    fontFamily: fontFamily.semibold,
    fontSize: 12.5,
    color: colors.text,
  },
  shoeFrame: {
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.28)',
    backgroundColor: 'rgba(255,255,255,0.12)',
    zIndex: 2,
  },
  shoeImage: {
    width: '100%',
    height: '100%',
  },
  dotsRow: {
    position: 'absolute',
    bottom: 10,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    width: 14,
    backgroundColor: colors.white,
  },
  dotInactive: {
    width: 6,
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
});
