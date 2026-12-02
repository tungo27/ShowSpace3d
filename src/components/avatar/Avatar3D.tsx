import React, { useEffect, useRef, useState } from 'react';
import {
  PanResponder,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import AppText from '../ui/AppText';
import { COLORS, RADIUS } from '../../theme';
import type { AvatarOutfit } from '../../types';

interface Avatar3DProps {
  outfit: AvatarOutfit;
  /** Chiều cao khung (px); width tự động theo tỉ lệ 120:190. */
  size?: number;
  initialRotation?: number;
  onRotationChange?: (rotation: number) => void;
  /** Đang nói — môi mấp máy, viền sáng và sóng âm thanh. */
  speaking?: boolean;
  autoRotate?: boolean;
  interactive?: boolean;
  showWaveform?: boolean;
  style?: StyleProp<ViewStyle>;
}

const BASE_W = 120;
const BASE_H = 190;

/** Phối màu tối hơn để tạo khối 3D giả cho mặt bên của cơ thể. */
const shade = (hex: string, amount: number): string => {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const channel = (shift: number) => {
    const value = (num >> shift) & 0xff;
    return Math.max(0, Math.min(255, Math.round(value * amount)));
  };
  const r = channel(16).toString(16).padStart(2, '0');
  const g = channel(8).toString(16).padStart(2, '0');
  const b = channel(0).toString(16).padStart(2, '0');
  return `#${r}${g}${b}`;
};

const clampRotation = (value: number): number => ((value % 360) + 360) % 360;

/**
 * Tiếp tân ảo 3D render thuần bằng View: nhiều lớp nổi (side-shading, rim light,
 * bóng đổ, perspective rotateY) nên chạy được mọi nền tảng không cần GLB.
 * Chạm xoay được; khi speaking thì môi mấp máy + sóng âm.
 */
const Avatar3D = ({
  outfit,
  size = 190,
  initialRotation = 0,
  onRotationChange,
  speaking = false,
  autoRotate = false,
  interactive = true,
  showWaveform = true,
  style,
}: Avatar3DProps) => {
  const [rotation, setRotation] = useState(clampRotation(initialRotation));
  const [mouthOpen, setMouthOpen] = useState(false);
  const latest = useRef({ rotation, onRotationChange });
  latest.current = { rotation, onRotationChange };
  const draggingRef = useRef(false);

  useEffect(() => {
    setRotation(clampRotation(initialRotation));
  }, [initialRotation]);

  useEffect(() => {
    if (!speaking) {
      setMouthOpen(false);
      return;
    }
    const timer = setInterval(() => setMouthOpen((value) => !value), 190);
    return () => clearInterval(timer);
  }, [speaking]);

  useEffect(() => {
    if (!autoRotate || interactive === false) return;
    // Không tự xoay khi đang chạm — dùng ref để PanResponder không tạo lại.
    const timer = setInterval(() => {
      if (draggingRef.current) return;
      setRotation((value) => {
        const next = clampRotation(value + 4);
        latest.current.onRotationChange?.(next);
        return next;
      });
    }, 90);
    return () => clearInterval(timer);
  }, [autoRotate, interactive]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => interactive,
      onMoveShouldSetPanResponder: (_event, gesture) =>
        interactive && (Math.abs(gesture.dx) > 2 || Math.abs(gesture.dy) > 2),
      onPanResponderGrant: () => {
        draggingRef.current = true;
      },
      onPanResponderMove: (_event, gesture) => {
        if (!interactive) return;
        setRotation((value) => {
          const next = clampRotation(value + gesture.dx / 3);
          latest.current.onRotationChange?.(next);
          return next;
        });
      },
      onPanResponderRelease: () => {
        draggingRef.current = false;
      },
      onPanResponderTerminate: () => {
        draggingRef.current = false;
      },
      onPanResponderTerminationRequest: () => false,
    })
  ).current;

  const factor = size / BASE_H;
  const width = BASE_W * factor;
  const rad = (rotation * Math.PI) / 180;
  const sideShift = Math.sin(rad) * 16;
  const facingBack = Math.cos(rad) < -0.18;
  const primaryShade = shade(outfit.primary, 0.62);
  const skinShade = shade(outfit.skin, 0.78);

  const layer = (style: StyleProp<ViewStyle>, key: string) => <View key={key} style={style} />;

  return (
    <View
      {...(interactive ? panResponder.panHandlers : {})}
      style={[
        styles.root,
        { width, height: size },
        style,
      ]}
      accessibilityRole="image"
      accessibilityLabel="Tiếp tân ảo 3D — chạm và kéo để xoay"
    >
      <View style={[styles.stage, { transform: [{ scale: factor }] }]}>
        {/* Bóng đổ dưới chân */}
        <View style={styles.floorShadow} />
        <View style={[styles.floorGlow, { backgroundColor: `${outfit.accent}44` }]} />

        <View
          style={[
            styles.figure,
            { transform: [{ perspective: 520 }, { rotateY: `${rotation}deg` }] },
          ]}
        >
          {/* Lớp mặt bên tạo chiều sâu */}
          <View
            style={[
              styles.depthTorso,
              {
                backgroundColor: primaryShade,
                transform: [{ translateX: sideShift }, { scaleX: 0.72 }],
              },
            ]}
          />
          <View
            style={[
              styles.depthHead,
              {
                backgroundColor: skinShade,
                transform: [{ translateX: sideShift * 0.7 }, { scaleX: 0.8 }],
              },
            ]}
          />

          {/* Chân */}
          <View style={[styles.leg, styles.legLeft, { backgroundColor: shade(outfit.primary, 0.5) }]} />
          <View style={[styles.leg, styles.legRight, { backgroundColor: shade(outfit.primary, 0.5) }]} />
          <View style={[styles.shoe, styles.shoeLeft]} />
          <View style={[styles.shoe, styles.shoeRight]} />

          {/* Tay */}
          <View style={[styles.arm, styles.armLeft, { backgroundColor: shade(outfit.primary, 0.82) }]} />
          <View style={[styles.arm, styles.armRight, { backgroundColor: shade(outfit.primary, 0.82) }]} />
          <View style={[styles.hand, styles.handLeft, { backgroundColor: outfit.skin }]} />
          <View style={[styles.hand, styles.handRight, { backgroundColor: outfit.skin }]} />

          {/* Thân áo + cổ áo + cà vạt */}
          <View style={[styles.torso, { backgroundColor: outfit.primary }]} />
          <View style={styles.rimLight} />
          <View style={[styles.shoulder, { backgroundColor: shade(outfit.primary, 1.08) }]} />
          <View style={[styles.lapelLeft, { backgroundColor: shade(outfit.primary, 1.22) }]} />
          <View style={[styles.lapelRight, { backgroundColor: shade(outfit.primary, 1.22) }]} />
          <View style={styles.shirt} />
          <View style={[styles.tie, { backgroundColor: outfit.accent }]} />
          <View style={[styles.badge, { borderColor: outfit.accent }]}>
            <AppText variant="micro" style={[styles.badgeText, { color: outfit.accent }]} numberOfLines={1}>
              {outfit.brandLabel || 'BRAND'}
            </AppText>
          </View>

          {/* Đầu */}
          <View style={[styles.neck, { backgroundColor: skinShade }]} />
          <View style={[styles.head, { backgroundColor: outfit.skin }]}>
            <View style={[styles.hair, { backgroundColor: outfit.hair }]} />
            {facingBack ? (
              <View style={[styles.backHair, { backgroundColor: outfit.hair }]} />
            ) : (
              <>
                <View style={styles.eyebrowLeft} />
                <View style={styles.eyebrowRight} />
                <View style={styles.eyeLeft} />
                <View style={styles.eyeRight} />
                <View style={[styles.mouth, mouthOpen ? styles.mouthOpen : null]} />
                <View style={styles.nose} />
              </>
            )}
          </View>
          <View
            style={[
              styles.headRim,
              speaking ? { borderColor: outfit.accent, opacity: 0.9 } : null,
            ]}
          />
        </View>

        {/* Sóng âm khi nói */}
        {speaking && showWaveform ? (
          <View style={styles.waveform}>
            {[0, 1, 2, 3, 4].map((index) =>
              layer(
                [
                  styles.waveBar,
                  {
                    height: 6 + ((index + (mouthOpen ? 2 : 0)) % 4) * 4,
                    backgroundColor: index % 2 === 0 ? outfit.accent : COLORS.teal,
                  },
                ],
                `wave-${index}`
              )
            )}
          </View>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { alignItems: 'center', justifyContent: 'flex-end' },
  stage: { width: BASE_W, height: BASE_H, alignItems: 'center', justifyContent: 'flex-end' },
  floorShadow: {
    position: 'absolute',
    left: 22,
    bottom: 8,
    width: 76,
    height: 15,
    borderRadius: 999,
    backgroundColor: 'rgba(3,8,18,0.45)',
  },
  floorGlow: {
    position: 'absolute',
    left: 10,
    bottom: 2,
    width: 100,
    height: 22,
    borderRadius: 999,
    opacity: 0.55,
  },
  figure: { width: BASE_W, height: BASE_H, alignItems: 'center' },
  depthTorso: {
    position: 'absolute',
    top: 48,
    left: 29,
    width: 62,
    height: 72,
    borderRadius: 20,
  },
  depthHead: {
    position: 'absolute',
    top: 2,
    left: 35,
    width: 50,
    height: 56,
    borderRadius: 25,
  },
  leg: { position: 'absolute', top: 118, width: 19, height: 54, borderRadius: 9 },
  legLeft: { left: 39 },
  legRight: { left: 62 },
  shoe: {
    position: 'absolute',
    bottom: 10,
    width: 24,
    height: 10,
    borderRadius: 6,
    backgroundColor: COLORS.tire,
  },
  shoeLeft: { left: 35 },
  shoeRight: { left: 61 },
  arm: { position: 'absolute', top: 58, width: 15, height: 66, borderRadius: 9 },
  armLeft: { left: 15, transform: [{ rotate: '8deg' }] },
  armRight: { left: 90, transform: [{ rotate: '-8deg' }] },
  hand: { position: 'absolute', width: 14, height: 14, borderRadius: 7 },
  handLeft: { left: 13, top: 118 },
  handRight: { left: 93, top: 118 },
  torso: { position: 'absolute', top: 48, left: 28, width: 64, height: 76, borderRadius: 18 },
  rimLight: {
    position: 'absolute',
    top: 50,
    left: 30,
    width: 8,
    height: 70,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  shoulder: { position: 'absolute', top: 47, left: 31, width: 58, height: 16, borderRadius: 12 },
  lapelLeft: {
    position: 'absolute',
    top: 58,
    left: 41,
    width: 18,
    height: 26,
    borderRadius: 6,
    transform: [{ rotate: '24deg' }],
  },
  lapelRight: {
    position: 'absolute',
    top: 58,
    left: 61,
    width: 18,
    height: 26,
    borderRadius: 6,
    transform: [{ rotate: '-24deg' }],
  },
  shirt: {
    position: 'absolute',
    top: 54,
    left: 54,
    width: 12,
    height: 34,
    borderRadius: 5,
    backgroundColor: '#F7F9FC',
  },
  tie: {
    position: 'absolute',
    top: 66,
    left: 56,
    width: 8,
    height: 26,
    borderRadius: 4,
  },
  badge: {
    position: 'absolute',
    top: 96,
    left: 40,
    width: 40,
    height: 14,
    borderRadius: RADIUS.small,
    borderWidth: 1,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 6.5, lineHeight: 9, letterSpacing: 0.2 },
  neck: { position: 'absolute', top: 35, left: 51, width: 18, height: 18, borderRadius: 5 },
  head: {
    position: 'absolute',
    top: 0,
    left: 34,
    width: 52,
    height: 60,
    borderRadius: 26,
    overflow: 'hidden',
  },
  hair: { position: 'absolute', top: -6, left: -2, width: 56, height: 28, borderRadius: 28 },
  backHair: { position: 'absolute', top: 6, left: 2, width: 48, height: 52, borderRadius: 24 },
  eyebrowLeft: {
    position: 'absolute', top: 24, left: 11, width: 10, height: 2.5, borderRadius: 2,
    backgroundColor: 'rgba(23,35,61,0.5)', transform: [{ rotate: '8deg' }],
  },
  eyebrowRight: {
    position: 'absolute', top: 24, left: 31, width: 10, height: 2.5, borderRadius: 2,
    backgroundColor: 'rgba(23,35,61,0.5)', transform: [{ rotate: '-8deg' }],
  },
  eyeLeft: {
    position: 'absolute', top: 29, left: 13, width: 7, height: 8, borderRadius: 4,
    backgroundColor: COLORS.textPrimary,
  },
  eyeRight: {
    position: 'absolute', top: 29, left: 32, width: 7, height: 8, borderRadius: 4,
    backgroundColor: COLORS.textPrimary,
  },
  nose: {
    position: 'absolute', top: 36, left: 24, width: 4, height: 6, borderRadius: 2,
    backgroundColor: 'rgba(0,0,0,0.12)',
  },
  mouth: {
    position: 'absolute', top: 47, left: 21, width: 12, height: 2.5, borderRadius: 2,
    backgroundColor: COLORS.primaryDark,
  },
  mouthOpen: { height: 9, borderRadius: 6 },
  headRim: {
    position: 'absolute',
    top: -2,
    left: 32,
    width: 56,
    height: 64,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.18)',
    opacity: 0.5,
  },
  waveform: {
    position: 'absolute',
    bottom: -2,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
    height: 22,
  },
  waveBar: { width: 3, borderRadius: 2 },
});

export default Avatar3D;
