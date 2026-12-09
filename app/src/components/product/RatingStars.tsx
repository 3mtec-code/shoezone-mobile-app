import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';

interface RatingStarsProps {
  rating: number;
  reviewCount?: number;
  size?: number;
  interactive?: boolean;
  onChange?: (nextRating: number) => void;
}

export const RatingStars: React.FC<RatingStarsProps> = ({
  rating,
  reviewCount,
  size = 16,
  interactive = false,
  onChange,
}) => {
  const stars = [1, 2, 3, 4, 5];

  return (
    <View style={styles.row}>
      <View style={styles.starsRow}>
        {stars.map((star) => {
          const filled = rating >= star - 0.25;
          const half = !filled && rating >= star - 0.75;
          const iconName = filled ? 'star' : half ? 'star-half' : 'star-outline';

          if (interactive && onChange) {
            return (
              <Pressable key={star} onPress={() => onChange(star)} hitSlop={6}>
                <Ionicons name={iconName} size={size} color={colors.accent} />
              </Pressable>
            );
          }

          return <Ionicons key={star} name={iconName} size={size} color={colors.accent} />;
        })}
      </View>

      {reviewCount !== undefined && (
        <Text style={styles.countText}>({reviewCount})</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  countText: {
    fontFamily: fontFamily.medium,
    fontSize: 13,
    color: colors.textSecondary,
  },
});
