import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import HomeHeader from '../components/navigation/HomeHeader';
import Viewport3DContainer from '../components/viewport/Viewport3DContainer';
import CarIllustration from '../components/viewport/CarIllustration';
import Model3DViewer from '../components/viewport/Model3DViewer';
import { GlassHUD, HUDText } from '../components/viewport/GlassHUD';
import { AppButton, AppText, SectionHeading } from '../components/ui';
import { COLORS, RADIUS, SHADOWS, SIZES, SPACING } from '../theme';
import { BUSINESS_NAME, MOCK_CARS } from '../data/mockData';
import { getAnalyticsSummary } from '../data/analytics';
import { buildShowroomShareUrl } from '../utils/shareUrl';
import type { RootStackParamList } from '../types/navigation';
import { formatCompactNumber, formatPrice } from '../utils/format';
import { showAlert } from '../utils/alertHelper';

import { useShowroom } from '../store/showroomStore';

type StatItem = { id: string; icon: React.ComponentProps<typeof Ionicons>['name']; value: string; label: string };

/** Số liệu lấy từ analytics thật trên thiết bị, không phải hằng số mẫu. */
const buildStats = (views: number, engagement: number, liveCount: number): StatItem[] => [
  { id: 'live', icon: 'storefront-outline', value: String(liveCount), label: 'Showroom Đang Hoạt Động' },
  {
    id: 'views',
    icon: 'eye-outline',
    value: formatCompactNumber(views),
    label: 'Lượt Xem',
  },
  {
    id: 'engagement',
    icon: 'trending-up-outline',
    value: `${engagement}%`,
    label: 'Tương Tác',
  },
];

const QUICK_TILES: { id: string; icon: React.ComponentProps<typeof Ionicons>['name']; label: string }[] = [
  { id: 'scan', icon: 'scan-circle-outline', label: 'Quét Xe 360°' },
  { id: 'library', icon: 'albums-outline', label: 'Kho 3D' },
  { id: 'planner', icon: 'grid-outline', label: 'Sơ Đồ Sàn' },
  { id: 'preview', icon: 'eye-outline', label: 'Xem Trước' },
  { id: 'receptionist', icon: 'person-outline', label: 'Tiếp Tân 3D' },
  { id: 'bookings', icon: 'calendar-outline', label: 'Lịch Đặt' },
];

const SEGMENT_COLORS: Record<string, string> = {
  Sedan: '#6E1230',
  'SUV/CUV': '#0B6E7E',
  Electric: '#12805C',
  Coupe: '#A8550F',
  Pickup: '#7A4F1A',
  MPV: '#334E68',
};

