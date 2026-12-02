import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { COLORS, RADIUS } from '../../theme';

export const ViewportFrame = ({
  height,
  children,
  style,
  borderColor = 'rgba(242,226,209,0.55)',
}: {
  height: number;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  borderColor?: string;
}) => (
  <View style={[styles.frame, { height, borderColor }, style]}>
    {children}
  </View>
);

export const MeshOverlay = ({ color = COLORS.teal, opacity = 0.16 }: { color?: string; opacity?: number }) => (
  <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    {Array.from({ length: 9 }).map((_, index) => (
      <View
        key={`mh-${index}`}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: `${(index + 1) * 10}%`,
          height: 1,
          backgroundColor: color,
          opacity,
        }}
      />
    ))}
    {Array.from({ length: 13 }).map((_, index) => (
      <View
        key={`mv-${index}`}
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: `${(index + 1) * 7}%`,
          width: 1,
          backgroundColor: color,
          opacity,
        }}
      />
    ))}
    {Array.from({ length: 14 }).map((_, index) => (
      <View
        key={`md-${index}`}
        style={{
          position: 'absolute',
          width: 4,
          height: 4,
          borderRadius: 2,
          backgroundColor: color,
          opacity: 0.55,
          left: `${8 + (index % 7) * 13}%`,
          top: `${18 + Math.floor(index / 7) * 44}%`,
        }}
      />
    ))}
  </View>
);

export const ScanReticle = ({ color = COLORS.teal }: { color?: string }) => {
  const corner = (position: ViewStyle): ViewStyle => ({
    position: 'absolute',
    width: 22,
    height: 22,
    borderColor: color,
    ...position,
  });
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[corner({ left: 14, top: 14 }), { borderLeftWidth: 2, borderTopWidth: 2, borderTopLeftRadius: 8 }]} />
      <View style={[corner({ right: 14, top: 14 }), { borderRightWidth: 2, borderTopWidth: 2, borderTopRightRadius: 8 }]} />
      <View style={[corner({ left: 14, bottom: 14 }), { borderLeftWidth: 2, borderBottomWidth: 2, borderBottomLeftRadius: 8 }]} />
      <View style={[corner({ right: 14, bottom: 14 }), { borderRightWidth: 2, borderBottomWidth: 2, borderBottomRightRadius: 8 }]} />
      <View style={styles.crosshairH} />
      <View style={styles.crosshairV} />
    </View>
  );
};

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    borderRadius: RADIUS.viewport3D,
    borderWidth: 1,
    overflow: 'hidden',
    backgroundColor: COLORS.studioNight,
  },
  crosshairH: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: 18,
    height: 1,
    marginLeft: -9,
    backgroundColor: 'rgba(31,168,188,0.5)',
  },
  crosshairV: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: 1,
    height: 18,
    marginTop: -9,
    backgroundColor: 'rgba(31,168,188,0.5)',
  },
});
