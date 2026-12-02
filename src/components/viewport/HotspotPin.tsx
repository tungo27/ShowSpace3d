import React, { useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppText from '../ui/AppText';
import { COLORS, GLASS, RADIUS } from '../../theme';

interface HotspotPinProps {
  label: string;
  status: string;
  placed?: boolean;
  tone?: 'orange' | 'teal' | 'neutral';
  /** Dùng glass tối khi hotspot nằm trên viewport 3D. */
  dark?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

/** Web không có native animated module → dùng JS driver để tránh cảnh báo runtime. */
const NATIVE_ANIMATION = Platform.OS !== 'web';

const TONES = {
  orange: { bg: COLORS.warmCream, fg: COLORS.accent, dot: COLORS.accent },
  teal: { bg: COLORS.tealSoft, fg: COLORS.tealDeep, dot: COLORS.teal },
  neutral: { bg: COLORS.surfaceSubtle, fg: COLORS.navySlate, dot: COLORS.navySlate },
};

export const HotspotPin = ({ label, status, placed = true, tone = 'orange', dark = false, onPress, style }: HotspotPinProps) => {
  const pulse = useRef(new Animated.Value(0)).current;
  const palette = TONES[tone];

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1000, useNativeDriver: NATIVE_ANIMATION }),
        Animated.timing(pulse, { toValue: 0, duration: 1000, useNativeDriver: NATIVE_ANIMATION }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.55] });
  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] });

  const content = (
    <View
      style={[
        styles.pill,
        dark
          ? { backgroundColor: GLASS.backgroundDark, borderColor: GLASS.borderDark }
          : { backgroundColor: GLASS.background, borderColor: placed ? `${palette.dot}55` : COLORS.border },
      ]}
    >
      <View style={styles.dotWrap}>
        <Animated.View style={[styles.pulse, { backgroundColor: palette.dot, opacity, transform: [{ scale }] }]} />
        <View style={[styles.dot, { backgroundColor: placed ? palette.dot : 'transparent', borderColor: palette.dot }]}>
          {!placed ? <Ionicons name="add" size={10} color={palette.dot} /> : null}
        </View>
      </View>
      <View style={styles.textBlock}>
        <AppText
          variant="micro"
          style={[styles.label, { color: dark ? COLORS.onPrimary : COLORS.textPrimary }]}
          numberOfLines={1}
        >
          {label}
        </AppText>
        <AppText variant="caption" style={[styles.status, { color: palette.fg }]} numberOfLines={1}>
          {status}
        </AppText>
      </View>
      <Ionicons name="chevron-forward" size={12} color={COLORS.textSecondary} />
    </View>
  );

  if (!onPress) return <View style={style}>{content}</View>;

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [style, pressed && { opacity: 0.85 }]}>
      {content}
    </Pressable>
  );
};

export const CoordinateBadge = ({
  children,
  dark = false,
}: {
  children: React.ReactNode;
  dark?: boolean;
}) => (
  <View style={[badgeStyles.badge, dark ? badgeStyles.dark : badgeStyles.light]}>{children}</View>
);

export const PulseRing = ({ color = COLORS.accent, size = 26 }: { color?: string; size?: number }) => {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1100, useNativeDriver: NATIVE_ANIMATION }),
        Animated.timing(pulse, { toValue: 0, duration: 1100, useNativeDriver: NATIVE_ANIMATION }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.6] });
  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.6, 0] });
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={{
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 2,
          borderColor: color,
          opacity,
          transform: [{ scale }],
        }}
      />
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
    </View>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    paddingLeft: 8,
    paddingRight: 7,
    paddingVertical: 5,
    maxWidth: 210,
    shadowColor: COLORS.textPrimary,
    shadowOpacity: 0.16,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  dotWrap: { width: 16, height: 16, alignItems: 'center', justifyContent: 'center', marginRight: 6 },
  pulse: { position: 'absolute', width: 12, height: 12, borderRadius: 6 },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  textBlock: { flexShrink: 1, paddingRight: 4 },
  label: { fontSize: 9.5, lineHeight: 12, color: COLORS.textPrimary },
  status: { fontSize: 9.5, lineHeight: 12 },
});

const badgeStyles = StyleSheet.create({
  badge: {
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
  },
  light: { backgroundColor: GLASS.background, borderColor: GLASS.border },
  dark: { backgroundColor: GLASS.backgroundDark, borderColor: GLASS.borderDark },
});
