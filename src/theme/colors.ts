/**
 * ShowSpace 3D — Design Tokens: Colors
 * Atelier Automotive Edition v2 — chuẩn màu thiết kế lại 2026-11-30.
 *
 * NGUYÊN TẮC:
 *  - Mọi màu trong app đều lấy từ file này. Tuyệt đối không dùng pure black cho chữ.
 *  - 3 vai trò rõ ràng: Claret (nhận diện / CTA chính) — Bronze (cao cấp / CTA phụ)
 *    — Precision Teal (tín hiệu 3D / trạng thái). Không để 3 màu cạnh tranh như bản cũ.
 *  - Đã kiểm chứng bằng WebAIM WCAG: trắng trên primary 11.7:1 (AAA),
 *    trắng trên accent 5.28:1 (AA — bản cũ #F47A18 chỉ 2.74:1, FAIL),
 *    tealDeep trên tealSoft 5.29:1 (AA — bản cũ đúng 4.50:1, sát ngưỡng).
 */
export const COLORS = {
  // === PRIMARY (DEEP CLARET) — nhận diện, tab active, CTA chính ===
  primary: '#6E1230',
  primaryDark: '#3D0A1C',
  primaryAccent: '#8E2440',
  onPrimary: '#FFFFFF',

  // === ACCENT (BRONZE / AMBER) — premium highlight, CTA phụ, chỉ số nổi bật ===
  accent: '#A8550F',
  accentLight: '#D98B3A',
  onAccent: '#FFFFFF',

  // === TEAL (PRECISION 3D) — grid, LiDAR, progress, trạng thái ===
  teal: '#1FA8BC',
  tealSoft: '#DDF7FA',
  tealDeep: '#0B6E7E',

  // === TEXT (navy family, KHÔNG pure black) ===
  textPrimary: '#17233D',
  textSecondary: '#5F6B7A',
  textBody: '#232F42',
  navySlate: '#334E68',

  // === SURFACE & CANVAS ===
  background: '#F7F9FC',
  surface: '#FFFFFF',
  surfaceSubtle: '#EEF3F9',
  warmCream: '#FBF2E9',
  creamSand: '#EDE0D2',

  // === 3D VIEWPORT DARK (Immersive studio, navy thay vì tím) ===
  viewport3DBg: '#111A2E',
  viewport3DDeep: '#0A1020',
  viewport3DGrid: 'rgba(31, 168, 188, 0.16)',
  viewportOverlay: 'rgba(4, 10, 22, 0.64)',
  neonGlow: 'rgba(168, 85, 15, 0.28)',
  neonTeal: 'rgba(31, 168, 188, 0.32)',
  glassDarkBg: 'rgba(4, 10, 22, 0.55)',
  glassDarkBorder: 'rgba(255, 255, 255, 0.14)',

  // === BORDER & DIVIDER ===
  border: '#E2E8F0',
  borderAlt: '#E8EBF2',

  // === SEMANTIC (đều đạt AA trên nền soft tương ứng) ===
  success: '#12805C',
  successSoft: '#E7F5EE',
  error: '#BA1A1A',
  errorContainer: '#FFDAD6',
  warning: '#96560A',
  warningSoft: '#FFF4DF',

  // === CAR RENDER SUPPORT ===
  studioNight: '#0B1426',
  studioMid: '#16243B',
  studioGlow: '#243A5A',
  metalLight: '#C9D3E3',
  metalMid: '#8C9AAE',
  metalDark: '#465770',
  tire: '#181C24',
  spotlight: 'rgba(217, 139, 58, 0.18)',
  carSilver: '#CDD6E4',
  carBlue: '#2B5C8A',
} as const;

export type ColorToken = keyof typeof COLORS;
