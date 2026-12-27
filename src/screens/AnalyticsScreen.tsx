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
import { ANALYTICS_SUMMARY, ANALYTICS_TREND, MOCK_CARS, MY_SHOWROOMS } from '../data/mockData';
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

const SHOWROOM_HEAT_ZONES = [
  {
    id: 'center-m8',
    shortLabel: 'BMW M8',
    label: 'Bục trung tâm — BMW M8 Competition',
    detail: 'Điểm nóng nhất showroom • Khách xoay 360° & mở AR nhiều nhất',
    heat: 96,
    dwell: '48 giây',
    visitors: '5.4K lượt',
    color: '#EF4444',
    soft: 'rgba(239, 68, 68, 0.13)',
    glowOuter: 'rgba(239, 68, 68, 0.42)',
    glowMid: 'rgba(249, 115, 22, 0.56)',
    glowInner: 'rgba(255, 196, 0, 0.85)',
    mapPos: { left: '50%', top: '46%', size: 96 },
  },
  {
    id: 'reception-entry',
    shortLabel: 'Tiếp tân 3D',
    label: 'Khu Tiếp Tân 3D & Lối Vào Chính',
    detail: 'Khách nghe lời chào AI, hỏi giá và quét QR dẫn đường',
    heat: 84,
    dwell: '38 giây',
    visitors: '4.1K lượt',
    color: '#F97316',
    soft: 'rgba(249, 115, 22, 0.13)',
    glowOuter: 'rgba(249, 115, 22, 0.38)',
    glowMid: 'rgba(251, 146, 60, 0.52)',
    glowInner: 'rgba(253, 224, 71, 0.78)',
    mapPos: { left: '50%', top: '81%', size: 78 },
  },
  {
    id: 'left-c300',
    shortLabel: 'C300 AMG',
    label: 'Cánh Trái — Mercedes C300 AMG',
    detail: 'Khu vực Sedan hạng sang • Mật độ dừng chân cao',
    heat: 76,
    dwell: '31 giây',
    visitors: '2.9K lượt',
    color: '#F59E0B',
    soft: 'rgba(245, 158, 11, 0.13)',
    glowOuter: 'rgba(245, 158, 11, 0.36)',
    glowMid: 'rgba(251, 191, 36, 0.48)',
    glowInner: 'rgba(254, 240, 138, 0.72)',
    mapPos: { left: '21%', top: '56%', size: 76 },
  },
  {
    id: 'right-x5',
    shortLabel: 'BMW X5',
    label: 'Cánh Phải — BMW X5 M Sport',
    detail: 'Khu vực SUV gia đình • Tỷ lệ đặt lịch lái thử tốt',
    heat: 68,
    dwell: '26 giây',
    visitors: '2.3K lượt',
    color: '#22C55E',
    soft: 'rgba(34, 197, 94, 0.13)',
    glowOuter: 'rgba(34, 197, 94, 0.32)',
    glowMid: 'rgba(74, 222, 128, 0.44)',
    glowInner: 'rgba(187, 247, 208, 0.68)',
    mapPos: { left: '79%', top: '56%', size: 72 },
  },
  {
    id: 'rear-cayenne',
    shortLabel: 'Cayenne GTS',
    label: 'Góc Sau Trái — Porsche Cayenne GTS',
    detail: 'Khu vực trưng bày sâu — lượng ghé trung bình thấp',
    heat: 41,
    dwell: '14 giây',
    visitors: '1.1K lượt',
    color: '#0EA5E9',
    soft: 'rgba(14, 165, 233, 0.13)',
    glowOuter: 'rgba(14, 165, 233, 0.30)',
    glowMid: 'rgba(56, 189, 248, 0.42)',
    glowInner: 'rgba(125, 211, 252, 0.65)',
    mapPos: { left: '24%', top: '21%', size: 64 },
  },
  {
    id: 'rear-vf8',
    shortLabel: 'VF8 Plus',
    label: 'Góc Sau Phải — VinFast VF8 Plus',
    detail: 'Vùng lạnh — gợi ý thêm biển chỉ dẫn hoặc đẩy gần lối đi',
    heat: 29,
    dwell: '9 giây',
    visitors: '740 lượt',
    color: '#3B82F6',
    soft: 'rgba(59, 130, 246, 0.13)',
    glowOuter: 'rgba(59, 130, 246, 0.28)',
    glowMid: 'rgba(96, 165, 250, 0.40)',
    glowInner: 'rgba(147, 197, 253, 0.62)',
    mapPos: { left: '76%', top: '21%', size: 60 },
  },
] as const;

const AnalyticsScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const { showroom, published } = useShowroom();

  const [activeTab, setActiveTab] = useState<'overview' | 'heatmap'>('overview');
  const [selectedZoneId, setSelectedZoneId] = useState<string>('center-m8');
  const [summary, setSummary] = useState<AnalyticsSummary>(ANALYTICS_SUMMARY);
  const [trend, setTrend] = useState<AnalyticsPoint[]>(ANALYTICS_TREND);
  const [ranking, setRanking] = useState<RankedShowroom[]>(
    MY_SHOWROOMS.map((item) => ({
      id: item.id,
      name: item.name,
      carName: item.carName,
      price: item.price,
      views: item.views,
      qrScans: item.qrScans,
    }))
  );
  const [selectedIndex, setSelectedIndex] = useState(ANALYTICS_TREND.length - 1);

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
          const hasRealViews = nextSummary.views > 0;
          const resolvedTrend = hasRealViews && nextTrend.length > 0 ? nextTrend : ANALYTICS_TREND;
          setSummary(hasRealViews ? nextSummary : ANALYTICS_SUMMARY);
          setTrend(resolvedTrend);
          if (ranked.some((r) => r.views > 0)) {
            setRanking(ranked.sort((a, b) => b.views - a.views));
          }
          setSelectedIndex(Math.max(0, resolvedTrend.length - 1));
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
          <Viewport3DContainer
            height={196}
            showGrid
            gridOpacity={0.85}
            environment="showroom"
            floorColor={showroom.floorMaterial?.swatch}
          >
            <Model3DViewer
              carId={showroom.coverCarId}
              modelUri={showroom.model3D.modelUri}
              height={180}
              autoRotate={false}
              style={[styles.headerCar, { width: 248 }]}
            />
            <View style={[StyleSheet.absoluteFill, styles.headerOverlay, styles.headerScrim]} pointerEvents="none">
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

        {/* CHUYỂN TAB THỐNG KÊ / BẢN ĐỒ NHIỆT 3D */}
        <View style={styles.tabSwitchWrap}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tab Thống Kê"
            onPress={() => setActiveTab('overview')}
            style={[styles.tabPill, activeTab === 'overview' && styles.tabPillActive]}
          >
            <Ionicons
              name="bar-chart-outline"
              size={14}
              color={activeTab === 'overview' ? COLORS.onPrimary : COLORS.textSecondary}
            />
            <AppText
              variant="caption"
              style={[styles.tabPillText, activeTab === 'overview' && styles.tabPillTextActive]}
            >
              Thống Kê
            </AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tab Bản Đồ Nhiệt 3D"
            onPress={() => setActiveTab('heatmap')}
            style={[styles.tabPill, activeTab === 'heatmap' && styles.tabPillActive]}
          >
            <Ionicons
              name="flame-outline"
              size={14}
              color={activeTab === 'heatmap' ? COLORS.onPrimary : COLORS.textSecondary}
            />
            <AppText
              variant="caption"
              style={[styles.tabPillText, activeTab === 'heatmap' && styles.tabPillTextActive]}
            >
              Bản Đồ Nhiệt 3D
            </AppText>
          </Pressable>
        </View>

        {activeTab === 'heatmap' ? (
          <View style={styles.heatmapSection}>
            <View style={styles.heatmapCard}>
              <View style={styles.heatmapHeader}>
                <View style={styles.heatmapHeaderText}>
                  <AppText variant="section" style={styles.sectionTitle}>
                    Bản Đồ Nhiệt Mặt Bằng Showroom
                  </AppText>
                  <AppText variant="caption" style={styles.sectionSubtitle}>
                    Mật độ khách đứng xem theo từng vị trí trong showroom 12m × 8m
                  </AppText>
                </View>
                <View style={styles.heatmapLivePill}>
                  <View style={styles.heatmapLiveDot} />
                  <AppText variant="micro" style={styles.heatmapLiveText}>
                    12.5K
                  </AppText>
                </View>
              </View>

              {/* SƠ ĐỒ MẶT BẰNG KIẾN TRÚC SHOWROOM + PHỦ NHIỆT ĐỘ THEO KHU VỰC */}
              <View style={styles.floorMapContainer}>
                {/* Lưới tọa độ mặt bằng 12m x 8m */}
                <View style={styles.mapGridLayer} pointerEvents="none">
                  {[20, 40, 60, 80].map((pct) => (
                    <View key={`v-${pct}`} style={[styles.mapGridV, { left: `${pct}%` }]} />
                  ))}
                  {[25, 50, 75].map((pct) => (
                    <View key={`h-${pct}`} style={[styles.mapGridH, { top: `${pct}%` }]} />
                  ))}
                </View>

                {/* Khung tường kiến trúc showroom + vách ngăn khu VIP */}
                <View style={styles.mapRoomOutline} pointerEvents="none">
                  <View style={styles.mapLedWall}>
                    <AppText variant="micro" style={styles.mapWallLabel}>
                      MÀN HÌNH LED THƯƠNG HIỆU • TẦNG 2
                    </AppText>
                  </View>
                  <View style={styles.mapCenterPodium} />
                  <View style={styles.mapWalkwayV} />
                  <View style={styles.mapWalkwayH} />
                  <View style={styles.mapEntranceGate}>
                    <AppText variant="micro" style={styles.mapEntranceText}>
                      LỐI VÀO CHÍNH
                    </AppText>
                  </View>
                </View>

                {/* Các vùng nhiệt độ (Đỏ rất nóng → Cam → Vàng → Xanh mát) đặt đúng vị trí từng khu vực */}
                {SHOWROOM_HEAT_ZONES.map((zone) => {
                  const active = selectedZoneId === zone.id;
                  return (
                    <Pressable
                      key={zone.id}
                      accessibilityRole="button"
                      onPress={() => setSelectedZoneId(zone.id)}
                      style={[
                        styles.heatBlobWrap,
                        {
                          left: zone.mapPos.left,
                          top: zone.mapPos.top,
                          width: zone.mapPos.size,
                          height: zone.mapPos.size,
                          marginLeft: -zone.mapPos.size / 2,
                          marginTop: -zone.mapPos.size / 2,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.heatBlobOuter,
                          {
                            backgroundColor: zone.glowOuter,
                            borderColor: active ? '#FFFFFF' : 'rgba(255,255,255,0.22)',
                            borderWidth: active ? 1.5 : 0.75,
                          },
                        ]}
                      >
                        <View style={[styles.heatBlobMid, { backgroundColor: zone.glowMid }]}>
                          <View style={[styles.heatBlobInner, { backgroundColor: zone.glowInner }]}>
                            <AppText variant="micro" style={styles.heatBlobPct}>
                              {zone.heat}%
                            </AppText>
                          </View>
                        </View>
                      </View>
                      <View style={styles.mapZoneTag} pointerEvents="none">
                        <AppText variant="micro" style={styles.mapZoneTagText} numberOfLines={1}>
                          {zone.shortLabel}
                        </AppText>
                      </View>
                    </Pressable>
                  );
                })}

                <View style={styles.heatmapHudTop} pointerEvents="none">
                  <GlassHUD dark>
                    <Ionicons name="map-outline" size={11} color="#FF7A18" />
                    <HUDText style={styles.heatmapHudText}>FLOORPLAN • 12M × 8M</HUDText>
                  </GlassHUD>
                  <GlassHUD dark>
                    <Ionicons name="flame" size={11} color="#EF4444" />
                    <HUDText style={styles.heatmapHudText}>NÓNG NHẤT: BỤC M8</HUDText>
                  </GlassHUD>
                </View>
              </View>

              {/* Thanh chú giải cường độ nhiệt */}
              <View style={styles.legendRow}>
                <AppText variant="micro" style={styles.legendLabel}>
                  Lạnh (20%)
                </AppText>
                <View style={styles.legendBar}>
                  <View style={[styles.legendSeg, { backgroundColor: '#3B82F6' }]} />
                  <View style={[styles.legendSeg, { backgroundColor: '#0EA5E9' }]} />
                  <View style={[styles.legendSeg, { backgroundColor: '#22C55E' }]} />
                  <View style={[styles.legendSeg, { backgroundColor: '#F59E0B' }]} />
                  <View style={[styles.legendSeg, { backgroundColor: '#F97316' }]} />
                  <View style={[styles.legendSeg, { backgroundColor: '#EF4444' }]} />
                </View>
                <AppText variant="micro" style={styles.legendLabel}>
                  Rất nóng (96%)
                </AppText>
              </View>
            </View>

            {/* Chi tiết các khu vực nóng nhất trong showroom */}
            <View style={styles.zoneListCard}>
              <AppText variant="section" style={styles.sectionTitle}>
                Xếp hạng điểm nóng trong showroom
              </AppText>
              <AppText variant="caption" style={styles.sectionSubtitle}>
                Chạm từng khu vực để xem mật độ dừng chân & thời gian trải nghiệm
              </AppText>
              <View style={styles.zoneList}>
                {SHOWROOM_HEAT_ZONES.map((zone) => {
                  const active = selectedZoneId === zone.id;
                  return (
                    <Pressable
                      key={zone.id}
                      accessibilityRole="button"
                      onPress={() => setSelectedZoneId(zone.id)}
                      style={[styles.zoneRow, active && styles.zoneRowActive]}
                    >
                      <View style={[styles.zoneDot, { backgroundColor: zone.color }]} />
                      <View style={styles.zoneBody}>
                        <View style={styles.zoneTopLine}>
                          <AppText variant="cardTitle" style={styles.zoneName} numberOfLines={1}>
                            {zone.label}
                          </AppText>
                          <View style={[styles.zoneBadge, { backgroundColor: zone.soft }]}>
                            <AppText variant="micro" style={[styles.zoneBadgeText, { color: zone.color }]}>
                              {zone.heat}% • {zone.dwell}
                            </AppText>
                          </View>
                        </View>
                        <AppText variant="caption" style={styles.zoneDetail}>
                          {zone.detail} ({zone.visitors})
                        </AppText>
                        <ProgressBar progress={zone.heat} color={zone.color} height={5} style={styles.zoneBar} />
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        ) : (
        <>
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
        </>
        )}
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
    fontFamily: 'OpenSans_800ExtraBold',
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
  headerBigValue: { fontFamily: 'OpenSans_800ExtraBold', fontSize: 30, lineHeight: 35 },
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
  barLabelActive: { color: COLORS.primary, fontFamily: 'OpenSans_700Bold' },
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
  rankNumberText: { fontFamily: 'OpenSans_700Bold', fontSize: 12, color: COLORS.primary },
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
  tabSwitchWrap: {
    flexDirection: 'row',
    gap: 8,
    marginHorizontal: SPACING.screenPadding,
    marginTop: 14,
    padding: 4,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
  },
  tabPillActive: {
    backgroundColor: COLORS.primary,
  },
  tabPillText: {
    fontSize: 12,
    fontFamily: 'OpenSans_600SemiBold',
    color: COLORS.textSecondary,
  },
  tabPillTextActive: {
    color: COLORS.onPrimary,
  },
  heatmapSection: {
    paddingHorizontal: SPACING.screenPadding,
    marginTop: 14,
    gap: 14,
  },
  heatmapCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
  },
  heatmapHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
  },
  heatmapHeaderText: {
    flex: 1,
  },
  headerScrim: {
    backgroundColor: 'rgba(10, 16, 30, 0.54)',
  },
  heatmapLivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
  },
  heatmapLiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#EF4444',
  },
  heatmapLiveText: {
    fontSize: 9.5,
    color: '#DC2626',
    fontFamily: 'OpenSans_700Bold',
  },
  floorMapContainer: {
    height: 296,
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#0C1526',
    borderWidth: 1,
    borderColor: 'rgba(31, 168, 188, 0.35)',
    position: 'relative',
  },
  mapGridLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  mapGridV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(31, 168, 188, 0.14)',
  },
  mapGridH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(31, 168, 188, 0.14)',
  },
  mapRoomOutline: {
    position: 'absolute',
    top: 38,
    left: 14,
    right: 14,
    bottom: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'rgba(148, 163, 184, 0.35)',
    backgroundColor: 'rgba(15, 25, 44, 0.55)',
  },
  mapLedWall: {
    position: 'absolute',
    top: 0,
    left: '18%',
    right: '18%',
    paddingVertical: 3,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    backgroundColor: 'rgba(31, 168, 188, 0.22)',
    borderBottomWidth: 1,
    borderColor: 'rgba(31, 168, 188, 0.5)',
    alignItems: 'center',
  },
  mapWallLabel: {
    fontSize: 7.5,
    color: '#93E2EE',
    letterSpacing: 0.6,
  },
  mapCenterPodium: {
    position: 'absolute',
    left: '50%',
    top: '44%',
    width: 72,
    height: 72,
    marginLeft: -36,
    marginTop: -36,
    borderRadius: 36,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  mapWalkwayV: {
    position: 'absolute',
    left: '50%',
    top: '44%',
    bottom: 14,
    width: 1.5,
    marginLeft: -0.75,
    borderLeftWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(251, 191, 36, 0.35)',
  },
  mapWalkwayH: {
    position: 'absolute',
    left: '22%',
    right: '22%',
    top: '56%',
    height: 1.5,
    borderTopWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(251, 191, 36, 0.28)',
  },
  mapEntranceGate: {
    position: 'absolute',
    bottom: -1,
    alignSelf: 'center',
    paddingHorizontal: 10,
    paddingVertical: 2.5,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: 'rgba(31, 168, 188, 0.55)',
  },
  mapEntranceText: {
    fontSize: 7.5,
    color: '#E2E8F0',
    letterSpacing: 0.7,
    fontFamily: 'OpenSans_700Bold',
  },
  heatBlobWrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 6,
  },
  heatBlobOuter: {
    width: '100%',
    height: '100%',
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heatBlobMid: {
    width: '72%',
    height: '72%',
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heatBlobInner: {
    width: '62%',
    height: '62%',
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heatBlobPct: {
    fontSize: 9.5,
    color: '#0F172A',
    fontFamily: 'OpenSans_800ExtraBold',
  },
  mapZoneTag: {
    position: 'absolute',
    bottom: -9,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 999,
    backgroundColor: 'rgba(10, 16, 32, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  mapZoneTagText: {
    fontSize: 8,
    color: '#F8FAFC',
    fontFamily: 'OpenSans_600SemiBold',
  },
  heatmapHudTop: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 8,
  },
  heatmapHudText: {
    fontSize: 9,
    color: COLORS.onPrimary,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  legendLabel: {
    fontSize: 10,
    color: COLORS.textSecondary,
    fontFamily: 'OpenSans_600SemiBold',
  },
  legendBar: {
    flex: 1,
    height: 7,
    borderRadius: 999,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  legendSeg: {
    flex: 1,
    height: '100%',
  },
  zoneListCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
  },
  zoneList: {
    marginTop: 12,
    gap: 10,
  },
  zoneRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    backgroundColor: COLORS.background,
  },
  zoneRowActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.warmCream,
  },
  zoneDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 5,
  },
  zoneBody: {
    flex: 1,
  },
  zoneTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  zoneName: {
    fontSize: 13,
    lineHeight: 17,
  },
  zoneBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  zoneBadgeText: {
    fontSize: 9.5,
    fontFamily: 'OpenSans_700Bold',
  },
  zoneDetail: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  zoneBar: {
    marginTop: 6,
  },
});

export default AnalyticsScreen;
