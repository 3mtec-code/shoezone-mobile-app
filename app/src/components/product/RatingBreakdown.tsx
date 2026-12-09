import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RatingStars } from '@/components/product/RatingStars';
import { useLanguage } from '@/context/LanguageContext';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius } from '@/theme/spacing';

interface RatingBreakdownProps {
  average: number;
  totalCount: number;
  breakdown?: Record<'1' | '2' | '3' | '4' | '5', number>;
  selectedStar: number | null;
  onSelectStar: (star: number | null) => void;
}

const STAR_LEVELS: Array<'5' | '4' | '3' | '2' | '1'> = ['5', '4', '3', '2', '1'];

export const RatingBreakdown: React.FC<RatingBreakdownProps> = ({
  average,
  totalCount,
  breakdown,
  selectedStar,
  onSelectStar,
}) => {
  const { t } = useLanguage();

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.scoreBlock}>
          <Text style={styles.bigScore}>{average.toFixed(1)}</Text>
          <Text style={styles.outOf}>{t('outOf5')}</Text>
          <RatingStars rating={average} size={14} />
          <Text style={styles.totalLabel}>
            {totalCount} {t('globalRatings')}
          </Text>
        </View>

        <View style={styles.barsCol}>
          {STAR_LEVELS.map((starKey) => {
            const starNum = Number(starKey);
            const count = breakdown?.[starKey] ?? 0;
            const pct = totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;
            const active = selectedStar === starNum;

            return (
              <Pressable
                key={starKey}
                onPress={() => onSelectStar(active ? null : starNum)}
                style={[styles.barRow, active && styles.barRowActive]}
              >
                <Text style={styles.starLabel}>{starKey} ★</Text>
                <View style={styles.track}>
                  <View style={[styles.fill, { width: `${pct}%` }]} />
                </View>
                <Text style={styles.pctLabel}>{pct}%</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {selectedStar !== null && (
        <Pressable onPress={() => onSelectStar(null)} style={styles.clearFilter}>
          <Text style={styles.clearFilterText}>
            {t('allRatings')} ({totalCount})
          </Text>
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surfaceSoft,
    borderRadius: radius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  scoreBlock: {
    alignItems: 'center',
    minWidth: 88,
  },
  bigScore: {
    fontFamily: fontFamily.bold,
    fontSize: 28,
    color: colors.primary,
    lineHeight: 32,
  },
  outOf: {
    fontFamily: fontFamily.medium,
    fontSize: 11.5,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  totalLabel: {
    fontFamily: fontFamily.regular,
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  barsCol: {
    flex: 1,
    gap: 5,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 2,
    paddingHorizontal: 4,
    borderRadius: 6,
  },
  barRowActive: {
    backgroundColor: colors.surfaceMintCard,
  },
  starLabel: {
    width: 28,
    fontFamily: fontFamily.semibold,
    fontSize: 12,
    color: colors.text,
  },
  track: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: colors.accent,
    borderRadius: 4,
  },
  pctLabel: {
    width: 34,
    textAlign: 'right',
    fontFamily: fontFamily.medium,
    fontSize: 11.5,
    color: colors.textSecondary,
  },
  clearFilter: {
    alignSelf: 'flex-end',
    marginTop: 8,
  },
  clearFilterText: {
    fontFamily: fontFamily.semibold,
    fontSize: 12,
    color: colors.primary,
  },
});
