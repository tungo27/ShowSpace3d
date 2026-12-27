import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AppText from '../components/ui/AppText';
import AppButton from '../components/ui/AppButton';
import { StatusChip } from '../components/ui/Chip';
import { GlassHUD, HUDText } from '../components/viewport/GlassHUD';
import Viewport3DContainer from '../components/viewport/Viewport3DContainer';
import Model3DViewer from '../components/viewport/Model3DViewer';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme';
import type { RootStackParamList, Product3DStatus } from '../types';
import { useProducts } from '../store/productStore';
import { useShowroom } from '../store/showroomStore';
import { formatPrice } from '../utils/format';
import { showAlert, showConfirm } from '../utils/alertHelper';

type IonIconName = React.ComponentProps<typeof Ionicons>['name'];

const STATUS_META: Record<
  Product3DStatus,
  { label: string; tone: 'success' | 'teal' | 'orange' | 'neutral'; icon: IonIconName }
> = {
  ready: { label: 'Sẵn sàng', tone: 'success', icon: 'checkmark-circle-outline' },
  processing: { label: 'Đang dựng', tone: 'teal', icon: 'sync-outline' },
  draft: { label: 'Bản nháp', tone: 'orange', icon: 'document-text-outline' },
  failed: { label: 'Lỗi dựng', tone: 'neutral', icon: 'alert-circle-outline' },
};

const ProductLibraryScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const { products, dispatch } = useProducts();
  const { showroom, dispatch: showroomDispatch } = useShowroom();

  const readyCount = useMemo(
    () => products.filter((item) => item.status === 'ready').length,
    [products]
  );
  const placedCount = showroom.placedProducts.length;
  const usedArea = useMemo(() => {
    return showroom.placedProducts.reduce((sum, placement) => {
      const product = products.find((item) => item.id === placement.productId);
      return sum + (product?.footprint ?? 0);
    }, 0);
  }, [showroom.placedProducts, products]);

  const close = () => {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate('MainTabs', { screen: 'Showroom' });
  };

  const createProduct = (sourceMode: 'scan' | 'upload') => {
    navigation.navigate('ProductScan', { sourceMode });
  };

  const removeProduct = (id: string, name: string) => {
    showConfirm(
      'Xóa sản phẩm 3D?',
      `“${name || 'Sản phẩm chưa đặt tên'}” sẽ bị xóa khỏi thư viện và gỡ khỏi showroom đang xếp.`,
      () => {
        dispatch({ type: 'REMOVE_PRODUCT', id });
        showroomDispatch({ type: 'REMOVE_PLACED_BY_PRODUCT', productId: id });
        showAlert('Đã xóa', 'Sản phẩm đã được gỡ khỏi thư viện 3D.');
      },
      'Xóa',
      true
    );
  };

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: insets.top + 6 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Quay lại"
          onPress={close}
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
        >
          <Ionicons name="arrow-back" size={19} color={COLORS.textPrimary} />
        </Pressable>
        <View style={styles.topTitleBlock}>
          <AppText variant="micro" style={styles.topEyebrow}>
            KHO SẢN PHẨM 3D
          </AppText>
          <AppText variant="cardTitle" style={styles.topTitle} numberOfLines={1}>
            Thư Viện Sản Phẩm
          </AppText>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Mở sơ đồ showroom"
          onPress={() => navigation.navigate('ShowroomPlanner')}
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
        >
          <Ionicons name="grid-outline" size={18} color={COLORS.textPrimary} />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 28 }]}
      >
        <Viewport3DContainer
          height={186}
          showGrid={false}
          neon
          environment="showroom"
          templateCategory={showroom.template?.category ?? 'luxury'}
          floorColor={showroom.floorMaterial?.swatch}
        >
          <View style={styles.heroCar} pointerEvents="none">
            <Model3DViewer
              carId={showroom.coverCarId}
              modelUri={showroom.model3D.modelUri}
              height={132}
              autoRotate
              interactive={false}
              showAttribution={false}
              style={{ width: 286 }}
            />
          </View>
          <View style={styles.heroTop}>
            <GlassHUD dark>
              <Ionicons name="cube-outline" size={11} color={COLORS.teal} />
              <HUDText style={styles.heroHud}>THƯ VIỆN 3D</HUDText>
            </GlassHUD>
            <GlassHUD dark>
              <HUDText style={styles.heroHud}>{products.length} SẢN PHẨM</HUDText>
            </GlassHUD>
          </View>
          <View style={styles.heroBottom}>
            <HUDText style={styles.heroTitle}>Sản phẩm 3D của doanh nghiệp</HUDText>
            <HUDText style={styles.heroSub}>
              Quét hoặc tải ảnh để AI dựng mô hình, sau đó kéo thả vào showroom 30m².
            </HUDText>
          </View>
        </Viewport3DContainer>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <AppText variant="metric" style={[styles.statValue, { color: COLORS.primary }]}>
              {products.length}
            </AppText>
            <AppText variant="micro" style={styles.statLabel}>
              TỔNG SẢN PHẨM
            </AppText>
          </View>
          <View style={styles.statCard}>
            <AppText variant="metric" style={[styles.statValue, { color: COLORS.success }]}>
              {readyCount}
            </AppText>
            <AppText variant="micro" style={styles.statLabel}>
              SẴN SÀNG
            </AppText>
          </View>
          <View style={styles.statCard}>
            <AppText variant="metric" style={[styles.statValue, { color: COLORS.accent }]}>
              {placedCount}
            </AppText>
            <AppText variant="micro" style={styles.statLabel}>
              ĐANG BÀY
            </AppText>
          </View>
        </View>

        <View style={styles.actionRow}>
          <AppButton
            label="Quét sản phẩm mới"
            icon="scan-outline"
            onPress={() => createProduct('scan')}
            style={styles.actionButton}
          />
          <AppButton
            label="Tải ảnh lên"
            icon="image-outline"
            variant="secondary"
            onPress={() => createProduct('upload')}
            style={styles.actionButton}
          />
        </View>

        {products.length > 0 ? (
          <AppButton
            label={`Đặt tất cả ${products.length} sản phẩm vào showroom`}
            icon="layers-outline"
            variant="accent"
            onPress={() => navigation.navigate('ShowroomPlanner', { placeAll: true })}
            style={styles.addAllButton}
          />
        ) : null}

        <View style={styles.sectionHeader}>
          <AppText variant="section" style={styles.sectionTitle}>
            Danh sách sản phẩm
          </AppText>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate('ShowroomPlanner')}
            style={({ pressed }) => [styles.plannerLink, pressed && styles.pressed]}
          >
            <Ionicons name="grid-outline" size={13} color={COLORS.tealDeep} />
            <AppText variant="caption" style={styles.plannerLinkText}>
              Xếp vào showroom
            </AppText>
          </Pressable>
        </View>

        {products.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="car-sport-outline" size={32} color={COLORS.primary} />
            <AppText variant="cardTitle" style={styles.emptyTitle}>
              Kho sản phẩm đang trống
            </AppText>
            <AppText variant="caption" align="center" style={styles.emptyDesc}>
              Bạn chưa có sản phẩm nào. Hãy chụp ảnh xe hoặc tải ảnh từ điện thoại để thêm sản phẩm đầu tiên vào showroom.
            </AppText>
          </View>
        ) : (
          products.map((product) => {
            const meta = STATUS_META[product.status];
            const isPlaced = showroom.placedProducts.some(
              (placement) => placement.productId === product.id
            );
            return (
              <View key={product.id} style={styles.productCard}>
                <View style={styles.productTop}>
                  <View style={styles.thumb}>
                    <Model3DViewer
                      carId={product.coverCarId}
                      modelUri={product.modelUri}
                      height={70}
                      autoRotate={false}
                      interactive={false}
                      showAttribution={false}
                    />
                  </View>
                  <View style={styles.productInfo}>
                    <AppText variant="cardTitle" style={styles.productName} numberOfLines={2}>
                      {product.name || 'Sản phẩm chưa đặt tên'}
                    </AppText>
                    <AppText variant="caption" style={styles.productMeta} numberOfLines={1}>
                      {product.segment} • {formatPrice(product.price)}
                    </AppText>
                    <View style={styles.productChips}>
                      <StatusChip label={meta.label} tone={meta.tone} icon={meta.icon} />
                      <StatusChip
                        label={`${product.footprint}m²`}
                        tone="neutral"
                        icon="resize-outline"
                      />
                    </View>
                  </View>
                </View>

                <View style={styles.productActions}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Đặt ${product.name} vào showroom`}
                    onPress={() =>
                      navigation.navigate('ShowroomPlanner', { productId: product.id })
                    }
                    style={({ pressed }) => [styles.placeButton, pressed && styles.pressed]}
                  >
                    <Ionicons name="add-circle-outline" size={14} color={COLORS.onPrimary} />
                    <AppText variant="caption" style={styles.placeText}>
                      {isPlaced ? 'Đã trong showroom' : 'Đặt vào showroom'}
                    </AppText>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Xóa ${product.name}`}
                    onPress={() => removeProduct(product.id, product.name)}
                    style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}
                  >
                    <Ionicons name="trash-outline" size={14} color={COLORS.error} />
                  </Pressable>
                </View>
              </View>
            );
          })
        )}

        <View style={styles.areaCard}>
          <View style={styles.areaText}>
            <AppText variant="cardTitle" style={styles.areaTitle}>
              Sức chứa showroom
            </AppText>
            <AppText variant="caption" style={styles.areaDesc}>
              Đã dùng {usedArea.toFixed(1)}m² / {showroom.areaLimit}m² sàn — còn{' '}
              {Math.max(0, showroom.areaLimit - usedArea).toFixed(1)}m².
            </AppText>
          </View>
          <AppButton
            label="Mở sơ đồ"
            icon="grid-outline"
            size="sm"
            variant="accent"
            fullWidth={false}
            onPress={() => navigation.navigate('ShowroomPlanner')}
          />
        </View>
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
    zIndex: 5,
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
  heroCar: { position: 'absolute', right: -16, bottom: 18, opacity: 0.95 },
  heroTop: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 3,
  },
  heroHud: { fontSize: 8.5, marginLeft: 4, color: COLORS.onPrimary },
  heroBottom: { position: 'absolute', left: 14, bottom: 14, maxWidth: 230, zIndex: 3 },
  heroTitle: { fontFamily: 'OpenSans_800ExtraBold', fontSize: 16, lineHeight: 21 },
  heroSub: { marginTop: 4, fontSize: 9, lineHeight: 13, color: 'rgba(255,255,255,0.76)' },
  statsRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  statCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 11,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    ...SHADOWS.cardStyle,
  },
  statValue: { fontSize: 17, lineHeight: 21, fontVariant: ['tabular-nums'] },
  statLabel: { marginTop: 3, fontSize: 7.5, letterSpacing: 0.35, color: COLORS.textSecondary },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  actionButton: { flex: 1 },
  addAllButton: { marginTop: 8 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
    marginBottom: 8,
  },
  sectionTitle: { fontSize: 17, lineHeight: 22 },
  plannerLink: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.tealSoft,
  },
  plannerLinkText: { marginLeft: 4, fontSize: 9.5, color: COLORS.tealDeep },
  emptyCard: {
    alignItems: 'center',
    padding: 22,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    backgroundColor: COLORS.surface,
    ...SHADOWS.cardStyle,
  },
  emptyTitle: { marginTop: 8, fontSize: 14, lineHeight: 19 },
  emptyDesc: { marginTop: 5, fontSize: 10.5, lineHeight: 15, maxWidth: 280 },
  productCard: {
    marginBottom: 10,
    padding: 10,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    ...SHADOWS.cardStyle,
  },
  productTop: { flexDirection: 'row', alignItems: 'center' },
  thumb: {
    width: 100,
    height: 70,
    borderRadius: RADIUS.button,
    backgroundColor: COLORS.viewport3DBg,
    borderWidth: 1,
    borderColor: COLORS.neonTeal,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    marginRight: 10,
  },
  productInfo: { flex: 1 },
  productName: { fontSize: 12.5, lineHeight: 17 },
  productMeta: { marginTop: 2, fontSize: 9.5, color: COLORS.textSecondary },
  productChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 6 },
  productActions: { flexDirection: 'row', gap: 6, marginTop: 9 },
  placeButton: {
    flex: 1,
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.buttonSmall,
    backgroundColor: COLORS.tealDeep,
  },
  placeText: { marginLeft: 5, fontSize: 10.5, color: COLORS.onPrimary },
  deleteButton: {
    width: 42,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.buttonSmall,
    borderWidth: 1,
    borderColor: COLORS.errorContainer,
    backgroundColor: COLORS.errorContainer,
  },
  areaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    padding: 13,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.primaryDark,
    ...SHADOWS.cardStyle,
  },
  areaText: { flex: 1, paddingRight: 10 },
  areaTitle: { fontSize: 13, lineHeight: 18, color: COLORS.onPrimary },
  areaDesc: { marginTop: 4, fontSize: 9.5, lineHeight: 14, color: 'rgba(255,255,255,0.78)' },
});

export default ProductLibraryScreen;
