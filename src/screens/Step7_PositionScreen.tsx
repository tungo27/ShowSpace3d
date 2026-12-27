import React, { useEffect, useRef, useState } from 'react';
import { PanResponder, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import StepHeader from '../components/navigation/StepHeader';
import Viewport3DContainer from '../components/viewport/Viewport3DContainer';
import Model3DViewer from '../components/viewport/Model3DViewer';
import PlacedFurnitureScene from '../components/viewport/PlacedFurnitureScene';
import Stepper from '../components/inputs/Stepper';
import Slider from '../components/inputs/Slider';
import AppButton from '../components/ui/AppButton';
import AppText from '../components/ui/AppText';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme';
import type { RootStackParamList } from '../types';
import { useShowroom } from '../store/showroomStore';
import { formatMeterValue } from '../utils/format';
import { showAlert } from '../utils/alertHelper';
import {
  formatDimensions,
  lookupVehicleDimensions,
  type VehicleDimensions,
} from '../data/vehicleDimensions';

const ROTATION_PRESETS = [
  { value: 0, label: 'Mặt trước' },
  { value: 90, label: 'Bên phải' },
  { value: 180, label: 'Phía sau' },
  { value: 270, label: 'Bên trái' },
];

const NUDGE_STEP = 0.05;
const VIEWPORT_HEIGHT = 278;
const MAX_OFFSET_METERS = 2.5;

const clampMeters = (value: number) =>
  Number(Math.min(MAX_OFFSET_METERS, Math.max(-MAX_OFFSET_METERS, value)).toFixed(2));

const Step7_AdjustPositionScale = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { showroom, dispatch } = useShowroom();
  const { position, rotation, scale, floorOffset } = showroom;

  const [foundDimensions, setFoundDimensions] = useState<VehicleDimensions | null>(null);
  const [autoApplied, setAutoApplied] = useState(false);
  const [interactionMode, setInteractionMode] = useState<'drag' | 'orbit'>('drag');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(320);
  const [livePosition, setLivePosition] = useState<{ x: number; y: number; z: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const scaleValid = scale >= 50 && scale <= 150;
  const activePosition = livePosition ?? position;
  const dragStateRef = useRef({ position, viewportWidth, dispatch });
  dragStateRef.current = { position, viewportWidth, dispatch };
  const dragStartRef = useRef({ x: 0, y: 0, z: 0 });

  useEffect(() => {
    const productName = showroom.productInfo.name;
    const timer = setTimeout(() => {
      const result = lookupVehicleDimensions(productName);
      if (result) {
        setFoundDimensions(result);
        if (!autoApplied) {
          dispatch({
            type: 'SET_TRANSFORM',
            scale: result.recommendedScale,
            floorOffset: result.recommendedFloorOffset,
          });
          setAutoApplied(true);
        }
      }
    }, 500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const nudge = (axis: 'x' | 'y' | 'z', delta: number) => {
    const next = { ...position };
    next[axis] = Number((next[axis] + delta).toFixed(3));
    dispatch({ type: 'SET_TRANSFORM', position: next });
  };

  const handleReapplyAuto = () => {
    if (!foundDimensions) return;
    dispatch({
      type: 'SET_TRANSFORM',
      scale: foundDimensions.recommendedScale,
      floorOffset: foundDimensions.recommendedFloorOffset,
    });
    showAlert(
      'Đã áp dụng kích thước chuẩn',
      `${foundDimensions.name} (${formatDimensions(foundDimensions)}) — tỷ lệ ${foundDimensions.recommendedScale}%.`
    );
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_event, gesture) =>
        Math.abs(gesture.dx) > 2 || Math.abs(gesture.dy) > 2,
      onPanResponderGrant: () => {
        dragStartRef.current = { ...dragStateRef.current.position };
        setIsDragging(true);
      },
      onPanResponderMove: (_event, gesture) => {
        const { viewportWidth: w } = dragStateRef.current;
        const maxPxX = Math.max(80, w * 0.36);
        const maxPxZ = VIEWPORT_HEIGHT * 0.28;
        const next = {
          x: clampMeters(dragStartRef.current.x + (gesture.dx / maxPxX) * MAX_OFFSET_METERS),
          y: dragStartRef.current.y,
          z: clampMeters(dragStartRef.current.z + (gesture.dy / maxPxZ) * MAX_OFFSET_METERS),
        };
        setLivePosition(next);
      },
      onPanResponderRelease: (_event, gesture) => {
        const { viewportWidth: w, dispatch: storeDispatch } = dragStateRef.current;
        const maxPxX = Math.max(80, w * 0.36);
        const maxPxZ = VIEWPORT_HEIGHT * 0.28;
        const next = {
          x: clampMeters(dragStartRef.current.x + (gesture.dx / maxPxX) * MAX_OFFSET_METERS),
          y: dragStartRef.current.y,
          z: clampMeters(dragStartRef.current.z + (gesture.dy / maxPxZ) * MAX_OFFSET_METERS),
        };
        setLivePosition(null);
        setIsDragging(false);
        storeDispatch({ type: 'SET_TRANSFORM', position: next });
      },
      onPanResponderTerminate: () => {
        setLivePosition(null);
        setIsDragging(false);
      },
      onPanResponderTerminationRequest: () => false,
    })
  ).current;

  const translateX = (activePosition.x / MAX_OFFSET_METERS) * Math.max(80, viewportWidth * 0.34);
  const translateY =
    (activePosition.z / MAX_OFFSET_METERS) * (VIEWPORT_HEIGHT * 0.24) - activePosition.y * 14;
  const depthFactor = Math.min(1.18, Math.max(0.76, 1 + (activePosition.z / MAX_OFFSET_METERS) * 0.14));
  const visualScale = Math.min(1.3, Math.max(0.55, (scale / 100) * depthFactor));

  const handleContinue = () => {
    if (!scaleValid) {
      showAlert('Kích thước chưa phù hợp', 'Vui lòng chọn kích thước xe từ 50% đến 150%.');
      return;
    }
    navigation.navigate('Step8_ProductInfoForm');
  };

  return (
    <View style={styles.root}>
      <StepHeader
        step={7}
        title="CHỈNH VỊ TRÍ XE"
        statusLabel={interactionMode === 'drag' ? 'KÉO TỰ DO' : 'XOAY 360°'}
        statusTone="teal"
        statusIcon={interactionMode === 'drag' ? 'move-outline' : 'sync-outline'}
      />

      <ScrollView
        scrollEnabled={!isDragging}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* KHUNG SHOWROOM 3D — KÉO THẢ XE TỰ DO ĐẾN MỌI VỊ TRÍ */}
        <View onLayout={(event) => setViewportWidth(event.nativeEvent.layout.width || 320)}>
          <Viewport3DContainer
            height={VIEWPORT_HEIGHT}
            showGrid={false}
            neon={false}
            style={styles.viewport}
            environment="showroom"
            templateCategory={showroom.template?.category ?? 'luxury'}
            floorColor={showroom.floorMaterial?.swatch}
          >
            <PlacedFurnitureScene items={showroom.furniture} height={VIEWPORT_HEIGHT} layer="back" />

            <View
              style={[
                styles.carSlot,
                {
                  transform: [{ translateX }, { translateY }, { scale: visualScale }],
                },
              ]}
              pointerEvents={interactionMode === 'orbit' ? 'box-none' : 'none'}
            >
              <Model3DViewer
                carId={showroom.coverCarId}
                modelUri={showroom.model3D.modelUri}
                height={216}
                autoRotate={false}
                interactive={interactionMode === 'orbit'}
                showAttribution={false}
                cameraOrbit={`${rotation}deg 72deg auto`}
              />
            </View>

            <PlacedFurnitureScene items={showroom.furniture} height={VIEWPORT_HEIGHT} layer="front" />

            {interactionMode === 'drag' ? (
              <View {...panResponder.panHandlers} style={styles.dragOverlay} />
            ) : null}
          </Viewport3DContainer>
        </View>

        {/* CHỌN CHẾ ĐỘ KÉO THẢ / XOAY / VỀ GIỮA */}
        <View style={styles.modeRow}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setInteractionMode('drag')}
            style={({ pressed }) => [
              styles.modeBtn,
              interactionMode === 'drag' && styles.modeBtnActive,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons
              name="move-outline"
              size={14}
              color={interactionMode === 'drag' ? COLORS.onPrimary : COLORS.textPrimary}
            />
            <AppText
              variant="caption"
              style={[styles.modeBtnText, interactionMode === 'drag' && styles.modeBtnTextActive]}
            >
              Kéo vị trí
            </AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => setInteractionMode('orbit')}
            style={({ pressed }) => [
              styles.modeBtn,
              interactionMode === 'orbit' && styles.modeBtnActive,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons
              name="sync-outline"
              size={14}
              color={interactionMode === 'orbit' ? COLORS.onPrimary : COLORS.textPrimary}
            />
            <AppText
              variant="caption"
              style={[styles.modeBtnText, interactionMode === 'orbit' && styles.modeBtnTextActive]}
            >
              Xoay xe
            </AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => dispatch({ type: 'SNAP_TO_FLOOR' })}
            style={({ pressed }) => [styles.modeResetBtn, pressed && styles.pressed]}
          >
            <Ionicons name="arrow-down-outline" size={14} color={COLORS.tealDeep} />
            <AppText variant="caption" style={styles.modeResetText}>
              Sát sàn
            </AppText>
          </Pressable>
        </View>

        {/* HƯỚNG ĐẶT XE */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <AppText variant="cardTitle" style={styles.cardTitle}>
              Hướng quay của xe
            </AppText>
            <AppText variant="caption" style={styles.cardValue}>
              {rotation}°
            </AppText>
          </View>
          <Slider
            value={rotation}
            min={0}
            max={360}
            step={5}
            onChange={(value) => dispatch({ type: 'SET_TRANSFORM', rotation: value })}
          />
          <View style={styles.presetsRow}>
            {ROTATION_PRESETS.map((preset) => {
              const active = rotation === preset.value;
              return (
                <Pressable
                  key={preset.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => dispatch({ type: 'SET_TRANSFORM', rotation: preset.value })}
                  style={({ pressed }) => [
                    styles.preset,
                    active && styles.presetActive,
                    pressed && styles.pressed,
                  ]}
                >
                  <AppText
                    variant="caption"
                    style={[styles.presetText, active && styles.presetTextActive]}
                  >
                    {preset.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* KÍCH THƯỚC XE */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <AppText variant="cardTitle" style={styles.cardTitle}>
              Kích thước hiển thị
            </AppText>
            <View style={styles.scaleRight}>
              {foundDimensions ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={handleReapplyAuto}
                  style={({ pressed }) => [styles.autoPill, pressed && styles.pressed]}
                >
                  <Ionicons name="refresh-outline" size={11} color={COLORS.tealDeep} />
                  <AppText variant="micro" style={styles.autoPillText}>Chuẩn xe</AppText>
                </Pressable>
              ) : null}
              <AppText variant="caption" style={styles.cardValue}>
                {scale}%
              </AppText>
            </View>
          </View>
          <Slider
            value={scale}
            min={50}
            max={150}
            step={5}
            onChange={(value) => dispatch({ type: 'SET_TRANSFORM', scale: value })}
          />
        </View>

        {/* TÙY CHỈNH CHI TIẾT (MỞ GỌN KHI CẦN — GIỮ NGUYÊN MỌI NÚT GỐC) */}
        <Pressable
          accessibilityRole="button"
          onPress={() => setShowAdvanced((v) => !v)}
          style={({ pressed }) => [styles.advancedToggle, pressed && styles.pressed]}
        >
          <AppText variant="caption" style={styles.advancedToggleText}>
            Chỉnh chi tiết vị trí & độ cao sàn
          </AppText>
          <Ionicons
            name={showAdvanced ? 'chevron-up' : 'chevron-down'}
            size={16}
            color={COLORS.textSecondary}
          />
        </Pressable>

        {showAdvanced ? (
          <View style={styles.card}>
            <View style={styles.stepperColumn}>
              <Stepper
                label="Ngang (Trái / Phải)"
                value={formatMeterValue(position.x)}
                onDecrement={() => nudge('x', -NUDGE_STEP)}
                onIncrement={() => nudge('x', NUDGE_STEP)}
              />
              <Stepper
                label="Độ cao (Lên / Xuống)"
                value={formatMeterValue(position.y)}
                onDecrement={() => nudge('y', -NUDGE_STEP)}
                onIncrement={() => nudge('y', NUDGE_STEP)}
              />
              <Stepper
                label="Chiều sâu (Gần / Xa)"
                value={formatMeterValue(position.z)}
                onDecrement={() => nudge('z', -NUDGE_STEP)}
                onIncrement={() => nudge('z', NUDGE_STEP)}
              />
            </View>
            <View style={styles.floorOffsetWrap}>
              <View style={styles.cardHeader}>
                <AppText variant="caption" style={styles.floorOffsetLabel}>
                  Khoảng hở bánh xe với sàn
                </AppText>
                <AppText variant="caption" style={styles.cardValue}>
                  {floorOffset} mm
                </AppText>
              </View>
              <Slider
                value={floorOffset}
                min={0}
                max={100}
                step={5}
                onChange={(value) => dispatch({ type: 'SET_TRANSFORM', floorOffset: value })}
              />
            </View>
          </View>
        ) : null}

        {/* HÀNH ĐỘNG NHANH GỐC: HÚT SÀN, ĐẶT LẠI, SƠ ĐỒ SÀN 30M² */}
        <View style={styles.quickRow}>
          <AppButton
            label="Đặt lại vị trí"
            icon="refresh-outline"
            variant="secondary"
            size="sm"
            onPress={() => dispatch({ type: 'RESET_TRANSFORM' })}
            style={styles.quickHalf}
          />
          <AppButton
            label="Xếp nhiều xe (30m²)"
            icon="grid-outline"
            variant="secondary"
            size="sm"
            onPress={() => navigation.navigate('ShowroomPlanner')}
            style={styles.quickHalf}
          />
        </View>

        <AppButton
          label="Lưu Vị Trí & Điền Thông Tin Sản Phẩm"
          icon="arrow-forward"
          iconPosition="right"
          onPress={handleContinue}
          disabled={!scaleValid}
          style={styles.cta}
        />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.screenPadding, paddingBottom: 40 },
  viewport: { overflow: 'hidden', ...SHADOWS.cardStyle },
  carSlot: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dragOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 6,
  },
  modeRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  modeBtn: {
    flex: 1,
    height: 38,
    borderRadius: RADIUS.buttonSmall,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    ...SHADOWS.cardStyle,
  },
  modeBtnActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  modeBtnText: { fontSize: 11.5, color: COLORS.textPrimary, fontFamily: 'OpenSans_600SemiBold' },
  modeBtnTextActive: { color: COLORS.onPrimary },
  modeResetBtn: {
    height: 38,
    paddingHorizontal: 14,
    borderRadius: RADIUS.buttonSmall,
    borderWidth: 1,
    borderColor: 'rgba(11,110,126,0.28)',
    backgroundColor: COLORS.tealSoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  modeResetText: { fontSize: 11, color: COLORS.tealDeep, fontFamily: 'OpenSans_600SemiBold' },
  card: {
    marginTop: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    padding: 14,
    ...SHADOWS.cardStyle,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  cardTitle: { fontSize: 14 },
  cardValue: { fontSize: 12.5, color: COLORS.primary, fontFamily: 'OpenSans_700Bold' },
  scaleRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  autoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.tealSoft,
  },
  autoPillText: { fontSize: 9.5, color: COLORS.tealDeep, fontFamily: 'OpenSans_600SemiBold' },
  presetsRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  preset: {
    flex: 1,
    height: 34,
    borderRadius: RADIUS.buttonSmall,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  presetText: { fontSize: 11, color: COLORS.textBody, fontFamily: 'OpenSans_600SemiBold' },
  presetTextActive: { color: COLORS.onPrimary },
  advancedToggle: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  advancedToggleText: { fontSize: 12, color: COLORS.textSecondary, fontFamily: 'OpenSans_600SemiBold' },
  stepperColumn: { gap: 8 },
  floorOffsetWrap: { marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: COLORS.borderAlt },
  floorOffsetLabel: { fontSize: 12, color: COLORS.textSecondary },
  quickRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  quickHalf: { flex: 1 },
  cta: { marginTop: 14 },
  pressed: { opacity: 0.78 },
});

export default Step7_AdjustPositionScale;
