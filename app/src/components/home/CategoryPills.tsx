import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '@/context/LanguageContext';
import { TranslationKey } from '@/i18n/translations';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius, shadow } from '@/theme/spacing';
import { ProductFilterKey } from '@/types/models';
import { useResponsive } from '@/utils/responsive';

export interface CategoryFilterItem {
  key: ProductFilterKey;
  labelKey: TranslationKey;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
}

export const CATEGORY_FILTERS: CategoryFilterItem[] = [
  { key: 'popular', labelKey: 'catPopular', icon: 'flash-outline', activeIcon: 'flash' },
  { key: 'men', labelKey: 'catMen', icon: 'person-outline', activeIcon: 'person' },
  { key: 'women', labelKey: 'catWomen', icon: 'woman-outline', activeIcon: 'woman' },
  { key: 'trail', labelKey: 'catTrail', icon: 'triangle-outline', activeIcon: 'triangle' },
  { key: 'new', labelKey: 'catNew', icon: 'sparkles-outline', activeIcon: 'sparkles' },
];

interface CategoryPillsProps {
  selected: ProductFilterKey;
  onSelect: (key: ProductFilterKey) => void;
}

export const CategoryPills: React.FC<CategoryPillsProps> = ({ selected, onSelect }) => {
  const { t } = useLanguage();
  const { contentWidth, horizontalPadding, isSmallPhone } = useResponsive();
  const availWidth = contentWidth - horizontalPadding * 2;
  const itemWidth = Math.max(58, Math.floor((availWidth - 28) / 5));

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[
        styles.row,
        { paddingHorizontal: horizontalPadding, minWidth: contentWidth },
      ]}
    >
      {CATEGORY_FILTERS.map((item) => {
        const isSelected = selected === item.key;
        return (
          <Pressable
            key={item.key}
            onPress={() => onSelect(item.key)}
            style={({ pressed }) => [
              styles.pillBase,
              { width: itemWidth, height: isSmallPhone ? 62 : 68 },
              isSelected ? [styles.pillSelected, shadow.button] : styles.pillUnselected,
              pressed && { opacity: 0.85 },
            ]}
          >
            <Ionicons
              name={isSelected ? item.activeIcon : item.icon}
              size={isSmallPhone ? 20 : 22}
              color={isSelected ? colors.white : colors.text}
            />
            <Text
              style={[
                styles.label,
                isSelected ? styles.labelSelected : styles.labelUnselected,
              ]}
              numberOfLines={1}
            >
              {t(item.labelKey)}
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
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 7,
    paddingVertical: 4,
  },
  pillBase: {
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  pillSelected: {
    backgroundColor: colors.primary,
  },
  pillUnselected: {
    backgroundColor: 'rgba(255,255,255,0.52)',
  },
  label: {
    fontFamily: fontFamily.medium,
    fontSize: 11.5,
  },
  labelSelected: {
    color: colors.white,
    fontFamily: fontFamily.semibold,
  },
  labelUnselected: {
    color: colors.text,
  },
});
