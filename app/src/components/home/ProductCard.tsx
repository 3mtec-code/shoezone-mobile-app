import React from 'react';
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius, shadow } from '@/theme/spacing';
import { ProductListItem } from '@/types/models';
import { formatPrice } from '@/utils/format';

interface ProductCardProps {
  product: ProductListItem;
  width: number;
  wishlisted: boolean;
  onPress: () => void;
  onToggleWishlist: () => void;
  onQuickAdd: () => void;
  style?: StyleProp<ViewStyle>;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  width,
  wishlisted,
  onPress,
  onToggleWishlist,
  onQuickAdd,
  style,
}) => {
  const imageHeight = Math.round(width * 0.7);
  const outOfStock = product.stock <= 0;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        shadow.card,
        { width },
        pressed && styles.pressed,
        style,
      ]}
    >
      {/* Top Mint Stage */}
      <View style={[styles.imageStage, { height: imageHeight }]}>
        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            onToggleWishlist();
          }}
          hitSlop={10}
          style={styles.heartBtn}
          accessibilityLabel={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Ionicons
            name={wishlisted ? 'heart' : 'heart-outline'}
            size={20}
            color={wishlisted ? colors.danger : colors.text}
          />
        </Pressable>

        {product.is_new && (
          <View style={styles.newTag}>
            <Text style={styles.newTagText}>NEW</Text>
          </View>
        )}

        {product.image_url ? (
          <Image
            source={{ uri: product.image_url }}
            contentFit="cover"
            transition={200}
            style={styles.image}
          />
        ) : (
          <Ionicons name="footsteps-outline" size={44} color={colors.textMuted} />
        )}
      </View>

      {/* Bottom Info */}
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
          {product.name}
        </Text>
        <Text style={styles.subtitle} numberOfLines={1}>
          {product.subtitle || product.category_name}
        </Text>

        <View style={styles.footerRow}>
          <View style={styles.priceCol}>
            <Text style={styles.price} numberOfLines={1}>
              {formatPrice(product.price)}
            </Text>
            {outOfStock && <Text style={styles.outStock}>Out of stock</Text>}
          </View>

          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onQuickAdd();
            }}
            disabled={outOfStock}
            hitSlop={6}
            style={({ pressed }) => [
              styles.addBtn,
              outOfStock && styles.addBtnDisabled,
              pressed && !outOfStock && { transform: [{ scale: 0.92 }] },
            ]}
            accessibilityLabel={`Add ${product.name} to cart`}
          >
            <Ionicons name="add" size={20} color={colors.white} />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: 22,
    overflow: 'hidden',
  },
  pressed: {
    opacity: 0.93,
    transform: [{ scale: 0.985 }],
  },
  imageStage: {
    backgroundColor: colors.surfaceMintCard,
    margin: 8,
    marginBottom: 0,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  heartBtn: {
    position: 'absolute',
    top: 8,
    left: 8,
    zIndex: 3,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  newTag: {
    position: 'absolute',
    top: 9,
    right: 8,
    zIndex: 3,
    backgroundColor: colors.accent,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  newTagText: {
    fontFamily: fontFamily.bold,
    fontSize: 9.5,
    color: colors.white,
    letterSpacing: 0.5,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  body: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
  },
  name: {
    fontFamily: fontFamily.semibold,
    fontSize: 14.5,
    color: colors.text,
  },
  subtitle: {
    fontFamily: fontFamily.regular,
    fontSize: 11.5,
    color: colors.textSecondary,
    marginTop: 2,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    gap: 6,
  },
  priceCol: {
    flex: 1,
  },
  price: {
    fontFamily: fontFamily.bold,
    fontSize: 15,
    color: colors.primary,
  },
  outStock: {
    fontFamily: fontFamily.medium,
    fontSize: 10,
    color: colors.danger,
  },
  addBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnDisabled: {
    backgroundColor: colors.textMuted,
    opacity: 0.55,
  },
});
