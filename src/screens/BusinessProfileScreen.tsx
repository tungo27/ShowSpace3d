import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AppText from '../components/ui/AppText';
import AppButton from '../components/ui/AppButton';
import TextField from '../components/inputs/TextField';
import { StatusChip } from '../components/ui/Chip';
import { GlassHUD, HUDText } from '../components/viewport/GlassHUD';
import Model3DViewer from '../components/viewport/Model3DViewer';
import Viewport3DContainer from '../components/viewport/Viewport3DContainer';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme';
import type { AnalyticsSummary, RootStackParamList } from '../types';
import { showAlert, showConfirm } from '../utils/alertHelper';
import { useShowroom } from '../store/showroomStore';
import { useLanguage } from '../store/languageStore';
import { OWNER_PROFILE_SHARE_URL } from '../utils/shareUrl';
import {
  DEFAULT_RECONSTRUCT_URL,
  getReconstructServerStatus,
  setReconstructBaseUrl,
} from '../data/reconstruct3d';
import {
  DEFAULT_BUSINESS_PROFILE,
  loadBusinessProfile,
  saveBusinessProfile,
  type BusinessProfile,
} from '../data/businessProfile';
import { getAnalyticsSummary } from '../data/analytics';

type IonIconName = React.ComponentProps<typeof Ionicons>['name'];
type MenuId = 'showrooms' | 'analytics' | 'receptionist' | 'bookings' | 'profile3d' | 'share' | 'logout';

const SHARE_URL = OWNER_PROFILE_SHARE_URL();

const MENU: { id: MenuId; icon: IonIconName; label: string; description: string }[] = [
  {
    id: 'showrooms',
    icon: 'grid-outline',
    label: 'Quản lý showroom',
    description: 'Danh sách showroom do doanh nghiệp tạo ra',
  },
  {
    id: 'analytics',
    icon: 'bar-chart-outline',
    label: 'Thống kê',
    description: 'Lượt xem, mã QR và mức độ tương tác',
  },
  {
    id: 'receptionist',
    icon: 'person-outline',
    label: 'Tạo Tiếp Tân 3D',
    description: 'Chọn avatar, thiết lập giọng nói, kịch bản và gắn vào showroom',
  },
  {
    id: 'bookings',
    icon: 'calendar-outline',
    label: 'Xem Lịch Đặt',
    description: 'Danh sách, lịch tuần và lịch tháng của khách đặt xem xe',
  },
  {
    id: 'profile3d',
    icon: 'cube-outline',
    label: 'Hồ sơ 3D',
    description: 'Tiếp tục quy trình tạo showroom tại trang chủ',
  },
  {
    id: 'share',
    icon: 'share-social-outline',
    label: 'Chia sẻ link',
    description: 'Gửi liên kết showroom tới đối tác và khách hàng',
  },
  {
    id: 'logout',
    icon: 'log-out-outline',
    label: 'Đăng xuất',
    description: 'Kết thúc phiên làm việc trên thiết bị này',
  },
];

const EMPTY_SUMMARY: AnalyticsSummary = {
  views: 0,
  qrScans: 0,
  engagement: 0,
  shares: 0,
  viewsDelta: '0%',
  qrDelta: '0%',
  engagementDelta: '0%',
};

const formatKpiValue = (value: number): string => {
  if (value >= 1000) {
    return `${(value / 1000).toFixed(2).replace(/0+$/, '').replace(/\.$/, '')}K`;
  }
  return String(value);
};

const BusinessProfileScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const { showroom, published } = useShowroom();
  const { isEnglish, toggleLanguage } = useLanguage();
  const [profile, setProfile] = useState<BusinessProfile>(DEFAULT_BUSINESS_PROFILE);
  const [draftProfile, setDraftProfile] = useState<BusinessProfile>(DEFAULT_BUSINESS_PROFILE);
  const [summary, setSummary] = useState<AnalyticsSummary>(EMPTY_SUMMARY);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverUrl, setServerUrl] = useState(DEFAULT_RECONSTRUCT_URL);
  const [serverChecking, setServerChecking] = useState(false);

  /** Số liệu thật: published lưu trên thiết bị + analytics ghi nhận khi xem/chia sẻ. */
  const liveCount = published.length;

  useEffect(() => {
    let active = true;
    Promise.all([loadBusinessProfile(), getAnalyticsSummary()])
      .then(([nextProfile, nextSummary]) => {
        if (!active) return;
        setProfile(nextProfile);
        setDraftProfile(nextProfile);
        setServerUrl(nextProfile.reconstructServerUrl);
        setSummary(nextSummary);
      })
      .catch((error) => console.error('[BusinessProfile] Lỗi tải dữ liệu:', error));
    return () => {
      active = false;
    };
  }, []);

  const infoRows = useMemo(
    () => [
      { icon: 'receipt-outline' as IonIconName, label: 'Mã số thuế', value: profile.taxCode },
      { icon: 'location-outline' as IonIconName, label: 'Địa chỉ', value: profile.address },
      { icon: 'call-outline' as IonIconName, label: 'Điện thoại', value: profile.phone },
      { icon: 'mail-outline' as IonIconName, label: 'Email', value: profile.email },
      { icon: 'globe-outline' as IonIconName, label: 'Website', value: profile.website },
    ],
    [profile]
  );

  const openEditor = () => {
    setDraftProfile(profile);
    setEditing(true);
  };

  const handleSaveProfile = async () => {
    if (!draftProfile.businessName.trim() || !draftProfile.ownerName.trim()) {
      showAlert('Thiếu thông tin', 'Tên doanh nghiệp và người đại diện không được để trống.');
      return;
    }
    setSaving(true);
    const ok = await saveBusinessProfile({ ...draftProfile, reconstructServerUrl: serverUrl });
    setSaving(false);
    if (!ok) {
      showAlert('Lưu thất bại', 'Không thể lưu hồ sơ doanh nghiệp. Vui lòng thử lại.');
      return;
    }
    setProfile({ ...draftProfile, reconstructServerUrl: serverUrl });
    setEditing(false);
    showAlert('Đã lưu hồ sơ', 'Thông tin doanh nghiệp đã được cập nhật trên thiết bị.');
  };

  const handleTestServer = async () => {
    setServerChecking(true);
    await setReconstructBaseUrl(serverUrl);
    const status = await getReconstructServerStatus(serverUrl);
    const nextProfile = { ...profile, reconstructServerUrl: serverUrl };
    setProfile(nextProfile);
    void saveBusinessProfile(nextProfile);
    setServerChecking(false);
    if (status.ready) {
      showAlert('Kết nối thành công', `Server COLMAP tự tải tại ${serverUrl} đã sẵn sàng dựng mô hình 3D.`);
    } else if (status.online) {
      showAlert(
        'Server chưa sẵn sàng dựng 3D',
        status.note ||
          'Server đang chạy nhưng chưa cấu hình COLMAP_BAT. Hãy xem tools/reconstruct_local/README.md.'
      );
    } else {
      showAlert(
        'Không kết nối được server',
        `Không tìm thấy server tại ${serverUrl}. Hãy chạy tools/reconstruct_local/server.js trên PC đã cài COLMAP và dùng đúng IP LAN.`
      );
    }
  };

  const handleLogout = () => {
    showConfirm(
      'Đăng xuất khỏi ShowSpace?',
      `Phiên làm việc của ${profile.ownerName} tại ${profile.businessName} sẽ kết thúc trên thiết bị này.`,
      () => {
        navigation.navigate('MainTabs', { screen: 'Showroom' });
        showAlert('Đã đăng xuất', `Hẹn gặp lại ${profile.ownerName}.`);
      },
      'Đăng xuất',
      true
    );
  };

  const handleMenu = (id: MenuId) => {
    switch (id) {
      case 'showrooms':
        navigation.navigate('MainTabs', { screen: 'MyShowroomList' });
        break;
      case 'analytics':
        navigation.navigate('MainTabs', { screen: 'Analytics' });
        break;
      case 'receptionist':
        navigation.navigate('ReceptionistBuilder');
        break;
      case 'bookings':
        navigation.navigate('BookingCalendar');
        break;
      case 'profile3d':
        navigation.navigate('MainTabs', { screen: 'Showroom' });
        break;
      case 'share':
        navigation.navigate('ShareSheet', { shareUrl: SHARE_URL });
        break;
      case 'logout':
        handleLogout();
        break;
      default:
        break;
    }
  };

  return (
    <View style={styles.root}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={[styles.headerWrap, { paddingTop: insets.top + 10 }]}>
          <Viewport3DContainer
            height={184}
            showGrid
            gridOpacity={0.7}
            environment="showroom"
            neon={false}
            style={styles.headerViewport}
            floorColor={showroom.floorMaterial?.swatch}
          >
            <Model3DViewer
              carId={showroom.coverCarId}
              modelUri={showroom.model3D.modelUri}
              height={158}
              autoRotate={false}
              style={[styles.headerCar, { width: 226 }]}
            />
            <View style={[StyleSheet.absoluteFill, styles.headerOverlay]} pointerEvents="none">
              <GlassHUD dark style={styles.headerBadge}>
                <HUDText style={styles.headerBadgeText}>DOANH NGHIỆP ĐÃ XÁC THỰC</HUDText>
              </GlassHUD>
              <HUDText style={styles.headerTitle}>{profile.businessName}</HUDText>
              <HUDText style={styles.headerOwner}>Người đại diện: {profile.ownerName}</HUDText>
            </View>
          </Viewport3DContainer>
        </View>

        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <AppText style={styles.avatarText}>NT</AppText>
          </View>
          <View style={styles.profileText}>
            <View style={styles.nameRow}>
              <AppText variant="cardTitle" style={styles.profileName} numberOfLines={1}>
                {profile.ownerName}
              </AppText>
              <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
            </View>
            <AppText variant="caption" style={styles.profileRole}>
              Founder & Showroom Director
            </AppText>
            <AppText variant="caption" style={styles.profileCompany} numberOfLines={1}>
              {profile.businessName}
            </AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cập nhật hồ sơ doanh nghiệp"
            onPress={openEditor}
            style={({ pressed }) => [styles.editButton, pressed && styles.menuPressed]}
          >
            <Ionicons name="create-outline" size={15} color={COLORS.primary} />
            <AppText variant="micro" style={styles.editButtonText}>
              Sửa
            </AppText>
          </Pressable>
        </View>

        <View style={styles.verifiedRow}>
          <StatusChip label="Đã xác thực danh tính" tone="success" icon="shield-checkmark-outline" />
          <StatusChip label="ShowSpace Partner" tone="teal" icon="sparkles-outline" />
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <AppText variant="metric" style={[styles.statValue, { color: COLORS.success }]}>
              {liveCount}
            </AppText>
            <AppText variant="micro" style={styles.statLabel}>
              SHOWROOM LIVE
            </AppText>
          </View>
          <View style={styles.statCard}>
            <AppText variant="metric" style={[styles.statValue, { color: COLORS.accent }]}>
              {formatKpiValue(summary.views)}
            </AppText>
            <AppText variant="micro" style={styles.statLabel}>
              TỔNG LƯỢT XEM
            </AppText>
          </View>
          <View style={styles.statCard}>
            <AppText variant="metric" style={[styles.statValue, { color: COLORS.tealDeep }]}>
              {formatKpiValue(summary.qrScans)}
            </AppText>
            <AppText variant="micro" style={styles.statLabel}>
              LƯỢT QUÉT QR
            </AppText>
          </View>
        </View>

        <View style={styles.infoCard}>
          <AppText variant="section" style={styles.cardTitle}>
            Thông tin doanh nghiệp
          </AppText>
          {infoRows.map((row, index) => (
            <View
              key={row.label}
              style={[styles.infoRow, index < infoRows.length - 1 ? styles.infoRowBorder : null]}
            >
              <View style={styles.infoIcon}>
                <Ionicons name={row.icon} size={15} color={COLORS.primary} />
              </View>
              <View style={styles.infoText}>
                <AppText variant="micro" style={styles.infoLabel}>
                  {row.label}
                </AppText>
                <AppText variant="caption" style={styles.infoValue} numberOfLines={2}>
                  {row.value}
                </AppText>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.infoCard}>
          <AppText variant="section" style={styles.cardTitle}>
            Máy chủ dựng 3D tự tải
          </AppText>
          <AppText variant="caption" style={styles.serverIntro}>
            Dùng COLMAP chạy ngay trên PC của bạn — không cần cloud, không cần API key.
            Trên điện thoại hãy nhập địa chỉ IP LAN của PC (ví dụ http://192.168.1.10:8420).
          </AppText>
          <TextField
            label="Địa chỉ server"
            value={serverUrl}
            onChangeText={setServerUrl}
            placeholder="vd: http://192.168.1.10:8420"
            keyboardType="url"
            icon="server-outline"
            helper="Web: http://localhost:8420 • Điện thoại: IP LAN của PC cài COLMAP"
          />
          <AppButton
            label="Kiểm tra kết nối"
            icon="wifi-outline"
            variant="secondary"
            size="sm"
            loading={serverChecking}
            onPress={handleTestServer}
            style={styles.serverButton}
          />
        </View>

        <View style={styles.menuCard}>
          {MENU.map((item, index) => {
            const isLogout = item.id === 'logout';
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                onPress={() => handleMenu(item.id)}
                style={({ pressed }) => [
                  styles.menuRow,
                  index < MENU.length - 1 ? styles.menuRowBorder : null,
                  pressed && styles.menuPressed,
                ]}
              >
                <View style={[styles.menuIcon, isLogout ? styles.menuIconDanger : null]}>
                  <Ionicons name={item.icon} size={17} color={isLogout ? COLORS.error : COLORS.primary} />
                </View>
                <View style={styles.menuText}>
                  <AppText variant="body" style={[styles.menuLabel, isLogout ? styles.menuLabelDanger : null]}>
                    {item.label}
                  </AppText>
                  <AppText variant="caption" style={styles.menuDesc} numberOfLines={1}>
                    {item.description}
                  </AppText>
                </View>
                <Ionicons name="chevron-forward" size={15} color={COLORS.textSecondary} />
              </Pressable>
            );
          })}
        </View>

        <AppText variant="micro" align="center" style={styles.version}>
          SHOWSPACE 3D • PHIÊN BẢN 1.0.0 • NGÔ MINH TÚ
        </AppText>
      </ScrollView>

      <Modal
        visible={editing}
        transparent
        animationType="slide"
        onRequestClose={() => setEditing(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { paddingBottom: insets.bottom + 16 }]}>
            <View style={styles.modalHeader}>
              <AppText variant="section" style={styles.modalTitle}>
                Cập nhật hồ sơ doanh nghiệp
              </AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Đóng"
                onPress={() => setEditing(false)}
                style={({ pressed }) => [styles.modalClose, pressed && styles.menuPressed]}
              >
                <Ionicons name="close" size={18} color={COLORS.textSecondary} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} style={styles.modalBody}>
              <TextField
                label="Tên doanh nghiệp"
                value={draftProfile.businessName}
                onChangeText={(value) => setDraftProfile((prev) => ({ ...prev, businessName: value }))}
                placeholder="vd: HosapiTech Đà Nẵng"
                icon="business-outline"
              />
              <TextField
                label="Người đại diện"
                value={draftProfile.ownerName}
                onChangeText={(value) => setDraftProfile((prev) => ({ ...prev, ownerName: value }))}
                placeholder="vd: Ngô Minh Tú"
                icon="person-outline"
              />
              <TextField
                label="Mã số thuế"
                value={draftProfile.taxCode}
                onChangeText={(value) => setDraftProfile((prev) => ({ ...prev, taxCode: value }))}
                placeholder="vd: 0401986868"
                icon="receipt-outline"
              />
              <TextField
                label="Địa chỉ"
                value={draftProfile.address}
                onChangeText={(value) => setDraftProfile((prev) => ({ ...prev, address: value }))}
                placeholder="Số nhà, đường, quận, thành phố"
                icon="location-outline"
              />
              <TextField
                label="Điện thoại"
                value={draftProfile.phone}
                onChangeText={(value) => setDraftProfile((prev) => ({ ...prev, phone: value }))}
                placeholder="vd: 0236 388 6868"
                keyboardType="phone-pad"
                icon="call-outline"
              />
              <TextField
                label="Email"
                value={draftProfile.email}
                onChangeText={(value) => setDraftProfile((prev) => ({ ...prev, email: value }))}
                placeholder="vd: contact@hosapitech.vn"
                keyboardType="email-address"
                icon="mail-outline"
              />
              <TextField
                label="Website"
                value={draftProfile.website}
                onChangeText={(value) => setDraftProfile((prev) => ({ ...prev, website: value }))}
                placeholder="vd: hosapitech.vn"
                keyboardType="url"
                icon="globe-outline"
              />
              <TextField
                label="Giới thiệu"
                value={draftProfile.description}
                onChangeText={(value) => setDraftProfile((prev) => ({ ...prev, description: value }))}
                placeholder="Mô tả ngắn về doanh nghiệp"
                icon="document-text-outline"
                multiline
              />
            </ScrollView>
            <View style={styles.modalActions}>
              <AppButton
                label="Hủy"
                variant="ghost"
                onPress={() => setEditing(false)}
                style={styles.modalCancel}
              />
              <AppButton
                label="Lưu hồ sơ"
                icon="save-outline"
                variant="primary"
                loading={saving}
                onPress={handleSaveProfile}
                style={styles.modalSave}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingBottom: 110 },
  headerWrap: { paddingHorizontal: SPACING.screenPadding },
  headerViewport: { borderColor: COLORS.creamSand, ...SHADOWS.cardStyle },
  headerCar: { position: 'absolute', right: -26, bottom: -18, opacity: 0.92 },
  headerOverlay: { padding: 15, justifyContent: 'flex-start' },
  headerBadge: { alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 4 },
  headerBadgeText: { fontSize: 8, letterSpacing: 0.7, color: COLORS.accentLight },
  headerTitle: {
    marginTop: 12,
    maxWidth: 240,
    fontFamily: 'OpenSans_800ExtraBold',
    fontSize: 19,
    lineHeight: 25,
  },
  headerOwner: { marginTop: 5, fontSize: 9.5, color: 'rgba(255,255,255,0.76)' },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: SPACING.screenPadding,
    marginTop: 12,
    padding: 14,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.creamSand,
    ...SHADOWS.cardStyle,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: COLORS.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: { fontFamily: 'OpenSans_800ExtraBold', fontSize: 18, color: COLORS.onPrimary },
  profileText: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center' },
  profileName: { fontSize: 16, lineHeight: 21, marginRight: 6 },
  profileRole: { marginTop: 2, fontSize: 10, color: COLORS.textSecondary },
  profileCompany: { marginTop: 3, fontSize: 9.5, color: COLORS.primary },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: RADIUS.buttonSmall,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceSubtle,
  },
  editButtonText: { marginLeft: 3, fontSize: 9.5, color: COLORS.primary },
  verifiedRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingHorizontal: SPACING.screenPadding,
    marginTop: 9,
  },
  statsRow: { flexDirection: 'row', gap: 8, paddingHorizontal: SPACING.screenPadding, marginTop: 12 },
  statCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.creamSand,
    ...SHADOWS.cardStyle,
  },
  statValue: { fontSize: 17, lineHeight: 21, fontVariant: ['tabular-nums'] },
  statLabel: { marginTop: 3, fontSize: 7.5, letterSpacing: 0.35, color: COLORS.textSecondary },
  infoCard: {
    marginHorizontal: SPACING.screenPadding,
    marginTop: 12,
    padding: 13,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.creamSand,
    ...SHADOWS.cardStyle,
  },
  cardTitle: { fontSize: 16, lineHeight: 21, marginBottom: 4 },
  serverIntro: { marginBottom: 8, fontSize: 10, lineHeight: 15 },
  serverButton: { marginTop: 8 },
  infoRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 9 },
  infoRowBorder: { borderBottomWidth: 1, borderBottomColor: COLORS.borderAlt },
  infoIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 9,
  },
  infoText: { flex: 1 },
  infoLabel: { fontSize: 8.5, color: COLORS.textSecondary, letterSpacing: 0.3 },
  infoValue: { marginTop: 2, fontSize: 10.5, lineHeight: 15, color: COLORS.textPrimary },
  menuCard: {
    marginHorizontal: SPACING.screenPadding,
    marginTop: 12,
    paddingHorizontal: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.creamSand,
    ...SHADOWS.cardStyle,
  },
  menuRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11 },
  menuRowBorder: { borderBottomWidth: 1, borderBottomColor: COLORS.borderAlt },
  menuPressed: { borderRadius: RADIUS.small, backgroundColor: COLORS.warmCream },
  menuIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  menuIconDanger: { backgroundColor: COLORS.errorContainer },
  menuText: { flex: 1, paddingRight: 6 },
  menuLabel: { fontSize: 12.5, lineHeight: 17, color: COLORS.textPrimary },
  menuLabelDanger: { color: COLORS.error },
  menuDesc: { marginTop: 2, fontSize: 9, lineHeight: 13, color: COLORS.textSecondary },
  version: { marginTop: 18, fontSize: 8, letterSpacing: 0.8, color: COLORS.textSecondary },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'flex-end' },
  modalSheet: {
    maxHeight: '88%',
    backgroundColor: COLORS.background,
    borderTopLeftRadius: RADIUS.card,
    borderTopRightRadius: RADIUS.card,
    paddingHorizontal: SPACING.screenPadding,
    paddingTop: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: { fontSize: 17, lineHeight: 22 },
  modalClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceSubtle,
  },
  modalBody: { flexGrow: 0 },
  modalActions: { flexDirection: 'row', gap: 8, marginTop: 4 },
  modalCancel: { flex: 1 },
  modalSave: { flex: 1.4 },
});

export default BusinessProfileScreen;
