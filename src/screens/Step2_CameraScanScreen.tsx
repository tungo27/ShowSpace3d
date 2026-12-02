import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import StepHeader from '../components/navigation/StepHeader';
import CameraViewport, { type CameraViewportHandle } from '../components/camera/CameraViewport';
import ScanOrbit from '../components/viewport/ScanOrbit';
import { CoordinateBadge, HotspotPin } from '../components/viewport/HotspotPin';
import { GlassHUD, HUDText } from '../components/viewport/GlassHUD';
import { AppButton, AppText, Chip, InfoNote, ProgressBar } from '../components/ui';
import { COLORS, RADIUS, SHADOWS, SIZES, SPACING } from '../theme';
import type { RootStackParamList } from '../types/navigation';
import { isScanComplete, SCAN_MIN_ANGLES, useShowroom } from '../store/showroomStore';
import { showAlert, showConfirm } from '../utils/alertHelper';

/** Web không có native animated module → dùng JS driver để tránh cảnh báo runtime. */
const NATIVE_ANIMATION = Platform.OS !== 'web';

const LENS_OPTIONS: {
  id: string;
  label: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
}[] = [
  { id: 'wide', label: '0.5x Wide', icon: 'aperture-outline' },
  { id: 'lidar', label: 'LiDAR Depth', icon: 'scan-outline' },
  { id: 'grid', label: 'Lưới Grid', icon: 'grid-outline' },
  { id: 'light', label: 'Độ Sáng', icon: 'sunny-outline' },
];

