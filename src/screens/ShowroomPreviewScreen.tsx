import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Viewport3DContainer from '../components/viewport/Viewport3DContainer';
import Model3DViewer from '../components/viewport/Model3DViewer';
import { GlassHUD, HUDText } from '../components/viewport/GlassHUD';
import { HotspotPin } from '../components/viewport/HotspotPin';
import AppButton from '../components/ui/AppButton';
import AppText from '../components/ui/AppText';
import { StatusChip } from '../components/ui/Chip';
import Avatar3D from '../components/avatar/Avatar3D';
import { COLORS, GLASS, RADIUS, SHADOWS, SPACING } from '../theme';
import { FLOOR_MATERIALS, MOCK_CARS, SHOWROOM_TEMPLATES } from '../data/mockData';
import type { RootStackParamList } from '../types';
import { useShowroom } from '../store/showroomStore';
import { useProducts } from '../store/productStore';
import { useReceptionist } from '../store/receptionistStore';
import { speakText, stopSpeaking } from '../data/speech';
import { formatPrice } from '../utils/format';
import { buildShowroomShareUrl } from '../utils/shareUrl';
import { normalizeProductInfo } from '../utils/normalizeShowroom';

const HOTSPOT_STYLE = [
  { top: '30%', left: 18 },
  { top: '50%', right: 16 },
  { top: '64%', left: 32 },
] as const;

/**
 * Xem trước showroom hiện tại của doanh nghiệp (Preview nội bộ).
 * - Không truyền params: xem đúng bản nháp/showroom đang tạo ở Step 10.
 * - Truyền { showroomId, name }: xem lại một showroom đã xuất bản trong tab Showroom.
 * Màn hình chỉ đọc state — mọi thao tác chỉnh sửa vẫn phải đi qua 10 bước.
 */
const ShowroomPreviewScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'ShowroomPreview'>>();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { showroom, published } = useShowroom();
  const { products } = useProducts();
  const { getAttachedTo } = useReceptionist();
  const [speaking, setSpeaking] = useState(false);

  const { showroomId, name } = route.params ?? {};
  // Showroom đã xuất bản có snapshot đầy đủ tại thời điểm publish → ưu tiên snapshot
  // để xem lại đúng trạng thái lúc đó; bản nháp hiện tại dùng thẳng state trong store.
  const publishedItem = published.find(
    (item) => (!!showroomId && item.id === showroomId) || (!!name && item.name === name)
  );
  const source = publishedItem?.snapshot ?? showroom;
  const receptionist =
    getAttachedTo(showroomId ?? showroom.id) ??
    getAttachedTo(publishedItem?.sourceShowroomId) ??
    getAttachedTo(publishedItem?.id) ??
    null;

  useEffect(() => () => stopSpeaking(), []);

  // Mục 13: normalize trước khi đọc — bản nháp cũ có thể thiếu segment/features.
  const productInfo = normalizeProductInfo(source.productInfo);
  const displayName = name ?? publishedItem?.name ?? productInfo.name;
  const isLive = !!publishedItem || showroom.status === 'published';
  const template = source.template ?? SHOWROOM_TEMPLATES[0];
  const floorMaterial = source.floorMaterial;
  const lighting = source.lighting;
  const coverCarId = source.coverCarId;
  const car = MOCK_CARS.find((item) => item.id === coverCarId) ?? MOCK_CARS[0];
  const segments = productInfo.segment ?? [];
  const features = productInfo.features ?? [];
  const price = productInfo.price;
  const shareUrl =
    publishedItem?.shareUrl ?? showroom.publishData?.shareUrl ?? buildShowroomShareUrl(showroom.id);
  const viewportHeight = Math.max(260, Math.min(370, Math.round(height * 0.44)));
  const isWide = width > 480;

  // Danh sách sản phẩm 3D đang bày trong showroom. Bản ghi cũ (trước khi có
  // thư viện đa sản phẩm) không có placedProducts → fallback về xe bìa.
  const placedProducts = Array.isArray(source.placedProducts) ? source.placedProducts : [];
  const showcaseItems = placedProducts.map((placement) => {
    const product = products.find((item) => item.id === placement.productId);
    return {
      id: placement.id,
      name: product?.name ?? 'Sản phẩm 3D đã gỡ khỏi thư viện',
      price: product?.price ?? 0,
      footprint: product?.footprint ?? 0,
      segment: product?.segment ?? 'Trưng bày',
      accentColor: product?.accentColor ?? COLORS.metalMid,
      placement,
    };
  });
  const showcaseCount = showcaseItems.length;

  const close = () => {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate('MainTabs', { screen: 'Showroom' });
  };

  const openAR = () =>
    navigation.navigate('ARQuickLook', { name: displayName, showroomId: showroomId ?? showroom.id });

  const infoRows: { label: string; value: string }[] = [
    {
      label: 'Sản phẩm trưng bày',
      value:
        showcaseCount > 0
          ? `${showcaseCount} sản phẩm 3D trong không gian ${source.areaLimit ?? 30}m²`
          : car.name,
    },
    { label: 'Mẫu không gian', value: template.name },
    { label: 'Bố cục', value: source.layout?.name ?? 'Bố cục mặc định' },
    { label: 'Vật liệu sàn', value: floorMaterial?.name ?? 'Cẩm Thạch Trắng' },
    {
      label: 'Ánh sáng',
      value: `${lighting?.luxIntensity ?? 85}% Lux • ${lighting?.colorTemperature ?? 5000}K${
        lighting?.raytracedShadows ? ' • Ray tracing' : ''
      }`,
    },
    { label: 'Tỷ lệ xe', value: `${source.scale ?? 100}%` },
    {
      label: 'Mô hình 3D',
      value: source.model3D?.modelSource === 'reconstructed'
        ? `Dựng từ ảnh thật • ${source.model3D?.accuracy ?? '±0.5mm'}`
        : `Mô hình minh họa • ${source.model3D?.polyCount ?? '2.8M quad'}`,
    },
  ];

  return (
    <View style={styles.root}>
      {/* FLOATING ACTION BAR — cố định ở dưới */}
      <View style={[styles.floatingBar, { paddingBottom: Math.max(insets.bottom, 12) + 6 }]}>
        <Pressable
          accessibilityRole="button"
          onPress={openAR}
          style={({ pressed }) => [styles.fabPrimary, pressed && styles.pressed]}
        >
          <Ionicons name="scan-outline" size={18} color={COLORS.onPrimary} />
          <AppText style={styles.fabPrimaryText}>Mở AR 1:1</AppText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => navigation.navigate('BookingCalendar')}
          style={({ pressed }) => [styles.fabSecondary, pressed && styles.pressed]}
        >
          <Ionicons name="calendar-outline" size={18} color={COLORS.primary} />
          <AppText style={styles.fabSecondaryText}>Đặt lịch</AppText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => navigation.navigate('ShareSheet', { shareUrl })}
          style={({ pressed }) => [styles.fabIcon, pressed && styles.pressed]}
        >
          <Ionicons name="share-social-outline" size={20} color={COLORS.primary} />
        </Pressable>
      </View>

      <View style={[styles.topBar, { paddingTop: insets.top + 6 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Đóng xem trước showroom"
          onPress={close}
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
        >
          <Ionicons name="close" size={19} color={COLORS.textPrimary} />
        </Pressable>
        <View style={styles.topTitleBlock}>
          <AppText variant="micro" style={styles.topEyebrow}>
            XEM TRƯỚC SHOWROOM
          </AppText>
          <AppText variant="cardTitle" numberOfLines={1} style={styles.topTitle}>
            {displayName}
          </AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Chia sẻ showroom"
          onPress={() => navigation.navigate('ShareSheet', { shareUrl })}
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
        >
          <Ionicons name="share-outline" size={18} color={COLORS.textPrimary} />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 28 }]}
      >
        <View style={styles.previewCard}>
          <Viewport3DContainer height={viewportHeight} showGrid gridOpacity={0.85} neon={false}>
            <View style={[StyleSheet.absoluteFill, styles.carSlot]} pointerEvents="box-none">
              <Model3DViewer
                carId={coverCarId}
                modelUri={source.model3D?.modelUri}
                height={viewportHeight - 48}
                autoRotate
              />
            </View>

            <View style={styles.viewportTop}>
              <GlassHUD dark>
                <View style={[styles.statusDot, { backgroundColor: isLive ? COLORS.success : COLORS.accentLight }]} />
                <HUDText style={styles.hudText}>{isLive ? 'SHOWROOM LIVE' : 'BẢN NHÁP'}</HUDText>
              </GlassHUD>
              <GlassHUD dark>
                <Ionicons name="cube-outline" size={11} color={COLORS.teal} />
                <HUDText style={styles.hudText}>
                  {showcaseCount > 0 ? `${showcaseCount} SẢN PHẨM 3D` : '360° / PREVIEW'}
                </HUDText>
              </GlassHUD>
            </View>

            {receptionist ? (
              <View style={styles.receptionistOverlay} pointerEvents="box-none">
                <View style={styles.receptionistMini}>
                  <Avatar3D
                    outfit={receptionist.outfit}
                    size={56}
                    interactive={false}
                    speaking={speaking}
                    showWaveform={false}
                  />
                </View>
                <View style={styles.receptionistCopy}>
                  <HUDText style={styles.receptionistName}>{receptionist.name}</HUDText>
                  <HUDText style={styles.receptionistRole}>TIẾP TÂN ẢO 3D</HUDText>
                </View>
              </View>
            ) : null}

            {receptionist ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  if (speaking) {
                    stopSpeaking();
                    setSpeaking(false);
                    return;
                  }
                  setSpeaking(true);
                  speakText(receptionist.greeting, receptionist.voice, {
                    onDone: () => setSpeaking(false),
                    onError: () => setSpeaking(false),
                  });
                }}
                style={({ pressed }) => [styles.listenPill, pressed && styles.pressed]}
              >
                <Ionicons name={speaking ? 'volume-high-outline' : 'play-outline'} size={12} color={COLORS.onPrimary} />
                <HUDText style={styles.listenText}>{speaking ? 'Đang chào…' : 'Nghe tiếp tân chào'}</HUDText>
              </Pressable>
            ) : null}

            {features.length > 0 ? (
              <View style={styles.hotspotLayer} pointerEvents="box-none">
                {features.slice(0, 3).map((feature, index) => (
                  <View key={feature} style={[styles.hotspotAnchor, HOTSPOT_STYLE[index]]}>
                    <HotspotPin
                      dark
                      placed
                      tone={index === 1 ? 'teal' : 'orange'}
                      label={feature}
                      status="ĐIỂM NHẤN SHOWROOM"
                    />
                  </View>
                ))}
              </View>
            ) : null}

            <View style={styles.viewportBottom}>
              <GlassHUD dark>
                <HUDText style={styles.hudText}>
                  {template.name.toUpperCase()} • {template.category.toUpperCase()}
                </HUDText>
              </GlassHUD>
            </View>
          </Viewport3DContainer>
        </View>

        <View style={styles.noticeCard}>
          <Ionicons
            name={isLive ? 'checkmark-circle-outline' : 'eye-outline'}
            size={16}
            color={isLive ? COLORS.success : COLORS.accent}
          />
          <AppText variant="caption" style={styles.noticeText}>
            {isLive
              ? 'Đây là showroom đã xuất bản — nội dung bên trong là những gì khách hàng thấy qua mã QR AR.'
              : 'Chế độ xem trước nội bộ: doanh nghiệp thấy đúng showroom hiện tại để kiểm tra trước khi xuất bản. Khách hàng chưa nhìn thấy bản nháp này.'}
          </AppText>
        </View>

        {receptionist ? (
          <View style={[styles.card, isWide && styles.cardWide]}>
            <View style={styles.cardHeader}>
              <AppText variant="section" style={styles.cardTitle}>Tiếp tân ảo trong showroom</AppText>
              <StatusChip label="ĐANG HOẠT ĐỘNG" tone="teal" icon="person-outline" />
            </View>
            <AppText variant="cardTitle" style={styles.showroomName}>{receptionist.name}</AppText>
            <AppText variant="caption" style={styles.workshop} numberOfLines={2}>
              “{receptionist.greeting}”
            </AppText>
            <AppText variant="micro" style={styles.receptionistMeta}>
              {receptionist.faq.length} câu FAQ • {receptionist.actions.filter((item) => item.enabled).length} hành động đặc biệt • vị trí ({receptionist.position.x.toFixed(1)}m, {receptionist.position.z.toFixed(1)}m)
            </AppText>
          </View>
        ) : null}

        <View style={[styles.card, isWide && styles.cardWide]}>
          <View style={styles.cardHeader}>
            <AppText variant="section" style={styles.cardTitle}>
              Hồ sơ showroom
            </AppText>
            <StatusChip
              label={isLive ? 'ĐANG LIVE' : 'CHỜ XUẤT BẢN'}
              tone={isLive ? 'success' : 'orange'}
              icon={isLive ? 'radio-button-on' : 'time-outline'}
            />
          </View>
          <AppText variant="cardTitle" style={styles.showroomName}>
            {displayName}
          </AppText>
          <AppText variant="price" style={styles.showroomPrice}>
            {formatPrice(price)}
          </AppText>
          <AppText variant="caption" style={styles.workshop}>
            {productInfo.workshop}
          </AppText>

          <View style={styles.divider} />
          {infoRows.map((row) => (
            <View key={row.label} style={styles.infoRow}>
              <AppText variant="caption" style={styles.infoLabel}>
                {row.label}
              </AppText>
              <AppText variant="caption" style={styles.infoValue} numberOfLines={2}>
                {row.value}
              </AppText>
            </View>
          ))}
        </View>

        {showcaseCount > 0 ? (
          <View style={[styles.card, isWide && styles.cardWide]}>
            <View style={styles.cardHeader}>
              <AppText variant="section" style={styles.cardTitle}>
                Sản phẩm trong showroom
              </AppText>
              <StatusChip
                label={`${showcaseCount} SẢN PHẨM`}
                tone="teal"
                icon="cube-outline"
              />
            </View>
            {showcaseItems.map((item, index) => (
              <View key={item.id} style={styles.showcaseRow}>
                <View
                  style={[styles.showcaseIndex, { borderColor: item.accentColor }]}
                >
                  <AppText variant="micro" style={styles.showcaseIndexText}>
                    {String(index + 1).padStart(2, '0')}
                  </AppText>
                </View>
                <View style={styles.showcaseInfo}>
                  <AppText variant="caption" style={styles.showcaseName} numberOfLines={1}>
                    {item.name}
                  </AppText>
                  <AppText variant="micro" style={styles.showcaseMeta}>
                    {item.segment} • {item.footprint}m² • xoay{' '}
                    {Math.round(item.placement.rotation)}° • tỷ lệ {item.placement.scale}%
                  </AppText>
                </View>
                <AppText variant="caption" style={styles.showcasePrice}>
                  {formatPrice(item.price)}
                </AppText>
              </View>
            ))}
          </View>
        ) : null}

        <View style={[styles.card, isWide && styles.cardWide]}>
          <AppText variant="section" style={styles.cardTitle}>
            Phân khúc & tính năng
          </AppText>
          <View style={styles.tagRow}>
            {segments.map((item) => (
              <View key={`seg-${item}`} style={[styles.tag, styles.tagTeal]}>
                <AppText variant="micro" style={styles.tagTealText}>
                  {item}
                </AppText>
              </View>
            ))}
          </View>
          <View style={styles.tagRow}>
            {features.slice(0, 6).map((item) => (
              <View key={`feature-${item}`} style={[styles.tag, styles.tagOrange]}>
                <AppText variant="micro" style={styles.tagOrangeText}>
                  {item}
                </AppText>
              </View>
            ))}
          </View>
          {!!productInfo.story ? (
            <AppText variant="caption" style={styles.story}>
              {productInfo.story}
            </AppText>
          ) : null}
        </View>

        <AppButton
          label="Mở AR 1:1 — Xem Showroom Tại Hiện Trường"
          icon="scan-outline"
          iconPosition="right"
          size="lg"
          onPress={openAR}
          style={styles.primaryCta}
        />
        <AppButton
          label="Chia Sẻ Mã QR Showroom"
          icon="share-social-outline"
          variant="secondary"
          onPress={() => navigation.navigate('ShareSheet', { shareUrl })}
          style={styles.secondaryCta}
        />
        <AppButton label="Đóng Xem Trước" icon="arrow-back-outline" variant="ghost" onPress={close} style={styles.ghostCta} />
        <AppText variant="caption" align="center" style={styles.footnote}>
          Xem trước không làm thay đổi hồ sơ showroom.
        </AppText>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.screenPadding,
    paddingBottom: 10,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderAlt,
    zIndex: 5,
    ...SHADOWS.hudStyle,
    shadowOpacity: 0.04,
    elevation: 3,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.buttonSmall,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitleBlock: { flex: 1, alignItems: 'center', paddingHorizontal: 8 },
  topEyebrow: { fontSize: 8, letterSpacing: 1, color: COLORS.accent },
  topTitle: { fontSize: 13.5, lineHeight: 18, marginTop: 2 },
  pressed: { opacity: 0.72 },
  content: { padding: SPACING.screenPadding, paddingBottom: 100 },
  previewCard: { marginBottom: 12 },
  carSlot: { alignItems: 'center', justifyContent: 'center', marginTop: -8 },
  viewportTop: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 3,
  },
  hudText: { fontSize: 8.5, marginLeft: 4, color: COLORS.onPrimary },
  statusDot: { width: 5, height: 5, borderRadius: 3, marginRight: 4 },
  viewportBottom: { position: 'absolute', left: 10, bottom: 10, zIndex: 3 },
  hotspotLayer: { ...StyleSheet.absoluteFill, zIndex: 2 },
  hotspotAnchor: { position: 'absolute' },
  noticeCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    marginBottom: 12,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: '#E8CBAE',
    backgroundColor: COLORS.warmCream,
  },
  noticeText: { flex: 1, fontSize: 10.5, lineHeight: 15, color: COLORS.navySlate },
  card: {
    padding: 14,
    marginBottom: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    ...SHADOWS.cardStyle,
  },
  cardWide: { maxWidth: 560, alignSelf: 'center', width: '100%' },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  cardTitle: { fontSize: 15, lineHeight: 20 },
  showroomName: { fontSize: 14, lineHeight: 19 },
  showroomPrice: { fontSize: 17, lineHeight: 22, color: COLORS.primary, marginTop: 3 },
  workshop: { fontSize: 10, marginTop: 2, color: COLORS.textSecondary },
  divider: { height: 1, backgroundColor: COLORS.borderAlt, marginVertical: 10 },
  showcaseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderAlt,
  },
  showcaseIndex: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceSubtle,
  },
  showcaseIndexText: { fontSize: 8, color: COLORS.textSecondary },
  showcaseInfo: { flex: 1, paddingHorizontal: 8 },
  showcaseName: { fontSize: 11, lineHeight: 15 },
  showcaseMeta: { marginTop: 2, fontSize: 8.5, lineHeight: 12 },
  showcasePrice: { fontSize: 10.5, color: COLORS.primary },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 7 },
  infoLabel: { width: 108, fontSize: 10.5, color: COLORS.textSecondary },
  infoValue: { flex: 1, fontSize: 10.5, color: COLORS.textBody },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  tag: {
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    maxWidth: 170,
  },
  tagTeal: { backgroundColor: COLORS.tealSoft, borderColor: '#B4E6EC' },
  tagTealText: { fontSize: 9, color: COLORS.tealDeep },
  tagOrange: { backgroundColor: COLORS.warmCream, borderColor: '#E8CBAE' },
  tagOrangeText: { fontSize: 9, color: COLORS.accent },
  story: { fontSize: 10.5, lineHeight: 16, marginTop: 12, color: COLORS.textBody },
  primaryCta: { marginTop: 4 },
  secondaryCta: { marginTop: 8, borderColor: COLORS.navySlate },
  ghostCta: { marginTop: 8 },
  footnote: { marginTop: 12, fontSize: 9.5, fontStyle: 'italic', color: COLORS.textSecondary },
  floatingBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: SPACING.screenPadding,
    paddingTop: 10,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderAlt,
    ...SHADOWS.ctaBarStyle,
  },
  fabPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 46,
    borderRadius: RADIUS.button,
    backgroundColor: COLORS.primary,
  },
  fabPrimaryText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 13,
    color: COLORS.onPrimary,
    marginLeft: 7,
  },
  fabSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 46,
    borderRadius: RADIUS.button,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
  },
  fabSecondaryText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: COLORS.primary,
    marginLeft: 7,
  },
  fabIcon: {
    width: 46,
    height: 46,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  receptionistOverlay: {
    position: 'absolute',
    left: 10,
    bottom: 38,
    zIndex: 4,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.glassDarkBg,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.glassDarkBorder,
    paddingRight: 10,
  },
  receptionistMini: { width: 46, height: 48, alignItems: 'center', justifyContent: 'center' },
  receptionistCopy: { paddingRight: 2 },
  receptionistName: { fontSize: 9, color: COLORS.onPrimary },
  receptionistRole: { fontSize: 7, letterSpacing: 0.5, color: COLORS.accentLight },
  listenPill: {
    position: 'absolute',
    right: 10,
    bottom: 42,
    zIndex: 4,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.accent,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  listenText: { marginLeft: 4, fontSize: 8.5 },
  receptionistMeta: { marginTop: 6, fontSize: 9, lineHeight: 13, color: COLORS.textSecondary },
});

export default ShowroomPreviewScreen;
