import React, { useEffect, useMemo } from 'react';
import { Platform, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import StepHeader from '../components/navigation/StepHeader';
import Viewport3DContainer from '../components/viewport/Viewport3DContainer';
import Model3DViewer from '../components/viewport/Model3DViewer';
import PlacedFurnitureScene from '../components/viewport/PlacedFurnitureScene';
import QRCodeReal from '../components/viewport/QRCodeReal';
import { recordAnalyticsEvent } from '../data/analytics';
import AppButton from '../components/ui/AppButton';
import AppText from '../components/ui/AppText';
import { StatusChip } from '../components/ui/Chip';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme';
import type { RootStackParamList } from '../types/navigation';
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

const Step10_PublishScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { showroom, dispatch, published } = useShowroom();
  const productInfo = normalizeProductInfo(showroom.productInfo);

  const isLive = isPublished(showroom);
  const existingShowroom = published[0] ?? null;
  /** Nếu doanh nghiệp đã có showroom hoạt động trước đó thì không cần xuất bản thêm lần nữa. */
  const alreadyHasShowroom = isLive || existingShowroom !== null;

  const activeShareUrl =
    existingShowroom?.shareUrl ??
    showroom.publishData?.shareUrl ??
    buildShowroomShareUrl(showroom.id);

  useEffect(() => {
    if (alreadyHasShowroom) {
      void recordAnalyticsEvent('qr', existingShowroom?.sourceShowroomId ?? showroom.id);
    }
  }, [alreadyHasShowroom, existingShowroom?.sourceShowroomId, showroom.id]);

  const checklist = useMemo(
    () => [
      { label: 'Chụp đủ góc sản phẩm', done: isScanComplete(showroom) },
      { label: 'Hoàn thiện mô hình 3D', done: isProcessingComplete(showroom) },
      { label: 'Chọn không gian trưng bày', done: showroom.template !== null },
      { label: 'Chọn bố cục đặt xe', done: showroom.layout !== null },
      { label: 'Điền tên xe và giá bán', done: isProductInfoValid(showroom) },
    ],
    [showroom]
  );

  const readyToPublish = checklist.every((item) => item.done);
  const missingItems = checklist.filter((item) => !item.done);

  const handlePublish = () => {
    if (!readyToPublish) {
      showAlert(
        'Chưa hoàn tất thông tin',
        'Bạn vui lòng hoàn thành các mục còn thiếu trước khi mở showroom cho khách xem.'
      );
      return;
    }
    showConfirm(
      'Mở showroom cho khách xem?',
      `Showroom “${productInfo.name}” sẽ tạo mã QR để khách hàng xem trực tiếp.`,
      () => dispatch({ type: 'PUBLISH' }),
      'Xuất bản ngay'
    );
  };

  const handleCopyLink = async () => {
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(activeShareUrl);
        showAlert('Đã sao chép', `Đường dẫn showroom:\n${activeShareUrl}`);
        return;
      } catch (error) {
        console.error('[Step10] Clipboard Web lỗi:', error);
      }
    }
    try {
      await Share.share({ title: 'Showroom 3D', message: activeShareUrl, url: activeShareUrl });
    } catch (error) {
      console.error('[Step10] Lỗi chia sẻ liên kết:', error);
      showAlert('Đường dẫn showroom', activeShareUrl);
    }
  };

  const handlePreview = () =>
    navigation.navigate('ShowroomPreview', {
      showroomId: existingShowroom?.id,
      name: existingShowroom?.name ?? productInfo.name,
    });

  const handleShare = () => navigation.navigate('ShareSheet', { shareUrl: activeShareUrl });

  const goHome = () => navigation.navigate('MainTabs', { screen: 'Showroom' });

  const renderShowroomPreview = () => (
    <Viewport3DContainer
      height={226}
      style={styles.previewViewport}
      environment="showroom"
      templateCategory={showroom.template?.category ?? 'luxury'}
      neon={false}
      floorColor={showroom.floorMaterial?.swatch}
      luxIntensity={showroom.lighting?.luxIntensity}
      colorTemperature={showroom.lighting?.colorTemperature}
      raytracedShadows={showroom.lighting?.raytracedShadows}
    >
      <PlacedFurnitureScene items={showroom.furniture} height={226} layer="back" />
      <View style={[StyleSheet.absoluteFill, styles.carSlot]}>
        <Model3DViewer
          carId={showroom.coverCarId}
          modelUri={showroom.model3D.modelUri}
          height={206}
          autoRotate={false}
          showAttribution={false}
        />
      </View>
      <PlacedFurnitureScene items={showroom.furniture} height={226} layer="front" />
    </Viewport3DContainer>
  );

  /* ==================== ĐÃ CÓ SHOWROOM — KHÔNG CẦN XUẤT BẢN LẠI ==================== */
  if (alreadyHasShowroom) {
    return (
      <View style={styles.root}>
        <StepHeader
          step={10}
          title="SHOWROOM CỦA BẠN"
          statusLabel="ĐANG HOẠT ĐỘNG"
          statusTone="success"
          statusIcon="checkmark-circle-outline"
          hideBack
        />

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          {renderShowroomPreview()}

          <View style={styles.activeBanner}>
            <View style={styles.activeIcon}>
              <Ionicons name="checkmark-circle" size={24} color={COLORS.success} />
            </View>
            <View style={styles.activeTextWrap}>
              <AppText variant="cardTitle" style={styles.activeTitle}>
                Showroom đã hoạt động
              </AppText>
              <AppText variant="caption" style={styles.activeDesc}>
                Doanh nghiệp đã có showroom đang mở — mọi chỉnh sửa đã được lưu tự động, bạn không cần xuất bản thêm lần nữa.
              </AppText>
            </View>
          </View>

          <View style={styles.card}>
            <AppText variant="cardTitle" style={styles.qrTitle} numberOfLines={2}>
              {existingShowroom?.name ?? productInfo.name}
            </AppText>
            <AppText variant="caption" align="center" style={styles.qrSub}>
              Đưa mã QR này cho khách hàng quét để tham quan showroom
            </AppText>

            <View style={styles.qrFrame}>
              <QRCodeReal size={184} value={activeShareUrl} />
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={handleCopyLink}
              style={({ pressed }) => [styles.linkRow, pressed && styles.pressed]}
            >
              <Ionicons name="link-outline" size={14} color={COLORS.primary} />
              <AppText variant="caption" style={styles.linkText} numberOfLines={1}>
                {activeShareUrl}
              </AppText>
              <View style={styles.copyBadge}>
                <AppText style={styles.copyBadgeText}>Sao chép</AppText>
              </View>
            </Pressable>
            <View style={styles.qrActions}>
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  showAlert(
                    'Tải mã QR',
                    'Mã QR showroom đã sẵn sàng lưu vào thư viện ảnh để in ấn hoặc gửi cho khách hàng.'
                  )
                }
                style={({ pressed }) => [styles.qrActionBtn, pressed && styles.pressed]}
              >
                <Ionicons name="download-outline" size={15} color={COLORS.primary} />
                <AppText variant="caption" style={styles.qrActionText}>Tải mã QR</AppText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  showAlert(
                    'In tem QR',
                    `Tem QR cho “${existingShowroom?.name ?? productInfo.name}” đã sẵn sàng đặt tại bàn trưng bày.`
                  )
                }
                style={({ pressed }) => [styles.qrActionBtn, pressed && styles.pressed]}
              >
                <Ionicons name="print-outline" size={15} color={COLORS.primary} />
                <AppText variant="caption" style={styles.qrActionText}>In tem QR</AppText>
              </Pressable>
            </View>
          </View>

          <AppButton
            label="Mở AR 1:1 Xem Tại Hiện Trường"
            icon="scan-outline"
            iconPosition="right"
            size="lg"
            onPress={() =>
              navigation.navigate('ARQuickLook', {
                showroomId: existingShowroom?.id ?? showroom.id,
                name: existingShowroom?.name ?? productInfo.name,
              })
            }
            style={styles.primaryCta}
          />
          <AppButton
            label="Xem Showroom Của Bạn"
            icon="eye-outline"
            iconPosition="right"
            variant="secondary"
            onPress={handlePreview}
            style={styles.secondaryCta}
          />
          <View style={styles.secondaryRow}>
            <AppButton
              label="Chia sẻ QR"
              icon="share-social-outline"
              variant="secondary"
              onPress={handleShare}
              style={styles.halfBtn}
            />
            <AppButton
              label="Về Trang Chủ"
              icon="home-outline"
              variant="secondary"
              onPress={goHome}
              style={styles.halfBtn}
            />
          </View>
        </ScrollView>
      </View>
    );
  }

  /* ==================== LẦN ĐẦU XUẤT BẢN SHOWROOM ==================== */
  return (
    <View style={styles.root}>
      <StepHeader
        step={10}
        title="HOÀN TẤT & XUẤT BẢN"
        statusLabel={readyToPublish ? 'SẴN SÀNG' : 'CÒN THIẾU'}
        statusTone={readyToPublish ? 'success' : 'orange'}
        statusIcon={readyToPublish ? 'checkmark-circle-outline' : 'time-outline'}
        hideBack
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {renderShowroomPreview()}

        <View style={styles.card}>
          <View style={styles.summaryTop}>
            <View style={styles.summaryText}>
              <AppText variant="cardTitle" style={styles.productName} numberOfLines={2}>
                {productInfo.name || 'Showroom mới của bạn'}
              </AppText>
              <AppText variant="price" style={styles.productPrice}>
                {formatPrice(productInfo.price)}
              </AppText>
            </View>
            <StatusChip
              label={showroom.template?.name?.split(' ')[0] ?? 'Showroom'}
              tone="teal"
            />
          </View>

          <View style={styles.metaDivider} />
          <View style={styles.metaRow}>
            <AppText variant="caption" style={styles.metaLabel}>Không gian</AppText>
            <AppText variant="caption" style={styles.metaValue}>
              {showroom.template?.name ?? 'Cẩm thạch sang trọng'}
            </AppText>
          </View>
          <View style={styles.metaRow}>
            <AppText variant="caption" style={styles.metaLabel}>Trang trí</AppText>
            <AppText variant="caption" style={styles.metaValue}>
              {showroom.furniture.filter((i) => i.isPlaced).length} vật phẩm trong phòng
            </AppText>
          </View>
          <View style={styles.metaRow}>
            <AppText variant="caption" style={styles.metaLabel}>Sàn showroom</AppText>
            <AppText variant="caption" style={styles.metaValue}>
              {showroom.floorMaterial?.name ?? 'Cẩm thạch trắng'}
            </AppText>
          </View>
        </View>

        {missingItems.length > 0 ? (
          <View style={styles.card}>
            <AppText variant="cardTitle" style={styles.missingTitle}>
              Cần hoàn tất thêm
            </AppText>
            {missingItems.map((item) => (
              <View key={item.label} style={styles.checkRow}>
                <Ionicons name="ellipse-outline" size={14} color={COLORS.accent} />
                <AppText variant="caption" style={styles.checkLabel}>
                  {item.label}
                </AppText>
              </View>
            ))}
          </View>
        ) : null}

        <AppButton
          label="Mở Showroom & Tạo Mã QR"
          icon="rocket-outline"
          iconPosition="right"
          size="lg"
          disabled={!readyToPublish}
          onPress={handlePublish}
          style={styles.primaryCta}
        />
        <AppButton
          label="Xem Trước Showroom"
          icon="eye-outline"
          variant="secondary"
          onPress={handlePreview}
          style={styles.secondaryCta}
        />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.screenPadding, paddingBottom: 44 },
  previewViewport: { ...SHADOWS.cardStyle },
  carSlot: { alignItems: 'center', justifyContent: 'center' },
  activeBanner: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.successSoft,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: '#BFE9D4',
    padding: 14,
  },
  activeIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTextWrap: { flex: 1 },
  activeTitle: { fontSize: 14, color: COLORS.textPrimary },
  activeDesc: { marginTop: 3, fontSize: 11, lineHeight: 16, color: COLORS.textBody },
  card: {
    marginTop: 14,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    padding: 16,
    ...SHADOWS.cardStyle,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  summaryText: { flex: 1 },
  productName: { fontSize: 16, lineHeight: 22 },
  productPrice: { fontSize: 16, marginTop: 4, color: COLORS.primary },
  metaDivider: {
    height: 1,
    backgroundColor: COLORS.borderAlt,
    marginVertical: 12,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
  },
  metaLabel: { color: COLORS.textSecondary, fontSize: 12 },
  metaValue: { color: COLORS.textPrimary, fontFamily: 'OpenSans_600SemiBold', fontSize: 12 },
  missingTitle: { fontSize: 14, marginBottom: 8 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 5 },
  checkLabel: { fontSize: 12, color: COLORS.textBody },
  qrTitle: { fontSize: 15, textAlign: 'center' },
  qrSub: { marginTop: 4, fontSize: 11, color: COLORS.textSecondary },
  qrFrame: {
    alignSelf: 'center',
    marginTop: 14,
    marginBottom: 14,
    padding: 14,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: RADIUS.buttonSmall,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  linkText: { flex: 1, fontSize: 11, color: COLORS.textBody },
  copyBadge: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  copyBadgeText: { fontSize: 10, color: COLORS.onPrimary, fontFamily: 'OpenSans_600SemiBold' },
  qrActions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  qrActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: RADIUS.buttonSmall,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceSubtle,
  },
  qrActionText: { fontSize: 11, color: COLORS.primary, fontFamily: 'OpenSans_600SemiBold' },
  primaryCta: { marginTop: 16 },
  secondaryCta: { marginTop: 10 },
  secondaryRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  halfBtn: { flex: 1 },
  pressed: { opacity: 0.78 },
});

export default Step10_PublishScreen;
