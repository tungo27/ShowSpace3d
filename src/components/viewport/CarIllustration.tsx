import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { COLORS } from '../../theme';

interface CarIllustrationProps {
  width?: number;
  height?: number;
  /** Màu sơn thân xe. */
  bodyColor?: string;
  /** Màu neon/viền (dùng cho chế độ wireframe và đèn). */
  accentColor?: string;
  wireframe?: boolean;
  /** Bật đường phản chiếu sàn (Step 9). */
  reflection?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Mô hình ô tô dựng bằng View thuần — không ảnh mạng, không SVG.
 * Dùng cho camera viewport, mesh preview, layout, decor, gizmo, AR...
 */
const CarIllustration = ({
  width = 320,
  height = 150,
  bodyColor = COLORS.carSilver,
  accentColor = COLORS.accent,
  wireframe = false,
  reflection = false,
  style,
}: CarIllustrationProps) => {
  const scale = width / 340;
  const glass = wireframe ? 'rgba(31,168,188,0.06)' : 'rgba(180, 215, 238, 0.55)';
  const body = wireframe ? 'rgba(168,85,15,0.06)' : bodyColor;

  return (
    <View style={[styles.root, { width, height }, style]} pointerEvents="none">
      <View style={[styles.canvas, { transform: [{ scale }] }]}>
        {/* Đổ bóng + phản chiếu sàn */}
        <View style={styles.shadow} />
        {reflection ? <View style={[styles.reflection, { backgroundColor: `${accentColor}33` }]} /> : null}

        {/* Thân xe */}
        <View
          style={[
            styles.body,
            {
              backgroundColor: body,
              borderColor: wireframe ? accentColor : COLORS.metalDark,
              borderStyle: wireframe ? 'dashed' : 'solid',
            },
          ]}
        />
        <View style={[styles.bodyHighlight, { backgroundColor: wireframe ? accentColor : COLORS.onPrimary }]} />
        <View
          style={[
            styles.hood,
            {
              backgroundColor: body,
              borderColor: wireframe ? accentColor : COLORS.metalDark,
              borderStyle: wireframe ? 'dashed' : 'solid',
            },
          ]}
        />
        <View
          style={[
            styles.cabin,
            {
              backgroundColor: body,
              borderColor: wireframe ? accentColor : COLORS.metalDark,
              borderStyle: wireframe ? 'dashed' : 'solid',
            },
          ]}
        />
        <View style={[styles.windowRear, { backgroundColor: glass, borderColor: wireframe ? COLORS.teal : COLORS.metalDark }]} />
        <View style={[styles.windowFront, { backgroundColor: glass, borderColor: wireframe ? COLORS.teal : COLORS.metalDark }]} />
        <View style={[styles.pillar, { backgroundColor: wireframe ? accentColor : COLORS.metalDark }]} />
        <View style={[styles.roofLine, { backgroundColor: wireframe ? accentColor : COLORS.onPrimary }]} />
        <View style={[styles.doorLine, { backgroundColor: wireframe ? accentColor : COLORS.metalDark }]} />
        <View style={[styles.handle, { backgroundColor: wireframe ? accentColor : COLORS.metalDark }]} />
        <View style={[styles.sideSkirt, { backgroundColor: wireframe ? accentColor : COLORS.metalDark }]} />

        {/* Đèn */}
        <View style={[styles.headLight, { backgroundColor: wireframe ? accentColor : '#FFF1C9' }]} />
        <View style={[styles.tailLight, { backgroundColor: wireframe ? accentColor : COLORS.error }]} />
        <View style={[styles.headGlow, { backgroundColor: accentColor }]} />

        {/* Bánh xe */}
        <View style={[styles.wheel, styles.wheelLeft, { borderColor: wireframe ? accentColor : COLORS.tire }]}>
          <View style={[styles.rim, { borderColor: wireframe ? accentColor : COLORS.metalLight }]}>
            <View style={[styles.hub, { backgroundColor: wireframe ? accentColor : accentColor }]} />
            {wireframe ? null : (
              <>
                <View style={styles.spokeH} />
                <View style={styles.spokeV} />
              </>
            )}
          </View>
        </View>
        <View style={[styles.wheel, styles.wheelRight, { borderColor: wireframe ? accentColor : COLORS.tire }]}>
          <View style={[styles.rim, { borderColor: wireframe ? accentColor : COLORS.metalLight }]}>
            <View style={[styles.hub, { backgroundColor: accentColor }]} />
            {wireframe ? null : (
              <>
                <View style={styles.spokeH} />
                <View style={styles.spokeV} />
              </>
            )}
          </View>
        </View>

        {/* Mesh overlay khi xem wireframe */}
        {wireframe ? (
          <View style={styles.mesh} pointerEvents="none">
            {Array.from({ length: 10 }).map((_, index) => (
              <View key={`mesh-v-${index}`} style={[styles.meshLineV, { left: 24 + index * 30 }]} />
            ))}
            {Array.from({ length: 4 }).map((_, index) => (
              <View key={`mesh-h-${index}`} style={[styles.meshLineH, { top: 64 + index * 10 }]} />
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
};

const WHEEL = 40;

const styles = StyleSheet.create({
  root: { alignItems: 'flex-start', justifyContent: 'flex-start' },
  canvas: { width: 340, height: 150, transformOrigin: 'left top' },
  shadow: {
    position: 'absolute', left: 28, top: 120, width: 286, height: 18,
    borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.42)',
  },
  reflection: {
    position: 'absolute', left: 44, top: 132, width: 252, height: 9,
    borderRadius: 999, opacity: 0.8,
  },
  body: {
    position: 'absolute', left: 22, top: 64, width: 296, height: 46,
    borderRadius: 14, borderWidth: 1.5,
  },
  bodyHighlight: {
    position: 'absolute', left: 34, top: 68, width: 272, height: 3,
    borderRadius: 2, opacity: 0.35,
  },
  hood: {
    position: 'absolute', left: 216, top: 57, width: 94, height: 24,
    borderTopLeftRadius: 18, borderTopRightRadius: 12,
    borderBottomWidth: 1.5, borderColor: COLORS.metalDark,
  },
  cabin: {
    position: 'absolute', left: 92, top: 34, width: 150, height: 38,
    borderTopLeftRadius: 24, borderTopRightRadius: 18, borderWidth: 1.5,
  },
  windowRear: {
    position: 'absolute', left: 103, top: 40, width: 58, height: 23,
    borderRadius: 7, borderWidth: 1,
  },
  windowFront: {
    position: 'absolute', left: 168, top: 40, width: 63, height: 23,
    borderRadius: 7, borderWidth: 1,
  },
  pillar: { position: 'absolute', left: 165, top: 39, width: 3, height: 26 },
  roofLine: { position: 'absolute', left: 104, top: 35, width: 128, height: 2, borderRadius: 1, opacity: 0.55 },
  doorLine: { position: 'absolute', left: 166, top: 70, width: 1, height: 34, opacity: 0.5 },
  handle: { position: 'absolute', left: 142, top: 78, width: 14, height: 3, borderRadius: 2, opacity: 0.8 },
  sideSkirt: { position: 'absolute', left: 54, top: 103, width: 232, height: 3, borderRadius: 2, opacity: 0.35 },
  headLight: { position: 'absolute', left: 301, top: 71, width: 15, height: 9, borderRadius: 3 },
  tailLight: { position: 'absolute', left: 25, top: 71, width: 11, height: 9, borderRadius: 3 },
  headGlow: { position: 'absolute', left: 313, top: 73, width: 9, height: 5, borderRadius: 3, opacity: 0.35 },
  wheel: {
    position: 'absolute', top: 98, width: WHEEL, height: WHEEL,
    borderRadius: WHEEL / 2, borderWidth: 5, alignItems: 'center', justifyContent: 'center',
    backgroundColor: wireframeBg(),
  },
  wheelLeft: { left: 62 },
  wheelRight: { left: 238 },
  rim: {
    width: 24, height: 24, borderRadius: 12, borderWidth: 2,
    alignItems: 'center', justifyContent: 'center',
  },
  hub: { width: 8, height: 8, borderRadius: 4 },
  spokeH: { position: 'absolute', width: 20, height: 1.5, backgroundColor: COLORS.metalMid },
  spokeV: { position: 'absolute', width: 1.5, height: 20, backgroundColor: COLORS.metalMid },
  mesh: { position: 'absolute', left: 0, top: 0, width: 340, height: 150 },
  meshLineV: { position: 'absolute', top: 62, width: 1, height: 46, backgroundColor: COLORS.teal, opacity: 0.22 },
  meshLineH: { position: 'absolute', left: 26, width: 288, height: 1, backgroundColor: COLORS.teal, opacity: 0.22 },
});

function wireframeBg(): string {
  // Giữ background trong suốt để bánh xe không che lưới nền.
  return 'rgba(0,0,0,0)';
}

export default CarIllustration;
