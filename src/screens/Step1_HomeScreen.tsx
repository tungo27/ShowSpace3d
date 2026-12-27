import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import HomeHeader from '../components/navigation/HomeHeader';
import Viewport3DContainer from '../components/viewport/Viewport3DContainer';
import MultiCarShowroom3D from '../components/viewport/MultiCarShowroom3D';
import PlacedFurnitureScene from '../components/viewport/PlacedFurnitureScene';
import { getCarStudioImage } from '../data/showroomImages';
import { AppButton, AppText, SectionHeading } from '../components/ui';
import { COLORS, RADIUS, SHADOWS, SIZES, SPACING } from '../theme';
import { BUSINESS_NAME } from '../data/mockData';
import { loadBusinessProfile } from '../data/businessProfile';
import { getAnalyticsSummary } from '../data/analytics';
import { buildShowroomShareUrl } from '../utils/shareUrl';
import type { RootStackParamList } from '../types/navigation';
import { formatCompactNumber, formatPrice } from '../utils/format';
import { showAlert } from '../utils/alertHelper';
import { speakReceptionist, stopReceptionistAudio } from '../data/receptionistAudio';
import { ensureVoiceMatchesAvatar } from '../data/receptionistAvatars';
import { getProductSpeech } from '../data/receptionistI18n';
import { useReceptionist } from '../store/receptionistStore';
import { useShowroom } from '../store/showroomStore';
import { useProducts } from '../store/productStore';

const QUICK_TILES: {
  id: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  tint: string;
  bg: string;
}[] = [
  { id: 'scan', icon: 'scan-circle-outline', label: 'Quét Xe 360°', tint: COLORS.primary, bg: COLORS.warmCream },
  { id: 'library', icon: 'albums-outline', label: 'Kho 3D', tint: COLORS.tealDeep, bg: COLORS.tealSoft },
  { id: 'planner', icon: 'grid-outline', label: 'Sơ Đồ Sàn', tint: COLORS.navySlate, bg: COLORS.surfaceSubtle },
  { id: 'preview', icon: 'eye-outline', label: 'Xem Trước', tint: COLORS.primaryAccent, bg: '#FBEFF3' },
  { id: 'receptionist', icon: 'person-outline', label: 'Tiếp Tân 3D', tint: COLORS.accent, bg: '#FDF3E7' },
  { id: 'bookings', icon: 'calendar-outline', label: 'Lịch Đặt', tint: COLORS.success, bg: COLORS.successSoft },
];

