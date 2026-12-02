import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { COLORS, GLASS, RADIUS } from '../../theme';

interface ProgressBarProps {
  progress: number;
  height?: number;
  color?: string;
  trackColor?: string;
  style?: StyleProp<ViewStyle>;
}

const ProgressBar = ({ progress, height = 8, color = COLORS.accent, trackColor = COLORS.border, style }: ProgressBarProps) => {
  const animated = useRef(new Animated.Value(0)).current;
  const clamped = Math.max(0, Math.min(100, progress));

  useEffect(() => {
    Animated.timing(animated, {
      toValue: clamped,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [animated, clamped]);

  const width = animated.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] });

  return (
    <View style={[styles.track, { height, borderRadius: height / 2, backgroundColor: trackColor }, style]}>
      <Animated.View
        style={[
          styles.fill,
          { width, borderRadius: height / 2, backgroundColor: color, height },
        ]}
      />
    </View>
  );
};

export const GlassPill = ({
  children,
  dark = false,
  style,
}: {
  children: React.ReactNode;
  dark?: boolean;
  style?: StyleProp<ViewStyle>;
}) => (
  <View
    style={[
      glassStyles.base,
      dark
        ? { backgroundColor: GLASS.backgroundDark, borderColor: GLASS.borderDark }
        : { backgroundColor: GLASS.background, borderColor: GLASS.border },
      style,
    ]}
  >
    {children}
  </View>
);

const styles = StyleSheet.create({
  track: {
    width: '100%',
    overflow: 'hidden',
  },
  fill: {
    minWidth: 4,
  },
});

const glassStyles = StyleSheet.create({
  base: {
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
  },
});

export default ProgressBar;
