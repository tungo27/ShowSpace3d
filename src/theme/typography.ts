import type { TextStyle } from 'react-native';

/**
 * Font Family đã nạp bằng expo-font trong App.tsx.
 * Tên family phải khớp chính xác với key truyền vào useFonts().
 * Toàn bộ typography của showspace3d dùng font OpenSans nội bộ.
 */
export const FONT_NAMES = {
  openSansRegular: 'OpenSans_400Regular',
  openSansMedium: 'OpenSans_500Medium',
  openSansSemiBold: 'OpenSans_600SemiBold',
  openSansBold: 'OpenSans_700Bold',
  openSansExtraBold: 'OpenSans_800ExtraBold',
} as const;

export const TYPOGRAPHY = {
  heroDisplay: {
    fontFamily: FONT_NAMES.openSansExtraBold,
    fontSize: 24,
    lineHeight: 30,
  } as TextStyle,
  sectionTitle: {
    fontFamily: FONT_NAMES.openSansBold,
    fontSize: 19,
    lineHeight: 25,
    color: '#17233D',
  } as TextStyle,
  cardTitle: {
    fontFamily: FONT_NAMES.openSansSemiBold,
    fontSize: 15,
    lineHeight: 21,
    color: '#17233D',
  } as TextStyle,
  bodyText: {
    fontFamily: FONT_NAMES.openSansRegular,
    fontSize: 13.5,
    lineHeight: 20,
    color: '#28232A',
  } as TextStyle,
  caption: {
    fontFamily: FONT_NAMES.openSansMedium,
    fontSize: 11.5,
    lineHeight: 16,
    color: '#71666A',
  } as TextStyle,
  microTag: {
    fontFamily: FONT_NAMES.openSansBold,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  } as TextStyle,
  price: {
    fontFamily: FONT_NAMES.openSansBold,
    fontSize: 19,
    lineHeight: 24,
    color: '#17233D',
    fontVariant: ['tabular-nums'],
  } as TextStyle,
  metric: {
    fontFamily: FONT_NAMES.openSansBold,
    fontSize: 18,
    lineHeight: 22,
    color: '#17233D',
    fontVariant: ['tabular-nums'],
  } as TextStyle,
} as const;

export type TypographyToken = keyof typeof TYPOGRAPHY;