const Step1_HomeScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const { published, showroom } = useShowroom();
  const { products } = useProducts();
  const { getAttachedTo, receptionists } = useReceptionist();
  const [summary, setSummary] = useState({ views: 0, engagement: 0 });
  const [businessName, setBusinessName] = useState(BUSINESS_NAME);

  useEffect(() => {
    let active = true;
    loadBusinessProfile()
      .then((profile) => {
        if (active && profile.businessName) setBusinessName(profile.businessName);
      })
      .catch(() => {});
    getAnalyticsSummary()
      .then((data) => {
        if (active) setSummary({ views: data.views, engagement: data.engagement });
      })
      .catch((error) => console.error('[Home] Lỗi tải analytics:', error));
    return () => {
      active = false;
    };
  }, []);

  const hasShowroom = published.length > 0;
  const stats = useMemo(
    () => [
      { id: 'products', value: String(products.length), label: 'Sản phẩm' },
      { id: 'live', value: String(published.length), label: 'Showroom' },
      { id: 'views', value: formatCompactNumber(summary.views), label: 'Lượt xem' },
    ],
    [products.length, published.length, summary.views]
  );

  const handlePrimaryAction = () => {
    if (hasShowroom) {
      navigation.navigate('ProductScan', { sourceMode: 'scan' });
      return;
    }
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

  const handleAskAboutProduct = (item: { name: string; price: number; segment: string }) => {
    const host =
      getAttachedTo(showroom.id) ??
      getAttachedTo(published[0]?.id) ??
      receptionists.find((entry) => entry.published);
    if (!host) {
      navigation.navigate('ReceptionistBuilder');
      return;
    }
    void speakReceptionist(
      getProductSpeech(item, 'vi', businessName),
      'vi',
      ensureVoiceMatchesAvatar(host.voice, host.avatarId),
      { onError: () => stopReceptionistAudio() },
      host.intonation ?? 'inspiring',
      { businessName }
    );
  };

  const showroomCars = useMemo(() => {
    const placed = (showroom.placedProducts ?? [])
      .map((placement) => {
        const product = products.find((p) => p.id === placement.productId);
        if (!product) return null;
        return {
          id: placement.id,
          carId: product.coverCarId,
          modelUri: product.modelUri,
          rotation: placement.rotation,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
    if (placed.length > 0) return placed;
    if (products.length > 0) {
      return products.slice(0, 5).map((product) => ({
        id: product.id,
        carId: product.coverCarId,
        modelUri: product.modelUri,
      }));
    }
    return [{ id: 'cover', carId: showroom.coverCarId, modelUri: showroom.model3D.modelUri }];
  }, [products, showroom.coverCarId, showroom.model3D.modelUri, showroom.placedProducts]);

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
              'Thông Báo',
              hasShowroom
                ? `Bạn đang có ${published.length} showroom đang mở và ${products.length} sản phẩm tại ${businessName}.`
                : `Chào mừng ${businessName}! Hãy bắt đầu tạo showroom 3D đầu tiên trên ứng dụng ShowSpace.`
            )
          }
        />

        {/* KHUNG KHÔNG GIAN 3D GỘP NHIỀU XE TRONG 1 SHOWROOM */}
        <View style={[styles.heroWrap, isLandscape && styles.heroWrapLandscape]}>
          <Viewport3DContainer
            height={isLandscape ? 236 : 276}
            style={styles.hero}
            showGrid={false}
            neon={false}
            environment="showroom"
            templateCategory={
              showroomCars.length >= 4 ? 'luxury' : (showroom.template?.category ?? 'luxury')
            }
            floorColor={showroom.floorMaterial?.swatch}
            luxIntensity={showroom.lighting?.luxIntensity}
            colorTemperature={showroom.lighting?.colorTemperature}
            raytracedShadows={showroom.lighting?.raytracedShadows}
          >
            {hasShowroom || products.length > 0 ? (
              <>
                <PlacedFurnitureScene
                  items={showroom.furniture.filter((item) => item.id !== 'turntable-4m')}
                  height={isLandscape ? 236 : 276}
                  layer="back"
                />
                <MultiCarShowroom3D
                  cars={showroomCars}
                  height={isLandscape ? 236 : 276}
                  interactive
                />
                <PlacedFurnitureScene
                  items={showroom.furniture.filter((item) => item.id !== 'turntable-4m')}
                  height={isLandscape ? 236 : 276}
                  layer="front"
                />
                <View style={styles.heroCountBadge} pointerEvents="none">
                  <Ionicons name="cube-outline" size={12} color={COLORS.teal} />
                  <AppText variant="micro" style={styles.heroRotateText}>
                    {showroomCars.length} xe 3D trong showroom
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
                  style={({ pressed }) => [styles.heroRotateBtn, pressed && styles.pressed]}
                >
                  <Ionicons name="refresh" size={13} color={COLORS.onPrimary} />
                  <AppText variant="micro" style={styles.heroRotateText}>Xoay 360°</AppText>
                </Pressable>
              </>
            ) : (
              <View style={styles.heroEmptyOverlay}>
                <View style={styles.heroEmptyBadge}>
                  <Ionicons name="sparkles-outline" size={14} color={COLORS.accentLight} />
                  <AppText variant="micro" style={styles.heroEmptyBadgeText}>
                    KHÔNG GIAN TRƯNG BÀY 3D
                  </AppText>
                </View>
                <AppText variant="hero" style={styles.heroEmptyTitle}>
                  Showroom của bạn sẵn sàng đón chiếc xe đầu tiên
                </AppText>
              </View>
            )}
          </Viewport3DContainer>
        </View>

        {/* HÀNH ĐỘNG CHÍNH (tạm ẩn banner thêm xe mới theo yêu cầu) */}
        {false && (
          <View style={[styles.ctaCard, isLandscape && styles.ctaCardLandscape]}>
            <View style={styles.ctaTextBlock}>
              <AppText variant="cardTitle" style={styles.ctaTitle}>
                {hasShowroom ? 'Thêm xe mới vào showroom' : 'Thêm xe mới & Tạo Showroom 3D'}
              </AppText>
              <AppText variant="caption" style={styles.ctaSubtitle}>
                {hasShowroom
                  ? 'Quét 3D 360° hoặc chụp ảnh xe mới để tạo hình ảnh & mô hình 3D bày vào showroom.'
                  : 'Quét 3D 360° hoặc chụp ảnh xe — hệ thống tự tạo hình ảnh & mô hình 3D trưng bày.'}
              </AppText>
            </View>
            <AppButton
              label="Thêm xe mới"
              icon="scan-outline"
              onPress={handlePrimaryAction}
              size="md"
            />
          </View>
        )}

        {/* 3 CHỈ SỐ GỌN TRONG 1 THANH TỐI GIẢN */}
        <View style={[styles.statsBarWrap, isLandscape && styles.statsRowLandscape]}>
          <View style={styles.statsBar}>
            {stats.map((stat, index) => (
              <View
                key={stat.id}
                style={[styles.statCell, index < stats.length - 1 && styles.statCellDivider]}
              >
                <AppText variant="metric" style={styles.statValue}>
                  {stat.value}
                </AppText>
                <AppText variant="caption" style={styles.statLabel}>
                  {stat.label}
                </AppText>
              </View>
            ))}
          </View>
        </View>

        {/* LƯỚI 6 CHỨC NĂNG NHANH — ĐƯỜNG NÉT SẠCH, KHÔNG VIỀN NỀN KIỂU TEMPLATE */}
        <View style={[styles.quickGrid, isLandscape && styles.quickGridLandscape]}>
          {QUICK_TILES.map((tile) => (
            <Pressable
              key={tile.id}
              accessibilityRole="button"
              onPress={() => handleQuickAction(tile.id)}
              style={({ pressed }) => [styles.quickTile, pressed && styles.pressed]}
            >
              <View style={styles.quickIcon}>
                <Ionicons name={tile.icon} size={22} color={tile.tint} />
              </View>
              <AppText variant="caption" style={styles.quickLabel} numberOfLines={1}>
                {tile.label}
              </AppText>
            </Pressable>
          ))}
        </View>

        {/* SẢN PHẨM CỦA DOANH NGHIỆP */}
        <View style={styles.feedHeader}>
          <SectionHeading
            title="Sản Phẩm Của Bạn"
            subtitle={
              products.filter((p) => p.name.trim().length > 0).length > 0
                ? `${products.filter((p) => p.name.trim().length > 0).length} sản phẩm đã tạo trong kho`
                : 'Chưa có sản phẩm nào được tạo'
            }
            actionLabel="Xem tất cả"
            onAction={() => navigation.navigate('MainTabs', { screen: 'MyShowroomList' })}
          />
        </View>

        {products.filter((p) => p.name.trim().length > 0).length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconWrap}>
              <Ionicons name="car-sport-outline" size={28} color={COLORS.primary} />
            </View>
            <AppText variant="cardTitle" style={styles.emptyTitle}>
              Chưa có xe nào trong showroom
            </AppText>
            <AppText variant="caption" align="center" style={styles.emptyDesc}>
              Bạn là doanh nghiệp mới — hãy chụp hoặc tải ảnh chiếc xe đầu tiên để bắt đầu xây dựng showroom riêng.
            </AppText>
            <AppButton
              label="Quét chiếc xe đầu tiên"
              icon="camera-outline"
              variant="secondary"
              fullWidth={false}
              onPress={() => navigation.navigate('Step2_CameraScan360')}
              style={styles.emptyBtn}
            />
          </View>
        ) : (
          products
            .filter((p) => p.name.trim().length > 0 && p.name.trim() !== 'Sản phẩm chưa đặt tên')
            .map((product) => (
            <View key={product.id} style={styles.feedCard}>
              <View style={styles.feedThumbWrap}>
                <Image
                  source={getCarStudioImage(product.coverCarId)}
                  style={styles.feedThumb}
                  resizeMode="cover"
                />
                <View style={styles.feedSegmentTag}>
                  <AppText variant="micro" style={styles.feedSegmentText}>
                    {product.segment || '3D'}
                  </AppText>
                </View>
              </View>

              <View style={styles.feedBody}>
                <AppText variant="cardTitle" style={styles.feedTitle} numberOfLines={1}>
                  {product.name || 'Sản phẩm chưa đặt tên'}
                </AppText>
                <AppText variant="price" style={styles.feedPrice}>
                  {formatPrice(product.price)}
                </AppText>
                <View style={styles.feedActions}>
                  <AppButton
                    label="Xem 3D"
                    icon="cube-outline"
                    size="sm"
                    variant="accent"
                    fullWidth={false}
                    onPress={() => navigation.navigate('ARQuickLook', { name: product.name })}
                    style={styles.feedBtnAR}
                  />
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => handleAskAboutProduct(product)}
                    style={({ pressed }) => [styles.feedBtnGhost, pressed && styles.pressed]}
                  >
                    <Ionicons name="chatbubble-outline" size={14} color={COLORS.primary} />
                    <AppText variant="caption" style={styles.feedBtnGhostText}>Hỏi tiếp tân</AppText>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => navigation.navigate('BookingCalendar')}
                    style={({ pressed }) => [styles.feedBtnGhost, pressed && styles.pressed]}
                  >
                    <Ionicons name="calendar-outline" size={14} color={COLORS.primary} />
                    <AppText variant="caption" style={styles.feedBtnGhostText}>Đặt lịch</AppText>
                  </Pressable>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { flexGrow: 1 },
  heroWrap: { paddingHorizontal: SPACING.screenPadding, marginTop: 4 },
  heroWrapLandscape: { paddingHorizontal: SPACING.screenPadding * 2 },
  hero: { ...SHADOWS.cardStyle },
  heroCar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCountBadge: {
    position: 'absolute',
    left: 12,
    top: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(10, 16, 32, 0.72)',
    zIndex: 10,
  },
  feedThumbWrap: {
    height: 152,
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: COLORS.viewport3DBg,
  },
  feedThumb: {
    width: '100%',
    height: '100%',
  },
  feedSegmentTag: {
    position: 'absolute',
    left: 10,
    top: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(10, 16, 32, 0.74)',
  },
  feedSegmentText: {
    color: COLORS.onPrimary,
    fontSize: 10,
    fontFamily: 'OpenSans_600SemiBold',
  },
  heroRotateBtn: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    zIndex: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(10, 16, 28, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  heroRotateText: { fontSize: 10, color: COLORS.onPrimary, fontFamily: 'OpenSans_600SemiBold' },
  heroEmptyOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: 16,
    backgroundColor: 'rgba(10, 16, 28, 0.34)',
  },
  heroEmptyBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(10, 16, 28, 0.7)',
    marginBottom: 8,
  },
  heroEmptyBadgeText: { fontSize: 9, color: COLORS.accentLight, letterSpacing: 0.6 },
  heroEmptyTitle: { fontSize: 18, lineHeight: 24, color: COLORS.onPrimary },
  ctaCard: {
    marginHorizontal: SPACING.screenPadding,
    marginTop: 14,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    padding: 16,
    gap: 12,
    ...SHADOWS.cardStyle,
  },
  ctaCardLandscape: { marginHorizontal: SPACING.screenPadding * 2 },
  ctaTextBlock: { gap: 4 },
  ctaTitle: { fontSize: 16, lineHeight: 22 },
  ctaSubtitle: { fontSize: 12, lineHeight: 18, color: COLORS.textSecondary },
  statsBarWrap: {
    paddingHorizontal: SPACING.screenPadding,
    marginTop: 14,
  },
  statsRowLandscape: { paddingHorizontal: SPACING.screenPadding * 2 },
  statsBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 12,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
  },
  statCellDivider: {
    borderRightWidth: 1,
    borderRightColor: COLORS.border,
  },
  statValue: { fontSize: 18, lineHeight: 22, color: COLORS.textPrimary },
  statLabel: { marginTop: 2, fontSize: 11, color: COLORS.textSecondary },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
    paddingHorizontal: SPACING.screenPadding,
    marginTop: 12,
  },
  quickGridLandscape: { paddingHorizontal: SPACING.screenPadding * 2 },
  quickTile: {
    width: '31.5%',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 13,
    paddingHorizontal: 6,
  },
  quickIcon: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  quickLabel: { fontSize: 11, color: COLORS.textPrimary, fontFamily: 'OpenSans_600SemiBold' },
  feedHeader: {
    paddingHorizontal: SPACING.screenPadding,
    marginTop: 22,
    marginBottom: 10,
  },
  emptyCard: {
    marginHorizontal: SPACING.screenPadding,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    padding: 24,
    alignItems: 'center',
    ...SHADOWS.cardStyle,
  },
  emptyIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: COLORS.warmCream,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: { fontSize: 15, textAlign: 'center' },
  emptyDesc: { marginTop: 6, fontSize: 12, lineHeight: 18, color: COLORS.textSecondary, maxWidth: 280 },
  emptyBtn: { marginTop: 16, paddingHorizontal: 18 },
  feedCard: {
    marginHorizontal: SPACING.screenPadding,
    marginBottom: 14,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    overflow: 'hidden',
    ...SHADOWS.cardStyle,
  },
  feedScene: { borderRadius: 0, borderWidth: 0 },
  feedBody: { padding: 14 },
  feedTitle: { fontSize: 15, lineHeight: 20 },
  feedPrice: { marginTop: 4, fontSize: 15, color: COLORS.primary },
  feedActions: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  feedBtnAR: { paddingHorizontal: 12 },
  feedBtnGhost: {
    flex: 1,
    height: 36,
    borderRadius: RADIUS.buttonSmall,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceSubtle,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  feedBtnGhostText: { fontSize: 10.5, color: COLORS.primary, fontFamily: 'OpenSans_600SemiBold' },
  pressed: { opacity: 0.78 },
});

export default Step1_HomeScreen;
