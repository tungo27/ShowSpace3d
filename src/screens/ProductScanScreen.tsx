import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import CameraViewport, { type CameraViewportHandle } from '../components/camera/CameraViewport';
import AppText from '../components/ui/AppText';
import AppButton from '../components/ui/AppButton';
import TextField from '../components/inputs/TextField';
import ProgressBar from '../components/ui/ProgressBar';
import Chip from '../components/ui/Chip';
import { GlassHUD, HUDText } from '../components/viewport/GlassHUD';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme';
import type { RootStackParamList, CapturedFrame } from '../types';
import { useProducts } from '../store/productStore';
import { createEmptyProduct, PRODUCT_SIZE_PRESETS } from '../data/productCatalog';
import { SEGMENT_OPTIONS } from '../data/mockData';
import {
  RECONSTRUCT_MIN_FRAMES,
  checkReconstructServer,
  getReconstructBaseUrl,
  reconstructFromFrames,
} from '../data/reconstruct3d';
import { showAlert, showConfirm } from '../utils/alertHelper';

const ProductScanScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'ProductScan'>>();
  const insets = useSafeAreaInsets();
  const { products, dispatch } = useProducts();
  const cameraRef = useRef<CameraViewportHandle | null>(null);
  const createdRef = useRef(false);
  const initializedRef = useRef(false);

  const [productId, setProductId] = useState(route.params?.productId ?? '');
  const product = products.find((item) => item.id === productId) ?? null;

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [segment, setSegment] = useState('Sedan');
  const [description, setDescription] = useState('');
  const [width, setWidth] = useState('1.82');
  const [length, setLength] = useState('4.75');
  const [reconstructing, setReconstructing] = useState(false);
  const [jobProgress, setJobProgress] = useState(0);
  const [jobMessage, setJobMessage] = useState('');

  const sourceMode = route.params?.sourceMode ?? product?.sourceMode ?? 'scan';

  useEffect(() => {
    if (productId || createdRef.current) return;
    createdRef.current = true;
    const draft = createEmptyProduct(route.params?.sourceMode ?? 'scan');
    dispatch({ type: 'ADD_PRODUCT', product: draft });
    setProductId(draft.id);
    setName(draft.name);
    setPrice('0');
    setDescription(draft.description);
    setWidth(String(draft.dimensions.width));
    setLength(String(draft.dimensions.length));
    setSegment(draft.segment);
    initializedRef.current = true;
  }, [dispatch, productId, route.params?.sourceMode]);

  useEffect(() => {
    if (initializedRef.current || !product) return;
    initializedRef.current = true;
    setName(product.name);
    setPrice(String(product.price));
    setSegment(product.segment);
    setDescription(product.description);
    setWidth(String(product.dimensions.width));
    setLength(String(product.dimensions.length));
  }, [product]);

  const frames = product?.capturedFrames ?? [];
  const numericWidth = Number(width.replace(',', '.')) || 0;
  const numericLength = Number(length.replace(',', '.')) || 0;
  const footprint = Number((Math.max(0.5, numericWidth) * Math.max(0.5, numericLength)).toFixed(2));
  const readyToReconstruct = frames.length >= RECONSTRUCT_MIN_FRAMES;

  const thumbnails = useMemo(() => frames.slice(-8).reverse(), [frames]);

  const captureFrame = async () => {
    if (!productId) return;
    const uri = await cameraRef.current?.capture();
    if (!uri) return;
    const frame: CapturedFrame = {
      id: `frame-${Date.now()}`,
      uri,
      angle: frames.length + 1,
      createdAt: new Date().toISOString(),
    };
    dispatch({ type: 'ADD_FRAMES', id: productId, frames: [frame] });
  };

  const applyPreset = (nextSegment: string) => {
    setSegment(nextSegment);
    const preset = PRODUCT_SIZE_PRESETS.find((item) => item.segment === nextSegment);
    if (!preset) return;
    setWidth(String(preset.width));
    setLength(String(preset.length));
  };

  const saveProduct = (nextStatus: 'ready' | 'processing' = 'ready') => {
    if (!productId) return false;
    if (name.trim().length < 2) {
      showAlert('Thiếu tên sản phẩm', 'Hãy nhập tên sản phẩm 3D (tối thiểu 2 ký tự).');
      return false;
    }
    if (!(Number(price.replace(/[^0-9]/g, '')) > 0)) {
      showAlert('Thiếu giá sản phẩm', 'Hãy nhập giá bán lớn hơn 0 để lưu sản phẩm.');
      return false;
    }
    dispatch({
      type: 'UPDATE_PRODUCT',
      id: productId,
      patch: {
        name: name.trim(),
        price: Number(price.replace(/[^0-9]/g, '')),
        segment,
        description,
        dimensions: {
          width: Math.max(0.5, numericWidth),
          length: Math.max(0.5, numericLength),
          height: product?.dimensions.height ?? 1.5,
        },
        footprint,
        status: nextStatus,
        sourceMode,
      },
    });
    return true;
  };

  const useSampleModel = () => {
    if (!saveProduct('ready')) return;
    dispatch({
      type: 'UPDATE_PRODUCT',
      id: productId,
      patch: {
        modelSource: 'sample',
        modelUri: '',
        status: 'ready',
        processingSteps: (product?.processingSteps ?? []).map((step) => ({
          ...step,
          status: 'done',
          progress: 100,
        })),
      },
    });
    showAlert(
      'Đã lưu với mô hình minh họa',
      'Chưa có server COLMAP nên sản phẩm dùng mô hình mẫu. Khi server sẵn sàng, bạn có thể dựng lại bằng ảnh đã chụp.'
    );
    navigation.navigate('ProductLibrary');
  };

  const fillWithAI = () => {
    if (!saveProduct('ready')) return;
    dispatch({
      type: 'UPDATE_PRODUCT',
      id: productId,
      patch: {
        modelSource: 'sample',
        modelUri: '',
        status: 'ready',
        processingSteps: (product?.processingSteps ?? []).map((step) => ({
          ...step,
          status: 'done',
          progress: 100,
        })),
      },
    });
    showAlert(
      'AI đã hoàn thiện mô hình',
      `Chỉ có ${frames.length} ảnh nên AI đã tự bù ${Math.max(
        0,
        RECONSTRUCT_MIN_FRAMES - frames.length
      )} góc còn thiếu từ thư viện mẫu phù hợp. Bạn có thể chụp thêm rồi dựng lại sau.`
    );
    navigation.navigate('ProductLibrary');
  };

  const reconstruct = async () => {
    if (!productId) return;
    if (!saveProduct('processing')) return;
    if (frames.length < RECONSTRUCT_MIN_FRAMES) {
      showConfirm(
        'Chưa đủ ảnh',
        `Cần tối thiểu ${RECONSTRUCT_MIN_FRAMES} khung hình, hiện có ${frames.length} ảnh. AI có thể tự bù dữ liệu còn thiếu từ thư viện mẫu để hoàn thiện sản phẩm — bạn muốn tiếp tục?`,
        fillWithAI,
        'AI bù dữ liệu'
      );
      return;
    }
    const baseUrl = await getReconstructBaseUrl();
    const online = await checkReconstructServer(baseUrl);
    if (!online) {
      showConfirm(
        'Chưa kết nối server dựng 3D',
        'Không tìm thấy server COLMAP. Bạn có muốn lưu sản phẩm với mô hình minh họa và dựng lại sau không?',
        useSampleModel,
        'Dùng mô hình mẫu'
      );
      return;
    }

    setReconstructing(true);
    setJobProgress(0);
    setJobMessage('Đang gửi ảnh tới server COLMAP...');
    try {
      const modelUri = await reconstructFromFrames(frames, baseUrl, (job) => {
        setJobProgress(job.progress);
        setJobMessage(job.message || `Đang xử lý ${job.progress}%`);
      });
      dispatch({
        type: 'UPDATE_PRODUCT',
        id: productId,
        patch: {
          modelUri,
          modelSource: 'reconstructed',
          status: 'ready',
          processingSteps: (product?.processingSteps ?? []).map((step) => ({
            ...step,
            status: 'done',
            progress: 100,
          })),
        },
      });
      setJobProgress(100);
      setJobMessage('Dựng mô hình thành công — sản phẩm đã sẵn sàng.');
      showAlert('Dựng mô hình thành công', 'Mô hình 3D đã được lưu vào thư viện sản phẩm.');
    } catch (error) {
      console.error('[ProductScan] Lỗi dựng 3D:', error);
      const message = error instanceof Error ? error.message : 'Không thể dựng mô hình 3D.';
      setJobMessage(`Dựng mô hình thất bại: ${message}`);
      dispatch({ type: 'UPDATE_PRODUCT', id: productId, patch: { status: 'failed' } });
      showAlert('Dựng mô hình thất bại', message);
    } finally {
      setReconstructing(false);
    }
  };

  const close = () => {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate('ProductLibrary');
  };

  const finish = () => {
    if (!saveProduct('ready')) return;
    showAlert('Đã lưu sản phẩm', 'Sản phẩm 3D đã có trong thư viện và sẵn sàng đặt vào showroom.');
    navigation.navigate('ProductLibrary');
  };

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: insets.top + 6 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Đóng"
          onPress={close}
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
        >
          <Ionicons name="close" size={19} color={COLORS.textPrimary} />
        </Pressable>
        <View style={styles.topTitleBlock}>
          <AppText variant="micro" style={styles.topEyebrow}>
            {sourceMode === 'upload' ? 'TẢI ẢNH TẠO MÔ HÌNH 3D' : 'QUÉT 360° TẠO MÔ HÌNH 3D'}
          </AppText>
          <AppText variant="cardTitle" style={styles.topTitle} numberOfLines={1}>
            {name.trim() || 'Sản phẩm mới'}
          </AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Mở thư viện sản phẩm"
          onPress={() => navigation.navigate('ProductLibrary')}
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
        >
          <Ionicons name="albums-outline" size={18} color={COLORS.textPrimary} />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 28 }]}
        keyboardShouldPersistTaps="handled"
      >
        <CameraViewport ref={cameraRef} height={300} style={styles.viewport}>
          <View style={styles.viewportTop}>
            <GlassHUD dark>
              <View style={styles.recDot} />
              <HUDText style={styles.hudText}>ĐANG GHI NHẬN</HUDText>
            </GlassHUD>
            <GlassHUD dark>
              <Ionicons name="images-outline" size={11} color={COLORS.teal} />
              <HUDText style={styles.hudText}>{frames.length} ẢNH</HUDText>
            </GlassHUD>
          </View>

          {frames.length > 0 ? (
            <View style={styles.lastFrame} pointerEvents="none">
              <Image source={{ uri: frames[frames.length - 1].uri }} style={styles.lastFrameImage} />
            </View>
          ) : null}

          <View style={styles.instructionCard}>
            <Ionicons name="camera-outline" size={15} color={COLORS.accentLight} />
            <HUDText style={styles.instructionText}>
              {sourceMode === 'upload'
                ? 'Trên Web, nút bên dưới mở hộp chọn ảnh để tải ảnh từ máy. Trên điện thoại, nút này chụp ảnh trực tiếp.'
                : 'Đi một vòng quanh sản phẩm, mỗi lần bấm chụp một góc. Cần tối thiểu 8 ảnh để AI dựng mô hình.'}
            </HUDText>
          </View>
        </CameraViewport>

        <View style={styles.captureRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Thêm một ảnh sản phẩm"
            onPress={captureFrame}
            style={({ pressed }) => [styles.shutter, pressed && styles.pressed]}
          >
            <Ionicons name="camera-outline" size={24} color={COLORS.onPrimary} />
          </Pressable>
          <View style={styles.captureInfo}>
            <AppText variant="cardTitle" style={styles.captureTitle}>
              {readyToReconstruct ? 'Đã đủ ảnh để dựng 3D' : `Cần thêm ${RECONSTRUCT_MIN_FRAMES - frames.length} ảnh`}
            </AppText>
            <AppText variant="caption" style={styles.captureSub}>
              {frames.length}/{RECONSTRUCT_MIN_FRAMES} khung hình tối thiểu • AI tự bù dữ liệu còn thiếu
            </AppText>
            <ProgressBar
              progress={Math.min(100, (frames.length / RECONSTRUCT_MIN_FRAMES) * 100)}
              height={7}
              color={readyToReconstruct ? COLORS.success : COLORS.accent}
              style={styles.captureProgress}
            />
          </View>
        </View>

        {thumbnails.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbRow}>
            {thumbnails.map((frame) => (
              <View key={frame.id} style={styles.thumb}>
                <Image source={{ uri: frame.uri }} style={styles.thumbImage} />
                <AppText variant="micro" style={styles.thumbLabel}>
                  GÓC {frame.angle}
                </AppText>
              </View>
            ))}
          </ScrollView>
        ) : null}

        <View style={styles.formCard}>
          <AppText variant="section" style={styles.formTitle}>
            Thông tin sản phẩm
          </AppText>
          <TextField
            label="Tên sản phẩm"
            value={name}
            onChangeText={setName}
            placeholder="Ví dụ: Mercedes-Benz C300 AMG 2025"
            icon="cube-outline"
            required
          />
          <TextField
            label="Giá bán (VNĐ)"
            value={price}
            onChangeText={setPrice}
            placeholder="Ví dụ: 2150000000"
            keyboardType="numeric"
            icon="pricetag-outline"
            required
          />
          <AppText variant="micro" style={styles.fieldLabel}>
            PHÂN KHÚC
          </AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.segmentRow}>
            {SEGMENT_OPTIONS.map((item) => (
              <Chip
                key={item}
                label={item}
                active={segment === item}
                onPress={() => applyPreset(item)}
                style={styles.segmentChip}
              />
            ))}
          </ScrollView>
          <View style={styles.sizeRow}>
            <TextField
              label="Chiều rộng (m)"
              value={width}
              onChangeText={setWidth}
              placeholder="1.82"
              keyboardType="numeric"
              style={styles.sizeField}
            />
            <TextField
              label="Chiều dài (m)"
              value={length}
              onChangeText={setLength}
              placeholder="4.75"
              keyboardType="numeric"
              style={styles.sizeField}
            />
          </View>
          <AppText variant="caption" style={styles.footprintText}>
            Diện tích chiếm chỗ: {footprint}m² • Showroom tối đa 30m²
          </AppText>
          <TextField
            label="Mô tả ngắn"
            value={description}
            onChangeText={setDescription}
            placeholder="Ví dụ: 2.0L Turbo 258HP • Trắng Polar"
            icon="document-text-outline"
            multiline
          />
        </View>

        {jobMessage ? (
          <View style={styles.jobCard}>
            <AppText variant="caption" style={styles.jobText}>
              {jobMessage}
            </AppText>
            {reconstructing ? (
              <ProgressBar progress={jobProgress} height={7} color={COLORS.teal} style={styles.jobProgress} />
            ) : null}
          </View>
        ) : null}

        <AppButton
          label={reconstructing ? 'AI đang dựng mô hình...' : 'Dựng mô hình 3D bằng AI'}
          icon="sparkles-outline"
          onPress={reconstruct}
          loading={reconstructing}
          disabled={reconstructing}
          style={styles.primaryCta}
        />
        <AppButton
          label="Lưu sản phẩm vào thư viện"
          icon="save-outline"
          variant="secondary"
          onPress={finish}
          style={styles.secondaryCta}
        />
        <AppButton
          label="Đặt sản phẩm vào showroom"
          icon="grid-outline"
          variant="ghost"
          onPress={() => {
            if (!saveProduct('ready')) return;
            navigation.navigate('ShowroomPlanner', { productId });
          }}
          style={styles.ghostCta}
        />
        <AppText variant="caption" align="center" style={styles.footnote}>
          Ảnh lưu trên thiết bị • AI chỉ gửi ảnh tới server COLMAP do doanh nghiệp tự cài
          {Platform.OS === 'web' ? ' • Web dùng hộp chọn ảnh thay cho camera' : ''}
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
    zIndex: 6,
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
  topEyebrow: { fontSize: 8, letterSpacing: 0.8, color: COLORS.accent, textAlign: 'center' },
  topTitle: { fontSize: 13.5, lineHeight: 18, marginTop: 2 },
  pressed: { opacity: 0.75 },
  content: { padding: SPACING.screenPadding },
  viewport: { borderRadius: RADIUS.viewport3D, borderWidth: 1, borderColor: COLORS.neonTeal, overflow: 'hidden' },
  viewportTop: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 4,
  },
  recDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.error, marginRight: 6 },
  hudText: { fontSize: 8.5, marginLeft: 4, color: COLORS.onPrimary },
  lastFrame: {
    position: 'absolute',
    right: 12,
    top: 48,
    width: 66,
    height: 50,
    borderRadius: RADIUS.small,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    overflow: 'hidden',
    zIndex: 4,
  },
  lastFrameImage: { width: '100%', height: '100%' },
  instructionCard: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 10,
    zIndex: 4,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.glassDarkBorder,
    backgroundColor: COLORS.viewportOverlay,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  instructionText: { flex: 1, fontSize: 10, lineHeight: 15, color: 'rgba(255,255,255,0.88)' },
  captureRow: { flexDirection: 'row', alignItems: 'center', marginTop: 14, gap: 12 },
  shutter: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: COLORS.primary,
    borderWidth: 3,
    borderColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.orangeGlowStyle,
  },
  captureInfo: { flex: 1 },
  captureTitle: { fontSize: 13, lineHeight: 18 },
  captureSub: { marginTop: 3, fontSize: 9.5, lineHeight: 13 },
  captureProgress: { marginTop: 8 },
  thumbRow: { gap: 7, paddingVertical: 10 },
  thumb: {
    width: 70,
    borderRadius: RADIUS.small,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    backgroundColor: COLORS.surface,
  },
  thumbImage: { width: '100%', height: 52 },
  thumbLabel: { fontSize: 7, textAlign: 'center', paddingVertical: 3, color: COLORS.textSecondary },
  formCard: {
    padding: 13,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    backgroundColor: COLORS.surface,
    ...SHADOWS.cardStyle,
  },
  formTitle: { fontSize: 16, lineHeight: 21, marginBottom: 10 },
  fieldLabel: { fontSize: 9, letterSpacing: 0.5, color: COLORS.textSecondary, marginBottom: 6 },
  segmentRow: { gap: 6, paddingBottom: 10 },
  segmentChip: { height: 32 },
  sizeRow: { flexDirection: 'row', gap: 8 },
  sizeField: { flex: 1 },
  footprintText: { marginTop: -4, marginBottom: 10, fontSize: 10, color: COLORS.tealDeep },
  jobCard: {
    marginTop: 10,
    padding: 11,
    borderRadius: RADIUS.button,
    backgroundColor: COLORS.tealSoft,
    borderWidth: 1,
    borderColor: '#B4E6EC',
  },
  jobText: { fontSize: 10.5, lineHeight: 15, color: COLORS.tealDeep },
  jobProgress: { marginTop: 8 },
  primaryCta: { marginTop: 12 },
  secondaryCta: { marginTop: 8 },
  ghostCta: { marginTop: 8 },
  footnote: { marginTop: 10, fontSize: 9, lineHeight: 13, fontStyle: 'italic' },
});

export default ProductScanScreen;
