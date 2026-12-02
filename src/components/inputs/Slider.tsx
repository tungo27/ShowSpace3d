import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  PanResponder,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { COLORS, RADIUS } from '../../theme';

interface SliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  onSlidingComplete?: (value: number) => void;
  trackColor?: string;
  fillColor?: string;
  thumbColor?: string;
  height?: number;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}

const Slider = ({
  value,
  min,
  max,
  step = 1,
  onChange,
  onSlidingComplete,
  trackColor = COLORS.border,
  fillColor = COLORS.accent,
  thumbColor = COLORS.primary,
  height = 30,
  style,
  disabled = false,
}: SliderProps) => {
  const [trackWidth, setTrackWidth] = useState(0);
  const widthRef = useRef(0);
  const valueRef = useRef(value);
  const startValueRef = useRef(value);
  const onChangeRef = useRef(onChange);
  const completeRef = useRef(onSlidingComplete);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);
  useEffect(() => {
    completeRef.current = onSlidingComplete;
  }, [onSlidingComplete]);

  const clampSnap = useCallback(
    (raw: number): number => {
      const safeStep = step > 0 ? step : 1;
      const snapped = Math.round(raw / safeStep) * safeStep;
      const decimals = safeStep < 1 ? 2 : 0;
      return Number(Math.min(max, Math.max(min, snapped)).toFixed(decimals));
    },
    [max, min, step]
  );

  const respondAt = useCallback(
    (locationX: number): number => {
      const width = widthRef.current || 1;
      const ratio = Math.min(1, Math.max(0, locationX / width));
      return clampSnap(min + ratio * (max - min));
    },
    [clampSnap, max, min]
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !disabled,
        onMoveShouldSetPanResponder: () => !disabled,
        onPanResponderGrant: (event) => {
          const next = respondAt(event.nativeEvent.locationX);
          startValueRef.current = next;
          onChangeRef.current(next);
        },
        onPanResponderMove: (_event, gesture) => {
          const width = widthRef.current || 1;
          const delta = (gesture.dx / width) * (max - min);
          onChangeRef.current(clampSnap(startValueRef.current + delta));
        },
        onPanResponderRelease: () => {
          completeRef.current?.(valueRef.current);
        },
        onPanResponderTerminate: () => {
          completeRef.current?.(valueRef.current);
        },
        onPanResponderTerminationRequest: () => false,
      }),
    [clampSnap, disabled, max, min, respondAt]
  );

  const handleLayout = (event: LayoutChangeEvent): void => {
    const width = event.nativeEvent.layout.width;
    widthRef.current = width;
    setTrackWidth(width);
  };

  const ratio = max > min ? (Math.min(max, Math.max(min, value)) - min) / (max - min) : 0;
  const thumbLeft = Math.max(0, Math.min(trackWidth - 20, ratio * trackWidth - 10));

  return (
    <View style={[styles.wrapper, { height }, style]} {...panResponder.panHandlers}>
      <View
        style={[styles.track, { backgroundColor: trackColor }]}
        onLayout={handleLayout}
      >
        <View style={[styles.fill, { width: `${ratio * 100}%`, backgroundColor: fillColor }]} />
      </View>
      <View
        pointerEvents="none"
        style={[styles.thumb, { backgroundColor: thumbColor, left: thumbLeft }]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: { justifyContent: 'center', width: '100%' },
  track: {
    height: 8,
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
    width: '100%',
  },
  fill: { height: 8, borderRadius: RADIUS.pill },
  thumb: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 3,
    borderColor: COLORS.surface,
    shadowColor: COLORS.textPrimary,
    shadowOpacity: 0.24,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
});

export default Slider;
