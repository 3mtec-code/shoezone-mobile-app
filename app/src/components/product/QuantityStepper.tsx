import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/theme/colors';
import { fontFamily } from '@/theme/typography';
import { radius } from '@/theme/spacing';

interface QuantityStepperProps {
  value: number;
  max?: number;
  min?: number;
  disabled?: boolean;
  onChange: (nextQty: number) => void;
}

export const QuantityStepper: React.FC<QuantityStepperProps> = ({
  value,
  max = 99,
  min = 1,
  disabled = false,
  onChange,
}) => {
  const canDec = !disabled && value > min;
  const canInc = !disabled && value < max;

  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => canDec && onChange(value - 1)}
        disabled={!canDec}
        style={[styles.btn, !canDec && styles.btnDisabled]}
        accessibilityLabel="Decrease quantity"
      >
        <Ionicons name="remove" size={16} color={canDec ? colors.text : colors.textMuted} />
      </Pressable>
      <Text style={styles.value}>{value}</Text>
      <Pressable
        onPress={() => canInc && onChange(value + 1)}
        disabled={!canInc}
        style={[styles.btn, styles.btnAdd, !canInc && styles.btnDisabled]}
        accessibilityLabel="Increase quantity"
      >
        <Ionicons name="add" size={16} color={canInc ? colors.white : colors.textMuted} />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  btn: {
    width: 30,
    height: 30,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnAdd: {
    backgroundColor: colors.primary,
  },
  btnDisabled: {
    backgroundColor: colors.surfaceMuted,
    opacity: 0.55,
  },
  value: {
    minWidth: 20,
    textAlign: 'center',
    fontFamily: fontFamily.semibold,
    fontSize: 14,
    color: colors.text,
  },
});
