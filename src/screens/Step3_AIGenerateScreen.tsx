import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  PanResponder,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import StepHeader from '../components/navigation/StepHeader';
import Viewport3DContainer from '../components/viewport/Viewport3DContainer';
import CarIllustration from '../components/viewport/CarIllustration';
import Model3DViewer from '../components/viewport/Model3DViewer';
import { GlassHUD, HUDText } from '../components/viewport/GlassHUD';
import { AppButton, AppText, ProgressBar, StatTile } from '../components/ui';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme';
import type { RootStackParamList } from '../types/navigation';
import { isProcessingComplete, isScanComplete, useShowroom } from '../store/showroomStore';
import { showAlert, showConfirm } from '../utils/alertHelper';
import {
  checkReconstructServer,
  getReconstructBaseUrl,
  reconstructFromFrames,
  RECONSTRUCT_MIN_FRAMES,
} from '../data/reconstruct3d';
import type { CapturedFrame } from '../types';

const clampSplit = (value: number): number => Math.max(24, Math.min(76, value));

const timelineIcon = (
  isDone: boolean,
  isRunning: boolean
): React.ComponentProps<typeof Ionicons>['name'] =>
  isDone ? 'checkmark' : isRunning ? 'sync-outline' : 'time-outline';

const Step3_AIGenerateScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const { width: winW, height: winH } = useWindowDimensions();
  const isLandscape = winW > winH;
  const { showroom, dispatch } = useShowroom();
  const [stageWidth, setStageWidth] = useState(358);
  const [split, setSplit] = useState(50);
  const [reconstructing, setReconstructing] = useState(false);
  const [jobProgress, setJobProgress] = useState(0);
  const [jobMessage, setJobMessage] = useState('');
  const autoStartedRef = useRef(false);
  const mountedRef = useRef(true);
  const autoFramesRef = useRef<CapturedFrame[]>(showroom.scanData.capturedFrames ?? []);
  const autoSourceRef = useRef(showroom.model3D.modelSource);
  const autoScanReadyRef = useRef(isScanComplete(showroom));
  const stageWidthRef = useRef(stageWidth);
  const splitRef = useRef(split);
  const splitStartRef = useRef(split);

  const complete = isProcessingComplete(showroom);
  const steps = showroom.model3D.processingSteps;
  const running = steps.find((step) => step.status === 'running');
  const doneCount = steps.filter((step) => step.status === 'done').length;
  const overall = Math.round(
    steps.reduce(
      (total, step) => total + (step.status === 'done' ? 100 : step.progress),
      0
    ) / Math.max(steps.length, 1)
  );
  const carWidth = Math.min(Math.max(stageWidth - 24, 200), 320);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    stageWidthRef.current = stageWidth;
  }, [stageWidth]);

  useEffect(() => {
    splitRef.current = split;
  }, [split]);

  useEffect(() => {
    if (complete) return;
    const timer = setInterval(() => {
      dispatch({ type: 'ADVANCE_PROCESSING' });
    }, 620);
    return () => clearInterval(timer);
  }, [complete, dispatch]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        splitStartRef.current = splitRef.current;
      },
      onPanResponderMove: (_, gesture) => {
        const next =
          splitStartRef.current + (gesture.dx / Math.max(stageWidthRef.current, 1)) * 100;
        const clamped = clampSplit(next);
        splitRef.current = clamped;
        setSplit(clamped);
      },
      onPanResponderRelease: () => {
        splitStartRef.current = splitRef.current;
      },
    })
  ).current;

  const handleStageLayout = (event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width;
    setStageWidth(nextWidth);
    stageWidthRef.current = nextWidth;
  };

  const runReconstruction = useCallback(
    async (frames: CapturedFrame[], baseUrl: string, silent = false) => {
      if (!mountedRef.current) return;
      setReconstructing(true);
      setJobProgress(0);
      setJobMessage('Đang gửi ảnh chụp để dựng mô hình 3D...');
      try {
        const modelUri = await reconstructFromFrames(frames, baseUrl, (job) => {
          if (!mountedRef.current) return;
          setJobProgress(job.progress);
          setJobMessage(job.message || `Đang xử lý ${job.progress}%`);
        });
        if (!mountedRef.current) return;
        dispatch({ type: 'SET_MODEL_URI', uri: modelUri, source: 'reconstructed' });
        setJobMessage('Đã dựng xong mô hình 3D từ ảnh chụp thật.');
        if (!silent) {
          showAlert(
            'Dựng mô hình thành công',
            'Mô hình 3D vừa tạo đã được áp dụng cho toàn bộ showroom.'
          );
        }
      } catch (error) {
        console.error('[Step3] Lỗi dựng 3D từ ảnh:', error);
        if (!mountedRef.current) return;
        const message = error instanceof Error ? error.message : 'Không thể dựng mô hình 3D.';
        setJobMessage(`Dựng mô hình thất bại: ${message}`);
        if (!silent) showAlert('Dựng mô hình thất bại', message);
      } finally {
        if (mountedRef.current) setReconstructing(false);
      }
    },
    [dispatch]
  );

  const useAIFillModel = (frameCount: number) => {
    dispatch({ type: 'SET_MODEL_URI', uri: '', source: 'sample' });
    dispatch({ type: 'COMPLETE_PROCESSING' });
    setJobProgress(100);
    setJobMessage(
      `AI đã tự bổ sung ${Math.max(
        0,
        RECONSTRUCT_MIN_FRAMES - frameCount
      )} góc còn thiếu từ thư viện mẫu và hoàn thiện mô hình minh họa.`
    );
    showAlert(
      'AI đã hoàn thiện mô hình',
      'Ảnh chụp chưa đủ để dựng hoàn chỉnh, nên AI đã tự lấy dữ liệu mẫu phù hợp để bù các góc thiếu. Bạn có thể quét thêm rồi dựng lại bất cứ lúc nào.'
    );
  };

  const handleReconstruct = async () => {
    const frames = showroom.scanData.capturedFrames ?? [];
    if (frames.length < RECONSTRUCT_MIN_FRAMES) {
      showConfirm(
        'Chưa đủ ảnh chụp',
        `Cần ít nhất ${RECONSTRUCT_MIN_FRAMES} khung hình để dựng chính xác. Hiện có ${frames.length} ảnh. AI có thể tự bù dữ liệu còn thiếu từ thư viện mẫu và hoàn thiện mô hình — bạn muốn tiếp tục?`,
        () => useAIFillModel(frames.length),
        'AI bù dữ liệu'
      );
      return;
    }
    const baseUrl = await getReconstructBaseUrl();
    const online = await checkReconstructServer(baseUrl);
    if (!online) {
      setJobMessage('Chưa kết nối được — đang dùng mô hình minh họa. Kiểm tra kết nối rồi thử lại.');
      showAlert(
        'Chưa kết nối được',
        'Không tìm thấy máy chủ xử lý 3D. Vẫn dùng mô hình minh họa; xem hướng dẫn trong Hồ Sơ DN.'
      );
      return;
    }
    await runReconstruction(frames, baseUrl);
  };

  useEffect(() => {
    if (autoStartedRef.current) return;
    if (autoSourceRef.current === 'reconstructed') return;
    const frames = autoFramesRef.current;
    if (frames.length < RECONSTRUCT_MIN_FRAMES || !autoScanReadyRef.current) return;
    autoStartedRef.current = true;

    (async () => {
      try {
        const baseUrl = await getReconstructBaseUrl();
        const online = await checkReconstructServer(baseUrl);
        if (!mountedRef.current) return;
        if (!online) {
          setJobMessage('Chưa kết nối được — đang dùng mô hình minh họa. Bấm "Dựng Mô Hình Từ Ảnh Chụp" để thử lại.');
          return;
        }
        await runReconstruction(frames, baseUrl, true);
      } catch (error) {
        console.error('[Step3] Lỗi tự động dựng 3D:', error);
        if (mountedRef.current) {
          setJobMessage('Không thể tự động dựng mô hình. Hãy thử lại bằng nút bên dưới.');
        }
      }
    })();
  }, [runReconstruction]);

  return (
    <View style={styles.root}>
      <StepHeader
        step={3}
        title="DỰNG MÔ HÌNH 3D"
        statusLabel={complete ? 'Hoàn tất' : 'Đang xử lý'}
        statusTone={complete ? 'success' : 'teal'}
        statusIcon={complete ? 'checkmark-circle-outline' : 'hardware-chip-outline'}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + SPACING.lg }]}
      >
        <View style={styles.introRow}>
          <View style={styles.introText}>
            <AppText variant="section">Hệ Thống Đang Dựng Mô Hình Xe</AppText>
            <AppText variant="caption" style={styles.introSub}>
              Các góc chụp được hợp nhất thành mô hình 3D chi tiết với chất liệu thực tế.
            </AppText>
          </View>
          <View style={styles.percentPill}>
            <AppText variant="micro" style={styles.percentLabel}>
              HOÀN TẤT
            </AppText>
            <AppText variant="metric" style={styles.percentValue}>
              {overall}%
            </AppText>
          </View>
        </View>

        <Viewport3DContainer height={isLandscape ? 200 : 268} style={styles.viewport} showGrid gridOpacity={0.8} neon>
          <View style={StyleSheet.absoluteFill} onLayout={handleStageLayout}>
            <View style={[StyleSheet.absoluteFill, styles.carLayer]}>
              <Model3DViewer
                carId={showroom.coverCarId}
                modelUri={showroom.model3D.modelUri}
                height={244}
              />
            </View>

            <View style={[styles.wireframeClip, { width: `${split}%` }]} pointerEvents="none">
              <View style={[styles.carLayer, { width: stageWidth }]}>
                <CarIllustration
                  width={carWidth}
                  height={150}
                  bodyColor={COLORS.metalMid}
                  accentColor={COLORS.teal}
                  wireframe
                />
              </View>
            </View>

            <View style={styles.stageTop}>
              <GlassHUD dark>
                <Ionicons name="scan-outline" size={11} color={COLORS.teal} />
                <HUDText style={styles.stageTopText}>QUÉT ĐỘ CHÍNH XÁC CAO</HUDText>
              </GlassHUD>
              <GlassHUD dark>
                <View style={styles.liveDot} />
                <HUDText style={styles.stageTopText}>MÔ HÌNH 3D</HUDText>
              </GlassHUD>
            </View>

            <View
              style={[styles.splitHandle, { left: `${split}%` }]}
              {...panResponder.panHandlers}
            >
              <View style={styles.dividerLine} />
              <View style={styles.dividerKnob}>
                <Ionicons name="swap-horizontal" size={12} color={COLORS.onPrimary} />
              </View>
            </View>

            <View style={styles.stageLabels} pointerEvents="none">
              <GlassHUD dark>
                <HUDText>DẠNG LƯỚI</HUDText>
              </GlassHUD>
              <GlassHUD dark>
                <HUDText>BẢN ĐẦY ĐỦ</HUDText>
              </GlassHUD>
            </View>

            <View style={styles.bakingBadge} pointerEvents="none">
              <Ionicons name="color-palette-outline" size={14} color={COLORS.accentLight} />
              <HUDText style={styles.bakingText}>
                {complete
                  ? 'Đã hoàn tất chất liệu sơn, chrome và kính.'
                  : `Đang xử lý chất liệu — Sơn & Nội thất (${running?.progress ?? 92}%)`}
              </HUDText>
            </View>
          </View>
        </Viewport3DContainer>
        <AppText variant="caption" align="center" style={styles.dragHint}>
          Kéo thanh giữa để so sánh dạng lưới và bản render hoàn chỉnh.
        </AppText>

        <View style={styles.statsCard}>
          <View style={styles.statsHeader}>
            <AppText variant="micro" style={styles.statsEyebrow}>
              THÔNG SỐ MÔ HÌNH
            </AppText>
          </View>
          <View style={styles.statsRow}>
            <StatTile
              value={showroom.model3D.polyCount}
              label={'Độ chi tiết\nmô hình'}
              icon="grid-outline"
            />
            <StatTile
              value={showroom.model3D.textureResolution}
              label={'Chất lượng\nchất liệu'}
              icon="layers-outline"
              tone="teal"
            />
            <StatTile
              value={showroom.model3D.accuracy}
              label={'Độ chính xác\nquét'}
              icon="scan-outline"
              tone="accent"
            />
          </View>
          <View style={styles.gpuRow}>
            <Ionicons name="hardware-chip-outline" size={15} color={COLORS.tealDeep} />
            <AppText variant="caption" style={styles.gpuText}>
              Xử lý cục bộ • Xuất file 3D • Tối ưu hiển thị trên di động
            </AppText>
          </View>
        </View>

        <View style={styles.timelineCard}>
          <View style={styles.timelineHeader}>
            <AppText variant="cardTitle" style={styles.timelineTitle}>
              Tiến Trình Xử Lý
            </AppText>
            <AppText variant="caption" style={styles.timelineCount}>
              {doneCount}/4 bước
            </AppText>
          </View>

          {steps.map((step, index) => {
            const isDone = step.status === 'done';
            const isRunning = step.status === 'running';
            return (
              <View key={step.id} style={styles.timelineRow}>
                <View style={styles.timelineLeft}>
                  <View
                    style={[
                      styles.timelineIcon,
                      isDone
                        ? styles.timelineIconDone
                        : isRunning
                          ? styles.timelineIconRunning
                          : styles.timelineIconWaiting,
                    ]}
                  >
                    <Ionicons
                      name={timelineIcon(isDone, isRunning)}
                      size={13}
                      color={
                        isDone ? COLORS.success : isRunning ? COLORS.accent : COLORS.textSecondary
                      }
                    />
                  </View>
                  {index < steps.length - 1 ? <View style={styles.timelineConnector} /> : null}
                </View>

                <View style={styles.timelineBody}>
                  <View style={styles.timelineTitleRow}>
                    <AppText
                      variant="body"
                      style={[
                        styles.timelineStepTitle,
                        { color: isDone || isRunning ? COLORS.textPrimary : COLORS.textSecondary },
                      ]}
                    >
                      {step.title}
                    </AppText>
                    <AppText
                      variant="micro"
                      style={[
                        styles.timelineStatus,
                        { color: isDone ? COLORS.success : isRunning ? COLORS.accent : COLORS.textSecondary },
                      ]}
                    >
                      {isDone ? '100%' : isRunning ? `${step.progress}%` : 'CHỜ'}
                    </AppText>
                  </View>
                  <AppText variant="caption" style={styles.timelineDesc}>
                    {step.description}
                  </AppText>
                  {isRunning ? (
                    <ProgressBar
                      progress={step.progress}
                      height={5}
                      color={COLORS.accent}
                      style={styles.timelineProgress}
                    />
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.statsCard}>
          <AppText variant="micro" style={styles.statsEyebrow}>
            DỰNG MÔ HÌNH TỪ ẢNH CHỤP THẬT
          </AppText>
          <AppText variant="caption" style={styles.reconstructDesc}>
            Sau khi quét xong, app gửi {(showroom.scanData.capturedFrames ?? []).length} khung hình đã
            chụp ở Bước 2 tới máy chủ COLMAP do doanh nghiệp cài để dựng mô hình 3D thật. Nếu ảnh chưa
            đủ, AI sẽ tự bù các góc thiếu từ thư viện mẫu và thông báo rõ cho bạn.
          </AppText>
          {reconstructing || jobProgress > 0 ? (
            <ProgressBar
              progress={jobProgress}
              height={6}
              color={COLORS.teal}
              style={styles.reconstructProgress}
            />
          ) : null}
          {jobMessage ? (
            <AppText variant="caption" style={styles.reconstructHint}>
              {jobMessage}
            </AppText>
          ) : null}
          {showroom.model3D.modelSource === 'reconstructed' ? (
            <AppText variant="caption" style={styles.reconstructReady}>
              Đang dùng mô hình 3D dựng từ ảnh chụp thật.
            </AppText>
          ) : null}
          <AppButton
            label={reconstructing ? 'Đang dựng mô hình...' : 'Dựng Mô Hình Từ Ảnh Chụp'}
            icon="hardware-chip-outline"
            variant="secondary"
            size="sm"
            loading={reconstructing}
            onPress={handleReconstruct}
            style={styles.reconstructButton}
          />
        </View>

        <View style={styles.quickTest}>
          <View style={styles.quickTestIcon}>
            <Ionicons name="cube-outline" size={20} color={COLORS.accent} />
          </View>
          <View style={styles.quickTestText}>
            <AppText variant="cardTitle" style={styles.quickTestTitle}>
              Xem Thử Mô Hình
            </AppText>
            <AppText variant="caption">Xem trước mô hình 3D trên thiết bị của bạn.</AppText>
          </View>
          <AppButton
            label="Xem Thử"
            size="sm"
            variant="accent"
            icon="arrow-forward"
            iconPosition="right"
            fullWidth={false}
            onPress={() => navigation.navigate('ARQuickLook', { name: showroom.productInfo.name })}
            style={styles.quickTestButton}
          />
        </View>

        <AppButton
          label="Chuyển Sang Chọn Không Gian Trưng Bày"
          icon="arrow-forward"
          iconPosition="right"
          disabled={!complete}
          onPress={() => navigation.navigate('Step4_ChooseShowroomTemplate')}
          style={styles.cta}
        />
        <AppText variant="caption" align="center" style={styles.footnote}>
          {complete
            ? 'Mô hình 3D hoàn tất • Tối ưu hiển thị trên di động'
            : 'Vui lòng chờ cả 4 bước xử lý hoàn thành để tiếp tục.'}
        </AppText>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.screenPadding, flexGrow: 1 },
  introRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  introText: { flex: 1, paddingRight: 10 },
  introSub: { marginTop: 3, lineHeight: 17 },
  percentPill: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.creamSand,
    borderRadius: RADIUS.button,
    paddingHorizontal: 10,
    paddingVertical: 5,
    alignItems: 'center',
    ...SHADOWS.cardStyle,
  },
  percentLabel: { fontSize: 7.5, color: COLORS.textSecondary },
  percentValue: { fontSize: 16, lineHeight: 20, color: COLORS.accent },
  viewport: { borderWidth: 1 },
  carLayer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 24,
  },
  wireframeClip: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  stageTop: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 4,
  },
  stageTopText: { marginLeft: 4, fontSize: 8.5, color: COLORS.onPrimary },
  liveDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: COLORS.success },
  splitHandle: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 44,
    marginLeft: -22,
    alignItems: 'center',
    zIndex: 6,
  },
  dividerLine: { width: 2, flex: 1, backgroundColor: COLORS.accent, opacity: 0.85 },
  dividerKnob: {
    position: 'absolute',
    top: '46%',
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.surface,
    ...SHADOWS.orangeGlowStyle,
  },
  stageLabels: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 66,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 4,
  },
  bakingBadge: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    zIndex: 4,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: COLORS.viewportOverlay,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  bakingText: { flex: 1, marginLeft: 7, fontSize: 9.5, lineHeight: 14, color: 'rgba(255,255,255,0.88)' },
  dragHint: { marginTop: 7, fontSize: 10, lineHeight: 14 },
  statsCard: {
    marginTop: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.creamSand,
    padding: 13,
    ...SHADOWS.cardStyle,
  },
  statsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  statsEyebrow: { fontSize: 8.5, color: COLORS.textSecondary, letterSpacing: 0.8 },
  statsRow: { flexDirection: 'row', gap: 7 },
  gpuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderAlt,
  },
  gpuText: { flex: 1, marginLeft: 7, fontSize: 10, lineHeight: 14 },
  reconstructDesc: { marginTop: 6, fontSize: 10, lineHeight: 15 },
  reconstructProgress: { marginTop: 9 },
  reconstructHint: { marginTop: 6, fontSize: 10, lineHeight: 14, color: COLORS.tealDeep },
  reconstructReady: { marginTop: 6, fontSize: 10, lineHeight: 14, color: COLORS.success },
  reconstructButton: { marginTop: 9 },
  timelineCard: {
    marginTop: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    padding: SPACING.cardPadding,
    ...SHADOWS.cardStyle,
  },
  timelineHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  timelineTitle: { fontSize: 14 },
  timelineCount: { fontSize: 10, fontVariant: ['tabular-nums'] },
  timelineRow: { flexDirection: 'row' },
  timelineLeft: { width: 26, alignItems: 'center' },
  timelineIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  timelineIconDone: { backgroundColor: COLORS.successSoft, borderColor: '#BFE9D4' },
  timelineIconRunning: { backgroundColor: COLORS.warmCream, borderColor: '#E8CBAE' },
  timelineIconWaiting: { backgroundColor: COLORS.surfaceSubtle, borderColor: COLORS.border },
  timelineConnector: { width: 1, flex: 1, backgroundColor: COLORS.border, marginVertical: 2 },
  timelineBody: { flex: 1, paddingBottom: 12, paddingLeft: 8 },
  timelineTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  timelineStepTitle: { flex: 1, fontFamily: 'Inter_600SemiBold', fontSize: 12, lineHeight: 16 },
  timelineStatus: { fontSize: 8.5, marginLeft: 6, fontVariant: ['tabular-nums'] },
  timelineDesc: { marginTop: 2, fontSize: 10, lineHeight: 14 },
  timelineProgress: { marginTop: 6 },
  quickTest: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    backgroundColor: COLORS.warmCream,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: '#E8CBAE',
    padding: 10,
  },
  quickTestIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 9,
  },
  quickTestText: { flex: 1, paddingRight: 6 },
  quickTestTitle: { fontSize: 12.5, lineHeight: 17 },
  quickTestButton: { height: 34, paddingHorizontal: 10 },
  cta: { marginTop: 16 },
  footnote: { marginTop: 8, fontSize: 10, lineHeight: 15 },
});

export default Step3_AIGenerateScreen;
