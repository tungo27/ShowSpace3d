# ShowSpace 3D — Theme & Design System Documentation

> **Edition:** Atelier Automotive Edition v2  
> **Source:** `src/theme/` (`colors.ts`, `typography.ts`, `spacing.ts`, `shadows.ts`, `index.ts`)

---

## 1. Design Principles & Accessibility

- **Zero Pure Black Text:** All body and heading copy uses deep navy tones (`#17233D`, `#232F42`, `#5F6B7A`) rather than `#000000` for softer contrast on light automotive surfaces.
- **3 Clear Brand Color Roles:**
  1. **Deep Claret (`primary`)** — Brand identity, active tabs, and primary CTAs.
  2. **Bronze / Amber (`accent`)** — Luxury highlights, secondary CTAs, and key metrics.
  3. **Precision Teal (`teal`)** — 3D viewport grids, LiDAR scanning, progress bars, and live status indicators.
- **Verified WCAG Contrast:**
  - White (`#FFFFFF`) on `primary` (`#6E1230`) → **11.7:1 (AAA)**
  - White (`#FFFFFF`) on `accent` (`#A8550F`) → **5.28:1 (AA)**
  - `tealDeep` (`#0B6E7E`) on `tealSoft` (`#DDF7FA`) → **5.29:1 (AA)**

---

## 2. Color Tokens (`COLORS`)

