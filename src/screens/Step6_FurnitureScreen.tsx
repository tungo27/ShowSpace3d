import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import StepHeader from '../components/navigation/StepHeader';
import Viewport3DContainer from '../components/viewport/Viewport3DContainer';
import Model3DViewer from '../components/viewport/Model3DViewer';
import FurnitureModelViewer from '../components/viewport/FurnitureModelViewer';
import PlacedFurnitureScene from '../components/viewport/PlacedFurnitureScene';
import { HUDText } from '../components/viewport/GlassHUD';
import AppButton from '../components/ui/AppButton';
import AppText from '../components/ui/AppText';
import Chip from '../components/ui/Chip';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme';
import type { FurnitureCategory, RootStackParamList } from '../types';
import { useShowroom } from '../store/showroomStore';
import { formatPrice } from '../utils/format';

type Filter = 'all' | FurnitureCategory;

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'lighting', label: 'Đèn chiếu' },
  { id: 'shelf', label: 'Kệ trưng bày' },
  { id: 'platform', label: 'Bục xoay' },
  { id: 'decor', label: 'Trang trí' },
];

const VIEWPORT_HEIGHT = 268;

const Step6_AddFurnitureDecor = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { showroom, dispatch } = useShowroom();
  const [filter, setFilter] = useState<Filter>('all');
  const [inspectFurnitureId, setInspectFurnitureId] = useState<string | null>(null);

  const items = showroom.furniture;
  const placed = items.filter((item) => item.isPlaced);
  const visibleItems = items.filter((item) => filter === 'all' || item.category === filter);
  const hasTurntable = items.some((item) => item.id === 'turntable-4m' && item.isPlaced);

  const toggleItem = (id: string) => dispatch({ type: 'TOGGLE_FURNITURE', id });
  const placeAll = () => dispatch({ type: 'PLACE_ALL_FURNITURE' });
  const removeAll = () => dispatch({ type: 'REMOVE_ALL_FURNITURE' });

  return (
    <View style={styles.root}>
      <StepHeader
        step={6}
        title="TRANG TRÍ SHOWROOM"
        statusLabel={`${placed.length} ĐÃ CHỌN`}
        statusTone={placed.length > 0 ? 'success' : 'neutral'}
        statusIcon="sparkles-outline"
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* KHUNG SHOWROOM 3D — MỖI VẬT PHẨM THÊM VÀO HIỆN THẬT TRONG KHÔNG GIAN */}
        <Viewport3DContainer
          height={VIEWPORT_HEIGHT}
          style={styles.viewport}
          environment="showroom"
          templateCategory={showroom.template?.category ?? 'luxury'}
          floorColor={showroom.floorMaterial?.swatch}
        >
          {inspectFurnitureId ? (
            <View style={StyleSheet.absoluteFill}>
              <FurnitureModelViewer
                furnitureId={inspectFurnitureId}
                height={VIEWPORT_HEIGHT}
                autoRotate
                interactive
                showAttribution={false}
              />
            </View>
          ) : (
            <>
              {/* Màn hình LED tường sau & Bục xoay ngay dưới bánh xe */}
              <PlacedFurnitureScene items={items} height={VIEWPORT_HEIGHT} layer="back" />

              {/* Xe 3D thật đặt giữa showroom */}
              <View
                style={[
                  StyleSheet.absoluteFill,
                  styles.carLayer,
                  hasTurntable && styles.carOnTurntable,
                ]}
                pointerEvents="box-none"
              >
                <Model3DViewer
                  carId={showroom.coverCarId}
                  modelUri={showroom.model3D.modelUri}
                  height={224}
                  autoRotate={false}
                  showAttribution={false}
                  style={styles.car}
                />
              </View>

              {/* Đèn trần chiếu xuống, Kệ phụ kiện bên trái & Trụ logo bên phải */}
              <PlacedFurnitureScene items={items} height={VIEWPORT_HEIGHT} layer="front" />
            </>
          )}

          {inspectFurnitureId ? (
            <View style={styles.hudTop}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setInspectFurnitureId(null)}
                style={({ pressed }) => [styles.backScenePill, pressed && styles.pressed]}
              >
                <Ionicons name="car-sport-outline" size={12} color={COLORS.onPrimary} />
                <HUDText style={styles.hudText}>Xem toàn cảnh</HUDText>
              </Pressable>
            </View>
          ) : null}
        </Viewport3DContainer>

        {/* THANH THAO TÁC NHANH DƯỚI KHUNG 3D (GIỮ ĐỦ ĐẶT TẤT CẢ & GỠ TẤT CẢ) */}
        <View style={styles.bulkBar}>
          <AppText variant="caption" style={styles.bulkText}>
            Đã đặt {placed.length}/{items.length} vật phẩm
          </AppText>
          <View style={styles.bulkActions}>
            <Pressable
              accessibilityRole="button"
              onPress={placeAll}
              style={({ pressed }) => [styles.bulkBtnAdd, pressed && styles.pressed]}
            >
              <Ionicons name="add-circle-outline" size={13} color={COLORS.tealDeep} />
              <AppText variant="micro" style={styles.bulkBtnAddText}>Đặt tất cả</AppText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={removeAll}
              style={({ pressed }) => [styles.bulkBtnRemove, pressed && styles.pressed]}
            >
              <Ionicons name="trash-outline" size={13} color={COLORS.accent} />
              <AppText variant="micro" style={styles.bulkBtnRemoveText}>Gỡ tất cả</AppText>
            </Pressable>
          </View>
        </View>

        {/* BỘ LỌC NHÓM ĐƠN GIẢN */}
        <View style={styles.filterWrapper}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {FILTERS.map((item) => (
              <Chip
                key={item.id}
                label={item.label}
                active={filter === item.id}
                onPress={() => setFilter(item.id)}
                style={styles.filterChip}
              />
            ))}
          </ScrollView>
        </View>

        {/* DANH SÁCH VẬT PHẨM 3D */}
        {visibleItems.map((item) => {
          const isInspecting = inspectFurnitureId === item.id;
          return (
            <View key={item.id} style={[styles.itemCard, item.isPlaced && styles.itemCardPlaced]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Xem 3D ${item.name}`}
                onPress={() => setInspectFurnitureId(isInspecting ? null : item.id)}
                style={styles.itemThumb3D}
              >
                <FurnitureModelViewer
                  furnitureId={item.id}
                  height={66}
                  autoRotate={false}
                  interactive={false}
                  showAttribution={false}
                />
              </Pressable>
              <View style={styles.itemText}>
                <AppText variant="cardTitle" style={styles.itemName} numberOfLines={1}>
                  {item.name}
                </AppText>
                <AppText variant="caption" style={styles.itemDesc} numberOfLines={2}>
                  {item.description}
                </AppText>
                <AppText variant="caption" style={styles.itemPrice}>
                  {formatPrice(item.price)}
                </AppText>
              </View>
              <AppButton
                label={item.isPlaced ? 'Bỏ ra' : 'Thêm'}
                icon={item.isPlaced ? 'checkmark' : 'add'}
                size="sm"
                variant={item.isPlaced ? 'secondary' : 'primary'}
                fullWidth={false}
                onPress={() => toggleItem(item.id)}
                style={styles.toggleButton}
              />
            </View>
          );
        })}

        <AppButton
          label="Tiếp tục: Chỉnh vị trí xe"
          icon="arrow-forward"
          iconPosition="right"
          onPress={() => navigation.navigate('Step7_AdjustPositionScale')}
          style={styles.cta}
        />
        <AppButton
          label="Bỏ qua bước này"
          variant="ghost"
          size="sm"
          onPress={() => navigation.navigate('Step7_AdjustPositionScale')}
          style={styles.skipBtn}
        />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.screenPadding, paddingBottom: 40 },
  viewport: { overflow: 'hidden' },
  carLayer: { alignItems: 'center', justifyContent: 'center', paddingTop: 22 },
  carOnTurntable: { paddingTop: 4 },
  car: { transform: [{ scale: 0.84 }] },
  hudTop: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 6,
  },
  hudText: { color: COLORS.onPrimary, fontSize: 9.5, marginLeft: 5 },
  backScenePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.accentLight,
  },
  pressed: { opacity: 0.75 },
  filterWrapper: { height: 44, justifyContent: 'center', marginTop: 12, marginBottom: 4 },
  filterRow: { alignItems: 'center', paddingRight: 16 },
  filterChip: { height: 34, marginRight: 7, paddingHorizontal: 12 },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    padding: 10,
    marginBottom: 10,
    ...SHADOWS.cardStyle,
  },
  itemCardPlaced: {
    borderColor: COLORS.teal,
    backgroundColor: '#FAFEFF',
  },
  itemThumb3D: {
    width: 66,
    height: 66,
    borderRadius: 12,
    backgroundColor: COLORS.viewport3DBg,
    overflow: 'hidden',
    marginRight: 12,
  },
  itemText: { flex: 1, paddingRight: 8 },
  itemName: { fontSize: 13, lineHeight: 18 },
  itemDesc: { fontSize: 10.5, lineHeight: 14, marginTop: 2, color: COLORS.textSecondary },
  itemPrice: { fontSize: 10.5, color: COLORS.primary, fontFamily: 'OpenSans_600SemiBold', marginTop: 4 },
  toggleButton: { height: 36, minWidth: 82, paddingHorizontal: 12 },
  cta: { marginTop: 12 },
  skipBtn: { marginTop: 8 },
  bulkBar: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    paddingHorizontal: 12,
    paddingVertical: 8,
    ...SHADOWS.cardStyle,
  },
  bulkText: { fontSize: 11.5, fontFamily: 'OpenSans_600SemiBold', color: COLORS.textPrimary },
  bulkActions: { flexDirection: 'row', gap: 6 },
  bulkBtnAdd: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADIUS.small,
    backgroundColor: COLORS.tealSoft,
  },
  bulkBtnAddText: { fontSize: 10, color: COLORS.tealDeep, fontFamily: 'OpenSans_600SemiBold' },
  bulkBtnRemove: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADIUS.small,
    backgroundColor: COLORS.warmCream,
  },
  bulkBtnRemoveText: { fontSize: 10, color: COLORS.accent, fontFamily: 'OpenSans_600SemiBold' },
});

export default Step6_AddFurnitureDecor;
