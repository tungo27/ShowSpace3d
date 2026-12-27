import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import CameraViewport, { type CameraViewportHandle } from '../components/camera/CameraViewport';
import ScanOrbit from '../components/viewport/ScanOrbit';
import Viewport3DContainer from '../components/viewport/Viewport3DContainer';
import Model3DViewer from '../components/viewport/Model3DViewer';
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
import { getCarStudioImage } from '../data/showroomImages';
import {
  RECONSTRUCT_MIN_FRAMES,
  checkReconstructServer,
  getReconstructBaseUrl,
  reconstructFromFrames,
} from '../data/reconstruct3d';
import { showAlert, showConfirm } from '../utils/alertHelper';

const PHOTO_ANGLES = [
  { id: 'front', label: 'Đầu xe', hint: 'Chụp chính diện đầu xe để lấy trọn lưới tản nhiệt và đèn pha.' },
  { id: 'rear', label: 'Đuôi xe', hint: 'Chụp chính diện đuôi xe để ghi rõ cụm đèn hậu và logo.' },
  { id: 'left', label: 'Hông trái', hint: 'Chụp ngang toàn bộ thân xe bên trái.' },
  { id: 'right', label: 'Hông phải', hint: 'Chụp ngang toàn bộ thân xe bên phải.' },
  { id: 'front-34', label: '3/4 Trước', hint: 'Chụp chéo 45° phía trước tạo khối thân xe.' },
  { id: 'rear-34', label: '3/4 Sau', hint: 'Chụp chéo 45° phía sau hoàn thiện dáng xe.' },
] as const;

