import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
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

type ScanFlowMode = 'scan360' | 'photo';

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

const PHOTO_ANGLES = [
  { id: 'front', label: 'Đầu xe', hint: 'Chụp chính diện đầu xe, lấy trọn đèn và lưới tản nhiệt.' },
  { id: 'rear', label: 'Đuôi xe', hint: 'Chụp chính diện đuôi xe, lấy rõ cụm đèn hậu và logo.' },
  { id: 'left', label: 'Hông trái', hint: 'Đứng cách xe 2.5m, chụp ngang trọn thân bên trái.' },
  { id: 'right', label: 'Hông phải', hint: 'Chụp ngang trọn thân xe bên phải, giữ máy cân bằng.' },
  { id: 'front-34', label: 'Góc 3/4 trước', hint: 'Chụp chéo 45° phía trước để tạo chiều sâu thân xe.' },
  { id: 'rear-34', label: 'Góc 3/4 sau', hint: 'Chụp chéo 45° phía sau để dựng chính xác phần đuôi.' },
  { id: 'wheel', label: 'Mâm & phanh', hint: 'Chụp cận cảnh mâm hợp kim và cụm phanh.' },
  { id: 'cabin', label: 'Nội thất', hint: 'Mở cửa chụp khu vực vô-lăng và bảng điều khiển.' },
] as const;

const MIN_PHOTO_SHOTS = 4;