const Step1_HomeScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const { published, showroom } = useShowroom();
  const [summary, setSummary] = useState({ views: 0, engagement: 0 });

  useEffect(() => {
    let active = true;
    getAnalyticsSummary()
      .then((data) => {
        if (active) setSummary({ views: data.views, engagement: data.engagement });
      })
      .catch((error) => console.error('[Home] Lỗi tải analytics:', error));
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(
    () => buildStats(summary.views, summary.engagement, published.length),
    [summary, published.length]
  );

  const startNewShowroom = () => {
    navigation.navigate('Step2_CameraScan360');
  };

  const handleQuickAction = (id: string) => {
    if (id === 'scan') {
      navigation.navigate('Step2_CameraScan360');
      return;
    }
    if (id === 'library') {
      navigation.navigate('ProductLibrary');
      return;
    }
    if (id === 'planner') {
      navigation.navigate('ShowroomPlanner');
      return;
    }
    if (id === 'preview') {
      navigation.navigate('ShowroomPreview', {
        name: published[0]?.name ?? showroom.productInfo.name,
        showroomId: published[0]?.id,
      });
      return;
    }
    if (id === 'receptionist') {
      navigation.navigate('ReceptionistBuilder');
      return;
    }
    if (id === 'bookings') {
      navigation.navigate('BookingCalendar');
      return;
    }
    navigation.navigate('ShareSheet', {
      shareUrl: published[0]?.shareUrl ?? buildShowroomShareUrl(showroom.id),
    });
  };

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: SIZES.bottomNavBar + insets.bottom + SPACING.lg },
        ]}
      >
        <HomeHeader
          onBellPress={() =>
            showAlert(
              'Thông Báo ShowSpace',
              `Bạn đang có ${published.length} showroom đã xuất bản và 1 bản nháp được lưu tự động tại ${BUSINESS_NAME}.`
            )
          }
        />

        <View style={[styles.heroWrap, isLandscape && styles.heroWrapLandscape]}>
          <Viewport3DContainer height={isLandscape ? 180 : 224} style={styles.hero} showGrid gridOpacity={0.85} neon>
            <View style={styles.heroShade} pointerEvents="none" />

            <View style={styles.heroTopRow}>
              <GlassHUD dark>
                <View style={styles.heroTealDot} />
                <HUDText>Showroom 3D</HUDText>
              </GlassHUD>
              <GlassHUD dark>
                <View style={styles.heroOrangeDot} />
                <HUDText>
                  {(showroom.placedProducts?.length ?? 0) > 0
                    ? `${showroom.placedProducts.length} sản phẩm 3D`
                    : 'Mượt mà'}
                </HUDText>
              </GlassHUD>
            </View>

            <View style={styles.heroCar}>
              <Model3DViewer
                carId={showroom.coverCarId}
                modelUri={showroom.model3D.modelUri}
                height={150}
                style={{ width: 320 }}
              />
            </View>

            <View style={styles.heroCopy}>
              <AppText variant="hero" style={styles.heroHeadline}>
                Showroom Ô Tô 3D Cao Cấp
              </AppText>
              <AppText variant="caption" style={styles.heroSubtitle}>
                Quét xe, dựng mô hình 3D và chia sẻ trải nghiệm thực tế ảo qua mã QR.
              </AppText>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Xem thử showroom 360 độ"
              onPress={() =>
                navigation.navigate('ARQuickLook', {
                  name: published[0]?.name ?? showroom.productInfo?.name ?? 'Showroom 3D',
                })
              }
              style={({ pressed }) => [styles.heroRotate, pressed && styles.pressed]}
            >
              <Ionicons name="refresh" size={14} color={COLORS.onPrimary} />
              <HUDText style={styles.heroRotateText}>Xoay 360°</HUDText>
            </Pressable>
          </Viewport3DContainer>
        </View>

        <View style={[styles.ctaCard, isLandscape && styles.ctaCardLandscape]}>
          <View style={styles.ctaIcon}>
            <Ionicons name="scan-circle-outline" size={23} color={COLORS.primary} />
            <View style={styles.ctaIconDot} />
          </View>
          <View style={styles.ctaTextBlock}>
            <AppText variant="cardTitle" style={styles.ctaTitle}>
              Tạo Showroom Mới
            </AppText>
            <AppText variant="caption" style={styles.ctaSubtitle}>
              10 bước từ quét xe đến xuất bản showroom 3D cho doanh nghiệp.
            </AppText>
          </View>
          <AppButton
            label="Bắt Đầu"
            icon="add-circle-outline"
            onPress={startNewShowroom}
            size="md"
            style={styles.ctaButton}
          />
        </View>

        <View style={[styles.statsRow, isLandscape && styles.statsRowLandscape]}>
          {stats.map((stat) => (
            <View key={stat.id} style={styles.statCard}>
              <Ionicons name={stat.icon} size={18} color={COLORS.primary} />
              <AppText variant="metric" style={styles.statValue}>
                {stat.value}
              </AppText>
              <AppText variant="caption" align="center" style={styles.statLabel}>
                {stat.label}
              </AppText>
            </View>
          ))}
        </View>

        {published.length > 0 ? (
          <View style={[styles.liveRow, isLandscape && styles.liveRowLandscape]}>
            <View style={styles.livePillWrap}>
              <View style={styles.livePulse} />
              <AppText style={styles.livePillText}>{published.length} SHOWROOM ĐANG LIVE</AppText>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => navigation.navigate('MainTabs', { screen: 'MyShowroomList' })}
              style={({ pressed }) => [styles.liveViewAll, pressed && styles.pressed]}
            >
              <AppText style={styles.liveViewAllText}>Xem tất cả</AppText>
              <Ionicons name="chevron-forward" size={13} color={COLORS.primary} />
            </Pressable>
          </View>
        ) : null}

        <View style={[styles.quickRow, isLandscape && styles.quickRowLandscape]}>
          {QUICK_TILES.map((tile) => (
            <Pressable
              key={tile.id}
              accessibilityRole="button"
              onPress={() => handleQuickAction(tile.id)}
              style={({ pressed }) => [styles.quickTile, isLandscape && styles.quickTileLandscape, pressed && styles.quickPressed]}
            >
              <View style={styles.quickIcon}>
                <Ionicons name={tile.icon} size={20} color={COLORS.primary} />
              </View>
              <AppText variant="caption" style={styles.quickLabel}>
                {tile.label}
              </AppText>
            </Pressable>
          ))}
        </View>

        <View style={styles.feedHeader}>
          <SectionHeading
            title="Xe Trưng Bày Nổi Bật"
            subtitle={`${MOCK_CARS.length} mẫu xe đã dựng showroom 3D tại ${BUSINESS_NAME}.`}
            actionLabel="Xem tất cả"
            onAction={() => navigation.navigate('MainTabs', { screen: 'MyShowroomList' })}
          />
        </View>

        {MOCK_CARS.map((car, index) => (
          <View key={car.id} style={[styles.feedCard, isLandscape && styles.feedCardLandscape]}>
            <Viewport3DContainer height={isLandscape ? 160 : 148} style={styles.feedScene} showGrid gridOpacity={0.6} neon>
              <View style={styles.feedCar}>
                <CarIllustration
                  width={260}
                  height={120}
                  bodyColor={car.accentColor}
                  accentColor={index === 0 ? COLORS.accentLight : index === 1 ? COLORS.metalLight : index === 2 ? COLORS.teal : '#C0392B'}
                  reflection
                />
              </View>
              <View style={styles.feedSceneTop}>
                <View style={[styles.segmentBadge, { backgroundColor: SEGMENT_COLORS[car.segment] ?? COLORS.primary }]}>
                  <AppText style={styles.segmentBadgeText}>{car.segment}</AppText>
                </View>
                <GlassHUD dark>
                  <View style={styles.liveDotSmall} />
                  <HUDText>Showroom Live</HUDText>
                </GlassHUD>
              </View>
              <View style={styles.feedSceneBottom}>
                <GlassHUD dark>
                  <Ionicons name="cube-outline" size={10} color={COLORS.teal} />
                  <HUDText style={styles.feedHudText}>3D · 360° · AR</HUDText>
                </GlassHUD>
              </View>
            </Viewport3DContainer>

            <View style={styles.feedBody}>
              <View style={styles.feedTitleRow}>
                <AppText variant="cardTitle" style={styles.feedTitle} numberOfLines={2}>
                  {car.name}
                </AppText>
                <Ionicons name="chevron-forward" size={16} color={COLORS.textSecondary} />
              </View>
              <AppText variant="price" style={styles.feedPrice}>
                {formatPrice(car.price)}
              </AppText>
              <AppText variant="caption" style={styles.feedSpecs}>
                {car.specs}
              </AppText>
              <View style={styles.feedActions}>
                <AppButton
                  label="Xem 3D"
                  icon="cube-outline"
                  iconPosition="right"
                  size="sm"
                  variant="accent"
                  fullWidth={false}
                  onPress={() => navigation.navigate('ARQuickLook', { name: car.name })}
                  style={styles.feedBtnAR}
                />
                <Pressable
                  accessibilityRole="button"
                  onPress={() => navigation.navigate('BookingCalendar')}
                  style={({ pressed }) => [styles.feedBtnBook, pressed && styles.pressed]}
                >
                  <Ionicons name="calendar-outline" size={14} color={COLORS.primary} />
                  <AppText style={styles.feedBtnBookText}>Đặt lịch</AppText>
                </Pressable>
              </View>
            </View>
          </View>
        ))}

        <View style={styles.footerCard}>
          <View style={styles.footerMark}>
            <Ionicons name="shield-checkmark-outline" size={18} color={COLORS.tealDeep} />
          </View>
          <View style={styles.footerText}>
            <AppText variant="cardTitle" style={styles.footerTitle}>
              ShowSpace Đã Xác Thực
            </AppText>
            <AppText variant="caption">
              Hồ sơ 3D được xác thực tỷ lệ 1:1 tại {BUSINESS_NAME}.
            </AppText>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { flexGrow: 1 },
  heroWrap: { paddingHorizontal: SPACING.screenPadding, marginTop: 2 },
  heroWrapLandscape: { paddingHorizontal: SPACING.screenPadding * 2 },
  hero: { borderWidth: 1 },
  heroShade: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: '76%',
    backgroundColor: 'rgba(6, 14, 28, 0.62)',
  },
  heroTopRow: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 3,
  },
  heroTealDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.teal, marginRight: 6 },
  heroOrangeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.accent, marginRight: 6 },
  heroCar: { position: 'absolute', right: -22, bottom: -8, opacity: 0.96 },
  heroCopy: { position: 'absolute', left: 16, right: 56, bottom: 54, zIndex: 2 },
  heroHeadline: { color: COLORS.onPrimary, fontSize: 22, lineHeight: 27 },
  heroSubtitle: { marginTop: 6, color: 'rgba(255,255,255,0.82)', fontSize: 11, lineHeight: 16 },
  heroRotate: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    zIndex: 3,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.viewportOverlay,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  heroRotateText: { marginLeft: 5, fontSize: 9.5, color: COLORS.onPrimary },
  pressed: { opacity: 0.82 },
  ctaCard: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: SPACING.screenPadding,
    marginTop: 14,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    padding: SPACING.cardPadding,
    ...SHADOWS.cardStyle,
  },
  ctaCardLandscape: { marginHorizontal: SPACING.screenPadding * 2 },
  ctaIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: COLORS.warmCream,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },
  ctaIconDot: {
    position: 'absolute',
    right: 8,
    top: 8,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.accent,
  },
  ctaTextBlock: { flex: 1, minWidth: 210 },
  ctaTitleRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  ctaTitle: { fontSize: 14.5, lineHeight: 19, marginRight: 6 },
  versionChip: {
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  versionText: { fontSize: 8.5, color: COLORS.textSecondary },
  ctaSubtitle: { marginTop: 4, lineHeight: 16, fontSize: 11 },
  ctaButton: { marginTop: 12, flexGrow: 1 },
  statsRow: {
    flexDirection: 'row',
    gap: SPACING.itemGap,
    marginHorizontal: SPACING.screenPadding,
    marginTop: 12,
  },
  statsRowLandscape: { marginHorizontal: SPACING.screenPadding * 2 },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    paddingVertical: 10,
    alignItems: 'center',
    ...SHADOWS.cardStyle,
  },
  statValue: { fontSize: 17, lineHeight: 21, marginTop: 3 },
  statLabel: { fontSize: 9, lineHeight: 13, marginTop: 1 },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.itemGap,
    marginHorizontal: SPACING.screenPadding,
    marginTop: 12,
  },
  quickRowLandscape: { marginHorizontal: SPACING.screenPadding * 2 },
  liveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: SPACING.screenPadding,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: COLORS.successSoft,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: '#BFE9D4',
  },
  liveRowLandscape: { marginHorizontal: SPACING.screenPadding * 2 },
  livePillWrap: { flexDirection: 'row', alignItems: 'center' },
  livePulse: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.success,
    marginRight: 7,
  },
  livePillText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 10,
    color: COLORS.success,
    letterSpacing: 0.4,
  },
  liveViewAll: { flexDirection: 'row', alignItems: 'center' },
  liveViewAllText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10.5,
    color: COLORS.primary,
    marginRight: 2,
  },
  quickTile: {
    width: '31%',
    minWidth: 96,
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: RADIUS.button,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    minHeight: 92,
  },
  quickTileLandscape: { minHeight: 72 },
  quickPressed: { backgroundColor: COLORS.warmCream, transform: [{ scale: 0.98 }] },
  quickIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 7,
  },
  quickLabel: {
    fontSize: 10,
    lineHeight: 14,
    color: COLORS.textPrimary,
    fontFamily: 'Inter_600SemiBold',
  },
  feedHeader: { marginHorizontal: SPACING.screenPadding, marginTop: SPACING.sectionGap },
  feedCard: {
    marginHorizontal: SPACING.screenPadding,
    marginBottom: 14,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.creamSand,
    overflow: 'hidden',
    ...SHADOWS.cardStyle,
  },
  feedCardLandscape: { marginHorizontal: SPACING.screenPadding * 2, flexDirection: 'row' },
  feedScene: { borderWidth: 0 },
  feedCar: { position: 'absolute', left: 32, bottom: -4 },
  feedSceneTop: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  feedSceneBottom: { position: 'absolute', left: 10, bottom: 10 },
  feedHudText: { marginLeft: 4 },
  segmentBadge: {
    borderRadius: RADIUS.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  segmentBadgeText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 9,
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  liveDotSmall: { width: 5, height: 5, borderRadius: 3, backgroundColor: COLORS.success, marginRight: 5 },
  feedBody: { padding: SPACING.cardPadding },
  feedTitleRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  feedTitle: { flex: 1, fontSize: 15.5, lineHeight: 21, paddingRight: 4 },
  feedPrice: { marginTop: 5, fontSize: 19, color: COLORS.primary },
  feedSpecs: { marginTop: 4, color: COLORS.textSecondary },
  feedActions: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  feedBtnAR: { height: 36 },
  feedBtnBook: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 36,
    paddingHorizontal: 12,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
  },
  feedBtnBookText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    color: COLORS.primary,
    marginLeft: 5,
  },
  footerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: SPACING.screenPadding,
    marginTop: 6,
    padding: SPACING.cardPadding,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.tealSoft,
    borderWidth: 1,
    borderColor: '#B4E6EC',
  },
  footerMark: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  footerText: { flex: 1 },
  footerTitle: { fontSize: 13, lineHeight: 18, marginBottom: 2 },
});

export default Step1_HomeScreen;
