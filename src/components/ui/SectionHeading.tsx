import React from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppText from './AppText';
import { COLORS, RADIUS, SPACING } from '../../theme';

export const SectionHeading = ({
  title,
  subtitle,
  actionLabel,
  onAction,
  style,
}: {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}) => (
  <View style={[styles.sectionHeading, style]}>
    <View style={styles.sectionTextBlock}>
      <AppText variant="section">{title}</AppText>
      {subtitle ? (
        <AppText variant="caption" style={styles.sectionSubtitle}>
          {subtitle}
        </AppText>
      ) : null}
    </View>
    {actionLabel && onAction ? (
      <Pressable accessibilityRole="button" onPress={onAction} style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
        <AppText variant="caption" style={styles.actionLabel}>
          {actionLabel}
        </AppText>
        <Ionicons name="chevron-forward" size={13} color={COLORS.primary} />
      </Pressable>
    ) : null}
  </View>
);

export const InfoNote = ({
  icon = 'information-circle-outline',
  text,
  tone = 'cream',
  style,
}: {
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  text: string;
  tone?: 'cream' | 'light' | 'teal' | 'error';
  style?: StyleProp<ViewStyle>;
}) => {
  const palette = {
    cream: { bg: COLORS.warmCream, fg: COLORS.accent, border: '#ECD5BC' },
    light: { bg: COLORS.surfaceSubtle, fg: COLORS.navySlate, border: COLORS.border },
    teal: { bg: COLORS.tealSoft, fg: COLORS.tealDeep, border: '#B4E6EC' },
    error: { bg: COLORS.errorContainer, fg: COLORS.error, border: '#F4B8B2' },
  }[tone];

  return (
    <View style={[styles.note, { backgroundColor: palette.bg, borderColor: palette.border }, style]}>
      <Ionicons name={icon} size={16} color={palette.fg} style={styles.noteIcon} />
      <AppText variant="caption" style={[styles.noteText, { color: COLORS.textBody }]}>
        {text}
      </AppText>
    </View>
  );
};

export const StatTile = ({
  value,
  label,
  icon,
  tone = 'default',
  style,
}: {
  value: string;
  label: string;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  tone?: 'default' | 'accent' | 'teal' | 'success';
  style?: StyleProp<ViewStyle>;
}) => {
  const color = tone === 'accent' ? COLORS.accent : tone === 'teal' ? COLORS.tealDeep : tone === 'success' ? COLORS.success : COLORS.primary;
  return (
    <View style={[styles.statTile, style]}>
      {icon ? <Ionicons name={icon} size={17} color={color} style={styles.statIcon} /> : null}
      <AppText variant="metric" style={[styles.statValue, { color: tone === 'default' ? COLORS.textPrimary : color }]}>
        {value}
      </AppText>
      <AppText variant="caption" align="center" style={styles.statLabel}>
        {label}
      </AppText>
    </View>
  );
};

const styles = StyleSheet.create({
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm + 2,
  },
  sectionTextBlock: { flex: 1, paddingRight: 12 },
  sectionSubtitle: { marginTop: 3 },
  action: { flexDirection: 'row', alignItems: 'center', paddingBottom: 2 },
  actionLabel: { color: COLORS.primary, fontFamily: 'OpenSans_600SemiBold' },
  pressed: { opacity: 0.7 },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderRadius: RADIUS.buttonSmall,
    padding: 12,
  },
  noteIcon: { marginRight: 8, marginTop: 1 },
  noteText: { flex: 1, lineHeight: 18 },
  statTile: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.buttonSmall,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    paddingVertical: 10,
    paddingHorizontal: 6,
  },
  statIcon: { marginBottom: 3 },
  statValue: { fontSize: 17, lineHeight: 21 },
  statLabel: { fontSize: 10.5, lineHeight: 14, marginTop: 2 },
});
