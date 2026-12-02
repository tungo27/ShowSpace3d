import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import StepHeader from '../components/navigation/StepHeader';
import Viewport3DContainer from '../components/viewport/Viewport3DContainer';
import Model3DViewer from '../components/viewport/Model3DViewer';
import { GlassHUD, HUDText } from '../components/viewport/GlassHUD';
import GizmoOverlay from '../components/viewport/GizmoOverlay';
import Stepper from '../components/inputs/Stepper';
import Slider from '../components/inputs/Slider';
import AppButton from '../components/ui/AppButton';
import AppText from '../components/ui/AppText';
import { InfoNote } from '../components/ui/SectionHeading';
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
  { value: 0, label: '0° Trước' },
  { value: 90, label: '90° Hông phải' },
  { value: 180, label: '180° Đuôi xe' },
  { value: 270, label: '270° Hông trái' },
];

const NUDGE_STEP = 0.05;

type LookupState = 'loading' | 'found' | 'not_found';

const Step7_AdjustPositionScale = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { showroom, dispatch } = useShowroom();
  const { position, rotation, scale, floorOffset } = showroom;

  const [lookupState, setLookupState] = useState<LookupState>('loading');
  const [foundDimensions, setFoundDimensions] = useState<VehicleDimensions | null>(null);
  const [autoApplied, setAutoApplied] = useState(false);

  const scaleValid = scale >= 50 && scale <= 150;
  const isSubmerged = position.y < 0;

  // Tự động tra cứu kích thước khi vào màn hình
  useEffect(() => {
    const productName = showroom.productInfo.name;
    // Giả lập độ trễ tra cứu (thực tế có thể gọi API)
    const timer = setTimeout(() => {
      const result = lookupVehicleDimensions(productName);
      if (result) {
        setFoundDimensions(result);
        setLookupState('found');
        // Tự động áp dụng nếu chưa từng chỉnh tay
        if (!autoApplied) {
          dispatch({
            type: 'SET_TRANSFORM',
            scale: result.recommendedScale,
            floorOffset: result.recommendedFloorOffset,
          });
          setAutoApplied(true);
        }
      } else {
        setLookupState('not_found');
      }
    }, 800);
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
      'Đã áp dụng lại',
      `Kích thước chuẩn của ${foundDimensions.name} đã được áp dụng: tỷ lệ ${foundDimensions.recommendedScale}%.`
    );
  };

  const handleContinue = () => {
    if (!scaleValid) {
      showAlert('Tỷ lệ chưa hợp lệ', 'Tỷ lệ kích thước phải nằm trong khoảng 50%–150% trước khi tiếp tục.');
      return;
    }
    navigation.navigate('Step8_ProductInfoForm');
  };

  return (
    <View style={styles.root}>
      <StepHeader
        step={7}
        title="TINH CHỈNH VỊ TRÍ & KÍCH THƯỚC"
        statusLabel={lookupState === 'found' ? 'Tự động' : lookupState === 'loading' ? 'Đang tra cứu' : 'Nhập thủ công'}
        statusTone={lookupState === 'found' ? 'success' : lookupState === 'loading' ? 'teal' : 'orange'}
        statusIcon={lookupState === 'found' ? 'checkmark-circle-outline' : lookupState === 'loading' ? 'search-outline' : 'create-outline'}
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <AppText variant="section">Căn chỉnh mô hình trong không gian</AppText>
        <AppText variant="caption" style={styles.intro}>
          Hệ thống tự động tra cứu kích thước chuẩn của xe và áp dụng tỷ lệ phù hợp.
        </AppText>

        {/* LOOKUP STATUS BANNER */}
        {lookupState === 'loading' && (
          <View style={styles.lookupBanner}>
            <ActivityIndicator size="small" color={COLORS.teal} />
            <View style={styles.lookupText}>
              <AppText variant="cardTitle" style={styles.lookupTitle}>
                Đang tra cứu kích thước xe...
              </AppText>
              <AppText variant="caption" style={styles.lookupSub}>
                Tìm kiếm "{showroom.productInfo.name}" trong cơ sở dữ liệu.
              </AppText>
            </View>
          </View>
        )}

        {lookupState === 'found' && foundDimensions && (
          <View style={[styles.lookupBanner, styles.lookupBannerSuccess]}>
            <View style={styles.lookupIcon}>
              <Ionicons name="checkmark-circle" size={22} color={COLORS.success} />
            </View>
            <View style={styles.lookupText}>
              <AppText variant="cardTitle" style={styles.lookupTitle}>
                Đã tìm thấy kích thước chuẩn
              </AppText>
              <AppText variant="caption" style={styles.lookupSub}>
                {foundDimensions.name} • {formatDimensions(foundDimensions)}
              </AppText>
              <AppText variant="caption" style={styles.lookupApplied}>
                Tỷ lệ {foundDimensions.recommendedScale}% đã được áp dụng tự động.
              </AppText>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={handleReapplyAuto}
              style={({ pressed }) => [styles.reapplyBtn, pressed && styles.pressed]}
            >
              <Ionicons name="refresh-outline" size={14} color={COLORS.primary} />
            </Pressable>
          </View>
        )}

        {lookupState === 'not_found' && (
          <View style={[styles.lookupBanner, styles.lookupBannerWarn]}>
            <View style={styles.lookupIcon}>
              <Ionicons name="alert-circle-outline" size={22} color={COLORS.accent} />
            </View>
            <View style={styles.lookupText}>
              <AppText variant="cardTitle" style={styles.lookupTitle}>
                Chưa có dữ liệu cho xe này
              </AppText>
              <AppText variant="caption" style={styles.lookupSub}>
                Không tìm thấy kích thước chuẩn cho "{showroom.productInfo.name}". Vui lòng điều chỉnh tỷ lệ thủ công bên dưới.
              </AppText>
            </View>
          </View>
        )}

        {/* GIZMO VIEWPORT */}
        <Viewport3DContainer height={266} gridOpacity={0.9} neon style={styles.viewport}>
          <View style={styles.carSlot}>
            <Model3DViewer
              carId={showroom.coverCarId}
              modelUri={showroom.model3D.modelUri}
              height={248}
              autoRotate={false}
            />
          </View>

          <View style={styles.boundingBox} pointerEvents="none">
            <View style={[styles.handle, styles.handleTL]} />
            <View style={[styles.handle, styles.handleTR]} />
            <View style={[styles.handle, styles.handleBL]} />
            <View style={[styles.handle, styles.handleBR]} />
          </View>

          <GizmoOverlay />

          <View style={styles.hudTop}>
            <GlassHUD dark>
              <Ionicons name="move-outline" size={11} color={COLORS.teal} />
              <HUDText style={styles.hudCoord}>
                X {formatMeterValue(position.x)} · Y {formatMeterValue(position.y)} · Z{' '}
                {formatMeterValue(position.z)}
              </HUDText>
            </GlassHUD>
          </View>

          <View style={styles.hudBottom}>
            <GlassHUD dark>
              <Ionicons name="sync-outline" size={10} color={COLORS.accentLight} />
              <HUDText>XOAY {rotation}°</HUDText>
            </GlassHUD>
            <GlassHUD dark>
              <Ionicons name="resize-outline" size={10} color={COLORS.teal} />
              <HUDText>TỶ LỆ {scale}%</HUDText>
            </GlassHUD>
          </View>
        </Viewport3DContainer>

        {/* XYZ STEPPERS */}
        <View style={styles.card}>
          <AppText variant="micro" style={styles.cardEyebrow}>
            VỊ TRÍ • ĐƠN VỊ MÉT
          </AppText>
          <View style={styles.stepperColumn}>
            <Stepper
              label="X (NGANG)"
              value={formatMeterValue(position.x)}
              onDecrement={() => nudge('x', -NUDGE_STEP)}
              onIncrement={() => nudge('x', NUDGE_STEP)}
              hint="Trái / phải"
            />
            <Stepper
              label="Y (ĐỘ CAO)"
              value={formatMeterValue(position.y)}
              onDecrement={() => nudge('y', -NUDGE_STEP)}
              onIncrement={() => nudge('y', NUDGE_STEP)}
              hint="Nâng / hạ thân xe"
            />
            <Stepper
              label="Z (SÂU)"
              value={formatMeterValue(position.z)}
              onDecrement={() => nudge('z', -NUDGE_STEP)}
              onIncrement={() => nudge('z', NUDGE_STEP)}
              hint="Tiến / lùi"
            />
          </View>
        </View>

        {/* ROTATION */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleRow}>
              <Ionicons name="sync-outline" size={15} color={COLORS.primary} />
              <AppText variant="cardTitle" style={styles.cardTitle}>
                Góc xoay
              </AppText>
            </View>
            <View style={styles.valueBadge}>
              <AppText variant="micro" style={styles.valueBadgeText}>
                {rotation}°
              </AppText>
            </View>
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
                    active ? styles.presetActive : null,
                    pressed && styles.pressed,
                  ]}
                >
                  <AppText
                    variant="caption"
                    style={[styles.presetText, active ? styles.presetTextActive : null]}
                  >
                    {preset.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* SCALE — chỉ hiện đầy đủ khi not_found, còn found thì thu gọn */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleRow}>
              <Ionicons name="resize-outline" size={15} color={COLORS.primary} />
              <AppText variant="cardTitle" style={styles.cardTitle}>
                Tỷ lệ kích thước
              </AppText>
              {lookupState === 'found' && (
                <View style={styles.autoBadge}>
                  <Ionicons name="flash" size={9} color={COLORS.success} />
                  <AppText variant="micro" style={styles.autoBadgeText}>Tự động</AppText>
                </View>
              )}
            </View>
            <View style={styles.valueBadge}>
              <AppText variant="micro" style={styles.valueBadgeText}>
                {scale === 100 ? '100% (Gốc)' : `${scale}%`}
              </AppText>
            </View>
          </View>
          <Slider
            value={scale}
            min={50}
            max={150}
            step={1}
            fillColor={COLORS.teal}
            onChange={(value) => dispatch({ type: 'SET_TRANSFORM', scale: value })}
          />
          <View style={styles.scaleMarkerRow}>
            <AppText variant="caption" style={styles.scaleMarker}>50%</AppText>
            <AppText variant="caption" style={styles.scaleMarker}>100%</AppText>
            <AppText variant="caption" style={styles.scaleMarker}>150%</AppText>
          </View>
          {lookupState === 'not_found' && (
            <AppText variant="caption" style={styles.manualHint}>
              Nhập tỷ lệ thủ công: kéo thanh trượt để xe hiển thị đúng kích thước thực tế.
            </AppText>
          )}
        </View>

        {/* FLOOR OFFSET */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleRow}>
              <Ionicons name="arrow-up-outline" size={15} color={COLORS.primary} />
              <AppText variant="cardTitle" style={styles.cardTitle}>
                Cao độ sàn
              </AppText>
            </View>
            <View style={styles.valueBadge}>
              <AppText variant="micro" style={styles.valueBadgeText}>
                +{floorOffset}cm
              </AppText>
            </View>
          </View>
          <Slider
            value={floorOffset}
            min={0}
            max={30}
            step={1}
            fillColor={COLORS.accent}
            onChange={(value) => dispatch({ type: 'SET_TRANSFORM', floorOffset: value })}
          />
          <AppText variant="caption" style={styles.offsetHint}>
            {floorOffset > 0
              ? `Nâng gầm ${floorOffset}cm — phù hợp đặt trên bục trưng bày cao.`
              : 'Mô hình đặt sát mặt sàn studio.'}
          </AppText>
        </View>

        {isSubmerged ? (
          <InfoNote
            icon="warning-outline"
            tone="error"
            text='Xe bị ngập dưới sàn. Tăng trục Y hoặc chạm "Hút xuống sàn" để đưa mô hình về mặt sàn.'
            style={styles.warning}
          />
        ) : null}

        <View style={styles.quickActions}>
          <AppButton
            label="Hút xuống sàn"
            icon="magnet-outline"
            variant="secondary"
            size="md"
            onPress={() => dispatch({ type: 'SNAP_TO_FLOOR' })}
            style={styles.quickAction}
          />
          <AppButton
            label="Đặt lại tất cả"
            icon="refresh-outline"
            variant="danger"
            size="md"
            onPress={() => dispatch({ type: 'RESET_TRANSFORM' })}
            style={styles.quickAction}
          />
        </View>

        <AppButton
          label="Sắp Xếp Nhiều Sản Phẩm Trên Sàn 30m²"
          icon="grid-outline"
          variant="accent"
          onPress={() => navigation.navigate('ShowroomPlanner')}
          style={styles.plannerCta}
        />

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
  intro: { marginTop: 3, marginBottom: 12, lineHeight: 18 },

  lookupBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    padding: 12,
    marginBottom: 12,
    ...SHADOWS.cardStyle,
  },
  lookupBannerSuccess: { borderColor: '#BFE9D4', backgroundColor: COLORS.successSoft },
  lookupBannerWarn: { borderColor: '#E8CBAE', backgroundColor: COLORS.warmCream },
  lookupIcon: { marginRight: 10 },
  lookupText: { flex: 1 },
  lookupTitle: { fontSize: 13, lineHeight: 17 },
  lookupSub: { fontSize: 10, lineHeight: 14, marginTop: 2 },
  lookupApplied: { fontSize: 10, lineHeight: 14, marginTop: 3, color: COLORS.success },
  reapplyBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },

  viewport: { ...SHADOWS.hudStyle },
  carSlot: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  boundingBox: {
    position: 'absolute',
    left: '50%',
    top: '52%',
    width: 296,
    height: 138,
    marginLeft: -148,
    marginTop: -69,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: COLORS.teal,
  },
  handle: { position: 'absolute', width: 8, height: 8, borderRadius: 2, backgroundColor: COLORS.teal },
  handleTL: { top: -4, left: -4 },
  handleTR: { top: -4, right: -4 },
  handleBL: { bottom: -4, left: -4 },
  handleBR: { bottom: -4, right: -4 },
  hudTop: { position: 'absolute', top: 26, left: 10, right: 10, alignItems: 'center' },
  hudBottom: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  hudCoord: { fontVariant: ['tabular-nums'], fontSize: 8.5 },

  card: {
    marginTop: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    padding: 13,
    ...SHADOWS.cardStyle,
  },
  cardEyebrow: { fontSize: 8.5, color: COLORS.textSecondary, letterSpacing: 0.8, marginBottom: 8 },
  stepperColumn: { gap: 8 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', flex: 1, flexWrap: 'wrap' },
  cardTitle: { fontSize: 13.5, lineHeight: 18, marginLeft: 6 },
  valueBadge: {
    backgroundColor: COLORS.warmCream,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  valueBadgeText: { fontSize: 9, color: COLORS.accent, fontVariant: ['tabular-nums'] },
  autoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
    backgroundColor: COLORS.successSoft,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  autoBadgeText: { fontSize: 7.5, color: COLORS.success, marginLeft: 3 },
  presetsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  preset: {
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.warmCream,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#ECD5BC',
  },
  presetActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  presetText: { fontSize: 9.5, color: COLORS.textPrimary, fontFamily: 'Inter_500Medium' },
  presetTextActive: { color: COLORS.onPrimary, fontFamily: 'Inter_600SemiBold' },
  pressed: { opacity: 0.85 },
  scaleMarkerRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  scaleMarker: { fontSize: 9, fontVariant: ['tabular-nums'] },
  manualHint: { marginTop: 8, fontSize: 10, lineHeight: 14, color: COLORS.accent },
  offsetHint: { marginTop: 5, fontSize: 10, lineHeight: 14 },
  warning: { marginTop: 12 },
  quickActions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  quickAction: { flex: 1 },
  cta: { marginTop: 16 },
  plannerCta: { marginTop: 14 },
});

export default Step7_AdjustPositionScale;
