import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppText from '../ui/AppText';
import { COLORS, RADIUS } from '../../theme';

interface StepperProps {
  label: string;
  value: string;
  onDecrement: () => void;
  onIncrement: () => void;
  hint?: string;
}

const Stepper = ({ label, value, onDecrement, onIncrement, hint }: StepperProps) => (
  <View style={styles.wrapper}>
    <AppText variant="micro" style={styles.label}>
      {label}
    </AppText>
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Giảm ${label}`}
        onPress={onDecrement}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <Ionicons name="remove" size={16} color={COLORS.textPrimary} />
      </Pressable>
      <View style={styles.valueBlock}>
        <AppText variant="body" numberOfLines={1} style={styles.value}>
          {value}
        </AppText>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Tăng ${label}`}
        onPress={onIncrement}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <Ionicons name="add" size={16} color={COLORS.textPrimary} />
      </Pressable>
    </View>
    {hint ? <AppText variant="caption" style={styles.hint}>{hint}</AppText> : null}
  </View>
);

const styles = StyleSheet.create({
  wrapper: { flex: 1 },
  label: { color: COLORS.textSecondary, marginBottom: 5, fontFamily: 'OpenSans_600SemiBold' },
  row: { flexDirection: 'row', alignItems: 'center' },
  button: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.small,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pressed: { backgroundColor: COLORS.creamSand, transform: [{ scale: 0.96 }] },
  valueBlock: {
    flex: 1,
    height: 34,
    borderRadius: RADIUS.small,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.creamSand,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
  },
  value: {
    fontFamily: 'OpenSans_700Bold',
    fontSize: 13.5,
    color: COLORS.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  hint: { fontSize: 9.5, textAlign: 'center', marginTop: 4 },
});

export default Stepper;