const Step2_CameraScanScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const isLandscape = windowWidth > windowHeight;
  const { showroom, dispatch } = useShowroom();
  const [activeLenses, setActiveLenses] = useState<string[]>(['lidar', 'grid']);
  const cameraRef = useRef<CameraViewportHandle | null>(null);
  const scanLine = useRef(new Animated.Value(0)).current;
  const shutterScale = useRef(new Animated.Value(1)).current;

  const { capturedAngles, totalAngles, scanProgress, lidarActive, capturedFrames } = showroom.scanData;
  const lastFrame = capturedFrames.length > 0 ? capturedFrames[capturedFrames.length - 1] : null;
  const ready = isScanComplete(showroom);

  const viewportWidth = Math.max(
    280,
    Math.min(windowWidth - SPACING.screenPadding * 2, 390 - SPACING.screenPadding * 2)
  );
  const viewportHeight = isLandscape
    ? Math.round(windowHeight * 0.55)
    : Math.round((viewportWidth * 5) / 4);
  const translateY = scanLine.interpolate({
    inputRange: [0, 1],
    outputRange: [46, Math.max(88, viewportHeight - 92)],
  });

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scanLine, { toValue: 1, duration: 2600, useNativeDriver: NATIVE_ANIMATION }),
        Animated.timing(scanLine, { toValue: 0, duration: 2600, useNativeDriver: NATIVE_ANIMATION }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [scanLine]);

  const toggleLens = (id: string) => {
    setActiveLenses((previous) =>
      previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id]
    );
  };

  const captureFrame = async () => {
    if (capturedAngles >= totalAngles) {
      showAlert('Đã Đủ Góc Quét', `Bạn đã ghi nhận đủ ${totalAngles}/${totalAngles} góc. Hãy chuyển sang xử lý AI 3D.`);
      return;
    }
    Animated.sequence([
      Animated.timing(shutterScale, { toValue: 0.9, duration: 90, useNativeDriver: NATIVE_ANIMATION }),
      Animated.timing(shutterScale, { toValue: 1, duration: 130, useNativeDriver: NATIVE_ANIMATION }),
    ]).start();
    const uri = await cameraRef.current?.capture();
    if (!uri) return;
    dispatch({
      type: 'ADD_CAPTURED_FRAMES',
      frames: [
        {
          id: `frame-${Date.now()}`,
          uri,
          angle: capturedAngles + 1,
          createdAt: new Date().toISOString(),
        },
      ],
    });
  };

  const handleContinue = () => {
    if (!ready) {
      showAlert(
        'Chưa Đủ Dữ Liệu Quét',
        `Cần tối thiểu ${SCAN_MIN_ANGLES}/${totalAngles} góc và đạt 80% để tái tạo mô hình. Hiện tại đã ghi nhận ${capturedAngles}/${totalAngles} góc.`
      );
      return;
    }
    navigation.navigate('Step3_AIGenerate3D');
  };

  return (
    <View style={styles.root}>
      <StepHeader
        step={2}
        title="QUÉT CAMERA 360°"
        statusLabel={ready ? 'Đủ 48/60 góc' : 'Đang quét'}
        statusTone={ready ? 'success' : 'orange'}
        statusIcon={ready ? 'checkmark-circle-outline' : 'scan-outline'}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + SPACING.lg }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.headingRow}>
          <View style={styles.headingText}>
            <AppText variant="section">Quét Toàn Thân Xe</AppText>
            <AppText variant="caption" style={styles.headingSub}>
              Camera ghi nhận bề mặt sơn, kính và mâm xe theo từng góc độ.
            </AppText>
          </View>
          <View style={styles.frameCounter}>
            <AppText variant="micro" style={styles.frameCounterLabel}>
              KHUNG HÌNH
            </AppText>
            <AppText variant="metric" style={styles.frameCounterValue}>
              {capturedAngles}/{totalAngles}
            </AppText>
          </View>
        </View>

        <CameraViewport
          ref={cameraRef}
          height={viewportHeight}
          style={styles.viewport}
        >
          <View style={styles.viewportShade} pointerEvents="none" />

          <View style={styles.viewportTop}>
            <GlassHUD dark>
              <View style={styles.recDot} />
              <HUDText>ĐANG QUÉT</HUDText>
            </GlassHUD>
            <GlassHUD dark>
              <Ionicons name="resize-outline" size={11} color={COLORS.teal} />
              <HUDText style={styles.viewportTag}>4:5</HUDText>
            </GlassHUD>
          </View>

          {lastFrame ? (
            <View style={styles.lastFrame} pointerEvents="none">
              <Image source={{ uri: lastFrame.uri }} style={styles.lastFrameImage} />
            </View>
          ) : null}

          <ScanOrbit active={lidarActive} />

          <Animated.View
            style={[styles.scanLine, { transform: [{ translateY }] }]}
            pointerEvents="none"
          />

          <HotspotPin
            dark
            placed
            tone="orange"
            label="Gương & Thân Xe"
            status="Khớp lưới 98%"
            onPress={() => showAlert('Điểm Quét 1', 'Khu vực gương và thân xe đã khớp lưới LiDAR ở mức 98%.')}
            style={[styles.hotspot, { top: Math.round(viewportHeight * 0.29), right: 10 }]}
          />
          <HotspotPin
            dark
            placed
            tone="teal"
            label="Mâm & Phanh"
            status="Nhận diện kim loại"
            onPress={() => showAlert('Điểm Quét 2', 'Mâm hợp kim và cụm phanh đã được nhận diện vật liệu PBR.')}
            style={[styles.hotspot, { bottom: Math.round(viewportHeight * 0.24), left: 10 }]}
          />

          <View style={styles.coordinateRow}>
            <CoordinateBadge dark>
              <HUDText>X 0.00 / Y 0.82 / Z -0.60</HUDText>
            </CoordinateBadge>
          </View>

          <View style={styles.instructionCard}>
            <Ionicons name="walk-outline" size={16} color={COLORS.accentLight} style={styles.instructionIcon} />
            <HUDText style={styles.instructionText}>
              Di chuyển đều quanh xe, giữ điện thoại ngang tầm thân xe để camera phủ kín hai bên hông.
            </HUDText>
          </View>
        </CameraViewport>

        <View style={styles.progressCard}>
          <View style={styles.progressTop}>
            <View>
              <AppText variant="micro" style={styles.progressLabel}>
                TIẾN ĐỘ GHI NHẬN
              </AppText>
              <View style={styles.progressValueRow}>
                <AppText style={styles.progressValue}>{scanProgress}%</AppText>
                <View style={[styles.progressBadge, ready ? styles.progressBadgeReady : null]}>
                  <AppText
                    variant="micro"
                    style={[styles.progressBadgeText, ready ? styles.progressBadgeReadyText : null]}
                  >
                    {ready ? 'ĐỦ ĐIỀU KIỆN' : 'CẦN THÊM GÓC'}
                  </AppText>
                </View>
              </View>
            </View>
            <View style={styles.anglesBlock}>
              <AppText variant="metric" style={styles.anglesValue}>
                {capturedAngles}
              </AppText>
              <AppText variant="caption" style={styles.anglesLabel}>
                /{totalAngles} góc chụp
              </AppText>
            </View>
          </View>

          <ProgressBar
            progress={scanProgress}
            height={SIZES.progressBar}
            color={COLORS.accent}
            style={styles.progressBar}
          />
          <AppText variant="caption" style={styles.progressHint}>
            {ready
              ? `Đã đạt ${SCAN_MIN_ANGLES}/${totalAngles} góc (80%). Dữ liệu sẵn sàng để dựng mô hình 3D.`
              : `Cần tối thiểu ${SCAN_MIN_ANGLES}/${totalAngles} góc (80%) để bắt đầu dựng mô hình 3D.`}
          </AppText>
        </View>

        <View style={styles.lensRow}>
          {LENS_OPTIONS.map((lens) => (
            <Chip
              key={lens.id}
              label={lens.label}
              icon={lens.icon}
              active={activeLenses.includes(lens.id)}
              onPress={() => toggleLens(lens.id)}
              style={styles.lensChip}
            />
          ))}
          <Chip
            label="Quét lại"
            icon="refresh-outline"
            active={false}
            onPress={() =>
              showConfirm(
                'Bắt đầu quét lại?',
                `Toàn bộ ${capturedFrames.length} khung hình đã chụp sẽ bị xóa để bắt đầu từ 0/60 góc.`,
                () => dispatch({ type: 'RESET_SCAN' }),
                'Quét lại',
                true
              )
            }
            style={styles.lensChip}
          />
        </View>

        <View style={styles.shutterArea}>
          <View style={styles.shutterSide}>
            <AppText variant="caption" style={styles.shutterSideLabel}>
              AUTO
            </AppText>
            <AppText variant="micro" style={styles.shutterSideValue}>
              1/250s
            </AppText>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Chụp thêm một góc quét"
            onPress={captureFrame}
          >
            <Animated.View style={[styles.shutterOuter, { transform: [{ scale: shutterScale }] }]}>
              <View style={styles.shutterInner}>
                <Ionicons name="camera-outline" size={25} color={COLORS.onPrimary} />
                <AppText style={styles.shutterText}>360°</AppText>
              </View>
            </Animated.View>
          </Pressable>

          <View style={styles.shutterSide}>
            <AppText variant="caption" style={styles.shutterSideLabel}>
              CÒN LẠI
            </AppText>
            <AppText variant="micro" style={styles.shutterSideValue}>
              {Math.max(0, totalAngles - capturedAngles)} góc
            </AppText>
          </View>
        </View>

        <InfoNote
          icon="speedometer-outline"
          text="Mẹo: xoay người theo một vòng tròn khép kín, giữ khoảng cách 2.5m quanh xe để ảnh chụp được rõ nét và đầy đủ."
          style={styles.note}
        />

        {/* Chỉ dùng 1 Pressable (bên trong AppButton): bọc Pressable ngoài gây lỗi <button> lồng <button> trên Web. */}
        <AppButton
          label="Hoàn Tất Quét & Dựng Mô Hình 3D"
          icon="arrow-forward"
          iconPosition="right"
          onPress={handleContinue}
          variant={ready ? 'primary' : 'secondary'}
          useShadow={ready}
          size="lg"
          style={styles.cta}
        />

        <AppText variant="caption" align="center" style={styles.footnote}>
          Ảnh chụp được lưu từng khung • Sau khi quét, bước tiếp theo sẽ dựng mô hình 3D tự động
        </AppText>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.screenPadding, flexGrow: 1 },
  headingRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  headingText: { flex: 1, paddingRight: 10 },
  headingSub: { marginTop: 3, lineHeight: 17 },
  frameCounter: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
    ...SHADOWS.cardStyle,
  },
  frameCounterLabel: { fontSize: 8, color: COLORS.textSecondary },
  frameCounterValue: { fontSize: 15, lineHeight: 19, color: COLORS.primary },
  viewport: { borderWidth: 1, borderColor: 'rgba(31,168,188,0.35)', borderRadius: RADIUS.viewport3D },
  viewportShade: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: '70%',
    backgroundColor: 'rgba(6, 14, 28, 0.26)',
  },
  viewportTop: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 5,
  },
  recDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.error, marginRight: 6 },
  viewportTag: { marginLeft: 4, color: COLORS.onPrimary },
  lastFrame: {
    position: 'absolute',
    right: 12,
    top: 54,
    width: 62,
    height: 48,
    borderRadius: RADIUS.small,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    overflow: 'hidden',
    zIndex: 5,
  },
  lastFrameImage: { width: '100%', height: '100%' },
  scanLine: {
    position: 'absolute',
    left: 22,
    right: 22,
    height: 2,
    backgroundColor: COLORS.teal,
    shadowColor: COLORS.teal,
    shadowOpacity: 0.9,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
    elevation: 4,
    zIndex: 4,
  },
  hotspot: { position: 'absolute', zIndex: 6 },
  coordinateRow: { position: 'absolute', left: 12, top: 58, zIndex: 5 },
  instructionCard: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    zIndex: 5,
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    backgroundColor: COLORS.viewportOverlay,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  instructionIcon: { marginRight: 7, marginTop: 2 },
  instructionText: { flex: 1, fontSize: 10, lineHeight: 15, color: 'rgba(255,255,255,0.88)' },
  progressCard: {
    marginTop: 14,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.creamSand,
    padding: SPACING.cardPadding,
    ...SHADOWS.cardStyle,
  },
  progressTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  progressLabel: { fontSize: 9.5, letterSpacing: 0.8, color: COLORS.textSecondary },
  progressValueRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  progressValue: {
    fontFamily: 'Montserrat_800ExtraBold',
    fontSize: 30,
    lineHeight: 36,
    color: COLORS.accent,
    fontVariant: ['tabular-nums'],
  },
  progressBadge: {
    marginLeft: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.warmCream,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  progressBadgeReady: { backgroundColor: COLORS.successSoft },
  progressBadgeText: { fontSize: 8, color: COLORS.accent, letterSpacing: 0.4 },
  progressBadgeReadyText: { color: COLORS.success },
  anglesBlock: { alignItems: 'flex-end' },
  anglesValue: { fontSize: 19, lineHeight: 23 },
  anglesLabel: { fontSize: 10, marginTop: 1 },
  progressBar: { marginTop: 10 },
  progressHint: { marginTop: 8, fontSize: 10.5, lineHeight: 15 },
  lensRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 14 },
  lensChip: { height: 34 },
  shutterArea: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
    marginBottom: 14,
    paddingHorizontal: 12,
  },
  shutterSide: { alignItems: 'center', width: 70 },
  shutterSideLabel: { fontSize: 8.5, color: COLORS.textSecondary, letterSpacing: 0.5 },
  shutterSideValue: {
    fontSize: 11,
    color: COLORS.textPrimary,
    marginTop: 2,
    fontFamily: 'Inter_700Bold',
    fontVariant: ['tabular-nums'],
  },
  shutterOuter: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 3,
    borderColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    ...SHADOWS.orangeGlowStyle,
  },
  shutterInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 8.5,
    color: COLORS.onPrimary,
    marginTop: 1,
    letterSpacing: 0.5,
  },
  note: { marginBottom: 14 },
  cta: { minHeight: SIZES.finalButton },
  footnote: { marginTop: 8, fontSize: 10, lineHeight: 15 },
});

export default Step2_CameraScanScreen;
