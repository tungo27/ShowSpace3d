import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AppText from '../components/ui/AppText';
import ProgressBar from '../components/ui/ProgressBar';
import { GlassHUD, HUDText } from '../components/viewport/GlassHUD';
import Model3DViewer from '../components/viewport/Model3DViewer';
import Viewport3DContainer from '../components/viewport/Viewport3DContainer';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme';
import { MOCK_CARS } from '../data/mockData';
import type { AnalyticsPoint, AnalyticsSummary, RootStackParamList } from '../types';
import { formatPrice } from '../utils/format';
import { useShowroom } from '../store/showroomStore';
import { getAnalyticsSummary, getAnalyticsTrend, getCountsFor } from '../data/analytics';

type IonIconName = React.ComponentProps<typeof Ionicons>['name'];

interface KpiCard {
  id: string;
  label: string;
  value: string;
  delta: string;
  icon: IonIconName;
  color: string;
}

interface RankedShowroom {
  id: string;
  name: string;
  carName: string;
  price: number;
  views: number;
  qrScans: number;
}

const EMPTY_SUMMARY: AnalyticsSummary = {
  views: 0,
  qrScans: 0,
  engagement: 0,
  shares: 0,
  viewsDelta: '0%',
  qrDelta: '0%',
  engagementDelta: '0%',
};

const EMPTY_POINT: AnalyticsPoint = { label: '—', views: 0, scans: 0 };

/** 12.500 -> 12.5K, 3.860 -> 3.86K, 1.284 -> 1.28K. */
const formatKpiValue = (value: number): string => {
  if (value >= 1000) {
    return `${(value / 1000).toFixed(2).replace(/0+$/, '').replace(/\.$/, '')}K`;
  }
  return String(value);
};

const AnalyticsScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const { showroom, published } = useShowroom();

  const [summary, setSummary] = useState<AnalyticsSummary>(EMPTY_SUMMARY);
  const [trend, setTrend] = useState<AnalyticsPoint[]>([]);
  const [ranking, setRanking] = useState<RankedShowroom[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);

  /** Đọc analytics thật + nối lượt xem/QR của từng showroom đã xuất bản. */
  useFocusEffect(
    useCallback(() => {
      let active = true;
      const load = async () => {
        try {
          const [nextSummary, nextTrend] = await Promise.all([
            getAnalyticsSummary(),
            getAnalyticsTrend(),
          ]);
          const ranked = await Promise.all(
            published.map(async (item) => {
              const car = MOCK_CARS.find((entry) => entry.id === item.coverCarId) ?? MOCK_CARS[0];
              const counts = await getCountsFor(item.sourceShowroomId || item.id);
              return {
                id: item.id,
                name: item.name,
                carName: car.name,
                price: item.price,
                views: counts.views,
                qrScans: counts.qrScans,
              };
            })
          );
          if (!active) return;
          setSummary(nextSummary);
          setTrend(nextTrend);
          setRanking(ranked.sort((a, b) => b.views - a.views));
          setSelectedIndex(Math.max(0, nextTrend.length - 1));
        } catch (error) {
          console.error('[Analytics] Lỗi tải dữ liệu:', error);
        }
      };
      void load();
      return () => {
        active = false;
      };
    }, [published])
  );

  const maxViews = useMemo(
    () => Math.max(...trend.map((point) => point.views), 1),
    [trend]
  );

  const totalViews = useMemo(() => trend.reduce((sum, point) => sum + point.views, 0), [trend]);

  const weekendViews = useMemo(
    () =>
      trend
        .filter((point) => point.label === 'T7' || point.label === 'CN')
        .reduce((sum, point) => sum + point.views, 0),
    [trend]
  );

  const scanGrowth = useMemo(() => {
    const first = trend[0]?.scans ?? 0;
    const last = trend[trend.length - 1]?.scans ?? 0;
    if (first <= 0) return last > 0 ? '+100%' : '0%';
    const percent = ((last - first) / first) * 100;
    return `${percent >= 0 ? '+' : ''}${percent.toFixed(1)}%`;
  }, [trend]);

  const topShowrooms = ranking.slice(0, 3);
  const topViews = topShowrooms[0]?.views ?? 0;
  const selectedPoint = trend[selectedIndex] ?? trend[trend.length - 1] ?? EMPTY_POINT;
  const weekendShare = totalViews > 0 ? Math.round((weekendViews / totalViews) * 100) : 0;

  const kpiCards: KpiCard[] = [
    {
      id: 'views',
      label: 'Lượt xem không gian 3D',
      value: formatKpiValue(summary.views),
      delta: summary.viewsDelta,
      icon: 'eye-outline',
      color: COLORS.accent,
    },
    {
      id: 'qr',
      label: 'Lượt quét mã QR',
      value: formatKpiValue(summary.qrScans),
      delta: summary.qrDelta,
      icon: 'qr-code-outline',
      color: COLORS.tealDeep,
    },
    {
      id: 'engagement',
      label: 'Tỷ lệ tương tác',
      value: `${summary.engagement}%`,
      delta: summary.engagementDelta,
      icon: 'heart-circle-outline',
      color: COLORS.primaryAccent,
    },
    {
      id: 'shares',
      label: 'Lượt chia sẻ liên kết',
      value: formatKpiValue(summary.shares),
      delta: scanGrowth,
      icon: 'share-social-outline',
      color: COLORS.warning,
    },
  ];

  return (
    <View style={styles.root}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={[styles.headerWrap, { paddingTop: insets.top + 10 }]}>
          <Viewport3DContainer height={196} showGrid gridOpacity={0.85}>
            <Model3DViewer
              carId={showroom.coverCarId}
              modelUri={showroom.model3D.modelUri}
              height={180}
              autoRotate={false}
              style={[styles.headerCar, { width: 248 }]}
            />
            <View style={[StyleSheet.absoluteFill, styles.headerOverlay]} pointerEvents="none">
              <GlassHUD dark style={styles.headerBadge}>
                <HUDText style={styles.headerBadgeText}>SHOWSPACE ANALYTICS</HUDText>
              </GlassHUD>
              <HUDText style={styles.headerTitle}>Thống Kê Showroom</HUDText>
              <HUDText style={styles.headerSubtitle}>
                Hiệu suất không gian 3D của showroom.
              </HUDText>
              <View style={styles.headerBigRow}>
                <HUDText style={styles.headerBigValue}>{formatKpiValue(summary.views)}</HUDText>
                <GlassHUD dark style={styles.headerDelta}>
                  <Ionicons name="trending-up-outline" size={12} color={COLORS.accentLight} />
                  <HUDText style={styles.headerDeltaText}>{summary.viewsDelta}</HUDText>
                </GlassHUD>
              </View>
              <HUDText style={styles.headerBigLabel}>lượt xem trong 7 ngày qua</HUDText>
            </View>
          </Viewport3DContainer>
        </View>

        <View style={styles.kpiGrid}>
          {kpiCards.map((card) => (
            <View key={card.id} style={styles.kpiCard}>
              <View style={styles.kpiTop}>
                <View style={[styles.kpiIcon, { backgroundColor: `${card.color}22` }]}>
                  <Ionicons name={card.icon} size={16} color={card.color} />
                </View>
                <View style={styles.kpiDelta}>
                  <Ionicons name="trending-up-outline" size={10} color={COLORS.success} />
                  <AppText variant="micro" style={styles.kpiDeltaText}>
                    {card.delta}
                  </AppText>
                </View>
              </View>
              <AppText variant="metric" style={[styles.kpiValue, { color: card.color }]}>
                {card.value}
              </AppText>
              <AppText variant="caption" style={styles.kpiLabel} numberOfLines={2}>
                {card.label}
              </AppText>
            </View>
          ))}
        </View>

        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <View style={styles.chartHeaderText}>
              <AppText variant="section" style={styles.sectionTitle}>
                Lượt xem 7 ngày
              </AppText>
              <AppText variant="caption" style={styles.sectionSubtitle}>
                Chạm vào cột để xem chi tiết từng ngày
              </AppText>
            </View>
            <View style={styles.chartSelected}>
              <AppText variant="metric" style={styles.chartSelectedValue}>
                {formatKpiValue(selectedPoint.views)}
              </AppText>
              <AppText variant="micro" style={styles.chartSelectedLabel}>
                {selectedPoint.label} • {formatKpiValue(selectedPoint.scans)} QR
              </AppText>
            </View>
          </View>

          <View style={styles.chartArea}>
            <View style={[StyleSheet.absoluteFill, styles.gridLines]} pointerEvents="none">
              <View style={styles.gridLine} />
              <View style={[styles.gridLine, styles.gridLineMiddle]} />
              <View style={[styles.gridLine, styles.gridLineBottom]} />
            </View>
            <View style={styles.barsRow}>
              {trend.map((point, index) => {
                const active = index === selectedIndex;
                const barHeight = Math.max(10, (point.views / maxViews) * 112);
                return (
                  <Pressable
                    key={`${point.label}-${index}`}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => setSelectedIndex(index)}
                    style={styles.barColumn}
                  >
                    <View style={styles.barTrack}>
                      <View
                        style={[
                          styles.barFill,
                          { height: barHeight, backgroundColor: active ? COLORS.accent : COLORS.teal },
                        ]}
                      >
                        <View style={styles.barCap} />
                      </View>
                    </View>
                    <AppText variant="micro" style={[styles.barLabel, active && styles.barLabelActive]}>
                      {point.label}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.chartLegend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: COLORS.accent }]} />
              <AppText variant="micro" style={styles.legendText}>
                Ngày đang chọn
              </AppText>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: COLORS.teal }]} />
              <AppText variant="micro" style={styles.legendText}>
                Các ngày khác
              </AppText>
            </View>
          </View>
        </View>

        <View style={styles.sectionBlock}>
          <AppText variant="section" style={styles.sectionTitle}>
            Showroom hiệu quả nhất
          </AppText>
          <AppText variant="caption" style={styles.sectionSubtitle}>
            Xếp hạng theo lượt xem thực tế trong kỳ này
          </AppText>
          {topShowrooms.length === 0 ? (
            <View style={styles.emptyRank}>
              <Ionicons name="analytics-outline" size={24} color={COLORS.textSecondary} />
              <AppText variant="caption" align="center" style={styles.emptyRankText}>
                Chưa có showroom nào được xuất bản. Xuất bản showroom đầu tiên để bắt đầu ghi nhận lượt xem thật.
              </AppText>
            </View>
          ) : (
            topShowrooms.map((item, index) => (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                onPress={() =>
                  navigation.navigate('ShowroomPreview', { showroomId: item.id, name: item.name })
                }
                style={({ pressed }) => [styles.rankCard, pressed && styles.pressed]}
              >
                <View style={styles.rankNumber}>
                  <AppText style={styles.rankNumberText}>{String(index + 1).padStart(2, '0')}</AppText>
                </View>
                <View style={styles.rankInfo}>
                  <AppText variant="cardTitle" style={styles.rankName} numberOfLines={1}>
                    {item.name}
                  </AppText>
                  <AppText variant="caption" style={styles.rankMeta} numberOfLines={1}>
                    {item.carName} • {formatPrice(item.price)}
                  </AppText>
                  <ProgressBar
                    progress={topViews > 0 ? (item.views / topViews) * 100 : 0}
                    height={8}
                    color={index === 0 ? COLORS.accent : COLORS.teal}
                    trackColor={COLORS.surfaceSubtle}
                    style={styles.rankBar}
                  />
                </View>
                <View style={styles.rankValues}>
                  <AppText variant="metric" style={styles.rankValue}>
                    {formatKpiValue(item.views)}
                  </AppText>
                  <AppText variant="micro" style={styles.rankValueLabel}>
                    lượt xem
                  </AppText>
                  <AppText variant="micro" style={styles.rankQr}>
                    {formatKpiValue(item.qrScans)} QR
                  </AppText>
                </View>
              </Pressable>
            ))
          )}
        </View>

        <View style={styles.tipCard}>
          <View style={styles.tipIcon}>
            <Ionicons name="bulb-outline" size={20} color={COLORS.accentLight} />
          </View>
          <View style={styles.tipText}>
            <AppText variant="cardTitle" style={styles.tipTitle}>
              Gợi ý tăng chuyển đổi
            </AppText>
            <AppText variant="caption" style={styles.tipBody}>
              {totalViews > 0
                ? `Cuối tuần (T7–CN) đang chiếm ${weekendShare}% lượt xem thật trong 7 ngày. Hãy chia sẻ mã QR của “${
                    topShowrooms[0]?.name ?? 'showroom nổi bật'
                  }” vào khung giờ này để kéo thêm lượt quét.`
                : 'Chưa ghi nhận lượt xem nào. Hãy mở showroom ở chế độ AR hoặc chia sẻ mã QR để bắt đầu thu thập số liệu thật trên thiết bị.'}
            </AppText>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { paddingBottom: 110 },
  headerWrap: { paddingHorizontal: SPACING.screenPadding },
  headerCar: { position: 'absolute', right: -28, bottom: -18, opacity: 0.94 },
  headerOverlay: { padding: 16, justifyContent: 'flex-start' },
  headerBadge: { alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 4 },
  headerBadgeText: { fontSize: 8, letterSpacing: 0.9 },
  headerTitle: {
    marginTop: 12,
    maxWidth: 236,
    fontFamily: 'Montserrat_800ExtraBold',
    fontSize: 23,
    lineHeight: 29,
  },
  headerSubtitle: {
    marginTop: 5,
    maxWidth: 230,
    fontSize: 9.5,
    lineHeight: 14,
    color: 'rgba(255,255,255,0.78)',
  },
  headerBigRow: { flexDirection: 'row', alignItems: 'center', marginTop: 14 },
  headerBigValue: { fontFamily: 'Montserrat_800ExtraBold', fontSize: 30, lineHeight: 35 },
  headerDelta: { marginLeft: 10, paddingHorizontal: 8, paddingVertical: 3 },
  headerDeltaText: { marginLeft: 4, fontSize: 9, color: COLORS.accentLight },
  headerBigLabel: { marginTop: 2, fontSize: 9, color: 'rgba(255,255,255,0.68)' },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: SPACING.screenPadding,
    marginTop: 12,
  },
  kpiCard: {
    width: '48.5%',
    minHeight: 118,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    padding: 11,
    ...SHADOWS.cardStyle,
  },
  kpiTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  kpiIcon: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  kpiDelta: { flexDirection: 'row', alignItems: 'center' },
  kpiDeltaText: { marginLeft: 2, fontSize: 8.5, color: COLORS.success },
  kpiValue: {
    marginTop: 9,
    fontSize: 22,
    lineHeight: 26,
    fontVariant: ['tabular-nums'],
  },
  kpiLabel: { marginTop: 3, fontSize: 9.5, lineHeight: 13, color: COLORS.textSecondary },
  chartCard: {
    marginHorizontal: SPACING.screenPadding,
    marginTop: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    padding: 13,
    ...SHADOWS.cardStyle,
  },
  chartHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  chartHeaderText: { flex: 1, paddingRight: 8 },
  sectionTitle: { fontSize: 17, lineHeight: 22 },
  sectionSubtitle: { marginTop: 3, fontSize: 10, lineHeight: 14, color: COLORS.textSecondary },
  chartSelected: { alignItems: 'flex-end' },
  chartSelectedValue: { fontSize: 17, lineHeight: 21, color: COLORS.accent, fontVariant: ['tabular-nums'] },
  chartSelectedLabel: { marginTop: 2, fontSize: 8, color: COLORS.textSecondary },
  chartArea: { height: 140, marginTop: 12 },
  gridLines: { justifyContent: 'space-between', paddingBottom: 22 },
  gridLine: { height: 1, backgroundColor: COLORS.borderAlt },
  gridLineMiddle: { marginTop: 55 },
  gridLineBottom: { marginTop: 55 },
  barsRow: { ...StyleSheet.absoluteFill, flexDirection: 'row', alignItems: 'flex-end', paddingBottom: 22 },
  barColumn: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  barTrack: { height: 112, justifyContent: 'flex-end', alignItems: 'center', width: '100%' },
  barFill: {
    width: 18,
    borderRadius: 6,
    justifyContent: 'flex-start',
    alignItems: 'center',
    ...SHADOWS.cardStyle,
  },
  barCap: { width: 10, height: 2, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.8)', marginTop: 3 },
  barLabel: { marginTop: 5, fontSize: 9, color: COLORS.textSecondary },
  barLabelActive: { color: COLORS.primary, fontFamily: 'Inter_700Bold' },
  chartLegend: { flexDirection: 'row', gap: 14, marginTop: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center' },
  legendDot: { width: 7, height: 7, borderRadius: 4, marginRight: 4 },
  legendText: { fontSize: 8.5, color: COLORS.textSecondary },
  sectionBlock: { marginHorizontal: SPACING.screenPadding, marginTop: 18 },
  rankCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 9,
    padding: 10,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    ...SHADOWS.cardStyle,
  },
  rankNumber: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: COLORS.warmCream,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 9,
  },
  rankNumberText: { fontFamily: 'Montserrat_700Bold', fontSize: 12, color: COLORS.primary },
  rankInfo: { flex: 1, paddingRight: 8 },
  rankName: { fontSize: 11.5, lineHeight: 16 },
  rankMeta: { fontSize: 8.5, lineHeight: 12, marginTop: 1, color: COLORS.textSecondary },
  rankBar: { marginTop: 7 },
  rankValues: { alignItems: 'flex-end', minWidth: 58 },
  rankValue: { fontSize: 15, lineHeight: 19, color: COLORS.primary, fontVariant: ['tabular-nums'] },
  rankValueLabel: { fontSize: 8, color: COLORS.textSecondary },
  rankQr: { marginTop: 3, fontSize: 8, color: COLORS.tealDeep },
  emptyRank: {
    alignItems: 'center',
    marginTop: 10,
    padding: 18,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    borderStyle: 'dashed',
    backgroundColor: COLORS.surfaceSubtle,
  },
  emptyRankText: { marginTop: 8, fontSize: 10.5, lineHeight: 15, maxWidth: 280 },
  pressed: { opacity: 0.86 },
  tipCard: {
    flexDirection: 'row',
    marginHorizontal: SPACING.screenPadding,
    marginTop: 16,
    padding: 14,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.viewport3DBg,
    borderWidth: 1,
    borderColor: COLORS.neonTeal,
    ...SHADOWS.cardStyle,
  },
  tipIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: 'rgba(217,139,58,0.16)', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  tipText: { flex: 1 },
  tipTitle: { fontSize: 13, lineHeight: 18, color: COLORS.onPrimary },
  tipBody: { marginTop: 4, fontSize: 10, lineHeight: 15, color: 'rgba(255,255,255,0.78)' },
});

export default AnalyticsScreen;
