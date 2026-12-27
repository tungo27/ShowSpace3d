import React, { useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import TabHeading from '../components/navigation/TabHeading';
import Viewport3DContainer from '../components/viewport/Viewport3DContainer';
import Model3DViewer from '../components/viewport/Model3DViewer';
import ScanOrbit from '../components/viewport/ScanOrbit';
import { GlassHUD, HUDText } from '../components/viewport/GlassHUD';
import { CoordinateBadge } from '../components/viewport/HotspotPin';
import AppButton from '../components/ui/AppButton';
import AppText from '../components/ui/AppText';
import { StatusChip } from '../components/ui/Chip';
import ProgressBar from '../components/ui/ProgressBar';
import { InfoNote, StatTile } from '../components/ui/SectionHeading';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme';
import type { RootStackParamList } from '../types/navigation';
import { MOCK_CARS } from '../data/mockData';
import { isScanComplete, SCAN_MIN_ANGLES, useShowroom } from '../store/showroomStore';
import { showAlert } from '../utils/alertHelper';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

/** Web không có native animated module → dùng JS driver để tránh cảnh báo runtime. */
const NATIVE_ANIMATION = Platform.OS !== 'web';

const SCAN_MODES: {
  id: string;
  icon: IconName;
  title: string;
  description: string;
  badge: string;
}[] = [
  {
    id: 'vehicle',
    icon: 'car-sport-outline',
    title: 'Quét toàn thân ô tô',
    description: 'Quét toàn thân xe từ nhiều góc, phủ đều sơn metallic, kính và mâm hợp kim.',
    badge: 'KHUYÊN DÙNG',
  },
  {
    id: 'interior',
    icon: 'cube-outline',
    title: 'Quét nội thất xe',
    description: 'Ghế da, bảng điều khiển và chi tiết nội thất cho hồ sơ 3D.',
    badge: 'PHỔ BIẾN',
  },
  {
    id: 'part',
    icon: 'hardware-chip-outline',
    title: 'Quét phụ tùng rời',
    description: 'Mâm, cản, cụm đèn — tạo asset 3D độc lập cho trang phụ kiện.',
    badge: 'MỚI',
  },
  {
    id: 'floor',
    icon: 'layers-outline',
    title: 'Quét mẫu sàn showroom',
    description: 'Cẩm thạch, bê tông, gỗ sồi — tạo vật liệu sàn cho không gian trưng bày.',
    badge: 'BETA',
  },
];

const AIScanCenterScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { showroom } = useShowroom();
  const scanLine = useRef(new Animated.Value(0)).current;

  const { capturedAngles, totalAngles, scanProgress, lidarActive } = showroom.scanData;
  const scanDone = isScanComplete(showroom);
  const coverCar = MOCK_CARS.find((car) => car.id === showroom.coverCarId) ?? MOCK_CARS[0];

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scanLine, { toValue: 1, duration: 2400, useNativeDriver: NATIVE_ANIMATION }),
        Animated.timing(scanLine, { toValue: 0, duration: 2400, useNativeDriver: NATIVE_ANIMATION }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [scanLine]);

  const translateY = scanLine.interpolate({ inputRange: [0, 1], outputRange: [26, 196] });

  return (
    <View style={styles.root}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <TabHeading
          eyebrow="SPATIAL INTELLIGENCE"
          title="AI Scan Center"
          subtitle="Trung tâm quét và tái tạo mô hình 3D tại HosapiTech Đà Nẵng."
        />

        {/* DARK VIEWPORT PREVIEW */}
        <View style={styles.previewWrap}>
          <Viewport3DContainer
            height={292}
            style={styles.viewport}
            environment="showroom"
            floorColor={showroom.floorMaterial?.swatch}
          >
            <View style={[StyleSheet.absoluteFill, styles.carSlot]}>
              <Model3DViewer
                carId={showroom.coverCarId}
                modelUri={showroom.model3D.modelUri}
                height={272}
                autoRotate={false}
              />
            </View>
            <ScanOrbit active />
            <Animated.View style={[styles.scanLine, { transform: [{ translateY }] }]} pointerEvents="none" />

            <View style={styles.viewportTop}>
              <GlassHUD dark>
                <View style={[styles.liveDot, lidarActive ? styles.dotActive : styles.dotIdle]} />
                <HUDText style={styles.hudText}>{lidarActive ? 'Đang quét' : 'Sẵn sàng'}</HUDText>
              </GlassHUD>
              <GlassHUD dark>
                <Ionicons name="speedometer-outline" size={11} color={COLORS.teal} />
                <HUDText style={styles.hudText}>60 FPS</HUDText>
              </GlassHUD>
            </View>

            <View style={styles.viewportCenterTag}>
              <CoordinateBadge dark>
                <HUDText style={styles.hudText}>{showroom.model3D.accuracy} • 60 FPS</HUDText>
              </CoordinateBadge>
            </View>

            <View style={styles.viewportBottom}>
              <View style={styles.viewportBottomText}>
                <AppText variant="micro" style={styles.viewportLabel}>
                  XE MẪU ĐANG QUÉT
                </AppText>
                <AppText variant="cardTitle" style={styles.viewportName} numberOfLines={1}>
                  {coverCar.name}
                </AppText>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Tiếp tục quét camera 360 độ"
                onPress={() => navigation.navigate('Step2_CameraScan360')}
                style={({ pressed }) => [styles.scanButton, pressed && styles.pressed]}
              >
                <Ionicons name="scan" size={19} color={COLORS.onPrimary} />
              </Pressable>
            </View>
          </Viewport3DContainer>
        </View>

        <View style={styles.chipRow}>
          <StatusChip
            label={lidarActive ? 'CAMERA SẴN SÀNG' : 'CAMERA TẠM DỪNG'}
            tone={lidarActive ? 'teal' : 'neutral'}
            icon="radio-outline"
          />
          <StatusChip label="60 FPS" tone="orange" icon="hardware-chip-outline" />
          <StatusChip label="Chất lượng cao" tone="success" icon="layers-outline" />
        </View>

        {/* PROGRESS FROM STORE */}
        <View style={styles.card}>
          <View style={styles.progressRow}>
            <View style={styles.progressTextBlock}>
              <AppText variant="micro" style={styles.cardEyebrow}>
                TIẾN ĐỘ QUÉT HIỆN TẠI
              </AppText>
              <AppText variant="metric" style={styles.progressValue}>
                {capturedAngles}/{totalAngles} góc
              </AppText>
            </View>
            <View style={styles.progressPercent}>
              <AppText style={styles.progressPercentText}>{scanProgress}%</AppText>
            </View>
          </View>
          <ProgressBar progress={scanProgress} height={8} color={COLORS.teal} style={styles.progressBar} />
          <AppText variant="caption" style={styles.progressHint}>
            {scanDone
              ? `Đã đạt ngưỡng ${SCAN_MIN_ANGLES}/${totalAngles} góc (80%) — có thể chạy tái tạo AI 3D.`
              : `Cần thêm ${Math.max(0, SCAN_MIN_ANGLES - capturedAngles)} góc chụp để đạt ngưỡng ${SCAN_MIN_ANGLES}/${totalAngles} trước khi tái tạo mô hình.`}
          </AppText>
        </View>

        <View style={styles.statsRow}>
          <StatTile value={showroom.model3D.polyCount} label={'Mô hình\n3D'} icon="grid-outline" />
          <StatTile
            value={showroom.model3D.textureResolution}
            label={'Chất lượng\ntexture'}
            icon="layers-outline"
            tone="teal"
          />
          <StatTile value={showroom.model3D.accuracy} label={'Độ chính\nxác'} icon="flash-outline" tone="accent" />
        </View>

        <View style={styles.sectionHeader}>
          <AppText variant="cardTitle">Chế độ quét</AppText>
          <AppText variant="caption">4 chế độ</AppText>
        </View>

        {SCAN_MODES.map((mode) => (
          <Pressable
            key={mode.id}
            accessibilityRole="button"
            onPress={() =>
              showAlert(
                mode.title,
                mode.id === 'vehicle'
                  ? 'Chế độ quét toàn thân ô tô mở camera 360°. Nhấn nút bên dưới để bắt đầu.'
                  : `${mode.description} Chế độ này sẽ mở khi bạn nâng cấp gói Pro.`
              )
            }
            style={({ pressed }) => [styles.cardRow, pressed && styles.pressed]}
          >
            <View style={styles.modeIcon}>
              <Ionicons name={mode.icon} size={20} color={COLORS.primary} />
            </View>
            <View style={styles.modeText}>
              <View style={styles.modeTitleRow}>
                <AppText variant="body" style={styles.modeTitle}>
                  {mode.title}
                </AppText>
                <View style={styles.modeBadge}>
                  <AppText variant="micro" style={styles.modeBadgeText}>
                    {mode.badge}
                  </AppText>
                </View>
              </View>
              <AppText variant="caption" style={styles.modeDesc}>
                {mode.description}
              </AppText>
            </View>
            <Ionicons name="chevron-forward" size={15} color={COLORS.textSecondary} />
          </Pressable>
        ))}

        <InfoNote
          icon="walk-outline"
          text="Giữ điện thoại ngang tầm thân xe, di chuyển chậm quanh xe theo một vòng tròn khép kín. Tránh ánh nắng trực tiếp và luôn giữ khoảng cách 2.5m."
          style={styles.note}
        />

        <AppButton
          label="Luồng 1: Mở Camera Quét 360°"
          icon="scan-circle-outline"
          iconPosition="right"
          size="lg"
          onPress={() => navigation.navigate('Step2_CameraScan360', { initialMode: 'scan360' })}
          style={styles.cta}
        />
        <AppButton
          label="Luồng 2: Chụp Hình Ảnh Xe"
          icon="camera-outline"
          iconPosition="right"
          variant="secondary"
          size="lg"
          onPress={() => navigation.navigate('Step2_CameraScan360', { initialMode: 'photo' })}
          style={styles.ctaSecondary}
        />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingBottom: SPACING.xl + 20 },
  previewWrap: { paddingHorizontal: SPACING.screenPadding },
  viewport: { ...SHADOWS.neonBorderStyle },
  carSlot: { alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  scanLine: {
    position: 'absolute',
    left: 26,
    right: 26,
    height: 2,
    backgroundColor: COLORS.teal,
    shadowColor: COLORS.teal,
    shadowOpacity: 0.9,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
    zIndex: 2,
  },
  viewportTop: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 4,
  },
  hudText: { fontSize: 9, marginLeft: 4, color: COLORS.onPrimary },
  liveDot: { width: 5, height: 5, borderRadius: 3, marginRight: 2 },
  dotActive: { backgroundColor: COLORS.success },
  dotIdle: { backgroundColor: COLORS.accent },
  viewportCenterTag: { position: 'absolute', top: 108, left: 12, zIndex: 4 },
  viewportBottom: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 4,
  },
  viewportBottomText: { flex: 1, paddingRight: 10 },
  viewportLabel: { fontSize: 7.5, color: 'rgba(255,255,255,0.62)', letterSpacing: 0.8 },
  viewportName: { color: COLORS.onPrimary, fontSize: 12.5, lineHeight: 17, marginTop: 2 },
  scanButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.24)',
  },
  chipRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
    marginHorizontal: SPACING.screenPadding,
    marginTop: 10,
  },
  card: {
    marginHorizontal: SPACING.screenPadding,
    marginTop: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    padding: 13,
    ...SHADOWS.cardStyle,
  },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progressTextBlock: { flex: 1 },
  cardEyebrow: { fontSize: 8.5, color: COLORS.textSecondary, letterSpacing: 0.7 },
  progressValue: { fontSize: 19, lineHeight: 24, marginTop: 2 },
  progressPercent: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 3,
    borderColor: COLORS.tealSoft,
    backgroundColor: COLORS.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressPercentText: {
    fontFamily: 'OpenSans_800ExtraBold',
    fontSize: 15,
    color: COLORS.tealDeep,
    fontVariant: ['tabular-nums'],
  },
  progressBar: { marginTop: 9 },
  progressHint: { marginTop: 7, fontSize: 10, lineHeight: 15 },
  statsRow: {
    flexDirection: 'row',
    gap: 7,
    marginHorizontal: SPACING.screenPadding,
    marginTop: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: SPACING.screenPadding,
    marginTop: 16,
    marginBottom: 8,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: SPACING.screenPadding,
    marginBottom: 8,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    padding: 10,
    ...SHADOWS.cardStyle,
  },
  pressed: { opacity: 0.82, transform: [{ scale: 0.995 }] },
  modeIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  modeText: { flex: 1, paddingRight: 6 },
  modeTitleRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  modeTitle: { fontFamily: 'OpenSans_600SemiBold', fontSize: 12.5, lineHeight: 17 },
  modeBadge: {
    marginLeft: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.warmCream,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  modeBadgeText: { fontSize: 7, color: COLORS.accent, letterSpacing: 0.4 },
  modeDesc: { fontSize: 9.5, lineHeight: 13, marginTop: 2 },
  note: { marginHorizontal: SPACING.screenPadding, marginTop: 4 },
  cta: { marginHorizontal: SPACING.screenPadding, marginTop: 14 },
  ctaSecondary: { marginHorizontal: SPACING.screenPadding, marginTop: 10 },
});

export default AIScanCenterScreen;
