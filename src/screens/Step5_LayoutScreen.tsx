import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import StepHeader from '../components/navigation/StepHeader';
import Viewport3DContainer from '../components/viewport/Viewport3DContainer';
import CarIllustration from '../components/viewport/CarIllustration';
import Model3DViewer from '../components/viewport/Model3DViewer';
import ScanOrbit from '../components/viewport/ScanOrbit';
import { GlassHUD, HUDText } from '../components/viewport/GlassHUD';
import { CoordinateBadge } from '../components/viewport/HotspotPin';
import AppButton from '../components/ui/AppButton';
import AppText from '../components/ui/AppText';
import { StatTile } from '../components/ui/SectionHeading';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme';
import { LAYOUT_OPTIONS } from '../data/mockData';
import type { LayoutOption, RootStackParamList } from '../types';
import { useShowroom } from '../store/showroomStore';

const Step5_AISmartLayout = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { showroom, dispatch } = useShowroom();
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(360, width * 0.85);

  const selectLayout = (layout: LayoutOption) => dispatch({ type: 'SET_LAYOUT', layout });

  return (
    <View style={styles.root}>
      <StepHeader
        step={5}
        title="BỐ CỤC THÔNG MINH AI"
        statusLabel="AI SPATIAL ENGINE"
        statusTone="teal"
        statusIcon="sparkles-outline"
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.introRow}>
          <View style={styles.introText}>
            <AppText variant="section">Bố cục tối ưu cho không gian</AppText>
            <AppText variant="caption" style={styles.introSub}>
              AI đã đo không gian {showroom.template?.area ?? '120m²'} và đề xuất 3 phương án đặt xe kèm
              vùng đệm an toàn cho AR.
            </AppText>
          </View>
          <View style={styles.livePill}>
            <View style={styles.liveDot} />
            <AppText variant="micro" style={styles.liveText}>
              Đang tính
            </AppText>
          </View>
        </View>

        {/* TOP-DOWN DARK VIEWPORT */}
        <Viewport3DContainer height={250} style={styles.viewport} gridOpacity={0.85}>
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <ScanOrbit active />
          </View>

          <View style={styles.carSlot}>
            <Model3DViewer
              carId={showroom.coverCarId}
              modelUri={showroom.model3D.modelUri}
              height={232}
              autoRotate={false}
            />
          </View>

          <View style={styles.viewportTop}>
            <CoordinateBadge dark>
              <Ionicons name="locate-outline" size={11} color={COLORS.teal} />
              <HUDText style={styles.hudText}>
                X: 0.00 · Y: +0.80 · Z: -0.60 · Đệm 3.5m
              </HUDText>
            </CoordinateBadge>
          </View>

          <View style={styles.viewportBottom}>
            <GlassHUD dark>
              <Ionicons name="checkmark-circle-outline" size={11} color={COLORS.success} />
              <HUDText>Vùng đệm đạt chuẩn AR</HUDText>
            </GlassHUD>
            <GlassHUD dark>
              <HUDText>TOP-DOWN 90°</HUDText>
            </GlassHUD>
          </View>
        </Viewport3DContainer>

        {/* LAYOUT CAROUSEL */}
        <View style={styles.carouselHeader}>
          <AppText variant="cardTitle">Gợi ý bố cục từ AI</AppText>
          <AppText variant="caption">Vuốt để xem 3 phương án</AppText>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={cardWidth + 10}
          decelerationRate="fast"
          contentContainerStyle={styles.carouselContent}
          style={styles.carousel}
        >
          {LAYOUT_OPTIONS.map((layout) => {
            const active = showroom.layout?.id === layout.id;
            return (
              <Pressable
                key={layout.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => selectLayout(layout)}
                style={[
                  styles.layoutCard,
                  { width: cardWidth },
                  active ? styles.layoutCardActive : styles.layoutCardIdle,
                ]}
              >
                <Viewport3DContainer height={108} showGrid neon={false} style={styles.layoutPreview}>
                  <View style={StyleSheet.absoluteFill} pointerEvents="none">
                    <CarIllustration
                      width={260}
                      height={122}
                      bodyColor={COLORS.metalMid}
                      accentColor={active ? COLORS.accent : COLORS.teal}
                      style={styles.previewCar}
                    />
                  </View>
                  <View style={styles.previewBadgeWrap} pointerEvents="none">
                    <GlassHUD dark>
                      <HUDText style={styles.previewBadgeText}>{layout.badge}</HUDText>
                    </GlassHUD>
                  </View>
                </Viewport3DContainer>

                <View style={styles.layoutBody}>
                  <AppText variant="cardTitle" style={styles.layoutName} numberOfLines={2}>
                    {layout.name}
                  </AppText>
                  <View style={styles.layoutHighlight}>
                    <Ionicons name="sparkles-outline" size={11} color={COLORS.accent} />
                    <AppText variant="micro" style={styles.layoutHighlightText}>
                      {layout.highlight}
                    </AppText>
                  </View>
                  <AppText variant="caption" style={styles.layoutDesc}>
                    {layout.description}
                  </AppText>
                  <View style={styles.layoutFooter}>
                    <AppText variant="caption" style={styles.clearanceText}>
                      {layout.clearance}
                    </AppText>
                    <AppText style={styles.scoreValue}>{layout.score}%</AppText>
                  </View>
                  {active ? (
                    <View style={styles.activeRow}>
                      <Ionicons name="checkmark-circle" size={12} color={COLORS.success} />
                      <AppText variant="caption" style={styles.activeText}>
                        Đã chọn bố cục này
                      </AppText>
                    </View>
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* SPATIAL METRICS */}
        <View style={styles.metricsCard}>
          <AppText variant="cardTitle" style={styles.metricsTitle}>
            Thông số không gian
          </AppText>
          <View style={styles.metricsRow}>
            <StatTile value="3.5m" label="Đệm quanh xe" icon="resize-outline" />
            <StatTile value="PBR" label="Studio PBR" icon="color-palette-outline" tone="teal" />
          </View>
          <View style={styles.metricsRow}>
            <StatTile value="72°" label="72° FOV" icon="camera-outline" tone="accent" />
            <StatTile value="< 1.4" label="Delta-E < 1.4" icon="analytics-outline" tone="success" />
          </View>
          <View style={styles.metricsNote}>
            <Ionicons name="information-circle-outline" size={13} color={COLORS.textSecondary} />
            <AppText variant="caption" style={styles.metricsNoteText}>
              Vùng đệm 3.5m giúp khách di chuyển quanh xe trong AR mà không cắt góc mô hình.
            </AppText>
          </View>
        </View>

        <AppButton
          label="Chọn bố cục & Thêm nội thất"
          icon="arrow-forward"
          iconPosition="right"
          disabled={!showroom.layout}
          onPress={() => navigation.navigate('Step6_AddFurnitureDecor')}
          style={styles.cta}
        />
        <AppText variant="caption" align="center" style={styles.footnote}>
          Bạn có thể đổi bố cục bất cứ lúc nào trước khi xuất bản showroom.
        </AppText>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.screenPadding, paddingBottom: 40 },
  introRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  introText: { flex: 1, paddingRight: 10 },
  introSub: { marginTop: 3, lineHeight: 17 },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.tealSoft,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: '#B4E6EC',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  liveDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: COLORS.tealDeep, marginRight: 4 },
  liveText: { fontSize: 8, color: COLORS.tealDeep },
  viewport: { overflow: 'hidden' },
  carSlot: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  topDownCar: { transform: [{ rotate: '-90deg' }, { scale: 0.64 }] },
  viewportTop: { position: 'absolute', top: 10, left: 10, right: 10 },
  hudText: { color: COLORS.onPrimary, fontSize: 9, marginLeft: 4 },
  viewportBottom: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  carouselHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 8,
  },
  carousel: { marginHorizontal: -SPACING.screenPadding },
  carouselContent: { paddingHorizontal: SPACING.screenPadding, gap: 10 },
  layoutCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    overflow: 'hidden',
    ...SHADOWS.cardStyle,
  },
  layoutCardActive: { borderWidth: 2, borderColor: COLORS.primary },
  layoutCardIdle: { borderWidth: 1, borderColor: COLORS.borderAlt },
  layoutPreview: { borderRadius: 0, borderWidth: 0 },
  previewCar: { transform: [{ rotate: '-90deg' }, { scale: 0.38 }] },
  previewBadgeWrap: { position: 'absolute', top: 9, left: 9 },
  previewBadgeText: { color: COLORS.onPrimary, fontSize: 8.5 },
  layoutBody: { padding: 12 },
  layoutName: { fontSize: 14, lineHeight: 19 },
  layoutHighlight: { flexDirection: 'row', alignItems: 'center', marginTop: 5 },
  layoutHighlightText: { fontSize: 9, color: COLORS.accent, marginLeft: 4 },
  layoutDesc: { marginTop: 5, fontSize: 10.5, lineHeight: 15 },
  layoutFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderAlt,
  },
  clearanceText: { fontSize: 10, color: COLORS.tealDeep, fontFamily: 'Inter_600SemiBold' },
  scoreValue: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 15,
    color: COLORS.primary,
    fontVariant: ['tabular-nums'],
  },
  activeRow: { flexDirection: 'row', alignItems: 'center', marginTop: 7 },
  activeText: { fontSize: 10, color: COLORS.success, marginLeft: 4 },
  metricsCard: {
    marginTop: 16,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    padding: 12,
    ...SHADOWS.cardStyle,
  },
  metricsTitle: { fontSize: 14, marginBottom: 8 },
  metricsRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  metricsNote: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 2 },
  metricsNoteText: { flex: 1, marginLeft: 5, fontSize: 10, lineHeight: 14 },
  cta: { marginTop: 16 },
  footnote: { marginTop: 8, fontSize: 10, fontStyle: 'italic' },
});

export default Step5_AISmartLayout;
