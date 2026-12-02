import React, { useEffect, useMemo } from 'react';
import { Platform, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import StepHeader from '../components/navigation/StepHeader';
import Viewport3DContainer from '../components/viewport/Viewport3DContainer';
import Model3DViewer from '../components/viewport/Model3DViewer';
import { GlassHUD, HUDText } from '../components/viewport/GlassHUD';
import QRCodeReal from '../components/viewport/QRCodeReal';
import { recordAnalyticsEvent } from '../data/analytics';
import AppButton from '../components/ui/AppButton';
import AppText from '../components/ui/AppText';
import { StatusChip } from '../components/ui/Chip';
import { GlassPill } from '../components/ui/ProgressBar';
import { InfoNote, StatTile } from '../components/ui/SectionHeading';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme';
import type { RootStackParamList } from '../types/navigation';
import { MOCK_CARS } from '../data/mockData';
import {
  isProcessingComplete,
  isProductInfoValid,
  isPublished,
  isScanComplete,
  useShowroom,
} from '../store/showroomStore';
import { formatPrice } from '../utils/format';
import { showAlert, showConfirm } from '../utils/alertHelper';
import { buildShowroomShareUrl } from '../utils/shareUrl';
import { normalizeProductInfo } from '../utils/normalizeShowroom';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const QUICK_SHARES: {
  id: string;
  label: string;
  icon?: IconName;
  text?: string;
  tint: string;
}[] = [
  { id: 'facebook', label: 'Facebook', icon: 'logo-facebook', tint: '#1877F2' },
  { id: 'zalo', label: 'Zalo', text: 'Z', tint: '#0A84FF' },
  { id: 'story', label: 'Story', icon: 'aperture-outline', tint: COLORS.primaryAccent },
  { id: 'tiktok', label: 'TikTok', text: 'T', tint: COLORS.navySlate },
  { id: 'embed', label: 'Embed', icon: 'code-slash-outline', tint: COLORS.tealDeep },
];

const MiniTag = ({ label, tone = 'neutral' }: { label: string; tone?: 'neutral' | 'teal' | 'orange' }) => {
  const palette =
    tone === 'teal'
      ? { bg: COLORS.tealSoft, fg: COLORS.tealDeep, border: '#B4E6EC' }
      : tone === 'orange'
      ? { bg: COLORS.warmCream, fg: COLORS.accent, border: '#E8CBAE' }
      : { bg: COLORS.surfaceSubtle, fg: COLORS.navySlate, border: COLORS.border };
  return (
    <View style={[styles.miniTag, { backgroundColor: palette.bg, borderColor: palette.border }]}>
      <AppText variant="micro" style={[styles.miniTagText, { color: palette.fg }]} numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
};

const Step10_PublishScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { showroom, dispatch, published } = useShowroom();
  // Dữ liệu cũ từ storage có thể thiếu segment/features → normalize trước khi render.
  const productInfo = normalizeProductInfo(showroom.productInfo);

  const isLive = isPublished(showroom);
  const publishData = showroom.publishData;

  useEffect(() => {
    if (isLive) void recordAnalyticsEvent('qr', showroom.id);
  }, [isLive, showroom.id]);
  const shareUrl = publishData?.shareUrl ?? buildShowroomShareUrl(showroom.id);
  const coverCar = MOCK_CARS.find((car) => car.id === showroom.coverCarId) ?? MOCK_CARS[0];
  const carAccent = showroom.template?.category === 'cyber' ? COLORS.teal : COLORS.accent;

  const checklist = useMemo(
    () => [
      { label: 'Quét camera 360° (tối thiểu 48/60 góc)', done: isScanComplete(showroom) },
      { label: 'AI tái tạo mô hình 3D', done: isProcessingComplete(showroom) },
      { label: 'Mẫu không gian trưng bày', done: showroom.template !== null },
      { label: 'Bố cục thông minh', done: showroom.layout !== null },
      { label: 'Tỷ lệ xe 50% – 150%', done: showroom.scale >= 50 && showroom.scale <= 150 },
      { label: 'Hồ sơ sản phẩm & phân khúc', done: isProductInfoValid(showroom) },
      { label: 'Ánh sáng & vật liệu sàn', done: showroom.lighting.luxIntensity > 0 },
    ],
    [showroom]
  );

  const readyToPublish = checklist.every((item) => item.done);
  const doneCount = checklist.filter((item) => item.done).length;

  const handlePublish = () => {
    if (!readyToPublish) {
      showAlert(
        'Chưa đủ điều kiện xuất bản',
        'Vui lòng hoàn tất các bước bắt buộc trước khi xuất bản showroom.'
      );
      return;
    }
    showConfirm(
      'Xuất bản showroom?',
      `Showroom “${productInfo.name}” sẽ được công khai qua mã QR AR. Sau khi xuất bản không thể hoàn tác hay chỉnh sửa hồ sơ này.`,
      () => dispatch({ type: 'PUBLISH' }),
      'Xuất bản ngay'
    );
  };

  const handleCopyLink = async () => {
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        showAlert('Đã sao chép liên kết', `Liên kết showroom AR:\n${shareUrl}`);
        return;
      } catch (error) {
        console.error('[Step10] Clipboard Web lỗi:', error);
      }
    }
    try {
      await Share.share({ title: 'Showroom 3D', message: shareUrl, url: shareUrl });
    } catch (error) {
      console.error('[Step10] Lỗi chia sẻ liên kết:', error);
      showAlert('Liên kết showroom AR', shareUrl);
    }
  };

  /** Preview nội bộ: xem lại đúng showroom hiện tại trước khi xuất bản (không làm đổi state). */
  const handlePreview = () => navigation.navigate('ShowroomPreview');

  const handleQuickShare = () => {
    navigation.navigate('ShareSheet', { shareUrl });
  };

  /* ==================== TRƯỚC XUẤT BẢN ==================== */
  if (!isLive) {
    return (
      <View style={styles.root}>
        <StepHeader
          step={10}
          title="KIỂM TRA & XUẤT BẢN AR"
          statusLabel="READY TO PUBLISH"
          statusTone={readyToPublish ? 'success' : 'neutral'}
          statusIcon={readyToPublish ? 'checkmark-circle-outline' : 'alert-circle-outline'}
          hideBack
        />

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <Viewport3DContainer height={198} style={styles.previewViewport}>
            <View style={[StyleSheet.absoluteFill, styles.carSlot]}>
              <Model3DViewer
                carId={showroom.coverCarId}
                modelUri={showroom.model3D.modelUri}
                height={182}
                autoRotate={false}
              />
            </View>
            <View style={styles.viewportTop}>
              <GlassHUD dark>
                <View style={styles.liveDot} />
                <HUDText style={styles.hudText}>SHOWROOM SẴN SÀNG</HUDText>
              </GlassHUD>
              <GlassHUD dark>
                <Ionicons name="cube-outline" size={11} color={COLORS.teal} />
                <HUDText style={styles.hudText}>360° / AR</HUDText>
              </GlassHUD>
            </View>
            <View style={styles.viewportBottom}>
              <AppText variant="micro" style={styles.viewportEyebrow}>
                {coverCar.name}
              </AppText>
              <AppText variant="caption" style={styles.viewportMeta}>
                {showroom.template?.name ?? 'Showroom Atelier'} • {productInfo.workshop}
              </AppText>
            </View>
          </Viewport3DContainer>

          <View style={styles.nameRow}>
            <View style={styles.nameTextBlock}>
              <AppText variant="cardTitle" style={styles.productName} numberOfLines={2}>
                {productInfo.name}
              </AppText>
              <AppText variant="price" style={styles.productPrice}>
                {formatPrice(productInfo.price)}
              </AppText>
            </View>
            <StatusChip
              label={productInfo.negotiable ? 'CÓ THỂ THƯƠNG LƯỢNG' : 'GIÁ NIÊM YẾT'}
              tone="orange"
              icon="pricetag-outline"
            />
          </View>

          <View style={styles.card}>
            <AppText variant="micro" style={styles.cardEyebrow}>
              HỒ SƠ ĐÃ CHUẨN BỊ
            </AppText>
            <AppText variant="caption" style={styles.cardHint}>
              Phân khúc: {productInfo.segment.join(', ') || 'Chưa chọn'}
            </AppText>
            <View style={styles.tagRow}>
              {productInfo.segment.map((item) => (
                <MiniTag key={item} label={item} tone="teal" />
              ))}
            </View>
            <AppText variant="caption" style={styles.cardHint}>
              Tính năng nổi bật
            </AppText>
            <View style={styles.tagRow}>
              {productInfo.features.slice(0, 4).map((item) => (
                <MiniTag key={item} label={item} tone="orange" />
              ))}
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <AppText variant="cardTitle">Kiểm tra trước khi xuất bản</AppText>
              <StatusChip
                label={`${doneCount}/${checklist.length}`}
                tone={readyToPublish ? 'success' : 'orange'}
                icon={readyToPublish ? 'checkmark-circle-outline' : 'time-outline'}
              />
            </View>
            {checklist.map((item) => (
              <View key={item.label} style={styles.checkRow}>
                <View style={[styles.checkIcon, item.done ? styles.checkIconDone : styles.checkIconIdle]}>
                  <Ionicons
                    name={item.done ? 'checkmark' : 'ellipse-outline'}
                    size={11}
                    color={item.done ? COLORS.success : COLORS.textSecondary}
                  />
                </View>
                <AppText
                  variant="caption"
                  style={[styles.checkLabel, { color: item.done ? COLORS.textBody : COLORS.textSecondary }]}
                >
                  {item.label}
                </AppText>
                <AppText
                  variant="micro"
                  style={[styles.checkStatus, { color: item.done ? COLORS.success : COLORS.textSecondary }]}
                >
                  {item.done ? 'XONG' : 'THIẾU'}
                </AppText>
              </View>
            ))}
          </View>

          <View style={styles.card}>
            <AppText variant="micro" style={styles.cardEyebrow}>
              THÔNG SỐ DỰ KIẾN SAU XUẤT BẢN
            </AppText>
            <View style={styles.specRow}>
              <View style={styles.specItem}>
                <Ionicons name="cloud-download-outline" size={15} color={COLORS.primary} />
                <AppText variant="metric" style={styles.specValue}>
                  1.2s
                </AppText>
                <AppText variant="micro" style={styles.specLabel}>
                  Thời gian tải
                </AppText>
              </View>
              <View style={styles.specItem}>
                <Ionicons name="flash-outline" size={15} color={COLORS.tealDeep} />
                <AppText variant="metric" style={styles.specValue}>
                  60 FPS
                </AppText>
                <AppText variant="micro" style={styles.specLabel}>
                  Khung hình
                </AppText>
              </View>
              <View style={styles.specItem}>
                <Ionicons name="document-outline" size={15} color={COLORS.accent} />
                <AppText variant="metric" style={styles.specValue}>
                  8.5 MB
                </AppText>
                <AppText variant="micro" style={styles.specLabel}>
                  USDZ + SceneViewer
                </AppText>
              </View>
            </View>
          </View>

          <InfoNote
            icon="lock-closed-outline"
            tone="cream"
            text="Xuất bản là thao tác cuối cùng: mã QR và liên kết AR được khóa cố định cho hồ sơ này. Sau khi xuất bản không thể hoàn tác hay chỉnh sửa; mọi thay đổi cần tạo showroom mới."
            style={styles.note}
          />

          <AppButton
            label="Xem Trước Showroom Hiện Tại"
            icon="eye-outline"
            iconPosition="right"
            size="md"
            variant="secondary"
            onPress={handlePreview}
            style={styles.previewCta}
          />
          <AppButton
            label="Xuất Bản Showroom & Tạo Mã QR"
            icon="rocket-outline"
            iconPosition="right"
            size="lg"
            disabled={!readyToPublish}
            onPress={handlePublish}
            style={styles.primaryCta}
          />
          <AppText variant="caption" align="center" style={styles.footnote}>
            {readyToPublish
              ? 'Mọi bước đã hoàn tất — showroom sẵn sàng trình làng.'
              : `Còn ${checklist.length - doneCount} mục chưa hoàn tất để kích hoạt nút xuất bản.`}
          </AppText>
        </ScrollView>
      </View>
    );
  }

  /* ==================== SAU XUẤT BẢN — KHÔNG CHO HOÀN TÁC / CHỈNH SỬA ==================== */
  return (
    <View style={styles.root}>
      <StepHeader
        step={10}
        title="XUẤT BẢN THÀNH CÔNG"
        statusLabel="SHOWROOM LIVE"
        statusTone="success"
        statusIcon="checkmark-circle-outline"
        hideBack
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.successBanner}>
          <View style={[StyleSheet.absoluteFill, styles.successGlow]} pointerEvents="none" />
          <View style={styles.tickBadge}>
            <Ionicons name="checkmark" size={32} color={COLORS.onPrimary} />
          </View>
          <AppText style={styles.successTitle}>Showroom Đã Được Xuất Bản</AppText>
          <AppText style={styles.successSubtitle}>
            Showroom của bạn đã sẵn sàng trong không gian AR tỷ lệ 1:1. Mã QR và liên kết đã được khóa cố định.
          </AppText>
          <View style={styles.successChips}>
            <StatusChip label="QR ACTIVE" tone="success" icon="qr-code-outline" />
            <StatusChip label="AR 1:1" tone="teal" icon="cube-outline" />
            <StatusChip label="60 FPS" tone="neutral" icon="flash-outline" />
          </View>
        </View>

        <View style={styles.card}>
          <AppText variant="micro" style={styles.cardEyebrow}>
            MÃ QR TRUY CẬP SHOWROOM
          </AppText>
          <View style={styles.qrFrame}>
            <QRCodeReal size={200} value={shareUrl} />
          </View>
          <View style={styles.platformRow}>
            <GlassPill>
              <Ionicons name="logo-apple" size={12} color={COLORS.navySlate} />
              <AppText style={styles.platformText}>Apple USDZ</AppText>
            </GlassPill>
            <GlassPill>
              <Ionicons name="logo-android" size={12} color={COLORS.tealDeep} />
              <AppText style={styles.platformText}>Android SceneViewer</AppText>
            </GlassPill>
          </View>
          <AppText variant="cardTitle" style={styles.qrName} numberOfLines={2}>
            {productInfo.name}
          </AppText>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sao chép liên kết showroom"
            onPress={handleCopyLink}
            style={({ pressed }) => [styles.linkRow, pressed && styles.pressed]}
          >
            <Ionicons name="link-outline" size={14} color={COLORS.primary} />
            <AppText variant="caption" style={styles.linkText} numberOfLines={1}>
              {shareUrl}
            </AppText>
            <View style={styles.copyBadge}>
              <Ionicons name="copy-outline" size={11} color={COLORS.onPrimary} />
              <AppText style={styles.copyBadgeText}>Sao chép</AppText>
            </View>
          </Pressable>

          <View style={styles.qrActions}>
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                showAlert(
                  'Tải mã QR',
                  'Mã QR showroom đã được kết xuất ở 2048×2048. Trong bản đầy đủ, ảnh sẽ được lưu vào thư viện để in tem decal.'
                )
              }
              style={({ pressed }) => [styles.qrAction, pressed && styles.pressed]}
            >
              <Ionicons name="download-outline" size={16} color={COLORS.primary} />
              <AppText variant="caption" style={styles.qrActionText}>
                Tải mã QR
              </AppText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                showAlert(
                  'In tem decal QR',
                  `Tem decal “${productInfo.name}” đã sẵn sàng. Đưa mã QR lên bục trưng bày để khách quét mở showroom AR mà không cần cài ứng dụng.`
                )
              }
              style={({ pressed }) => [styles.qrAction, pressed && styles.pressed]}
            >
              <Ionicons name="print-outline" size={16} color={COLORS.tealDeep} />
              <AppText variant="caption" style={styles.qrActionText}>
                In tem decal
              </AppText>
            </Pressable>
          </View>

          <View style={styles.publishMeta}>
            <AppText variant="micro" style={styles.publishMetaText}>
              XUẤT BẢN LÚC {new Date(publishData?.publishedAt ?? Date.now()).toLocaleString('vi-VN')}
            </AppText>
            <View style={styles.publishMetaDot} />
            <AppText variant="micro" style={styles.publishMetaText}>
              {published.length} SHOWROOM LIVE
            </AppText>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <AppText variant="cardTitle">Chia sẻ showroom</AppText>
            <AppText variant="caption">5 kênh nhanh</AppText>
          </View>
          <View style={styles.shareRow}>
            {QUICK_SHARES.map((target) => (
              <Pressable
                key={target.id}
                accessibilityRole="button"
                accessibilityLabel={`Chia sẻ qua ${target.label}`}
                onPress={handleQuickShare}
                style={({ pressed }) => [styles.shareItem, pressed && styles.pressed]}
              >
                <View style={[styles.shareCircle, { borderColor: `${target.tint}45` }]}>
                  {target.icon ? (
                    <Ionicons name={target.icon} size={21} color={target.tint} />
                  ) : (
                    <AppText style={[styles.shareLetter, { color: target.tint }]}>{target.text}</AppText>
                  )}
                </View>
                <AppText variant="caption" style={styles.shareLabel}>
                  {target.label}
                </AppText>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <AppText variant="cardTitle">Hiệu năng mô hình</AppText>
            <StatusChip label="TỐI ƯU DI ĐỘNG" tone="teal" icon="speedometer-outline" />
          </View>
          <View style={styles.statsRow}>
            <StatTile
              value={publishData?.loadTime ?? '1.2s'}
              label={'Thời gian tải\ntrung bình'}
              icon="cloud-download-outline"
            />
            <StatTile
              value={`${publishData?.fps ?? 60} FPS`}
              label={'Khung hình\nổn định'}
              icon="flash-outline"
              tone="teal"
            />
            <StatTile
              value={publishData?.fileSize ?? '8.5 MB'}
              label={'Dung lượng\nUSDZ'}
              icon="document-outline"
              tone="accent"
            />
          </View>
          <View style={styles.statsNote}>
            <Ionicons name="trending-down-outline" size={13} color={COLORS.success} />
            <AppText variant="caption" style={styles.statsNoteText}>
              Mô hình được nén tối ưu nhưng vẫn giữ chất lượng cao cho trải nghiệm AR.
            </AppText>
          </View>
        </View>

        <View style={styles.card}>
          <AppText variant="micro" style={styles.cardEyebrow}>
            HỒ SƠ ĐÃ XUẤT BẢN
          </AppText>
          <View style={styles.profileRow}>
            <View style={[styles.profileDot, { backgroundColor: coverCar.accentColor }]} />
            <View style={styles.profileText}>
              <AppText variant="cardTitle" numberOfLines={1}>
                {coverCar.name}
              </AppText>
              <AppText variant="caption" numberOfLines={1}>
                {productInfo.workshop}
              </AppText>
            </View>
          </View>
          <View style={styles.tagRow}>
            {productInfo.segment.map((item) => (
              <MiniTag key={item} label={item} tone="teal" />
            ))}
          </View>
          <View style={styles.tagRow}>
            {productInfo.features.slice(0, 3).map((item) => (
              <MiniTag key={item} label={item} />
            ))}
          </View>
        </View>

        <View style={styles.finalCard}>
          <View style={styles.finalMark}>
            <Ionicons name="shield-checkmark-outline" size={18} color={COLORS.tealDeep} />
          </View>
          <View style={styles.finalText}>
            <AppText variant="cardTitle" style={styles.finalTitle}>
              ShowSpace Đã Xác Thực
            </AppText>
            <AppText variant="caption">
              Hồ sơ 3D được xác thực tỷ lệ 1:1 và lưu trữ an toàn trên thiết bị.
            </AppText>
          </View>
        </View>

        <AppButton
          label="Xem Trước Showroom Hiện Tại"
          icon="eye-outline"
          iconPosition="right"
          size="lg"
          onPress={handlePreview}
          style={styles.primaryCta}
        />
        <AppButton
          label="Mở AR 1:1 Tại Hiện Trường"
          icon="scan-outline"
          iconPosition="right"
          variant="accent"
          onPress={() =>
            navigation.navigate('ARQuickLook', {
              name: productInfo.name,
              showroomId: showroom.id,
            })
          }
          style={styles.secondaryCta}
        />
        <AppButton
          label="Quay Về Trang Chủ Quản Lý"
          icon="home-outline"
          variant="secondary"
          onPress={() => navigation.navigate('MainTabs', { screen: 'Showroom' })}
          style={styles.homeCta}
        />
        <AppText variant="caption" align="center" style={styles.footnote}>
          Showroom đã xuất bản • Liên kết xem lại trong tab Hồ sơ quản lý.
        </AppText>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.screenPadding, paddingBottom: 42 },
  previewViewport: { marginBottom: 12, ...SHADOWS.hudStyle },
  carSlot: { alignItems: 'center', justifyContent: 'center', marginTop: -6 },
  viewportTop: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 3,
  },
  hudText: { fontSize: 9, marginLeft: 4, color: COLORS.onPrimary },
  liveDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: COLORS.success },
  viewportBottom: { position: 'absolute', left: 12, right: 12, bottom: 10, zIndex: 3 },
  viewportEyebrow: { fontSize: 8.5, color: COLORS.teal, letterSpacing: 0.6 },
  viewportMeta: { fontSize: 9, color: 'rgba(255,255,255,0.72)', marginTop: 2 },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
  },
  nameTextBlock: { flex: 1 },
  productName: { fontSize: 15, lineHeight: 20, marginBottom: 3 },
  productPrice: { fontSize: 17, lineHeight: 22, color: COLORS.primary },
  card: {
    marginBottom: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    padding: 14,
    alignItems: 'center',
    ...SHADOWS.cardStyle,
  },
  cardHeader: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  cardEyebrow: { alignSelf: 'flex-start', fontSize: 8.5, color: COLORS.textSecondary, letterSpacing: 0.9 },
  cardHint: { alignSelf: 'flex-start', fontSize: 10.5, lineHeight: 15, marginTop: 8 },
  miniTag: {
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 4,
    maxWidth: 150,
  },
  miniTagText: { fontSize: 8.5, lineHeight: 11 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, alignSelf: 'flex-start', marginTop: 6 },
  checkRow: { width: '100%', flexDirection: 'row', alignItems: 'center', paddingVertical: 5 },
  checkIcon: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    borderWidth: 1,
  },
  checkIconDone: { backgroundColor: COLORS.successSoft, borderColor: '#BFE9D4' },
  checkIconIdle: { backgroundColor: COLORS.surfaceSubtle, borderColor: COLORS.border },
  checkLabel: { flex: 1, fontSize: 10.5, lineHeight: 15 },
  checkStatus: { fontSize: 7.5, letterSpacing: 0.4 },
  specRow: { flexDirection: 'row', gap: 7, width: '100%', marginTop: 10 },
  specItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: RADIUS.small,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    paddingVertical: 9,
  },
  specValue: { fontSize: 13.5, lineHeight: 17, marginTop: 3 },
  specLabel: { fontSize: 7.5, lineHeight: 10, marginTop: 1, color: COLORS.textSecondary, textAlign: 'center' },
  note: { marginBottom: 12 },
  successBanner: {
    alignItems: 'center',
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.primaryDark,
    paddingVertical: 24,
    paddingHorizontal: 18,
    overflow: 'hidden',
    marginBottom: 12,
    ...SHADOWS.cardStyle,
  },
  successGlow: { backgroundColor: 'rgba(168,85,15,0.13)' },
  tickBadge: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: COLORS.success,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.24)',
    marginBottom: 12,
  },
  successTitle: {
    fontFamily: 'Montserrat_800ExtraBold',
    fontSize: 19,
    lineHeight: 25,
    color: COLORS.onPrimary,
    textAlign: 'center',
  },
  successSubtitle: {
    marginTop: 7,
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    lineHeight: 17,
    color: 'rgba(255,255,255,0.82)',
    textAlign: 'center',
  },
  successChips: { flexDirection: 'row', gap: 6, marginTop: 13, flexWrap: 'wrap', justifyContent: 'center' },
  qrFrame: {
    marginTop: 12,
    padding: 12,
    borderRadius: RADIUS.button,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.creamSand,
  },
  platformRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', justifyContent: 'center', marginTop: 10 },
  platformText: { fontFamily: 'Inter_600SemiBold', fontSize: 9.5, color: COLORS.textPrimary, marginLeft: 4 },
  qrName: { fontSize: 13.5, lineHeight: 18, marginTop: 12, textAlign: 'center' },
  linkRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 9,
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingLeft: 10,
    paddingRight: 4,
    paddingVertical: 4,
    minHeight: 38,
  },
  linkText: { flex: 1, marginHorizontal: 6, color: COLORS.primary, fontSize: 9.5 },
  copyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  copyBadgeText: { fontFamily: 'Inter_600SemiBold', fontSize: 9, color: COLORS.onPrimary, marginLeft: 4 },
  qrActions: { flexDirection: 'row', gap: 8, width: '100%', marginTop: 10 },
  qrAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 42,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  qrActionText: { fontSize: 10.5, color: COLORS.textPrimary, marginLeft: 5 },
  publishMeta: { flexDirection: 'row', alignItems: 'center', marginTop: 11, flexWrap: 'wrap', justifyContent: 'center' },
  publishMetaText: { fontSize: 7.5, color: COLORS.textSecondary, letterSpacing: 0.4 },
  publishMetaDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.creamSand,
    marginHorizontal: 6,
  },
  pressed: { opacity: 0.75 },
  shareRow: { flexDirection: 'row', width: '100%', justifyContent: 'space-between' },
  shareItem: { flex: 1, alignItems: 'center' },
  shareCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareLetter: { fontFamily: 'Montserrat_800ExtraBold', fontSize: 18 },
  shareLabel: { fontSize: 9, lineHeight: 12, marginTop: 6, textAlign: 'center', color: COLORS.textBody },
  statsRow: { flexDirection: 'row', gap: 7, width: '100%' },
  statsNote: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  statsNoteText: { flex: 1, marginLeft: 5, fontSize: 9.5, lineHeight: 14 },
  profileRow: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', marginBottom: 8 },
  profileDot: { width: 30, height: 30, borderRadius: 15, marginRight: 9, borderWidth: 2, borderColor: COLORS.surfaceSubtle },
  profileText: { flex: 1 },
  finalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    padding: 12,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.tealSoft,
    borderWidth: 1,
    borderColor: '#B4E6EC',
  },
  finalMark: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 9,
  },
  finalText: { flex: 1 },
  finalTitle: { fontSize: 12.5, lineHeight: 17, marginBottom: 2 },
  previewCta: { marginTop: 4, borderColor: COLORS.tealDeep },
  primaryCta: { marginTop: 6 },
  secondaryCta: { marginTop: 8 },
  homeCta: { marginTop: 8 },
  footnote: { marginTop: 10, fontSize: 9.5, fontStyle: 'italic' },
});

export default Step10_PublishScreen;
