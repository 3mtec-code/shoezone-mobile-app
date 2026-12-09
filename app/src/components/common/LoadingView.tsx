import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';

interface LoadingViewProps {
  message?: string;
}

export const LoadingView: React.FC<LoadingViewProps> = ({ message = 'Loading...' }) => {
  return (
    <View style={styles.container}>
      <View style={styles.spinnerCard}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.text}>{message}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  spinnerCard: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingVertical: 22,
    paddingHorizontal: 28,
    borderRadius: 20,
    alignItems: 'center',
    gap: 10,
  },
  text: {
    fontFamily: fontFamily.medium,
    fontSize: 13.5,
    color: colors.textSecondary,
  },
});