Defined in [colors.ts](file:///d:/Coding/Mobile%202/showspace3d/src/theme/colors.ts).

### Primary (Deep Claret)
| Token | Value | Role |
| :--- | :--- | :--- |
| `primary` | `#6E1230` | Brand identity, active tab, primary CTA |
| `primaryDark` | `#3D0A1C` | Pressed / deep claret state |
| `primaryAccent` | `#8E2440` | Highlighted claret variant |
| `onPrimary` | `#FFFFFF` | Text & icons on `primary` surfaces |

### Accent (Bronze / Amber)
| Token | Value | Role |
| :--- | :--- | :--- |
| `accent` | `#A8550F` | Premium highlight, secondary CTA, featured KPI |
| `accentLight` | `#D98B3A` | Warm bronze highlight |
| `onAccent` | `#FFFFFF` | Text & icons on `accent` surfaces |

### Precision 3D (Teal)
| Token | Value | Role |
| :--- | :--- | :--- |
| `teal` | `#1FA8BC` | 3D grid, LiDAR, progress bars, status |
| `tealSoft` | `#DDF7FA` | Soft teal badge/chip background |
| `tealDeep` | `#0B6E7E` | Accessible dark teal text on `tealSoft` |

### Typography Colors (Navy Family)
| Token | Value | Role |
| :--- | :--- | :--- |
| `textPrimary` | `#17233D` | Headings, titles, prices, metrics |
| `textSecondary` | `#5F6B7A` | Subtitles, metadata, muted labels |
| `textBody` | `#232F42` | Body paragraphs |
| `navySlate` | `#334E68` | Supporting slate labels |

### Surface & Canvas
| Token | Value | Role |
| :--- | :--- | :--- |
| `background` | `#F7F9FC` | Main app canvas |
| `surface` | `#FFFFFF` | Cards, sheets, elevated containers |
| `surfaceSubtle` | `#EEF3F9` | Recessed inputs, subtle pills |
| `warmCream` | `#FBF2E9` | Selected warm option highlight |
| `creamSand` | `#EDE0D2` | Warm divider / sand border tint |

### 3D Viewport Dark (Immersive Studio)
| Token | Value | Role |
| :--- | :--- | :--- |
| `viewport3DBg` | `#111A2E` | 3D canvas base background |
| `viewport3DDeep` | `#0A1020` | Deep navy studio backdrop |
| `viewport3DGrid` | `rgba(31, 168, 188, 0.16)` | 3D floor grid lines |
| `viewportOverlay` | `rgba(4, 10, 22, 0.64)` | Dark HUD modal/overlay scrim |
| `neonGlow` | `rgba(168, 85, 15, 0.28)` | Bronze accent glow |
| `neonTeal` | `rgba(31, 168, 188, 0.32)` | Teal HUD border glow |
| `glassDarkBg` | `rgba(4, 10, 22, 0.55)` | Dark glass HUD container |
| `glassDarkBorder` | `rgba(255, 255, 255, 0.14)` | Dark glass 1px border |

### Borders & Dividers
| Token | Value | Role |
| :--- | :--- | :--- |
| `border` | `#E2E8F0` | Standard card/input border |
| `borderAlt` | `#E8EBF2` | Subtle list/option border |

### Semantic Status
| Token | Value | Soft Container | Value |
| :--- | :--- | :--- | :--- |
| `success` | `#12805C` | `successSoft` | `#E7F5EE` |
| `error` | `#BA1A1A` | `errorContainer` | `#FFDAD6` |
| `warning` | `#96560A` | `warningSoft` | `#FFF4DF` |

### Car Render Support
| Token | Value | Role |
| :--- | :--- | :--- |
| `studioNight` | `#0B1426` | Night studio base |
| `studioMid` | `#16243B` | Mid-tone studio gradient |
| `studioGlow` | `#243A5A` | Rim-light studio tone |
| `metalLight` | `#C9D3E3` | Metallic highlight |
| `metalMid` | `#8C9AAE` | Brushed metal mid-tone |
| `metalDark` | `#465770` | Dark alloy / trim |
| `tire` | `#181C24` | Rubber / tire shade |
| `spotlight` | `rgba(217, 139, 58, 0.18)` | Warm overhead spotlight |
| `carSilver` | `#CDD6E4` | Default silver vehicle finish |
| `carBlue` | `#2B5C8A` | Metallic blue vehicle finish |

---

## 3. Typography (`FONT_NAMES` & `TYPOGRAPHY`)

Defined in [typography.ts](file:///d:/Coding/Mobile%202/showspace3d/src/theme/typography.ts). All styles use bundled **OpenSans** weights loaded via `expo-font`.

### Font Families (`FONT_NAMES`)
| Key | Loaded Font Name |
| :--- | :--- |
| `openSansRegular` | `OpenSans_400Regular` |
| `openSansMedium` | `OpenSans_500Medium` |
| `openSansSemiBold` | `OpenSans_600SemiBold` |
| `openSansBold` | `OpenSans_700Bold` |
| `openSansExtraBold` | `OpenSans_800ExtraBold` |

### Type Scale (`TYPOGRAPHY`)
| Token | Font Weight | Size / Line Height | Extra Properties |
| :--- | :--- | :--- | :--- |
| `heroDisplay` | `openSansExtraBold` | `24px / 30px` | — |
| `sectionTitle` | `openSansBold` | `19px / 25px` | `color: #17233D` |
| `cardTitle` | `openSansSemiBold` | `15px / 21px` | `color: #17233D` |
| `bodyText` | `openSansRegular` | `13.5px / 20px` | `color: #28232A` |
| `caption` | `openSansMedium` | `11.5px / 16px` | `color: #71666A` |
| `microTag` | `openSansBold` | `10px / 14px` | `letterSpacing: 0.6`, `uppercase` |
| `price` | `openSansBold` | `19px / 24px` | `color: #17233D`, `tabular-nums` |
| `metric` | `openSansBold` | `18px / 22px` | `color: #17233D`, `tabular-nums` |

---

## 4. Spacing, Radii, Sizes & Glassmorphism

Defined in [spacing.ts](file:///d:/Coding/Mobile%202/showspace3d/src/theme/spacing.ts).

### Spacing (`SPACING`)
| Token | Value (px) |
| :--- | :--- |
| `xs` | `4` |
| `sm` / `itemGap` | `8` |
| `md` / `screenPadding` / `cardPadding` | `16` |
| `sectionGap` | `22` |
| `lg` | `24` |
| `xl` | `32` |
| `safeAreaBottom` | `34` |
| `safeAreaTop` | `44` |

### Border Radius (`RADIUS`)
| Token | Value (px) |
| :--- | :--- |
| `small` | `8` |
| `buttonSmall` | `10` |
| `button` | `12` |
| `input` | `12` |
| `card` | `16` |
| `viewport3D` | `20` |
| `bottomSheet` | `24` |
| `pill` | `9999` |

### Component Sizes (`SIZES`)
| Token | Value (px) |
| :--- | :--- |
| `progressBar` | `8` |
| `chip` | `36` |
| `iconButton` | `44` |
| `primaryButton` | `48` |
| `input` | `48` |
| `finalButton` | `50` |
| `topAppBar` | `56` |
| `bottomNavBar` | `64` |

### Glassmorphism (`GLASS`)
| Mode | Background | Border |
| :--- | :--- | :--- |
| `light` (default) | `rgba(255, 255, 255, 0.88)` | `rgba(242, 226, 209, 0.6)` |
| `dark` (3D HUD) | `rgba(0, 0, 0, 0.5)` | `rgba(255, 255, 255, 0.12)` |

---

## 5. Shadows & Elevation (`SHADOWS`)

Defined in [shadows.ts](file:///d:/Coding/Mobile%202/showspace3d/src/theme/shadows.ts).

| RN Style Key | CSS Hand-off Equivalent | Color | Opacity | Radius | Offset `(w, h)` | Android Elevation |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `cardStyle` | `0px 4px 16px rgba(23, 35, 61, 0.06)` | `COLORS.textPrimary` | `0.06` | `16` | `(0, 4)` | `2` |
| `hudStyle` | `0px 8px 30px -4px rgba(23, 35, 61, 0.12)` | `COLORS.textPrimary` | `0.12` | `20` | `(0, 8)` | `6` |
| `tabBarStyle` | — | `COLORS.textPrimary` | `0.08` | `18` | `(0, -4)` | `12` |
| `ctaBarStyle` | `0px -4px 20px rgba(0, 0, 0, 0.08)` | `COLORS.textPrimary` | `0.10` | `20` | `(0, -4)` | `10` |
| `tooltipGlowStyle` | `0px 12px 32px -6px rgba(110, 18, 48, 0.20)` | `COLORS.primary` | `0.20` | `24` | `(0, 12)` | `10` |
| `orangeGlowStyle` | `0px 0px 14px rgba(168, 85, 15, 0.35)` | `COLORS.accent` | `0.35` | `14` | `(0, 0)` | `8` |
| `neonBorderStyle` | `0px 0px 12px rgba(31, 168, 188, 0.3)` | `COLORS.teal` | `0.30` | `12` | `(0, 0)` | `6` |
| `viewportInnerStyle` | `inset 0px 2px 20px rgba(0, 0, 0, 0.3)` | `#000000` | `0.30` | `20` | `(0, 2)` | `0` |

---

## 6. Usage Example

Import tokens directly from [index.ts](file:///d:/Coding/Mobile%202/showspace3d/src/theme/index.ts):

```ts
import { COLORS, TYPOGRAPHY, SPACING, RADIUS, SIZES, GLASS, SHADOWS } from '../theme';
```
