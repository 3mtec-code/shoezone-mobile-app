import React, { useEffect, useRef } from 'react';
import { Animated, DimensionValue, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { colors } from '@/theme/colors';
import { radius } from '@/theme/spacing';

interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = 18,
  borderRadius = 10,
  style,
}) => {
  const pulse = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.9,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 700,
          useNativeDriver: true,
        }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [pulse]);

  return (
    <Animated.View
      style={[
        styles.box,
        { width, height, borderRadius, opacity: pulse },
        style,
      ]}
    />
  );
};

export const ProductCardSkeleton: React.FC<{ width?: number }> = ({ width = 165 }) => (
  <View style={[styles.cardSkeleton, { width }]}>
    <Skeleton height={116} borderRadius={16} />
    <View style={styles.cardLines}>
      <Skeleton width="80%" height={15} />
      <Skeleton width="60%" height={12} />
      <Skeleton width="50%" height={16} />
    </View>
  </View>
);

const styles = StyleSheet.create({
  box: {
    backgroundColor: '#CFE7DA',
  },
  cardSkeleton: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: 12,
    gap: 10,
  },
  cardLines: {
    gap: 8,
  },
});