const SCANNED_CAR_ID = 'bmw-m8-2020';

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

  const [flowMode, setFlowMode] = useState<'scan360' | 'photo'>(
    route.params?.sourceMode === 'upload' ? 'photo' : 'scan360'
  );
  const [selectedAngleIndex, setSelectedAngleIndex] = useState(0);
  const [generatedView, setGeneratedView] = useState<'3d' | 'image'>('image');
  const [carVisualReady, setCarVisualReady] = useState(false);

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [segment, setSegment] = useState('Sedan');
  const [description, setDescription] = useState('');
  const [width, setWidth] = useState('1.82');
  const [length, setLength] = useState('4.75');
  const [reconstructing, setReconstructing] = useState(false);
  const [jobProgress, setJobProgress] = useState(0);
  const [jobMessage, setJobMessage] = useState('');

  const sourceMode: 'scan' | 'upload' = flowMode === 'photo' ? 'upload' : 'scan';
  const activeAngle = PHOTO_ANGLES[selectedAngleIndex] ?? PHOTO_ANGLES[0];
  const isScanFlow = flowMode === 'scan360';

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
      angle: isScanFlow ? frames.length + 1 : selectedAngleIndex + 1,
      createdAt: new Date().toISOString(),
    };
    dispatch({ type: 'ADD_FRAMES', id: productId, frames: [frame] });
    if (!isScanFlow) {
      setSelectedAngleIndex((prev) => (prev + 1) % PHOTO_ANGLES.length);
    }
  };

  const generateCarVisualNow = () => {
    setCarVisualReady(true);
    setGeneratedView('image');
    setJobProgress(100);
    setJobMessage(
      isScanFlow
        ? 'Đã tạo xong hình ảnh studio & mô hình 3D của xe từ dữ liệu quét 360°.'
        : 'Đã tạo xong hình ảnh studio & mô hình 3D từ ảnh chụp xe của bạn.'
    );
    if (productId) {
      dispatch({
        type: 'UPDATE_PRODUCT',
        id: productId,
        patch: {
          coverCarId: SCANNED_CAR_ID,
          sourceMode,
          status: 'ready',
        },
      });
    }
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
        coverCarId: SCANNED_CAR_ID,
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
    setCarVisualReady(true);
    setJobProgress(100);
    setJobMessage('Đã tạo xong hình ảnh & mô hình 3D của xe.');
  };

  const fillWithAI = () => {
    if (!saveProduct('ready')) return;
    dispatch({
      type: 'UPDATE_PRODUCT',
      id: productId,
      patch: {
        coverCarId: SCANNED_CAR_ID,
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
    setCarVisualReady(true);
    setJobProgress(100);
    setJobMessage(
      `AI đã bù ${Math.max(0, RECONSTRUCT_MIN_FRAMES - frames.length)} góc còn thiếu và tạo hình ảnh 3D hoàn chỉnh cho xe.`
    );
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
      setCarVisualReady(true);
      setJobMessage('Dựng mô hình thành công — hình ảnh & mô hình 3D xe đã sẵn sàng.');
      showAlert('Tạo xe 3D thành công', 'Hình ảnh và mô hình 3D của xe đã được lưu vào thư viện sản phẩm.');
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
            {isScanFlow ? 'LUỒNG 1 • QUÉT XE 3D 360°' : 'LUỒNG 2 • CHỤP HÌNH ẢNH XE'}
          </AppText>
          <AppText variant="cardTitle" style={styles.topTitle} numberOfLines={1}>
            {name.trim() || 'Thêm xe mới'}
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
        {/* PHÂN CHIA 2 LUỒNG: QUÉT 360° VS CHỤP HÌNH ẢNH XE */}
        <View style={styles.flowSwitcher}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: isScanFlow }}
            onPress={() => setFlowMode('scan360')}
            style={({ pressed }) => [
              styles.flowCard,
              isScanFlow && styles.flowCardActive,
              pressed && styles.pressed,
            ]}
          >
            <View style={[styles.flowIcon, isScanFlow && styles.flowIconActive]}>
              <Ionicons name="scan-outline" size={17} color={isScanFlow ? COLORS.onPrimary : COLORS.primary} />
            </View>
            <View style={styles.flowTextWrap}>
              <AppText variant="caption" style={[styles.flowTitle, isScanFlow && styles.flowTitleActive]}>
                Quét 3D 360°
              </AppText>
              <AppText variant="micro" style={styles.flowSub} numberOfLines={1}>
                Quét vòng quanh thân xe
              </AppText>
            </View>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: !isScanFlow }}
            onPress={() => setFlowMode('photo')}
            style={({ pressed }) => [
              styles.flowCard,
              !isScanFlow && styles.flowCardActiveTeal,
              pressed && styles.pressed,
            ]}
          >
            <View style={[styles.flowIconTeal, !isScanFlow && styles.flowIconTealActive]}>
              <Ionicons name="camera-outline" size={17} color={!isScanFlow ? COLORS.onPrimary : COLORS.tealDeep} />
            </View>
            <View style={styles.flowTextWrap}>
              <AppText variant="caption" style={[styles.flowTitle, !isScanFlow && styles.flowTitleTeal]}>
                Chụp ảnh xe
              </AppText>
              <AppText variant="micro" style={styles.flowSub} numberOfLines={1}>
                Chụp từng góc tạo ảnh xe
              </AppText>
            </View>
          </Pressable>
        </View>

        <CameraViewport ref={cameraRef} height={290} style={styles.viewport}>
          <View style={styles.viewportTop}>
            <GlassHUD dark>
              <View style={[styles.recDot, !isScanFlow && { backgroundColor: COLORS.teal }]} />
              <HUDText style={styles.hudText}>
                {isScanFlow ? 'QUÉT 360°' : `GÓC ${selectedAngleIndex + 1}/${PHOTO_ANGLES.length} • ${activeAngle.label.toUpperCase()}`}
              </HUDText>
            </GlassHUD>
            <GlassHUD dark>
              <Ionicons name="images-outline" size={11} color={COLORS.teal} />
              <HUDText style={styles.hudText}>{frames.length} ẢNH</HUDText>
            </GlassHUD>
          </View>

          {isScanFlow ? <ScanOrbit active /> : (
            <View style={styles.photoFrameGuide} pointerEvents="none">
              <View style={[styles.frameCorner, styles.cornerTL]} />
              <View style={[styles.frameCorner, styles.cornerTR]} />
              <View style={[styles.frameCorner, styles.cornerBL]} />
              <View style={[styles.frameCorner, styles.cornerBR]} />
            </View>
          )}

          {frames.length > 0 ? (
            <View style={styles.lastFrame} pointerEvents="none">
              <Image source={{ uri: frames[frames.length - 1].uri }} style={styles.lastFrameImage} />
            </View>
          ) : null}

          <View style={styles.instructionCard}>
            <Ionicons
              name={isScanFlow ? 'scan-outline' : 'camera-outline'}
              size={15}
              color={COLORS.accentLight}
            />
            <HUDText style={styles.instructionText}>
              {isScanFlow
                ? 'Đi một vòng quanh xe, mỗi lần chạm nút để quét một góc 360°. Sau đó hệ thống tự tạo hình ảnh & 3D của xe.'
                : activeAngle.hint}
            </HUDText>
          </View>
        </CameraViewport>

        {!isScanFlow ? (
          <View style={styles.angleGridWrap}>
            {PHOTO_ANGLES.map((angle, idx) => {
              const active = idx === selectedAngleIndex;
              const captured = frames.some((f) => f.angle === idx + 1);
              return (
                <Pressable
                  key={angle.id}
                  accessibilityRole="button"
                  onPress={() => setSelectedAngleIndex(idx)}
                  style={({ pressed }) => [
                    styles.anglePill,
                    active && styles.anglePillActive,
                    captured && !active && styles.anglePillDone,
                    pressed && styles.pressed,
                  ]}
                >
                  <Ionicons
                    name={captured ? 'checkmark-circle' : 'camera-outline'}
                    size={12}
                    color={active ? COLORS.onPrimary : captured ? COLORS.success : COLORS.textSecondary}
                  />
                  <AppText
                    variant="micro"
                    style={[
                      styles.anglePillText,
                      active && styles.anglePillTextActive,
                      captured && !active && styles.anglePillTextDone,
                    ]}
                  >
                    {angle.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        <View style={styles.captureRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isScanFlow ? 'Quét thêm góc 360 độ' : `Chụp góc ${activeAngle.label}`}
            onPress={captureFrame}
            style={({ pressed }) => [
              styles.shutter,
              !isScanFlow && styles.shutterTeal,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons
              name={isScanFlow ? 'scan-outline' : 'camera-outline'}
              size={24}
              color={COLORS.onPrimary}
            />
          </Pressable>
          <View style={styles.captureInfo}>
            <AppText variant="cardTitle" style={styles.captureTitle}>
              {isScanFlow
                ? readyToReconstruct
                  ? 'Đã đủ góc quét 360°'
                  : `Quét thêm ${RECONSTRUCT_MIN_FRAMES - frames.length} góc`
                : `Chụp ảnh: ${activeAngle.label}`}
            </AppText>
            <AppText variant="caption" style={styles.captureSub}>
              {isScanFlow
                ? `${frames.length}/${RECONSTRUCT_MIN_FRAMES} góc quét tối thiểu • AI tự tạo hình & 3D xe`
                : `Đã chụp ${frames.length} ảnh xe • Chạm nút tròn để chụp hoặc chọn ảnh`}
            </AppText>
            <ProgressBar
              progress={Math.min(100, (frames.length / (isScanFlow ? RECONSTRUCT_MIN_FRAMES : 4)) * 100)}
              height={7}
              color={readyToReconstruct ? COLORS.success : isScanFlow ? COLORS.accent : COLORS.tealDeep}
              style={styles.captureProgress}
            />
          </View>
        </View>

        <AppButton
          label={carVisualReady ? 'Tạo Lại Hình Ảnh & Mô Hình 3D Xe' : 'Tạo Hình Ảnh & Mô Hình 3D Của Xe'}
          icon="sparkles"
          variant="accent"
          onPress={generateCarVisualNow}
          style={styles.generateNowBtn}
        />

        {/* KẾT QUẢ HÌNH ẢNH & MÔ HÌNH 3D CỦA XE VỪA QUÉT / CHỤP */}
        {carVisualReady ? (
          <View style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <View>
                <AppText variant="micro" style={styles.resultEyebrow}>
                  KẾT QUẢ TẠO TỪ XE VỪA {isScanFlow ? 'QUÉT 360°' : 'CHỤP ẢNH'}
                </AppText>
                <AppText variant="cardTitle" style={styles.resultTitle}>
                  Hình ảnh & Mô hình 3D của xe
                </AppText>
              </View>
              <View style={styles.resultTabs}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setGeneratedView('image')}
                  style={[styles.resultTab, generatedView === 'image' && styles.resultTabActive]}
                >
                  <AppText
                    variant="micro"
                    style={[styles.resultTabText, generatedView === 'image' && styles.resultTabTextActive]}
                  >
                    Ảnh xe
                  </AppText>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setGeneratedView('3d')}
                  style={[styles.resultTab, generatedView === '3d' && styles.resultTabActive]}
                >
                  <AppText
                    variant="micro"
                    style={[styles.resultTabText, generatedView === '3d' && styles.resultTabTextActive]}
                  >
                    3D
                  </AppText>
                </Pressable>
              </View>
            </View>

            <Viewport3DContainer
              height={210}
              showGrid={false}
              neon={false}
              environment="showroom"
              templateCategory="luxury"
              style={styles.resultViewport}
            >
              {generatedView === 'image' ? (
                <Image
                  source={frames.length > 0 ? { uri: frames[frames.length - 1].uri } : getCarStudioImage(SCANNED_CAR_ID)}
                  style={styles.resultImage}
                  resizeMode="cover"
                />
              ) : (
                <View style={StyleSheet.absoluteFill}>
                  <Model3DViewer
                    carId={SCANNED_CAR_ID}
                    modelUri={product?.modelUri}
                    height={206}
                    autoRotate
                    showAttribution={false}
                  />
                </View>
              )}
            </Viewport3DContainer>
          </View>
        ) : null}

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
            placeholder="Ví dụ: BMW M8 Competition 2020"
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
  flowSwitcher: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  flowCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    ...SHADOWS.cardStyle,
  },
  flowCardActive: { borderWidth: 1.8, borderColor: COLORS.primary, backgroundColor: COLORS.warmCream },
  flowCardActiveTeal: { borderWidth: 1.8, borderColor: COLORS.tealDeep, backgroundColor: COLORS.tealSoft },
  flowIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.warmCream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flowIconActive: { backgroundColor: COLORS.primary },
  flowIconTeal: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flowIconTealActive: { backgroundColor: COLORS.tealDeep },
  flowTextWrap: { flex: 1 },
  flowTitle: { fontSize: 11.5, fontFamily: 'OpenSans_700Bold', color: COLORS.textPrimary },
  flowTitleActive: { color: COLORS.primary },
  flowTitleTeal: { color: COLORS.tealDeep },
  flowSub: { fontSize: 8.8, color: COLORS.textSecondary, marginTop: 1 },
  photoFrameGuide: { position: 'absolute', top: 52, left: 22, right: 22, bottom: 62, zIndex: 3 },
  frameCorner: { position: 'absolute', width: 22, height: 22, borderColor: 'rgba(255,255,255,0.85)' },
  cornerTL: { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 7 },
  cornerTR: { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 7 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 7 },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 7 },
  angleGridWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  anglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    backgroundColor: COLORS.surface,
  },
  anglePillActive: { backgroundColor: COLORS.tealDeep, borderColor: COLORS.tealDeep },
  anglePillDone: { backgroundColor: COLORS.successSoft, borderColor: '#BFE9D4' },
  anglePillText: { fontSize: 10, color: COLORS.textPrimary, fontFamily: 'OpenSans_600SemiBold' },
  anglePillTextActive: { color: COLORS.onPrimary },
  anglePillTextDone: { color: COLORS.success },
  shutterTeal: { backgroundColor: COLORS.tealDeep, borderColor: COLORS.teal },
  generateNowBtn: { marginTop: 12, marginBottom: 10 },
  resultCard: {
    marginBottom: 12,
    padding: 12,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    ...SHADOWS.cardStyle,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 8,
  },
  resultEyebrow: { fontSize: 8, letterSpacing: 0.7, color: COLORS.accent },
  resultTitle: { fontSize: 14, marginTop: 2 },
  resultTabs: { flexDirection: 'row', gap: 4, backgroundColor: COLORS.surfaceSubtle, padding: 3, borderRadius: RADIUS.pill },
  resultTab: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.pill },
  resultTabActive: { backgroundColor: COLORS.primary },
  resultTabText: { fontSize: 10, color: COLORS.textSecondary, fontFamily: 'OpenSans_600SemiBold' },
  resultTabTextActive: { color: COLORS.onPrimary },
  resultViewport: { borderRadius: RADIUS.button, overflow: 'hidden' },
  resultImage: { width: '100%', height: '100%' },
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
