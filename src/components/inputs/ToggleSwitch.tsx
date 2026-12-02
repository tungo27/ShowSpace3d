import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import AppText from '../ui/AppText';
import { COLORS, RADIUS } from '../../theme';

interface ToggleSwitchProps {
  value: boolean;
  onValueChange: (next: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  dark?: boolean;
}

const ToggleSwitch = ({
  value,
  onValueChange,
  label,
  description,
  disabled = false,
  dark = false,
}: ToggleSwitchProps) => {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      style={({ pressed }) => [styles.row, pressed && !disabled ? styles.pressed : null]}
    >
      <View style={styles.textBlock}>
        {label ? (
          <AppText variant="cardTitle" style={[styles.label, dark ? styles.labelDark : null]}>
            {label}
          </AppText>
        ) : null}
        {description ? (
          <AppText variant="caption" style={[styles.description, dark ? styles.descriptionDark : null]}>
            {description}
          </AppText>
        ) : null}
      </View>
      <View style={[styles.track, { backgroundColor: value ? COLORS.accent : dark ? 'rgba(255,255,255,0.18)' : COLORS.border }]}>
        <View style={[styles.thumb, value ? styles.thumbOn : styles.thumbOff]} />
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  pressed: { opacity: 0.8 },
  textBlock: { flex: 1, paddingRight: 14 },
  label: { fontSize: 14, lineHeight: 19 },
  labelDark: { color: COLORS.onPrimary },
  description: { marginTop: 2 },
  descriptionDark: { color: 'rgba(255,255,255,0.55)' },
  track: {
    width: 46,
    height: 26,
    borderRadius: RADIUS.pill,
    padding: 3,
    justifyContent: 'center',
  },
  thumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    shadowColor: COLORS.textPrimary,
    shadowOpacity: 0.18,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  thumbOn: { alignSelf: 'flex-end' },
  thumbOff: { alignSelf: 'flex-start' },
});

export default ToggleSwitch;
