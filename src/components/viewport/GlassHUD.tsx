import React from 'react';
import { StyleSheet, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import AppText from '../ui/AppText';
import { COLORS, GLASS, RADIUS, SHADOWS } from '../../theme';

interface GlassHUDProps {
  children: React.ReactNode;
  dark?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Pill glassmorphism dùng cho mọi badge/tag nằm trên viewport 3D. */
export const GlassHUD = ({ children, dark = true, style }: GlassHUDProps) => (
  <View
    style={[
      styles.base,
      dark
        ? { backgroundColor: GLASS.dark.background, borderColor: GLASS.dark.border }
        : { backgroundColor: GLASS.light.background, borderColor: GLASS.light.border },
      style,
    ]}
  >
    {children}
  </View>
);

export const HUDText = ({
  children,
  color = COLORS.onPrimary,
  style,
}: {
  children: React.ReactNode;
  color?: string;
  style?: StyleProp<TextStyle>;
}) => (
  <AppText variant="caption" style={[styles.text, { color }, style]}>
    {children}
  </AppText>
);

const styles = StyleSheet.create({
  base: {
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
    ...SHADOWS.hudStyle,
    shadowOpacity: 0.18,
    elevation: 5,
  },
  text: { fontFamily: 'OpenSans_600SemiBold', fontSize: 9.5, lineHeight: 13 },
});

export default GlassHUD;