const Step2_CameraScanScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'Step2_CameraScan360'>>();
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const isLandscape = windowWidth > windowHeight;
  const { showroom, dispatch } = useShowroom();
  const [flowMode, setFlowMode] = useState<ScanFlowMode>(route.params?.initialMode ?? 'scan360');
  const [selectedAngleIndex, setSelectedAngleIndex] = useState(0);
  const [activeLenses, setActiveLenses] = useState<string[]>(['lidar', 'grid']);
  const cameraRef = useRef<CameraViewportHandle | null>(null);
  const scanLine = useRef(new Animated.Value(0)).current;
  const shutterScale = useRef(new Animated.Value(1)).current;

  const { capturedAngles, totalAngles, scanProgress, lidarActive, capturedFrames } = showroom.scanData;
  const lastFrame = capturedFrames.length > 0 ? capturedFrames[capturedFrames.length - 1] : null;
  const scanReady = isScanComplete(showroom);
  const photoCount = capturedFrames.length;
  const photoReady = photoCount >= MIN_PHOTO_SHOTS;
  const activeAngleMeta = PHOTO_ANGLES[selectedAngleIndex] ?? PHOTO_ANGLES[0];
  const recentPhotos = useMemo(() => capturedFrames.slice(-8).reverse(), [capturedFrames]);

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
    if (route.params?.initialMode) {
      setFlowMode(route.params.initialMode);
    }
  }, [route.params?.initialMode]);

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

  const triggerShutterFeedback = () => {
    Animated.sequence([
      Animated.timing(shutterScale, { toValue: 0.9, duration: 90, useNativeDriver: NATIVE_ANIMATION }),
      Animated.timing(shutterScale, { toValue: 1, duration: 130, useNativeDriver: NATIVE_ANIMATION }),
    ]).start();
  };

  const captureScanFrame = async () => {
    if (capturedAngles >= totalAngles) {
      showAlert('Đã Đủ Góc Quét', `Bạn đã ghi nhận đủ ${totalAngles}/${totalAngles} góc. Hãy chuyển sang tạo hình ảnh & mô hình 3D.`);
      return;
    }
    triggerShutterFeedback();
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

  const capturePhotoAngle = async () => {
    triggerShutterFeedback();
    const uri = await cameraRef.current?.capture();
    if (!uri) return;
    dispatch({
      type: 'ADD_CAPTURED_FRAMES',
      frames: [
        {
          id: `photo-${Date.now()}`,
          uri,
          angle: selectedAngleIndex + 1,
          createdAt: new Date().toISOString(),
        },
      ],
    });
    setSelectedAngleIndex((prev) => (prev + 1) % PHOTO_ANGLES.length);
  };

  const handleContinueScan = () => {
    if (!scanReady) {
      showAlert(
        'Chưa Đủ Dữ Liệu Quét',
        `Cần tối thiểu ${SCAN_MIN_ANGLES}/${totalAngles} góc và đạt 80% để tái tạo mô hình. Hiện tại đã ghi nhận ${capturedAngles}/${totalAngles} góc.`
      );
      return;
    }
    navigation.navigate('Step3_AIGenerate3D');
  };

  const handleContinuePhoto = () => {
    if (photoCount === 0) {
      showConfirm(
        'Tạo hình ảnh xe ngay?',
        'Bạn chưa chụp ảnh góc nào. Bạn có muốn dùng chế độ mô phỏng để tạo hình ảnh & mô hình 3D của xe ngay không?',
        () => navigation.navigate('Step3_AIGenerate3D'),
        'Tạo ngay'
      );
      return;
    }
    if (!photoReady) {
      showConfirm(
        'AI bù góc chụp còn thiếu?',
        `Bạn đã chụp ${photoCount}/${MIN_PHOTO_SHOTS} góc khuyến nghị. AI sẽ tự động bù các góc còn thiếu để tạo hình ảnh & mô hình 3D xe mượt mà.`,
        () => navigation.navigate('Step3_AIGenerate3D'),
        'Tiếp tục tạo 3D'
      );
      return;
    }
    navigation.navigate('Step3_AIGenerate3D');
  };

  const isScanFlow = flowMode === 'scan360';

  return (
    <View style={styles.root}>
      <StepHeader
        step={2}
        title={isScanFlow ? 'QUÉT XE 3D 360°' : 'CHỤP HÌNH ẢNH XE'}
        statusLabel={
          isScanFlow
            ? scanReady
              ? 'Đủ góc quét'
              : 'Luồng quét 360°'
            : photoReady
              ? `Đã chụp ${photoCount} ảnh`
              : 'Luồng chụp ảnh'
        }
        statusTone={isScanFlow ? (scanReady ? 'success' : 'orange') : photoReady ? 'success' : 'teal'}
        statusIcon={isScanFlow ? 'scan-outline' : 'camera-outline'}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + SPACING.lg }]}
        keyboardShouldPersistTaps="handled"
      >
        {/* PHÂN CHIA 2 LUỒNG RÕ RÀNG: QUÉT 360° VS CHỤP ẢNH XE */}
        <View style={styles.flowSwitcher}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: isScanFlow }}
            onPress={() => setFlowMode('scan360')}
            style={({ pressed }) => [
              styles.flowCard,
              isScanFlow && styles.flowCardActive,
              pressed && styles.pressed,
            ]}
          >
            <View style={[styles.flowIconWrap, isScanFlow && styles.flowIconWrapActive]}>
              <Ionicons
                name="scan-outline"
                size={18}
                color={isScanFlow ? COLORS.onPrimary : COLORS.primary}
              />
            </View>
            <View style={styles.flowCardText}>
              <AppText
                variant="caption"
                style={[styles.flowCardTitle, isScanFlow && styles.flowCardTitleActive]}
              >
                Luồng 1: Quét 360°
              </AppText>
              <AppText variant="micro" style={styles.flowCardSub} numberOfLines={1}>
                Quét vòng quanh xe bằng LiDAR
              </AppText>
            </View>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: !isScanFlow }}
            onPress={() => setFlowMode('photo')}
            style={({ pressed }) => [
              styles.flowCard,
              !isScanFlow && styles.flowCardActiveTeal,
              pressed && styles.pressed,
            ]}
          >
            <View style={[styles.flowIconWrapTeal, !isScanFlow && styles.flowIconWrapTealActive]}>
              <Ionicons
                name="camera-outline"
                size={18}
                color={!isScanFlow ? COLORS.onPrimary : COLORS.tealDeep}
              />
            </View>
            <View style={styles.flowCardText}>
              <AppText
                variant="caption"
                style={[styles.flowCardTitle, !isScanFlow && styles.flowCardTitleTeal]}
              >
                Luồng 2: Chụp ảnh xe
              </AppText>
              <AppText variant="micro" style={styles.flowCardSub} numberOfLines={1}>
                Chụp từng góc để tạo hình xe
              </AppText>
            </View>
          </Pressable>
        </View>

        {isScanFlow ? (
          /* ==================== LUỒNG 1: QUÉT 3D 360° ==================== */
          <>
            <CameraViewport
              ref={cameraRef}
              height={viewportHeight}
              style={styles.viewport}
            >
              <View style={styles.viewportShade} pointerEvents="none" />

              <View style={styles.viewportTop}>
                <GlassHUD dark>
                  <View style={styles.recDot} />
                  <HUDText>QUÉT 360° LIDAR</HUDText>
                </GlassHUD>
                <GlassHUD dark>
                  <Ionicons name="scan-outline" size={11} color={COLORS.teal} />
                  <HUDText style={styles.viewportTag}>
                    {capturedAngles}/{totalAngles}
                  </HUDText>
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
                  Di chuyển đều quanh xe, giữ điện thoại ngang tầm thân xe để quét phủ kín 360°.
                </HUDText>
              </View>
            </CameraViewport>

            <View style={styles.progressCard}>
              <View style={styles.progressTop}>
                <View>
                  <AppText variant="micro" style={styles.progressLabel}>
                    TIẾN ĐỘ QUÉT 360°
                  </AppText>
                  <View style={styles.progressValueRow}>
                    <AppText style={styles.progressValue}>{scanProgress}%</AppText>
                    <View style={[styles.progressBadge, scanReady ? styles.progressBadgeReady : null]}>
                      <AppText
                        variant="micro"
                        style={[styles.progressBadgeText, scanReady ? styles.progressBadgeReadyText : null]}
                      >
                        {scanReady ? 'ĐỦ ĐIỀU KIỆN' : 'CẦN THÊM GÓC'}
                      </AppText>
                    </View>
                  </View>
                </View>
                <View style={styles.anglesBlock}>
                  <AppText variant="metric" style={styles.anglesValue}>
                    {capturedAngles}
                  </AppText>
                  <AppText variant="caption" style={styles.anglesLabel}>
                    /{totalAngles} góc quét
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
                {scanReady
                  ? `Đã đạt ${SCAN_MIN_ANGLES}/${totalAngles} góc (80%). Sẵn sàng tạo hình ảnh & mô hình 3D của xe.`
                  : `Cần tối thiểu ${SCAN_MIN_ANGLES}/${totalAngles} góc (80%) để hoàn tất quét 360°.`}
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
                accessibilityLabel="Quét thêm một góc"
                onPress={captureScanFrame}
              >
                <Animated.View style={[styles.shutterOuter, { transform: [{ scale: shutterScale }] }]}>
                  <View style={styles.shutterInner}>
                    <Ionicons name="scan-outline" size={25} color={COLORS.onPrimary} />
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
              text="Mẹo quét 360°: xoay người theo vòng tròn khép kín, giữ khoảng cách 2.5m quanh xe để lấy đầy đủ bề mặt sơn và kính."
              style={styles.note}
            />

            <AppButton
              label="Hoàn Tất Quét & Tạo Hình Ảnh Xe 3D"
              icon="arrow-forward"
              iconPosition="right"
              onPress={handleContinueScan}
              variant={scanReady ? 'primary' : 'secondary'}
              useShadow={scanReady}
              size="lg"
              style={styles.cta}
            />
          </>
        ) : (
          /* ==================== LUỒNG 2: CHỤP HÌNH ẢNH XE ==================== */
          <>
            <CameraViewport
              ref={cameraRef}
              height={viewportHeight}
              style={styles.viewportPhoto}
            >
              <View style={styles.viewportTop}>
                <GlassHUD dark>
                  <Ionicons name="camera" size={11} color={COLORS.accentLight} />
                  <HUDText style={styles.viewportTag}>
                    GÓC {selectedAngleIndex + 1}/{PHOTO_ANGLES.length} • {activeAngleMeta.label.toUpperCase()}
                  </HUDText>
                </GlassHUD>
                <GlassHUD dark>
                  <Ionicons name="images-outline" size={11} color={COLORS.teal} />
                  <HUDText style={styles.viewportTag}>{photoCount} ẢNH</HUDText>
                </GlassHUD>
              </View>

              {/* KHUNG CĂN BỐ CỤC CHỤP ẢNH SẠCH */}
              <View style={styles.photoFrameGuide} pointerEvents="none">
                <View style={[styles.frameCorner, styles.cornerTL]} />
                <View style={[styles.frameCorner, styles.cornerTR]} />
                <View style={[styles.frameCorner, styles.cornerBL]} />
                <View style={[styles.frameCorner, styles.cornerBR]} />
              </View>

              {lastFrame ? (
                <View style={styles.lastFrame} pointerEvents="none">
                  <Image source={{ uri: lastFrame.uri }} style={styles.lastFrameImage} />
                </View>
              ) : null}

              <View style={styles.instructionCard}>
                <Ionicons name="camera-outline" size={16} color={COLORS.teal} style={styles.instructionIcon} />
                <HUDText style={styles.instructionText}>{activeAngleMeta.hint}</HUDText>
              </View>
            </CameraViewport>

            {/* CHỌN GÓC CHỤP GỢI Ý */}
            <View style={styles.photoCard}>
              <View style={styles.photoCardHeader}>
                <View>
                  <AppText variant="cardTitle" style={styles.photoCardTitle}>
                    Chọn góc chụp ảnh xe
                  </AppText>
                  <AppText variant="micro" style={styles.photoCardSub}>
                    Đã chụp {photoCount} ảnh • Khuyên dùng từ {MIN_PHOTO_SHOTS} góc trở lên
                  </AppText>
                </View>
                {photoCount > 0 ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() =>
                      showConfirm(
                        'Chụp lại từ đầu?',
                        `Xóa ${photoCount} ảnh vừa chụp để chụp lại bộ ảnh mới?`,
                        () => {
                          dispatch({ type: 'RESET_SCAN' });
                          setSelectedAngleIndex(0);
                        },
                        'Chụp lại',
                        true
                      )
                    }
                    style={({ pressed }) => [styles.photoResetBtn, pressed && styles.pressed]}
                  >
                    <Ionicons name="refresh-outline" size={13} color={COLORS.primary} />
                    <AppText variant="micro" style={styles.photoResetText}>Chụp lại</AppText>
                  </Pressable>
                ) : null}
              </View>

              <View style={styles.angleGrid}>
                {PHOTO_ANGLES.map((angle, idx) => {
                  const active = idx === selectedAngleIndex;
                  const captured = capturedFrames.some((f) => f.angle === idx + 1);
                  return (
                    <Pressable
                      key={angle.id}
                      accessibilityRole="button"
                      onPress={() => setSelectedAngleIndex(idx)}
                      style={({ pressed }) => [
                        styles.angleChip,
                        active && styles.angleChipActive,
                        captured && !active && styles.angleChipDone,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Ionicons
                        name={captured ? 'checkmark-circle' : 'camera-outline'}
                        size={13}
                        color={
                          active
                            ? COLORS.onPrimary
                            : captured
                              ? COLORS.success
                              : COLORS.textSecondary
                        }
                      />
                      <AppText
                        variant="micro"
                        style={[
                          styles.angleChipText,
                          active && styles.angleChipTextActive,
                          captured && !active && styles.angleChipTextDone,
                        ]}
                        numberOfLines={1}
                      >
                        {angle.label}
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>

              <AppButton
                label={`Chụp Ảnh: ${activeAngleMeta.label}`}
                icon="camera"
                variant="accent"
                onPress={capturePhotoAngle}
                style={styles.photoShutterBtn}
              />
            </View>

            {/* BỘ ẢNH XE ĐÃ CHỤP */}
            {recentPhotos.length > 0 ? (
              <View style={styles.galleryCard}>
                <AppText variant="caption" style={styles.galleryTitle}>
                  Ảnh xe đã chụp ({photoCount})
                </AppText>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.galleryRow}
                >
                  {recentPhotos.map((frame) => {
                    const angleName = PHOTO_ANGLES[(frame.angle - 1) % PHOTO_ANGLES.length]?.label ?? `Góc ${frame.angle}`;
                    return (
                      <View key={frame.id} style={styles.galleryItem}>
                        <Image source={{ uri: frame.uri }} style={styles.galleryThumb} />
                        <AppText variant="micro" style={styles.galleryLabel} numberOfLines={1}>
                          {angleName}
                        </AppText>
                      </View>
                    );
                  })}
                </ScrollView>
              </View>
            ) : null}

            <AppButton
              label="Tạo Hình Ảnh & Mô Hình 3D Xe"
              icon="sparkles-outline"
              iconPosition="right"
              onPress={handleContinuePhoto}
              size="lg"
              style={styles.cta}
            />
          </>
        )}

        <AppText variant="caption" align="center" style={styles.footnote}>
          {isScanFlow
            ? 'Dữ liệu quét 360° tự động dựng thành hình ảnh & mô hình 3D của đúng chiếc xe này'
            : 'Bộ ảnh xe chụp xong sẽ được AI tự động tạo hình ảnh studio và mô hình 3D'}
        </AppText>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.screenPadding, flexGrow: 1 },
  flowSwitcher: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  flowCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    ...SHADOWS.cardStyle,
  },
  flowCardActive: {
    borderWidth: 1.8,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.warmCream,
  },
  flowCardActiveTeal: {
    borderWidth: 1.8,
    borderColor: COLORS.tealDeep,
    backgroundColor: COLORS.tealSoft,
  },
  flowIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.warmCream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flowIconWrapActive: { backgroundColor: COLORS.primary },
  flowIconWrapTeal: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flowIconWrapTealActive: { backgroundColor: COLORS.tealDeep },
  flowCardText: { flex: 1 },
  flowCardTitle: { fontSize: 11.5, fontFamily: 'OpenSans_700Bold', color: COLORS.textPrimary },
  flowCardTitleActive: { color: COLORS.primary },
  flowCardTitleTeal: { color: COLORS.tealDeep },
  flowCardSub: { fontSize: 8.8, color: COLORS.textSecondary, marginTop: 1 },
  pressed: { opacity: 0.78 },
  viewport: { borderWidth: 1, borderColor: 'rgba(31,168,188,0.35)', borderRadius: RADIUS.viewport3D },
  viewportPhoto: { borderWidth: 1.5, borderColor: COLORS.tealDeep, borderRadius: RADIUS.viewport3D },
  photoFrameGuide: {
    position: 'absolute',
    top: 56,
    left: 22,
    right: 22,
    bottom: 66,
    zIndex: 4,
  },
  frameCorner: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderColor: 'rgba(255,255,255,0.85)',
  },
  cornerTL: { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 8 },
  cornerTR: { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 8 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 8 },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 8 },
  photoCard: {
    marginTop: 14,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    padding: SPACING.cardPadding,
    ...SHADOWS.cardStyle,
  },
  photoCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  photoCardTitle: { fontSize: 14 },
  photoCardSub: { fontSize: 10, color: COLORS.textSecondary, marginTop: 2 },
  photoResetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.warmCream,
  },
  photoResetText: { fontSize: 10, color: COLORS.primary, fontFamily: 'OpenSans_600SemiBold' },
  angleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  angleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    backgroundColor: COLORS.surfaceSubtle,
  },
  angleChipActive: { backgroundColor: COLORS.tealDeep, borderColor: COLORS.tealDeep },
  angleChipDone: { backgroundColor: COLORS.successSoft, borderColor: '#BFE9D4' },
  angleChipText: { fontSize: 10.5, color: COLORS.textPrimary, fontFamily: 'OpenSans_600SemiBold' },
  angleChipTextActive: { color: COLORS.onPrimary },
  angleChipTextDone: { color: COLORS.success },
  photoShutterBtn: { marginTop: 12 },
  galleryCard: {
    marginTop: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    padding: 12,
    ...SHADOWS.cardStyle,
  },
  galleryTitle: { fontSize: 12, fontFamily: 'OpenSans_700Bold', marginBottom: 8 },
  galleryRow: { gap: 8 },
  galleryItem: {
    width: 78,
    borderRadius: RADIUS.small,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    backgroundColor: COLORS.surfaceSubtle,
  },
  galleryThumb: { width: '100%', height: 56 },
  galleryLabel: { fontSize: 8.5, textAlign: 'center', paddingVertical: 4, color: COLORS.textSecondary },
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
    fontFamily: 'OpenSans_800ExtraBold',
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
    fontFamily: 'OpenSans_700Bold',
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
    fontFamily: 'OpenSans_700Bold',
    fontSize: 8.5,
    color: COLORS.onPrimary,
    marginTop: 1,
    letterSpacing: 0.5,
  },
  note: { marginBottom: 14 },
  cta: { marginTop: 14, minHeight: SIZES.finalButton },
  footnote: { marginTop: 8, fontSize: 10, lineHeight: 15 },
});

export default Step2_CameraScanScreen;
