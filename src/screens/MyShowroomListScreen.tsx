import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import AppButton from '../components/ui/AppButton';
import AppText from '../components/ui/AppText';
import Chip from '../components/ui/Chip';
import { StatusChip } from '../components/ui/Chip';
import TabHeading from '../components/navigation/TabHeading';
import { GlassHUD, HUDText } from '../components/viewport/GlassHUD';
import TemplateScene from '../components/viewport/TemplateScene';
import { COLORS, RADIUS, SHADOWS, SIZES, SPACING } from '../theme';
import { FLOOR_MATERIALS, MOCK_CARS, SHOWROOM_TEMPLATES } from '../data/mockData';
import type { RootStackParamList, TemplateCategory } from '../types';
import { formatCompactNumber, formatPrice } from '../utils/format';
import { buildShowroomShareUrl } from '../utils/shareUrl';
import { getCountsFor, type ShowroomCounts } from '../data/analytics';
import { useShowroom } from '../store/showroomStore';
import { useReceptionist } from '../store/receptionistStore';
import { useBooking } from '../store/bookingStore';

type IonIconName = React.ComponentProps<typeof Ionicons>['name'];
type StatusFilter = 'all' | 'live' | 'draft';

/** Một thẻ showroom dựng từ dữ liệu thật: bản nháp hiện tại + danh sách đã xuất bản. */
interface ShowroomCard {
  id: string;
  analyticsId: string;
  name: string;
  carName: string;
  price: number;
  status: 'live' | 'draft';
  templateCategory: TemplateCategory;
  coverCarId: string;
  updatedAt: string;
  shareUrl: string;
  isDraft: boolean;
}

const FILTERS: { id: StatusFilter; label: string; icon: IonIconName }[] = [
  { id: 'all', label: 'Tất cả', icon: 'apps-outline' },
  { id: 'live', label: 'Đang Live', icon: 'radio-button-on' },
  { id: 'draft', label: 'Bản nháp', icon: 'document-text-outline' },
];

const STATUS_META: Record<
  'live' | 'draft',
  { label: string; tone: 'success' | 'orange'; icon: IonIconName; dot: string }
> = {
  live: { label: 'Đang Live', tone: 'success', icon: 'radio-button-on', dot: COLORS.success },
  draft: { label: 'Bản nháp', tone: 'orange', icon: 'document-text-outline', dot: COLORS.accentLight },
};

const CATEGORY_LABEL: Record<TemplateCategory, string> = {
  luxury: 'LUXURY',
  studio: 'STUDIO',
  industrial: 'INDUSTRIAL',
  cyber: 'CYBER',
};

const formatDate = (iso: string): string => {
  const time = Date.parse(iso);
  if (Number.isNaN(time)) return '—';
  return new Date(time).toLocaleDateString('vi-VN');
};

const EMPTY_COUNTS: ShowroomCounts = { views: 0, qrScans: 0, shares: 0 };

const MyShowroomListScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { published, showroom } = useShowroom();
  const { receptionists } = useReceptionist();
  const { counts: bookingCounts } = useBooking();
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [counts, setCounts] = useState<Record<string, ShowroomCounts>>({});
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** Nối showroom đã xuất bản + bản nháp đang làm thành danh sách thật của doanh nghiệp. */
  const showrooms = useMemo<ShowroomCard[]>(() => {
    const liveCards: ShowroomCard[] = published.map((item) => {
      const car = MOCK_CARS.find((entry) => entry.id === item.coverCarId) ?? MOCK_CARS[0];
      return {
        id: item.id,
        analyticsId: item.sourceShowroomId || item.id,
        name: item.name,
        carName: car.name,
        price: item.price,
        status: 'live',
        templateCategory: item.templateCategory,
        coverCarId: item.coverCarId,
        updatedAt: item.publishedAt,
        shareUrl: item.shareUrl || buildShowroomShareUrl(item.id),
        isDraft: false,
      };
    });

    const draftCards: ShowroomCard[] =
      showroom.status === 'published'
        ? []
        : [
            {
              id: showroom.id,
              analyticsId: showroom.id,
              name: showroom.productInfo?.name || showroom.name,
              carName:
                (MOCK_CARS.find((entry) => entry.id === showroom.coverCarId) ?? MOCK_CARS[0]).name,
              price: showroom.productInfo?.price ?? 0,
              status: 'draft',
              templateCategory: showroom.template?.category ?? 'studio',
              coverCarId: showroom.coverCarId,
              updatedAt: showroom.updatedAt,
              shareUrl: showroom.publishData?.shareUrl ?? buildShowroomShareUrl(showroom.id),
              isDraft: true,
            },
          ];

    return [...draftCards, ...liveCards];
  }, [published, showroom]);

  const loadCounts = useCallback(async () => {
    if (showrooms.length === 0) {
      setCounts({});
      return;
    }
    const entries = await Promise.all(
      showrooms.map(async (item) => [item.analyticsId, await getCountsFor(item.analyticsId)] as const)
    );
    setCounts(Object.fromEntries(entries));
  }, [showrooms]);

  useEffect(() => {
    void loadCounts();
  }, [loadCounts]);

  useEffect(
    () => () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    },
    []
  );

  const countsByFilter = useMemo(
    () => ({
      all: showrooms.length,
      live: showrooms.filter((item) => item.status === 'live').length,
      draft: showrooms.filter((item) => item.status === 'draft').length,
    }),
    [showrooms]
  );

  const totalViews = useMemo(
    () =>
      showrooms.reduce((sum, item) => sum + (counts[item.analyticsId]?.views ?? 0), 0),
    [showrooms, counts]
  );

  const filteredShowrooms = useMemo(
    () => showrooms.filter((item) => filter === 'all' || item.status === filter),
    [showrooms, filter]
  );

  const handleRefresh = () => {
    setRefreshing(true);
    void loadCounts();
    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
    refreshTimerRef.current = setTimeout(() => setRefreshing(false), 550);
  };

  const goToCreate = () => navigation.navigate('Step2_CameraScan360');

  const renderShowroom = (item: ShowroomCard) => {
    const template =
      SHOWROOM_TEMPLATES.find((entry) => entry.category === item.templateCategory) ?? SHOWROOM_TEMPLATES[0];
    const meta = STATUS_META[item.status];
    const stats = counts[item.analyticsId] ?? EMPTY_COUNTS;

    return (
      <View key={`${item.status}-${item.id}`} style={styles.card}>
        <View style={styles.cardTop}>
          <View style={styles.sceneBox}>
            <TemplateScene
              template={template}
              floorMaterial={FLOOR_MATERIALS[0]}
              carId={item.coverCarId}
              height={132}
            />
            <View style={[StyleSheet.absoluteFill, styles.sceneOverlay]} pointerEvents="none">
              <GlassHUD dark style={styles.sceneStatusHud}>
                <View style={[styles.statusDot, { backgroundColor: meta.dot }]} />
                <HUDText style={styles.sceneStatusText}>{meta.label.toUpperCase()}</HUDText>
              </GlassHUD>
              <View style={styles.categoryHud}>
                <GlassHUD dark>
                  <HUDText style={styles.categoryText}>{CATEGORY_LABEL[item.templateCategory]}</HUDText>
                </GlassHUD>
              </View>
            </View>
          </View>

          <View style={styles.cardInfo}>
            <AppText variant="cardTitle" style={styles.cardName} numberOfLines={2}>
              {item.name}
            </AppText>
            <AppText variant="caption" style={styles.carName} numberOfLines={2}>
              {item.carName}
            </AppText>
            <AppText variant="price" style={styles.price}>
              {formatPrice(item.price)}
            </AppText>
            <View style={styles.statLine}>
              <Ionicons name="eye-outline" size={12} color={COLORS.textSecondary} />
              <AppText variant="micro" style={styles.statText}>
                {formatCompactNumber(stats.views)} lượt xem
              </AppText>
            </View>
            <View style={styles.statLine}>
              <Ionicons name="qr-code-outline" size={12} color={COLORS.textSecondary} />
              <AppText variant="micro" style={styles.statText}>
                {formatCompactNumber(stats.qrScans)} lượt quét QR
              </AppText>
            </View>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <StatusChip label={meta.label} tone={meta.tone} icon={meta.icon} />
          <AppText variant="micro" style={styles.updatedAt}>
            Cập nhật {formatDate(item.updatedAt)}
          </AppText>
        </View>

        <View style={styles.cardActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Xem trước showroom ${item.name}`}
            onPress={() =>
              navigation.navigate('ShowroomPreview', { showroomId: item.id, name: item.name })
            }
            style={({ pressed }) => [styles.previewButton, pressed && styles.pressed]}
          >
            <Ionicons name="eye-outline" size={14} color={COLORS.onPrimary} />
            <AppText variant="caption" style={styles.previewButtonText}>
              Xem trước
            </AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate('ARQuickLook', { showroomId: item.id, name: item.name })}
            style={({ pressed }) => [styles.ghostButton, pressed && styles.pressed]}
          >
            <Ionicons name="cube-outline" size={14} color={COLORS.primary} />
            <AppText variant="caption" style={styles.ghostButtonText}>
              AR 1:1
            </AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate('ShareSheet', { shareUrl: item.shareUrl })}
            style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
          >
            <Ionicons name="share-social-outline" size={14} color={COLORS.onPrimary} />
            <AppText variant="caption" style={styles.primaryButtonText}>
              Chia sẻ
            </AppText>
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={COLORS.accent}
            colors={[COLORS.accent]}
          />
        }
      >
        <TabHeading
          eyebrow="QUẢN LÝ SHOWROOM"
          title="Showroom Của Tôi"
          subtitle="Mọi showroom do doanh nghiệp tạo, lưu thật trên thiết bị và cập nhật lượt xem/thống kê theo thời gian."
        />

        <View style={styles.serviceSection}>
          <AppText variant="section" style={styles.serviceTitle}>Dịch Vụ Showroom</AppText>
          <AppText variant="caption" style={styles.serviceSubtitle}>
            Tiếp tân ảo nói chuyện với khách và lịch đặt xem xe — đều nằm ngay trong ứng dụng.
          </AppText>
          <View style={styles.serviceRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tạo tiếp tân ảo 3D"
              onPress={() => navigation.navigate('ReceptionistBuilder')}
              style={({ pressed }) => [styles.serviceCard, pressed && styles.pressed]}
            >
              <View style={[styles.serviceIcon, { backgroundColor: COLORS.warmCream }]}>
                <Ionicons name="person-outline" size={19} color={COLORS.primary} />
              </View>
              <AppText variant="caption" style={styles.serviceLabel}>Tiếp Tân 3D</AppText>
              <AppText variant="micro" style={styles.serviceMeta}>
                {receptionists.length} tiếp tân • {receptionists.filter((item) => item.published).length} đang gắn
              </AppText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Xem lịch đặt"
              onPress={() => navigation.navigate('BookingCalendar')}
              style={({ pressed }) => [styles.serviceCard, pressed && styles.pressed]}
            >
              <View style={[styles.serviceIcon, { backgroundColor: COLORS.tealSoft }]}>
                <Ionicons name="calendar-outline" size={19} color={COLORS.tealDeep} />
              </View>
              <AppText variant="caption" style={styles.serviceLabel}>Lịch Đặt</AppText>
              <AppText variant="micro" style={styles.serviceMeta}>
                {bookingCounts.pending} chờ xác nhận • {bookingCounts.all} lịch
              </AppText>
            </Pressable>
          </View>
        </View>

        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <AppText variant="metric" style={styles.summaryValue}>
              {countsByFilter.all}
            </AppText>
            <AppText variant="micro" style={styles.summaryLabel}>
              TỔNG SHOWROOM
            </AppText>
          </View>
          <View style={styles.summaryCard}>
            <AppText variant="metric" style={[styles.summaryValue, { color: COLORS.success }]}>
              {countsByFilter.live}
            </AppText>
            <AppText variant="micro" style={styles.summaryLabel}>
              ĐANG LIVE
            </AppText>
          </View>
          <View style={styles.summaryCard}>
            <AppText variant="metric" style={[styles.summaryValue, { color: COLORS.accent }]}>
              {formatCompactNumber(totalViews)}
            </AppText>
            <AppText variant="micro" style={styles.summaryLabel}>
              LƯỢT XEM
            </AppText>
          </View>
        </View>

        <View style={styles.filterWrapper}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
            {FILTERS.map((item) => (
              <Chip
                key={item.id}
                label={item.label}
                icon={item.icon}
                count={countsByFilter[item.id]}
                active={filter === item.id}
                onPress={() => setFilter(item.id)}
                style={styles.filterChip}
              />
            ))}
          </ScrollView>
        </View>

        <View style={styles.listHeader}>
          <AppText variant="section" style={styles.listTitle}>
            Danh sách showroom
          </AppText>
          <AppText variant="caption" style={styles.listCount}>
            {filteredShowrooms.length} không gian
          </AppText>
        </View>

        {filteredShowrooms.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <Ionicons name="cube-outline" size={28} color={COLORS.textSecondary} />
            </View>
            <AppText variant="cardTitle" style={styles.emptyTitle}>
              Chưa có showroom trong nhóm này
            </AppText>
            <AppText variant="caption" align="center" style={styles.emptyDesc}>
              Bắt đầu quy trình 10 bước để tạo không gian 3D đầu tiên cho doanh nghiệp của bạn.
            </AppText>
            <AppButton
              label="Tạo showroom mới"
              onPress={goToCreate}
              icon="add-circle-outline"
              variant="primary"
              fullWidth={false}
              style={styles.emptyButton}
            />
          </View>
        ) : (
          filteredShowrooms.map(renderShowroom)
        )}

        <View style={styles.createCard}>
          <View style={styles.createIconRow}>
            <View style={styles.createIconBg}>
              <Ionicons name="scan-circle-outline" size={28} color={COLORS.accent} />
            </View>
            <View style={styles.createLivePill}>
              <View style={styles.createLiveDot} />
              <AppText style={styles.createLiveText}>{countsByFilter.live} LIVE</AppText>
            </View>
          </View>
          <View style={styles.createText}>
            <AppText variant="cardTitle" style={styles.createTitle}>
              Tạo showroom kỹ thuật số mới
            </AppText>
            <AppText variant="caption" style={styles.createDesc}>
              Quét 60 góc, dựng mô hình 3D và phát hành mã QR AR trong 10 bước.
            </AppText>
          </View>
          <AppButton
            label="Tạo showroom mới"
            onPress={goToCreate}
            icon="scan-outline"
            variant="accent"
            size="md"
            fullWidth
            style={styles.createButton}
          />
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingBottom: 110 },
  serviceSection: { paddingHorizontal: SPACING.screenPadding, marginTop: 4 },
  serviceTitle: { fontSize: 17, lineHeight: 22 },
  serviceSubtitle: { marginTop: 3, fontSize: 10, lineHeight: 14, color: COLORS.textSecondary },
  serviceRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  serviceCard: {
    flex: 1, padding: 11, borderRadius: RADIUS.card, backgroundColor: COLORS.surface,
    borderWidth: 1, borderColor: COLORS.borderAlt, ...SHADOWS.cardStyle,
  },
  serviceIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  serviceLabel: { fontSize: 11.5, fontFamily: 'OpenSans_700Bold' },
  serviceMeta: { marginTop: 3, fontSize: 8.5, lineHeight: 12, color: COLORS.textSecondary },
  summaryRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: SPACING.screenPadding,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    alignItems: 'center',
    paddingVertical: 11,
    ...SHADOWS.cardStyle,
  },
  summaryValue: { fontSize: 17, lineHeight: 21, color: COLORS.primary, fontVariant: ['tabular-nums'] },
  summaryLabel: { fontSize: 7.5, letterSpacing: 0.4, color: COLORS.textSecondary, marginTop: 3 },
  filterWrapper: { height: 44, justifyContent: 'center', marginTop: 14 },
  filterRow: { paddingHorizontal: SPACING.screenPadding },
  filterChip: { height: SIZES.chip, marginRight: 8 },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.screenPadding,
    marginTop: 8,
    marginBottom: 10,
  },
  listTitle: { fontSize: 17, lineHeight: 22 },
  listCount: { color: COLORS.textSecondary },
  card: {
    marginHorizontal: SPACING.screenPadding,
    marginBottom: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.creamSand,
    overflow: 'hidden',
    ...SHADOWS.cardStyle,
  },
  cardTop: { padding: 10, paddingBottom: 4 },
  sceneBox: { width: '100%', height: 132, borderRadius: RADIUS.viewport3D, overflow: 'hidden' },
  sceneOverlay: { padding: 6 },
  sceneStatusHud: { position: 'absolute', top: 6, left: 6, paddingHorizontal: 6, paddingVertical: 3 },
  sceneStatusText: { fontSize: 7.5, letterSpacing: 0.4 },
  statusDot: { width: 5, height: 5, borderRadius: 3, marginRight: 4 },
  categoryHud: { position: 'absolute', left: 6, bottom: 6 },
  categoryText: { fontSize: 7, letterSpacing: 0.6, color: COLORS.accentLight },
  cardInfo: { paddingTop: 10, paddingRight: 2 },
  cardName: { fontSize: 12.5, lineHeight: 17 },
  carName: { fontSize: 9.5, lineHeight: 13, marginTop: 2, color: COLORS.textSecondary },
  price: { fontSize: 13.5, lineHeight: 18, marginTop: 5, color: COLORS.primary, fontVariant: ['tabular-nums'] },
  statLine: { flexDirection: 'row', alignItems: 'center', marginTop: 5 },
  statText: { marginLeft: 5, fontSize: 9, lineHeight: 12, color: COLORS.textSecondary },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderAlt,
  },
  updatedAt: { fontSize: 8.5, color: COLORS.textSecondary },
  cardActions: { flexDirection: 'row', gap: 6, padding: 10, paddingTop: 9 },
  previewButton: {
    flex: 1,
    height: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.buttonSmall,
    borderWidth: 1,
    borderColor: COLORS.tealDeep,
    backgroundColor: COLORS.tealDeep,
  },
  previewButtonText: { marginLeft: 4, fontSize: 10.5, color: COLORS.onPrimary },
  ghostButton: {
    flex: 1,
    height: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.buttonSmall,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceSubtle,
  },
  ghostButtonText: { marginLeft: 4, fontSize: 10.5, color: COLORS.primary },
  primaryButton: {
    flex: 1,
    height: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.buttonSmall,
    backgroundColor: COLORS.primary,
  },
  primaryButtonText: { marginRight: 4, fontSize: 10.5, color: COLORS.onPrimary },
  pressed: { opacity: 0.86 },
  emptyCard: {
    marginHorizontal: SPACING.screenPadding,
    marginBottom: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    padding: 22,
    alignItems: 'center',
    ...SHADOWS.cardStyle,
  },
  emptyIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: { fontSize: 14, lineHeight: 19, textAlign: 'center' },
  emptyDesc: { marginTop: 5, marginBottom: 14, maxWidth: 270 },
  emptyButton: { minWidth: 180 },
  createCard: {
    marginHorizontal: SPACING.screenPadding,
    marginTop: 2,
    padding: 16,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.primaryDark,
    ...SHADOWS.cardStyle,
  },
  createIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  createIconBg: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(168,85,15,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  createLivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(18,128,92,0.22)',
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: 'rgba(18,128,92,0.4)',
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  createLiveDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: COLORS.success, marginRight: 5 },
  createLiveText: { fontFamily: 'OpenSans_700Bold', fontSize: 9, color: COLORS.success, letterSpacing: 0.5 },
  createText: { marginBottom: 12 },
  createTitle: { fontSize: 14, lineHeight: 19, color: COLORS.onPrimary },
  createDesc: { marginTop: 4, fontSize: 10.5, lineHeight: 15, color: 'rgba(255,255,255,0.78)' },
  createButton: { borderColor: COLORS.accent },
});

export default MyShowroomListScreen;
