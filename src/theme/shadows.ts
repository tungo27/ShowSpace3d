import type { ViewStyle } from 'react-native';
import { COLORS } from './colors';

/**
 * Elevation tokens. Chuỗi CSS-like dùng để hand-off; `*Style` là bản RN.
 */
export const SHADOWS = {
  card: '0px 4px 16px rgba(23, 35, 61, 0.06)',
  floatingHUD: '0px 8px 30px -4px rgba(23, 35, 61, 0.12)',
  floatingCTABar: '0px -4px 20px rgba(0, 0, 0, 0.08)',
  tooltipGlow: '0px 12px 32px -6px rgba(110, 18, 48, 0.20)',
  activeOrangeGlow: '0px 0px 14px rgba(168, 85, 15, 0.35)',
  viewport3DInner: 'inset 0px 2px 20px rgba(0, 0, 0, 0.3)',
  neonBorder: '0px 0px 12px rgba(31, 168, 188, 0.3)',

  cardStyle: {
    shadowColor: COLORS.textPrimary,
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  } as ViewStyle,
  hudStyle: {
    shadowColor: COLORS.textPrimary,
    shadowOpacity: 0.12,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  } as ViewStyle,
  tabBarStyle: {
    shadowColor: COLORS.textPrimary,
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: -4 },
    elevation: 12,
  } as ViewStyle,
  ctaBarStyle: {
    shadowColor: COLORS.textPrimary,
    shadowOpacity: 0.1,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: -4 },
    elevation: 10,
  } as ViewStyle,
  tooltipGlowStyle: {
    shadowColor: COLORS.primary,
    shadowOpacity: 0.2,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10,
  } as ViewStyle,
  orangeGlowStyle: {
    shadowColor: COLORS.accent,
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  } as ViewStyle,
  neonBorderStyle: {
    shadowColor: COLORS.teal,
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
    elevation: 6,
  } as ViewStyle,
  /** Giả inner-shadow bằng overlay ở cạnh trên của viewport. */
  viewportInnerStyle: {
    shadowColor: '#000000',
    shadowOpacity: 0.3,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 2 },
    elevation: 0,
  } as ViewStyle,
} as const;
