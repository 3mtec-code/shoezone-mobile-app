import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius, shadow } from '@/theme/spacing';

interface SizeSelectorProps {
  sizes: string[];
  selectedSize: string | null;
  onSelect: (size: string) => void;
}

export const SizeSelector: React.FC<SizeSelectorProps> = ({
  sizes,
  selectedSize,
  onSelect,
}) => {
  return (
    <View style={styles.wrap}>
      {sizes.map((size) => {
        const isSelected = size === selectedSize;
        return (
          <Pressable
            key={size}
            onPress={() => onSelect(size)}
            style={({ pressed }) => [
              styles.chip,
              shadow.card,
              isSelected ? styles.chipSelected : styles.chipDefault,
              pressed && { opacity: 0.85 },
            ]}
          >
            <Text style={[styles.text, isSelected && styles.textSelected]}>{size}</Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chip: {
    minWidth: 48,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: radius.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipDefault: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipSelected: {
    backgroundColor: colors.primary,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  text: {
    fontFamily: fontFamily.semibold,
    fontSize: 14,
    color: colors.text,
  },
  textSelected: {
    color: colors.white,
  },
});
