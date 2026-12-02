import React, { useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import { COLORS } from '../../theme';

/** Web không có native animated module → dùng JS driver để tránh cảnh báo runtime. */
const NATIVE_ANIMATION = Platform.OS !== 'web';

/** Đường elip quét 360° quanh xe + các node pulsing. */
const ScanOrbit = ({ active = true }: { active?: boolean }) => {
  const pulse = useRef(new Animated.Value(0)).current;
  const sweep = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!active) return;
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: NATIVE_ANIMATION }),
        Animated.timing(pulse, { toValue: 0, duration: 900, useNativeDriver: NATIVE_ANIMATION }),
      ])
    );
    // `left` + phần trăm không được native driver hỗ trợ → dùng JS driver để tránh crash trên iOS/Android.
    const sweepLoop = Animated.loop(
      Animated.timing(sweep, { toValue: 1, duration: 3200, useNativeDriver: false })
    );
    pulseLoop.start();
    sweepLoop.start();
    return () => {
      pulseLoop.stop();
      sweepLoop.stop();
    };
  }, [active, pulse, sweep]);

  const ringScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] });
  const ringOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.85, 0.25] });
  const sweepLeft = sweep.interpolate({ inputRange: [0, 1], outputRange: ['8%', '92%'] });

  return (
    <View style={styles.root} pointerEvents="none">
      <View style={styles.orbitOuter} />
      <Animated.View style={[styles.orbitDashed, { opacity: ringOpacity, transform: [{ scaleX: ringScale }] }]} />
      <Animated.View style={[styles.sweep, { left: sweepLeft }]} />
      <Animated.View style={[styles.node, styles.nodeLeft, { opacity: ringOpacity, transform: [{ scale: ringScale }] }]} />
      <Animated.View style={[styles.node, styles.nodeRight, { opacity: ringOpacity, transform: [{ scale: ringScale }] }]} />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { position: 'absolute', left: 8, right: 8, top: '30%', height: 110 },
  orbitOuter: {
    position: 'absolute', left: 4, right: 4, top: 24, height: 66,
    borderRadius: 999, borderWidth: 1, borderColor: COLORS.accent, opacity: 0.22,
    transform: [{ scaleY: 0.6 }],
  },
  orbitDashed: {
    position: 'absolute', left: 4, right: 4, top: 24, height: 66,
    borderRadius: 999, borderWidth: 1.5, borderStyle: 'dashed',
    borderColor: COLORS.accent, transform: [{ scaleY: 0.6 }],
  },
  sweep: {
    position: 'absolute', top: 14, width: 2, height: 80,
    backgroundColor: COLORS.teal, opacity: 0.45,
  },
  node: { position: 'absolute', width: 9, height: 9, borderRadius: 5, borderWidth: 2, borderColor: COLORS.accent },
  nodeLeft: { left: 12, top: 50 },
  nodeRight: { right: 12, top: 50 },
});

export default ScanOrbit;
