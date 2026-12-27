import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { COLORS } from '../../theme';

interface GridFloorProps {
  height?: number;
  color?: string;
  opacity?: number;
  /** Màu nền sàn — để trống thì mặc định trong suốt. */
  floorColor?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Grid sàn perspective cho viewport 3D: các đường ngang co dần về phía chân trời
 * và các đường dọc hội tụ về một vanishing point.
 */
const GridFloor = ({
  height = 110,
  color = COLORS.viewport3DGrid,
  opacity = 1,
  floorColor,
  style,
}: GridFloorProps) => (
  <View style={[styles.root, { height, opacity, backgroundColor: floorColor ?? 'transparent' }, style]} pointerEvents="none">
    <View style={styles.horizonGlow} />
    {[0.12, 0.26, 0.42, 0.6, 0.8, 1].map((factor, index) => (
      <View
        key={`row-${index}`}
        style={[
          styles.row,
          {
            top: `${factor * 100}%`,
            width: `${38 + factor * 62}%`,
            backgroundColor: color,
            height: index > 3 ? 1.4 : 1,
          },
        ]}
      />
    ))}
    {[-52, -34, -18, 0, 18, 34, 52].map((angle) => (
      <View
        key={`col-${angle}`}
        style={[
          styles.col,
          {
            transform: [{ rotate: `${angle}deg` }],
            backgroundColor: color,
          },
        ]}
      />
    ))}
  </View>
);

const styles = StyleSheet.create({
  root: { position: 'absolute', left: 0, right: 0, bottom: 0, overflow: 'hidden' },
  horizonGlow: {
    position: 'absolute', top: 0, left: 0, right: 0, height: 1,
    backgroundColor: COLORS.teal, opacity: 0.18,
  },
  row: { position: 'absolute', left: '50%', marginLeft: '-50%', borderRadius: 1 },
  col: {
    position: 'absolute', bottom: -30, left: '50%', width: 1, height: '130%',
    marginLeft: -0.5, transformOrigin: 'bottom center',
  },
});

export default GridFloor;
