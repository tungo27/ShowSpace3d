import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AppText from '../components/ui/AppText';
import AppButton from '../components/ui/AppButton';
import ProgressBar from '../components/ui/ProgressBar';
import Model3DViewer from '../components/viewport/Model3DViewer';
import { getCarStudioImage } from '../data/showroomImages';
import { StatusChip } from '../components/ui/Chip';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme';
import type { PlacedProduct, Product3D, RootStackParamList } from '../types';
import { useProducts } from '../store/productStore';
import { useShowroom } from '../store/showroomStore';
import { showAlert, showConfirm } from '../utils/alertHelper';

type IonIconName = React.ComponentProps<typeof Ionicons>['name'];

const MARKER_SIZE = 54;

interface FloorCanvas {
  width: number;
  height: number;
}

interface MarkerProps {
  placement: PlacedProduct;
  product: Product3D | undefined;
  canvas: FloorCanvas;
  floorWidth: number;
  floorDepth: number;
  selected: boolean;
  onSelect: () => void;
  onDrag: (id: string, x: number, z: number) => void;
  onDragEnd: (id: string, x: number, z: number) => void;
}

/**
 * Một sản phẩm trên sàn — kéo được bằng PanResponder.
 * Dùng ref giữ dữ liệu mới nhất để PanResponder không bị tạo lại mỗi lần render.
 */
const DraggableMarker = ({
  placement,
  product,
  canvas,
  floorWidth,
  floorDepth,
  selected,
  onSelect,
  onDrag,
  onDragEnd,
}: MarkerProps) => {
  const latest = useRef({ placement, canvas, floorWidth, floorDepth, onSelect, onDrag, onDragEnd });
  latest.current = { placement, canvas, floorWidth, floorDepth, onSelect, onDrag, onDragEnd };
  const startRef = useRef({ x: 0, z: 0 });

  const toCoords = (dx: number, dy: number) => {
    const cur = latest.current;
    return {
      x: startRef.current.x + (dx / Math.max(1, cur.canvas.width)) * cur.floorWidth,
      z: startRef.current.z + (dy / Math.max(1, cur.canvas.height)) * cur.floorDepth,
    };
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_event, gesture) =>
        Math.abs(gesture.dx) > 2 || Math.abs(gesture.dy) > 2,
      onPanResponderGrant: () => {
        const cur = latest.current;
        startRef.current = { x: cur.placement.x, z: cur.placement.z };
        cur.onSelect();
      },
      onPanResponderMove: (_event, gesture) => {
        const cur = latest.current;
        const next = toCoords(gesture.dx, gesture.dy);
        cur.onDrag(cur.placement.id, next.x, next.z);
      },
      onPanResponderRelease: (_event, gesture) => {
        const cur = latest.current;
        const next = toCoords(gesture.dx, gesture.dy);
        cur.onDragEnd(cur.placement.id, next.x, next.z);
      },
      onPanResponderTerminate: (_event, gesture) => {
        const cur = latest.current;
        const next = toCoords(gesture.dx, gesture.dy);
        cur.onDragEnd(cur.placement.id, next.x, next.z);
      },
      onPanResponderTerminationRequest: () => false,
    })
  ).current;

  const left = (placement.x / Math.max(0.1, floorWidth)) * canvas.width - MARKER_SIZE / 2;
  const top = (placement.z / Math.max(0.1, floorDepth)) * canvas.height - MARKER_SIZE / 2;

  return (
    <View
      {...panResponder.panHandlers}
      style={[
        styles.marker,
        {
          left,
          top,
          borderColor: selected ? COLORS.teal : 'rgba(255,255,255,0.35)',
          backgroundColor: selected ? COLORS.primary : COLORS.viewport3DDeep,
        },
        selected && styles.markerSelected,
      ]}
    >
      <View style={styles.markerCar} pointerEvents="none">
        <Image
          source={getCarStudioImage(product?.coverCarId)}
          style={styles.markerImage}
          resizeMode="cover"
        />
      </View>
      <AppText variant="micro" style={styles.markerLabel} numberOfLines={1}>
        {product?.name?.split(' ')[0] ?? 'SP'}
      </AppText>
    </View>
  );
};

const ShowroomPlannerScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'ShowroomPlanner'>>();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const { products } = useProducts();
  const { showroom, dispatch } = useShowroom();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [liveDrag, setLiveDrag] = useState<{ id: string; x: number; z: number } | null>(null);
  const [canvasWidth, setCanvasWidth] = useState(0);
  const autoPlacedRef = useRef<string | null>(null);
  const autoPlaceAllRef = useRef(false);

  const floorWidth = Math.max(1, showroom.floorWidth);
  const floorDepth = Math.max(1, showroom.floorDepth);
  const canvas: FloorCanvas = {
    width: canvasWidth,
    height: canvasWidth * (floorDepth / floorWidth),
  };

  const placements = useMemo(() => {
    return showroom.placedProducts.map((placement) =>
      liveDrag && liveDrag.id === placement.id
        ? { ...placement, x: liveDrag.x, z: liveDrag.z }
        : placement
    );
  }, [showroom.placedProducts, liveDrag]);

  const usedArea = useMemo(() => {
    return showroom.placedProducts.reduce((sum, placement) => {
      const product = products.find((item) => item.id === placement.productId);
      return sum + (product?.footprint ?? 0);
    }, 0);
  }, [showroom.placedProducts, products]);

  const placedProductIds = useMemo(
    () => new Set(showroom.placedProducts.map((placement) => placement.productId)),
    [showroom.placedProducts]
  );

  const selectedPlacement = placements.find((placement) => placement.id === selectedId) ?? null;
  const selectedProduct = selectedPlacement
    ? products.find((item) => item.id === selectedPlacement.productId)
    : undefined;

  const clampX = (value: number) => Math.min(floorWidth, Math.max(0, value));
  const clampZ = (value: number) => Math.min(floorDepth, Math.max(0, value));

  const addProduct = (product: Product3D) => {
    if (placedProductIds.has(product.id)) {
      showAlert(
        'Sản phẩm đã có trên sàn',
        `“${product.name}” đã nằm trong showroom. Kéo trực tiếp trên sơ đồ để đổi vị trí.`
      );
      return;
    }
    const nextArea = usedArea + product.footprint;
    if (nextArea > showroom.areaLimit + 0.01) {
      showAlert(
        'Vượt diện tích sàn',
        `Showroom tối đa ${showroom.areaLimit}m². “${product.name}” chiếm ${product.footprint}m², hiện đã dùng ${usedArea.toFixed(1)}m². Hãy gỡ bớt sản phẩm trước khi thêm.`
      );
      return;
    }
    addPlacement(product, showroom.placedProducts.length);
  };

  const addPlacement = (product: Product3D, index: number, idSuffix = '') => {
    const placement: PlacedProduct = {
      id: `placed-${Date.now()}-${Math.round(Math.random() * 1000)}${idSuffix}`,
      productId: product.id,
      x: clampX(floorWidth / 2 + (index % 2 === 0 ? -0.9 : 0.9) * Math.ceil((index + 1) / 2)),
      z: clampZ(floorDepth / 2 + (index % 3 - 1) * 1.1),
      rotation: 0,
      scale: 100,
    };
    dispatch({ type: 'ADD_PLACED_PRODUCT', placement });
    setSelectedId(placement.id);
    return placement;
  };

  const addAllProducts = () => {
    const pending = products.filter(
      (product) => product.status !== 'draft' && !placedProductIds.has(product.id)
    );
    if (pending.length === 0) {
      showAlert(
        'Đã đặt hết sản phẩm',
        'Toàn bộ sản phẩm đã sẵn sàng trong thư viện đều đang có trên sàn showroom.'
      );
      return;
    }
    let used = usedArea;
    let added = 0;
    let skipped = 0;
    let index = showroom.placedProducts.length;
    pending.forEach((product) => {
      if (used + product.footprint > showroom.areaLimit + 0.01) {
        skipped += 1;
        return;
      }
      used += product.footprint;
      addPlacement(product, index, `-${added}`);
      index += 1;
      added += 1;
    });
    if (added === 0) {
      showAlert(
        'Không đủ diện tích',
        `Sàn ${showroom.areaLimit}m² đã dùng ${usedArea.toFixed(
          1
        )}m². Hãy gỡ bớt sản phẩm hoặc chọn sản phẩm nhỏ hơn.`
      );
      return;
    }
    showAlert(
      'Đã thêm sản phẩm',
      `Đã đặt ${added} sản phẩm lên sàn, dùng ${used.toFixed(1)}/${showroom.areaLimit}m².${
        skipped > 0 ? ` ${skipped} sản phẩm bị bỏ qua vì vượt diện tích.` : ''
      }`
    );
  };

  useEffect(() => {
    const requestedId = route.params?.productId;
    if (!requestedId || autoPlacedRef.current === requestedId) return;
    const product = products.find((item) => item.id === requestedId);
    if (!product) return;
    autoPlacedRef.current = requestedId;
    if (!placedProductIds.has(requestedId)) addProduct(product);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.params?.productId, products]);

  useEffect(() => {
    if (!route.params?.placeAll || autoPlaceAllRef.current) return;
    autoPlaceAllRef.current = true;
    addAllProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.params?.placeAll, products]);

  const removePlacement = (placementId: string) => {
    const placement = showroom.placedProducts.find((item) => item.id === placementId);
    const product = placement ? products.find((item) => item.id === placement.productId) : null;
    showConfirm(
      'Gỡ khỏi showroom?',
      `“${product?.name ?? 'Sản phẩm này'}” sẽ được gỡ khỏi sàn. Sản phẩm vẫn còn trong thư viện 3D.`,
      () => {
        dispatch({ type: 'REMOVE_PLACED_PRODUCT', id: placementId });
        setSelectedId(null);
      },
      'Gỡ',
      true
    );
  };

  const planName = showroom.productInfo.name || 'Showroom mới';

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: insets.top + 6 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Đóng sơ đồ"
          onPress={() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate('MainTabs', { screen: 'Showroom' }))}
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
        >
          <Ionicons name="close" size={19} color={COLORS.textPrimary} />
        </Pressable>
        <View style={styles.topTitleBlock}>
          <AppText variant="micro" style={styles.topEyebrow}>
            SƠ ĐỒ SÀN {showroom.areaLimit}M²
          </AppText>
          <AppText variant="cardTitle" style={styles.topTitle} numberOfLines={1}>
            {planName}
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
      >
        <View style={styles.canvasHeader}>
          <View style={styles.canvasHeaderText}>
            <AppText variant="cardTitle" style={styles.canvasTitle}>
              Kéo thả sản phẩm trên sàn
            </AppText>
            <AppText variant="caption" style={styles.canvasSub}>
              Sàn {floorWidth.toFixed(1)}m × {floorDepth.toFixed(1)}m • chạm để chọn, giữ và kéo để
              di chuyển.
            </AppText>
          </View>
          <StatusChip
            label={`${showroom.placedProducts.length} SP`}
            tone="teal"
            icon="cube-outline"
          />
        </View>

        <View
          style={[styles.canvasWrap, { height: canvas.height || 240 }]}
          onLayout={(event) => setCanvasWidth(event.nativeEvent.layout.width)}
        >
          <View style={styles.canvas} pointerEvents="none">
            {Array.from({ length: 7 }).map((_, index) => (
              <View
                key={`v-${index}`}
                style={[styles.gridV, { left: `${(index / 6) * 100}%` }]}
              />
            ))}
            {Array.from({ length: 6 }).map((_, index) => (
              <View
                key={`h-${index}`}
                style={[styles.gridH, { top: `${(index / 5) * 100}%` }]}
              />
            ))}
            <View style={styles.floorLabel}>
              <AppText variant="micro" style={styles.floorLabelText}>
                SÀN SHOWROOM • {showroom.areaLimit}M² TỐI ĐA
              </AppText>
            </View>
          </View>

          {canvasWidth > 0 &&
            placements.map((placement) => (
              <DraggableMarker
                key={placement.id}
                placement={placement}
                product={products.find((item) => item.id === placement.productId)}
                canvas={canvas}
                floorWidth={floorWidth}
                floorDepth={floorDepth}
                selected={placement.id === selectedId}
                onSelect={() => setSelectedId(placement.id)}
                onDrag={(id, x, z) =>
                  setLiveDrag({ id, x: clampX(x), z: clampZ(z) })
                }
                onDragEnd={(id, x, z) => {
                  dispatch({
                    type: 'UPDATE_PLACED_PRODUCT',
                    id,
                    patch: { x: clampX(x), z: clampZ(z) },
                  });
                  setLiveDrag(null);
                }}
              />
            ))}

          {showroom.placedProducts.length === 0 ? (
            <View style={styles.emptyOverlay} pointerEvents="none">
              <Ionicons name="hand-left-outline" size={26} color={COLORS.teal} />
              <AppText variant="caption" align="center" style={styles.emptyOverlayText}>
                Chọn sản phẩm bên dưới để đặt vào không gian 30m².
              </AppText>
            </View>
          ) : null}
        </View>

        <View style={styles.areaCard}>
          <View style={styles.areaHeader}>
            <AppText variant="caption" style={styles.areaLabel}>
              Diện tích đã dùng
            </AppText>
            <AppText variant="caption" style={styles.areaValue}>
              {usedArea.toFixed(1)} / {showroom.areaLimit} m²
            </AppText>
          </View>
          <ProgressBar
            progress={(usedArea / showroom.areaLimit) * 100}
            height={8}
            color={usedArea > showroom.areaLimit ? COLORS.error : COLORS.teal}
            trackColor="rgba(255,255,255,0.16)"
          />
          <AppText variant="micro" style={styles.areaHint}>
            Còn trống {Math.max(0, showroom.areaLimit - usedArea).toFixed(1)}m² — sản phẩm lớn cần
            nhiều diện tích hơn.
          </AppText>
        </View>

        {selectedPlacement && selectedProduct ? (
          <View style={styles.selectedCard}>
            <View style={styles.selectedHeader}>
              <View style={styles.selectedInfo}>
                <AppText variant="cardTitle" style={styles.selectedName} numberOfLines={1}>
                  {selectedProduct.name || 'Sản phẩm chưa đặt tên'}
                </AppText>
                <AppText variant="caption" style={styles.selectedMeta}>
                  Chiếm {selectedProduct.footprint}m² • tỷ lệ {selectedPlacement.scale}% • xoay{' '}
                  {Math.round(selectedPlacement.rotation)}°
                </AppText>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Gỡ sản phẩm khỏi sàn"
                onPress={() => removePlacement(selectedPlacement.id)}
                style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}
              >
                <Ionicons name="trash-outline" size={16} color={COLORS.error} />
              </Pressable>
            </View>

            <View style={styles.selectedPreview3D}>
              <Model3DViewer
                carId={selectedProduct.coverCarId}
                modelUri={selectedProduct.modelUri}
                height={146}
                autoRotate={false}
                cameraOrbit={`${Math.round(selectedPlacement.rotation)}deg 72deg auto`}
              />
            </View>

            <View style={styles.controlRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Xoay trái 15 độ"
                onPress={() =>
                  dispatch({
                    type: 'UPDATE_PLACED_PRODUCT',
                    id: selectedPlacement.id,
                    patch: { rotation: selectedPlacement.rotation - 15 },
                  })
                }
                style={({ pressed }) => [styles.controlButton, pressed && styles.pressed]}
              >
                <Ionicons name="arrow-undo-outline" size={16} color={COLORS.textPrimary} />
                <AppText variant="micro" style={styles.controlText}>
                  Xoay trái
                </AppText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Xoay phải 15 độ"
                onPress={() =>
                  dispatch({
                    type: 'UPDATE_PLACED_PRODUCT',
                    id: selectedPlacement.id,
                    patch: { rotation: selectedPlacement.rotation + 15 },
                  })
                }
                style={({ pressed }) => [styles.controlButton, pressed && styles.pressed]}
              >
                <Ionicons name="arrow-redo-outline" size={16} color={COLORS.textPrimary} />
                <AppText variant="micro" style={styles.controlText}>
                  Xoay phải
                </AppText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Thu nhỏ sản phẩm"
                onPress={() =>
                  dispatch({
                    type: 'UPDATE_PLACED_PRODUCT',
                    id: selectedPlacement.id,
                    patch: { scale: selectedPlacement.scale - 5 },
                  })
                }
                style={({ pressed }) => [styles.controlButton, pressed && styles.pressed]}
              >
                <Ionicons name="remove-circle-outline" size={16} color={COLORS.textPrimary} />
                <AppText variant="micro" style={styles.controlText}>
                  Nhỏ hơn
                </AppText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Phóng to sản phẩm"
                onPress={() =>
                  dispatch({
                    type: 'UPDATE_PLACED_PRODUCT',
                    id: selectedPlacement.id,
                    patch: { scale: selectedPlacement.scale + 5 },
                  })
                }
                style={({ pressed }) => [styles.controlButton, pressed && styles.pressed]}
              >
                <Ionicons name="add-circle-outline" size={16} color={COLORS.textPrimary} />
                <AppText variant="micro" style={styles.controlText}>
                  Lớn hơn
                </AppText>
              </Pressable>
            </View>
          </View>
        ) : null}

        <View style={styles.sectionHeader}>
          <AppText variant="section" style={styles.sectionTitle}>
            Thư viện sản phẩm
          </AppText>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate('ProductLibrary')}
            style={({ pressed }) => [styles.linkButton, pressed && styles.pressed]}
          >
            <Ionicons name="add-circle-outline" size={13} color={COLORS.tealDeep} />
            <AppText variant="caption" style={styles.linkText}>
              Tạo sản phẩm mới
            </AppText>
          </Pressable>
        </View>

        <AppButton
          label={`Đặt tất cả sản phẩm lên sàn (${products.length})`}
          icon="layers-outline"
          size="sm"
          variant="accent"
          onPress={addAllProducts}
          style={styles.addAllButton}
        />

        {products.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="cube-outline" size={28} color={COLORS.textSecondary} />
            <AppText variant="caption" align="center" style={styles.emptyCardText}>
              Chưa có sản phẩm 3D. Hãy tạo mô hình bằng cách quét hoặc tải ảnh lên trước.
            </AppText>
          </View>
        ) : (
          products.map((product) => {
            const isPlaced = placedProductIds.has(product.id);
            return (
              <View key={product.id} style={styles.trayRow}>
                <View style={styles.trayThumb}>
                  <Image
                    source={getCarStudioImage(product.coverCarId)}
                    style={styles.trayThumbImage}
                    resizeMode="cover"
                  />
                </View>
                <View style={styles.trayInfo}>
                  <AppText variant="caption" style={styles.trayName} numberOfLines={1}>
                    {product.name || 'Sản phẩm chưa đặt tên'}
                  </AppText>
                  <AppText variant="micro" style={styles.trayMeta}>
                    {product.segment} • {product.footprint}m² •{' '}
                    {product.status === 'ready' ? 'Sẵn sàng' : 'Chưa dựng xong'}
                  </AppText>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={isPlaced ? `Gỡ ${product.name} khỏi sàn` : `Đặt ${product.name} lên sàn`}
                  onPress={() => {
                    if (isPlaced) {
                      const placement = showroom.placedProducts.find(
                        (item) => item.productId === product.id
                      );
                      if (placement) removePlacement(placement.id);
                    } else {
                      addProduct(product);
                    }
                  }}
                  style={({ pressed }) => [
                    styles.trayButton,
                    isPlaced && styles.trayButtonPlaced,
                    pressed && styles.pressed,
                  ]}
                >
                  <Ionicons
                    name={isPlaced ? 'remove-circle-outline' : 'add-circle-outline'}
                    size={15}
                    color={isPlaced ? COLORS.error : COLORS.onPrimary}
                  />
                  <AppText
                    variant="micro"
                    style={[styles.trayButtonText, isPlaced && styles.trayButtonTextPlaced]}
                  >
                    {isPlaced ? 'Gỡ' : 'Đặt lên sàn'}
                  </AppText>
                </Pressable>
              </View>
            );
          })
        )}

        <AppButton
          label="Xem trước showroom 3D"
          icon="eye-outline"
          onPress={() =>
            navigation.navigate('ShowroomPreview', { name: showroom.productInfo.name })
          }
          style={styles.previewCta}
        />
        <AppText variant="caption" align="center" style={styles.footnote}>
          Mọi thay đổi được lưu tự động vào showroom hiện tại của bạn.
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
  topEyebrow: { fontSize: 8, letterSpacing: 1, color: COLORS.accent },
  topTitle: { fontSize: 13.5, lineHeight: 18, marginTop: 2 },
  pressed: { opacity: 0.75 },
  content: { padding: SPACING.screenPadding },
  canvasHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  canvasHeaderText: { flex: 1, paddingRight: 10 },
  canvasTitle: { fontSize: 14, lineHeight: 19 },
  canvasSub: { marginTop: 3, fontSize: 9.5, lineHeight: 13 },
  canvasWrap: {
    width: '100%',
    borderRadius: RADIUS.card,
    overflow: 'hidden',
    backgroundColor: COLORS.viewport3DDeep,
    borderWidth: 1,
    borderColor: COLORS.neonTeal,
    ...SHADOWS.cardStyle,
  },
  canvas: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.viewport3DBg,
  },
  gridV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: COLORS.viewport3DGrid,
  },
  gridH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: COLORS.viewport3DGrid,
  },
  floorLabel: {
    position: 'absolute',
    left: 10,
    top: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.glassDarkBg,
    borderWidth: 1,
    borderColor: COLORS.glassDarkBorder,
  },
  floorLabelText: { fontSize: 7.5, letterSpacing: 0.6, color: 'rgba(255,255,255,0.8)' },
  marker: {
    position: 'absolute',
    width: MARKER_SIZE,
    height: MARKER_SIZE,
    borderRadius: MARKER_SIZE / 2,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.neonBorderStyle,
  },
  markerSelected: { borderWidth: 2.5, ...SHADOWS.orangeGlowStyle },
  markerCar: { alignItems: 'center', justifyContent: 'center', width: 40, height: 24, borderRadius: 6, overflow: 'hidden' },
  markerImage: { width: '100%', height: '100%' },
  markerLabel: {
    marginTop: 1,
    fontSize: 7,
    maxWidth: MARKER_SIZE - 10,
    color: 'rgba(255,255,255,0.9)',
  },
  emptyOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  emptyOverlayText: { marginTop: 6, fontSize: 10.5, lineHeight: 15, color: 'rgba(255,255,255,0.72)' },
  areaCard: {
    marginTop: 10,
    padding: 12,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.primaryDark,
    ...SHADOWS.cardStyle,
  },
  areaHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 7 },
  areaLabel: { fontSize: 10, color: 'rgba(255,255,255,0.82)' },
  areaValue: { fontSize: 10.5, color: COLORS.onPrimary, fontVariant: ['tabular-nums'] },
  areaHint: { marginTop: 6, fontSize: 8.5, lineHeight: 12, color: 'rgba(255,255,255,0.66)' },
  selectedCard: {
    marginTop: 10,
    padding: 12,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    backgroundColor: COLORS.surface,
    ...SHADOWS.cardStyle,
  },
  selectedHeader: { flexDirection: 'row', alignItems: 'center' },
  selectedInfo: { flex: 1, paddingRight: 8 },
  selectedName: { fontSize: 13, lineHeight: 18 },
  selectedMeta: { marginTop: 3, fontSize: 9.5, lineHeight: 13 },
  deleteButton: {
    width: 38,
    height: 34,
    borderRadius: RADIUS.buttonSmall,
    borderWidth: 1,
    borderColor: COLORS.errorContainer,
    backgroundColor: COLORS.errorContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedPreview3D: {
    marginTop: 10,
    borderRadius: RADIUS.button,
    overflow: 'hidden',
    backgroundColor: COLORS.viewport3DBg,
    borderWidth: 1,
    borderColor: COLORS.neonTeal,
  },
  controlRow: { flexDirection: 'row', gap: 6, marginTop: 10 },
  controlButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADIUS.buttonSmall,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
    gap: 3,
  },
  controlText: { fontSize: 8, lineHeight: 11, color: COLORS.textSecondary, textAlign: 'center' },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
    marginBottom: 8,
  },
  sectionTitle: { fontSize: 17, lineHeight: 22 },
  addAllButton: { marginBottom: 10 },
  linkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.tealSoft,
  },
  linkText: { marginLeft: 4, fontSize: 9.5, color: COLORS.tealDeep },
  emptyCard: {
    alignItems: 'center',
    padding: 20,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    backgroundColor: COLORS.surface,
  },
  emptyCardText: { marginTop: 6, fontSize: 10.5, lineHeight: 15, maxWidth: 260 },
  trayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    padding: 9,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    backgroundColor: COLORS.surface,
    ...SHADOWS.cardStyle,
  },
  trayThumb: {
    width: 58,
    height: 44,
    borderRadius: RADIUS.buttonSmall,
    backgroundColor: COLORS.viewport3DBg,
    borderWidth: 1,
    borderColor: COLORS.neonTeal,
    overflow: 'hidden',
  },
  trayThumbImage: { width: '100%', height: '100%' },
  trayInfo: { flex: 1, paddingHorizontal: 9 },
  trayName: { fontSize: 11.5, lineHeight: 15 },
  trayMeta: { marginTop: 2, fontSize: 8.5, lineHeight: 12 },
  trayButton: {
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.tealDeep,
    gap: 4,
  },
  trayButtonPlaced: {
    backgroundColor: COLORS.errorContainer,
  },
  trayButtonText: { fontSize: 9, color: COLORS.onPrimary },
  trayButtonTextPlaced: { color: COLORS.error },
  previewCta: { marginTop: 14 },
  footnote: { marginTop: 9, fontSize: 9, lineHeight: 13, fontStyle: 'italic' },
});

export default ShowroomPlannerScreen;
