import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import GridFloor from './GridFloor';
import ShowroomBackdrop from './ShowroomBackdrop';
import type { ViewportEnvironment } from './ShowroomBackdrop';
import type { ColorTemperature, TemplateCategory } from '../../types';
import { COLORS, RADIUS, SHADOWS } from '../../theme';

export type { ViewportEnvironment };

interface Viewport3DContainerProps {
  height: number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  showGrid?: boolean;
  gridOpacity?: number;
  /** Viền neon teal mờ — mặc định bật cho cảm giác app 3D. */
  neon?: boolean;
  /** 'showroom' = không gian showroom thật; 'dark' = nền tối gốc. */
  environment?: ViewportEnvironment;
  /** Loại kiến trúc showroom (luxury / studio / industrial / cyber). */
  templateCategory?: TemplateCategory;
  /** Màu nền sàn cho chế cảnh showroom. */
  floorColor?: string;
  /** Lớp tint ánh sáng studio (vd: 3200K ấm, 6500K lạnh). */
  lightTint?: string;
  /** Cường độ sáng toàn bộ không gian trưng bày (0–100% Lux). */
  luxIntensity?: number;
  /** Nhiệt độ màu ánh sáng toàn không gian (3200K / 5000K / 6500K). */
  colorTemperature?: ColorTemperature;
  /** Bật phản xạ & bóng đổ ray-tracing cho toàn không gian. */
  raytracedShadows?: boolean;
}

/**
 * Khung 3D chuẩn: bo 20, overflow hidden, inner shadow giả bằng lớp phủ.
 * - environment='showroom' (MẶC ĐỊNH): ảnh kiến trúc showroom thực tế (ShowroomBackdrop).
 * - environment='dark': nền tối #111A2E + grid + neon.
 */
const Viewport3DContainer = ({
  height,
  children,
  style,
  showGrid = false,
  gridOpacity = 0.7,
  neon = true,
  environment = 'showroom',
  templateCategory = 'luxury',
  floorColor,
  lightTint,
  luxIntensity,
  colorTemperature,
  raytracedShadows,
}: Viewport3DContainerProps) => (
  <View
    style={[
      styles.root,
      { height, borderColor: neon ? COLORS.neonTeal : 'rgba(255,255,255,0.08)' },
      neon ? SHADOWS.neonBorderStyle : null,
      style,
    ]}
  >
    {environment === 'showroom' ? (
      <ShowroomBackdrop
        height={height}
        templateCategory={templateCategory}
        floorColor={floorColor}
        lightTint={lightTint}
        luxIntensity={luxIntensity}
        colorTemperature={colorTemperature}
        raytracedShadows={raytracedShadows}
        showGrid={showGrid}
        gridOpacity={gridOpacity}
      >
        {children}
      </ShowroomBackdrop>
    ) : (
      <>
        <View style={styles.deepGlow} />
        {showGrid ? <GridFloor height={Math.min(118, height * 0.55)} opacity={gridOpacity} /> : null}
        <View style={styles.innerTop} pointerEvents="none" />
        <View style={styles.innerBottom} pointerEvents="none" />
        {children}
      </>
    )}
  </View>
);

const styles = StyleSheet.create({
  root: {
    width: '100%',
    borderRadius: RADIUS.viewport3D,
    borderWidth: 1,
    overflow: 'hidden',
    backgroundColor: COLORS.viewport3DBg,
  },
  deepGlow: {
    position: 'absolute', top: -60, left: -40, right: -40, height: 150,
    backgroundColor: 'rgba(110, 18, 48, 0.22)', opacity: 0.55,
  },
  innerTop: {
    position: 'absolute', top: 0, left: 0, right: 0, height: 22,
    backgroundColor: 'rgba(0,0,0,0.28)',
  },
  innerBottom: {
    position: 'absolute', bottom: 0, left: 0, right: 0, height: 26,
    backgroundColor: 'rgba(0,0,0,0.22)',
  },
});

export default Viewport3DContainer;
