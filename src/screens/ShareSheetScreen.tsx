import React, { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Viewport3DContainer from '../components/viewport/Viewport3DContainer';
import Model3DViewer from '../components/viewport/Model3DViewer';
import QRCodeReal from '../components/viewport/QRCodeReal';
import { recordAnalyticsEvent } from '../data/analytics';
import AppText from '../components/ui/AppText';
import { StatusChip } from '../components/ui/Chip';
import { COLORS, GLASS, RADIUS, SHADOWS } from '../theme';
import type { RootStackParamList } from '../types/navigation';
import { MOCK_CARS } from '../data/mockData';
import { useShowroom } from '../store/showroomStore';
import { formatPrice } from '../utils/format';
import { showAlert } from '../utils/alertHelper';
import { buildShowroomShareUrl } from '../utils/shareUrl';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const SHARE_TARGETS: {
  id: string;
  label: string;
  detail: string;
  icon: IconName;
  color: string;
}[] = [
  {
    id: 'zalo',
    label: 'Zalo',
    detail: 'Gửi nhanh cho khách hàng quen thuộc',
    icon: 'chatbubbles-outline',
    color: '#0A84FF',
  },
  {
    id: 'facebook',
    label: 'Facebook',
    detail: 'Đăng lên trang HosapiTech Đà Nẵng',
    icon: 'logo-facebook',
    color: '#4A90E2',
  },
  {
    id: 'messenger',
    label: 'Messenger',
    detail: 'Trò chuyện và gửi liên kết AR',
    icon: 'chatbubble-ellipses-outline',
    color: '#7B6BE6',
  },
  {
    id: 'email',
    label: 'Email',
    detail: 'Gửi hồ sơ kèm mã QR cho đối tác',
    icon: 'mail-outline',
    color: COLORS.accentLight,
  },
  {
    id: 'embed',
    label: 'Nhúng website',
    detail: 'Sao chép mã nhúng showroom 3D',
    icon: 'code-slash-outline',
    color: COLORS.teal,
  },
];

const ShareSheetScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'ShareSheet'>>();
  const insets = useSafeAreaInsets();
  const { showroom } = useShowroom();

  const [showQr, setShowQr] = useState(true);

  useEffect(() => {
    if (showQr) void recordAnalyticsEvent('qr', showroom.id);
  }, [showQr, showroom.id]);

  const shareUrl =
    route.params?.shareUrl ??
    showroom.publishData?.shareUrl ??
    buildShowroomShareUrl(showroom.id);
  const coverCar = MOCK_CARS.find((car) => car.id === showroom.coverCarId) ?? MOCK_CARS[0];

  const close = () => {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate('MainTabs', { screen: 'Showroom' });
  };

  const shareViaSystem = async (label: string) => {
    void recordAnalyticsEvent('share', showroom.id);
    try {
      await Share.share({ title: `Showroom 3D - ${label}`, message: shareUrl, url: shareUrl });
    } catch (error) {
      console.error('[ShareSheet] Lỗi chia sẻ:', error);
      showAlert('Liên kết showroom', shareUrl);
    }
  };

  const handleTarget = (target: (typeof SHARE_TARGETS)[number]) => {
    void shareViaSystem(target.label);
  };

  const copyLink = async () => {
    void recordAnalyticsEvent('share', showroom.id);
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        showAlert('Đã sao chép liên kết', shareUrl);
        return;
      } catch (error) {
        console.error('[ShareSheet] Clipboard Web lỗi:', error);
      }
    }
    await shareViaSystem('Sao chép liên kết');
  };

  return (
    <View style={styles.root}>
      <Pressable accessibilityRole="button" accessibilityLabel="Đóng chia sẻ" onPress={close} style={styles.backdrop} />

      <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
        <View style={styles.grabber} />

        <View style={styles.header}>
          <View style={styles.headerText}>
            <AppText variant="micro" style={styles.eyebrow}>
              CHIA SẺ SHOWROOM
            </AppText>
            <AppText variant="cardTitle" style={styles.title}>
              Gửi không gian AR tới khách hàng
            </AppText>
            <AppText variant="caption" style={styles.subtitle}>
              HosapiTech Đà Nẵng
            </AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Đóng"
            onPress={close}
            style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
          >
            <Ionicons name="close" size={18} color={COLORS.onPrimary} />
          </Pressable>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          {/* PREVIEW */}
          <View style={styles.preview}>
            <Viewport3DContainer
              height={116}
              style={styles.previewViewport}
              neon={false}
              environment="showroom"
              floorColor={showroom.floorMaterial?.swatch}
            >
              <View style={[StyleSheet.absoluteFill, styles.previewCarSlot]}>
                <Model3DViewer
                  carId={coverCar.id}
                  modelUri={showroom.model3D.modelUri}
                  height={90}
                  autoRotate={false}
                  interactive={false}
                  showAttribution={false}
                  style={{ width: 190 }}
                />
              </View>
            </Viewport3DContainer>
            <View style={styles.previewBody}>
              <AppText variant="micro" style={styles.previewEyebrow}>
                SHOWROOM LIVE
              </AppText>
              <AppText variant="cardTitle" style={styles.previewName} numberOfLines={2}>
                {showroom.productInfo.name}
              </AppText>
              <AppText variant="caption" style={styles.previewWorkshop} numberOfLines={1}>
                {showroom.productInfo.workshop}
              </AppText>
              <AppText variant="price" style={styles.previewPrice}>
                {formatPrice(showroom.productInfo.price)}
              </AppText>
            </View>
          </View>

          <View style={styles.tagRow}>
            {showroom.productInfo.segment.map((item) => (
              <StatusChip key={item} label={item} tone="teal" icon="car-sport-outline" />
            ))}
          </View>

          {/* QR */}
          <View style={styles.qrCard}>
            <View style={styles.qrHeader}>
              <View style={styles.qrTitleRow}>
                <View style={styles.qrIcon}>
                  <Ionicons name="qr-code-outline" size={16} color={COLORS.teal} />
                </View>
                <View style={styles.qrTitleText}>
                  <AppText variant="caption" style={styles.qrTitle}>
                    Mã QR showroom
                  </AppText>
                  <AppText variant="micro" style={styles.qrSub}>
                    Mã QR minh họa — liên kết AR được gửi kèm khi chia sẻ
                  </AppText>
                </View>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={showQr ? 'Ẩn mã QR' : 'Hiện mã QR'}
                onPress={() => setShowQr((prev) => !prev)}
                style={({ pressed }) => [styles.qrToggle, pressed && styles.pressed]}
              >
                <AppText variant="caption" style={styles.qrToggleText}>
                  {showQr ? 'Ẩn' : 'Hiện'}
                </AppText>
              </Pressable>
            </View>

            {showQr ? (
              <View style={styles.qrBody}>
                <View style={[styles.qrFrame, { borderColor: coverCar.accentColor }]}>
                  <QRCodeReal size={96} value={shareUrl} />
                </View>
                <View style={styles.qrMeta}>
                  <AppText variant="micro" style={styles.qrMetaLabel}>
                    LIÊN KẾT AR
                  </AppText>
                  <AppText variant="caption" style={styles.qrUrl} numberOfLines={2}>
                    {shareUrl}
                  </AppText>
                  <View style={styles.qrBadges}>
                    <StatusChip label="APPLE USDZ" tone="neutral" icon="logo-apple" />
                    <StatusChip label="SCENEVIEWER" tone="teal" icon="logo-android" />
                  </View>
                </View>
              </View>
            ) : null}
          </View>

          {/* COPY LINK */}
          <Pressable
            accessibilityRole="button"
            onPress={copyLink}
            style={({ pressed }) => [styles.copyRow, pressed && styles.pressed]}
          >
            <Ionicons name="link-outline" size={15} color={COLORS.teal} />
            <AppText variant="caption" style={styles.copyText} numberOfLines={1}>
              {shareUrl}
            </AppText>
            <View style={styles.copyBadge}>
              <Ionicons name="copy-outline" size={12} color={COLORS.onPrimary} />
              <AppText style={styles.copyBadgeText}>Sao chép</AppText>
            </View>
          </Pressable>

          {/* TARGET ROWS */}
          <AppText variant="micro" style={styles.targetLabel}>
            GỬI QUA ỨNG DỤNG
          </AppText>
          <View style={styles.targetList}>
            {SHARE_TARGETS.map((target) => (
              <Pressable
                key={target.id}
                accessibilityRole="button"
                accessibilityLabel={`Chia sẻ qua ${target.label}`}
                onPress={() => handleTarget(target)}
                style={({ pressed }) => [styles.targetRow, pressed && styles.pressed]}
              >
                <View style={[styles.targetIcon, { backgroundColor: `${target.color}22` }]}>
                  <Ionicons name={target.icon} size={19} color={target.color} />
                </View>
                <View style={styles.targetText}>
                  <AppText variant="body" style={styles.targetName}>
                    {target.label}
                  </AppText>
                  <AppText variant="caption" style={styles.targetDetail} numberOfLines={1}>
                    {target.detail}
                  </AppText>
                </View>
                <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.45)" />
              </Pressable>
            ))}
          </View>

          <View style={styles.footnote}>
            <Ionicons name="shield-checkmark-outline" size={12} color={COLORS.teal} />
            <AppText variant="micro" style={styles.footnoteText}>
              Liên kết được khóa cố định sau khi xuất bản
            </AppText>
          </View>
        </ScrollView>

        <Pressable
          accessibilityRole="button"
          onPress={close}
          style={({ pressed }) => [styles.closeCta, pressed && styles.pressed]}
        >
          <AppText style={styles.closeCtaText}>Đóng</AppText>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end', backgroundColor: COLORS.viewportOverlay },
  backdrop: { ...StyleSheet.absoluteFill },
  sheet: {
    maxHeight: '92%',
    backgroundColor: 'rgba(16, 26, 44, 0.95)',
    borderTopLeftRadius: RADIUS.bottomSheet,
    borderTopRightRadius: RADIUS.bottomSheet,
    borderTopWidth: 1,
    borderColor: GLASS.borderDark,
    paddingHorizontal: 16,
    paddingTop: 8,
    ...SHADOWS.hudStyle,
  },
  grabber: {
    alignSelf: 'center',
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.28)',
    marginBottom: 12,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  headerText: { flex: 1, paddingRight: 10 },
  eyebrow: { fontSize: 8, color: COLORS.teal, letterSpacing: 1, marginBottom: 3 },
  title: { fontSize: 16, lineHeight: 21, color: COLORS.onPrimary },
  subtitle: { fontSize: 9.5, color: 'rgba(255,255,255,0.55)', marginTop: 3 },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: GLASS.borderDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.75 },
  content: { paddingTop: 12, paddingBottom: 4 },
  preview: {
    flexDirection: 'row',
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: GLASS.borderDark,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  previewViewport: { width: 124, borderRadius: 0, borderWidth: 0 },
  previewCarSlot: { alignItems: 'center', justifyContent: 'center' },
  previewBody: { flex: 1, padding: 10, justifyContent: 'center' },
  previewEyebrow: { fontSize: 7.5, color: COLORS.teal, letterSpacing: 0.7 },
  previewName: { fontSize: 12, lineHeight: 16, color: COLORS.onPrimary, marginTop: 3 },
  previewWorkshop: { fontSize: 8.5, color: 'rgba(255,255,255,0.55)', marginTop: 2 },
  previewPrice: { fontSize: 13, lineHeight: 17, marginTop: 5, color: COLORS.accentLight },
  tagRow: { flexDirection: 'row', gap: 5, flexWrap: 'wrap', marginTop: 8 },
  qrCard: {
    marginTop: 10,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: GLASS.borderDark,
    padding: 11,
  },
  qrHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  qrTitleRow: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  qrIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(31,168,188,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  qrTitleText: { flex: 1 },
  qrTitle: { fontFamily: 'OpenSans_600SemiBold', fontSize: 11, lineHeight: 15, color: COLORS.onPrimary },
  qrSub: { fontSize: 8, lineHeight: 11, marginTop: 1, color: 'rgba(255,255,255,0.5)' },
  qrToggle: {
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: GLASS.borderDark,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  qrToggleText: { fontSize: 9.5, color: COLORS.onPrimary, fontFamily: 'OpenSans_600SemiBold' },
  qrBody: { flexDirection: 'row', marginTop: 10, alignItems: 'center' },
  qrFrame: {
    padding: 6,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    backgroundColor: COLORS.surface,
  },
  qrMeta: { flex: 1, paddingLeft: 11 },
  qrMetaLabel: { fontSize: 7.5, color: 'rgba(255,255,255,0.5)', letterSpacing: 0.7 },
  qrUrl: { fontSize: 9, lineHeight: 13, color: COLORS.teal, marginTop: 3, marginBottom: 6 },
  qrBadges: { flexDirection: 'row', gap: 5, flexWrap: 'wrap' },
  copyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: GLASS.borderDark,
    paddingLeft: 10,
    paddingRight: 4,
    paddingVertical: 5,
    minHeight: 42,
  },
  copyText: { flex: 1, marginHorizontal: 6, fontSize: 9, color: 'rgba(255,255,255,0.72)' },
  copyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.small,
    paddingHorizontal: 9,
    paddingVertical: 7,
  },
  copyBadgeText: { fontFamily: 'OpenSans_600SemiBold', fontSize: 8.5, color: COLORS.onPrimary, marginLeft: 4 },
  targetLabel: {
    fontSize: 8,
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: 0.8,
    marginTop: 14,
    marginBottom: 7,
  },
  targetList: {
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: GLASS.borderDark,
    backgroundColor: 'rgba(255,255,255,0.04)',
    overflow: 'hidden',
  },
  targetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.07)',
  },
  targetIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  targetText: { flex: 1 },
  targetName: { fontSize: 12.5, lineHeight: 17, color: COLORS.onPrimary },
  targetDetail: { fontSize: 9, lineHeight: 13, color: 'rgba(255,255,255,0.5)', marginTop: 1 },
  footnote: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  footnoteText: { fontSize: 7.5, color: 'rgba(255,255,255,0.45)', marginLeft: 4, letterSpacing: 0.3 },
  closeCta: {
    marginTop: 10,
    height: 46,
    borderRadius: RADIUS.button,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeCtaText: { fontFamily: 'OpenSans_700Bold', fontSize: 13, color: COLORS.onPrimary },
});

export default ShareSheetScreen;
