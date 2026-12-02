import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import GridFloor from './GridFloor';
import { COLORS, RADIUS, SHADOWS } from '../../theme';

interface Viewport3DContainerProps {
  height: number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  showGrid?: boolean;
  gridOpacity?: number;
  /** Viền neon teal mờ — mặc định bật cho cảm giác app 3D. */
  neon?: boolean;
}

/**
 * Khung 3D chuẩn: nền #111A2E, bo 20, overflow hidden, grid teal mờ,
 * inner shadow giả bằng lớp phủ và viền neon subtle.
 */
const Viewport3DContainer = ({
  height,
  children,
  style,
  showGrid = true,
  gridOpacity = 1,
  neon = true,
}: Viewport3DContainerProps) => (
  <View
    style={[
      styles.root,
      { height, borderColor: neon ? COLORS.neonTeal : 'rgba(255,255,255,0.08)' },
      neon ? SHADOWS.neonBorderStyle : null,
      style,
    ]}
  >
    <View style={styles.deepGlow} />
    {showGrid ? <GridFloor height={Math.min(118, height * 0.55)} opacity={gridOpacity} /> : null}
    <View style={styles.innerTop} pointerEvents="none" />
    <View style={styles.innerBottom} pointerEvents="none" />
    {children}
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
