import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius, shadow } from '@/theme/spacing';
import { ProductColor } from '@/types/models';

interface ColorSelectorProps {
  items: ProductColor[];
  selectedId: number | null;
  onSelect: (color: ProductColor) => void;
}

export const ColorSelector: React.FC<ColorSelectorProps> = ({
  items,
  selectedId,
  onSelect,
}) => {
  if (items.length === 0) return null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {items.map((item) => {
        const isSelected = item.id === selectedId;
        return (
          <Pressable
            key={item.id}
            onPress={() => onSelect(item)}
            style={styles.itemWrap}
            accessibilityLabel={`Select color ${item.color_name}`}
          >
            <View
              style={[
                styles.thumbBox,
                shadow.card,
                isSelected ? styles.thumbSelected : styles.thumbDefault,
              ]}
            >
              {item.image_url ? (
                <Image
                  source={{ uri: item.image_url }}
                  contentFit="cover"
                  transition={180}
                  style={styles.thumbImage}
                />
              ) : (
                <View style={[styles.hexDot, { backgroundColor: item.color_hex }]} />
              )}
            </View>
            <Text
              style={[styles.colorName, isSelected && styles.colorNameSelected]}
              numberOfLines={1}
            >
              {item.color_name}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 4,
  },
  itemWrap: {
    alignItems: 'center',
    width: 68,
  },
  thumbBox: {
    width: 64,
    height: 56,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbDefault: {
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  thumbSelected: {
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.white,
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  hexDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  colorName: {
    marginTop: 5,
    fontFamily: fontFamily.regular,
    fontSize: 11,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  colorNameSelected: {
    fontFamily: fontFamily.semibold,
    color: colors.primary,
  },
});
