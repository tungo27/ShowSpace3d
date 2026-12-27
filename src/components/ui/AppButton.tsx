import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppText from './AppText';
import { COLORS, RADIUS, SIZES, SHADOWS } from '../../theme';

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger' | 'glass';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface AppButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  iconPosition?: 'left' | 'right';
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  useShadow?: boolean;
  style?: StyleProp<ViewStyle>;
}

const HEIGHTS: Record<ButtonSize, number> = { sm: 38, md: SIZES.primaryButton, lg: SIZES.finalButton };

const PALETTE: Record<ButtonVariant, { background: string; border: string; text: string }> = {
  primary: { background: COLORS.primary, border: COLORS.primary, text: COLORS.onPrimary },
  accent: { background: COLORS.accent, border: COLORS.accent, text: COLORS.onAccent },
  secondary: { background: COLORS.surfaceSubtle, border: COLORS.navySlate, text: COLORS.textPrimary },
  ghost: { background: 'transparent', border: COLORS.border, text: COLORS.textPrimary },
  danger: { background: COLORS.surface, border: COLORS.errorContainer, text: COLORS.error },
  glass: { background: 'rgba(255,255,255,0.9)', border: 'rgba(242,226,209,0.7)', text: COLORS.textPrimary },
};

const AppButton = ({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'left',
  disabled = false,
  loading = false,
  fullWidth = true,
  useShadow = true,
  style,
}: AppButtonProps) => {
  const palette = PALETTE[variant];
  const isDisabled = disabled || loading;
  const shadowStyle =
    useShadow && !isDisabled && (variant === 'primary' || variant === 'accent')
      ? variant === 'accent'
        ? SHADOWS.orangeGlowStyle
        : SHADOWS.cardStyle
      : null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled }}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        {
          height: HEIGHTS[size],
          backgroundColor: isDisabled ? COLORS.border : palette.background,
          borderColor: isDisabled ? COLORS.border : palette.border,
          opacity: isDisabled ? 0.7 : 1,
        },
        shadowStyle,
        pressed && !isDisabled ? styles.pressed : null,
        fullWidth ? styles.fullWidth : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.text} size="small" />
      ) : (
        <View style={styles.content}>
          {icon && iconPosition === 'left' ? (
            <Ionicons
              name={icon}
              size={size === 'sm' ? 15 : 18}
              color={isDisabled ? COLORS.textSecondary : palette.text}
              style={styles.iconLeft}
            />
          ) : null}
          <AppText
            variant="body"
            numberOfLines={2}
            style={{
              color: isDisabled ? COLORS.textSecondary : palette.text,
              fontFamily: 'OpenSans_600SemiBold',
              fontSize: size === 'sm' ? 12.5 : 14.5,
              lineHeight: size === 'sm' ? 17 : 20,
              textAlign: 'center',
            }}
          >
            {label}
          </AppText>
          {icon && iconPosition === 'right' ? (
            <Ionicons
              name={icon}
              size={size === 'sm' ? 15 : 18}
              color={isDisabled ? COLORS.textSecondary : palette.text}
              style={styles.iconRight}
            />
          ) : null}
        </View>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    borderRadius: RADIUS.button,
    borderWidth: 1.2,
    paddingHorizontal: 18,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 44,
  },
  fullWidth: {
    width: '100%',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.9,
  },
  iconLeft: { marginRight: 8 },
  iconRight: { marginLeft: 8 },
});

export default AppButton;
