import type { TextStyle } from 'react-native';

/**
 * Font Family đã nạp bằng expo-font trong App.tsx.
 * Tên family phải khớp chính xác với key truyền vào useFonts().
 */
export const FONT_NAMES = {
  montserratRegular: 'OpenSans_400Regular',
  montserratMedium: 'OpenSans_500Medium',
  montserratSemiBold: 'OpenSans_600SemiBold',
  montserratBold: 'OpenSans_700Bold',
  montserratExtraBold: 'OpenSans_800ExtraBold',
  interRegular: 'OpenSans_400Regular',
  interMedium: 'OpenSans_500Medium',
  interSemiBold: 'OpenSans_600SemiBold',
  interBold: 'OpenSans_700Bold',
} as const;

export const TYPOGRAPHY = {
  heroDisplay: {
    fontFamily: FONT_NAMES.montserratExtraBold,
    fontSize: 24,
    lineHeight: 30,
  } as TextStyle,
  sectionTitle: {
    fontFamily: FONT_NAMES.montserratBold,
    fontSize: 19,
    lineHeight: 25,
    color: '#17233D',
  } as TextStyle,
  cardTitle: {
    fontFamily: FONT_NAMES.montserratSemiBold,
    fontSize: 15,
    lineHeight: 21,
    color: '#17233D',
  } as TextStyle,
  bodyText: {
    fontFamily: FONT_NAMES.interRegular,
    fontSize: 13.5,
    lineHeight: 20,
    color: '#28232A',
  } as TextStyle,
  caption: {
    fontFamily: FONT_NAMES.interMedium,
    fontSize: 11.5,
    lineHeight: 16,
    color: '#71666A',
  } as TextStyle,
  microTag: {
    fontFamily: FONT_NAMES.interBold,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  } as TextStyle,
  price: {
    fontFamily: FONT_NAMES.montserratBold,
    fontSize: 19,
    lineHeight: 24,
    color: '#17233D',
    fontVariant: ['tabular-nums'],
  } as TextStyle,
  metric: {
    fontFamily: FONT_NAMES.montserratBold,
    fontSize: 18,
    lineHeight: 22,
    color: '#17233D',
    fontVariant: ['tabular-nums'],
  } as TextStyle,
} as const;

export type TypographyToken = keyof typeof TYPOGRAPHY;
