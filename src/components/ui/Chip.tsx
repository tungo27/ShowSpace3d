import React from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppText from './AppText';
import { COLORS, RADIUS, SIZES } from '../../theme';

interface ChipProps {
  label: string;
  active?: boolean;
  onPress?: () => void;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  tone?: 'filter' | 'cream' | 'light';
  count?: number;
  style?: StyleProp<ViewStyle>;
}

const Chip = ({ label, active = false, onPress, icon, tone = 'filter', count, style }: ChipProps) => {
  const inactiveBackground = tone === 'cream' ? COLORS.warmCream : tone === 'light' ? COLORS.surfaceSubtle : COLORS.warmCream;
  const content = (
    <View style={styles.content}>
      {icon ? (
        <Ionicons
          name={icon}
          size={14}
          color={active ? COLORS.onPrimary : COLORS.textPrimary}
          style={styles.icon}
        />
      ) : null}
      <AppText
        variant="body"
        style={{
          color: active ? COLORS.onPrimary : COLORS.textPrimary,
          fontFamily: 'OpenSans_600SemiBold',
          fontSize: 12.5,
          lineHeight: 17,
        }}
      >
        {label}
      </AppText>
      {typeof count === 'number' ? (
        <View style={[styles.countBadge, active ? styles.countBadgeActive : null]}>
          <AppText
            variant="micro"
            style={{
              color: active ? COLORS.onPrimary : COLORS.textSecondary,
              fontSize: 9.5,
              lineHeight: 13,
            }}
          >
            {count}
          </AppText>
        </View>
      ) : null}
    </View>
  );

  const containerStyle = [
    styles.base,
    {
      backgroundColor: active ? COLORS.primary : inactiveBackground,
      borderColor: active ? COLORS.primary : 'transparent',
    },
    style,
  ];

  if (!onPress) {
    return <View style={containerStyle}>{content}</View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => [...containerStyle, pressed ? styles.pressed : null]}
    >
      {content}
    </Pressable>
  );
};

interface StatusChipProps {
  label: string;
  tone?: 'orange' | 'teal' | 'success' | 'neutral' | 'error';
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  style?: StyleProp<ViewStyle>;
}

const STATUS_TONES: Record<NonNullable<StatusChipProps['tone']>, { bg: string; fg: string; border: string }> = {
  orange: { bg: COLORS.warmCream, fg: COLORS.accent, border: '#E8CBAE' },
  teal: { bg: COLORS.tealSoft, fg: COLORS.tealDeep, border: '#B4E6EC' },
  success: { bg: COLORS.successSoft, fg: COLORS.success, border: '#BFE9D4' },
  neutral: { bg: COLORS.surfaceSubtle, fg: COLORS.navySlate, border: COLORS.border },
  error: { bg: COLORS.errorContainer, fg: COLORS.error, border: '#F4B8B2' },
};

export const StatusChip = ({ label, tone = 'neutral', icon, style }: StatusChipProps) => {
  const palette = STATUS_TONES[tone];
  return (
    <View style={[statusStyles.base, { backgroundColor: palette.bg, borderColor: palette.border }, style]}>
      {icon ? <Ionicons name={icon} size={11} color={palette.fg} style={statusStyles.icon} /> : null}
      <AppText variant="micro" style={{ color: palette.fg, fontSize: 9.5, lineHeight: 13 }}>
        {label}
      </AppText>
    </View>
  );
};

const styles = StyleSheet.create({
  base: {
    height: SIZES.chip,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: { marginRight: 6 },
  countBadge: {
    marginLeft: 6,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(23,35,61,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  countBadgeActive: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  pressed: { opacity: 0.86 },
});

const statusStyles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    paddingHorizontal: 10,
    height: 24,
  },
  icon: { marginRight: 4 },
});

export default Chip;
