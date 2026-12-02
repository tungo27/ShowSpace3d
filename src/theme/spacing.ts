export const SPACING = {
  screenPadding: 16,
  safeAreaTop: 44,
  safeAreaBottom: 34,
  sectionGap: 22,
  cardPadding: 16,
  itemGap: 8,
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const RADIUS = {
  button: 12,
  buttonSmall: 10,
  card: 16,
  viewport3D: 20,
  pill: 9999,
  input: 12,
  bottomSheet: 24,
  small: 8,
} as const;

export const SIZES = {
  topAppBar: 56,
  bottomNavBar: 64,
  primaryButton: 48,
  finalButton: 50,
  iconButton: 44,
  input: 48,
  chip: 36,
  progressBar: 8,
} as const;

/** Glassmorphism — light dùng trên nền sáng, dark dùng trên viewport 3D. */
export const GLASS = {
  background: 'rgba(255, 255, 255, 0.88)',
  border: 'rgba(242, 226, 209, 0.6)',
  backgroundDark: 'rgba(0, 0, 0, 0.5)',
  borderDark: 'rgba(255, 255, 255, 0.12)',
  light: {
    background: 'rgba(255, 255, 255, 0.88)',
    border: 'rgba(242, 226, 209, 0.6)',
  },
  dark: {
    background: 'rgba(0, 0, 0, 0.5)',
    border: 'rgba(255, 255, 255, 0.12)',
  },
} as const;
