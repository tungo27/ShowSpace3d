import { useState, type ComponentProps } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import StepHeader from '../components/navigation/StepHeader';
import Viewport3DContainer from '../components/viewport/Viewport3DContainer';
import Model3DViewer from '../components/viewport/Model3DViewer';
import { HotspotPin, CoordinateBadge } from '../components/viewport/HotspotPin';
import { GlassHUD, HUDText } from '../components/viewport/GlassHUD';
import AppButton from '../components/ui/AppButton';
import AppText from '../components/ui/AppText';
import Chip, { StatusChip } from '../components/ui/Chip';
import { InfoNote } from '../components/ui/SectionHeading';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme';
import type { FurnitureCategory, RootStackParamList } from '../types';
import { useShowroom } from '../store/showroomStore';
import { formatPrice } from '../utils/format';

type Filter = 'all' | FurnitureCategory;
type IconName = ComponentProps<typeof Ionicons>['name'];

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'lighting', label: 'Ánh sáng' },
  { id: 'shelf', label: 'Kệ & Tủ' },
  { id: 'platform', label: 'Bục xoay' },
  { id: 'decor', label: 'Decor' },
];

const CATEGORY_ICONS: Record<FurnitureCategory, IconName> = {
  lighting: 'bulb-outline',
  shelf: 'file-tray-stacked-outline',
  platform: 'ellipse-outline',
  decor: 'sparkles-outline',
};

const Step6_AddFurnitureDecor = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { showroom, dispatch } = useShowroom();
  const [filter, setFilter] = useState<Filter>('all');

  // Đọc trực tiếp từ showroom.furniture (store) thay vì FURNITURE_CATALOG tĩnh
  // để UI re-render ngay khi dispatch TOGGLE/PLACE_ALL/REMOVE_ALL
  const items = showroom.furniture;
  const placed = items.filter((item) => item.isPlaced);
  const visibleItems = items.filter((item) => filter === 'all' || item.category === filter);

  const toggleItem = (id: string) => dispatch({ type: 'TOGGLE_FURNITURE', id });

  const placeAll = () => dispatch({ type: 'PLACE_ALL_FURNITURE' });
  const removeAll = () => dispatch({ type: 'REMOVE_ALL_FURNITURE' });

  const lightPlaced = items.find((i) => i.id === 'track-rail-ceiling')?.isPlaced ?? false;
  const shelfPlaced = items.find((i) => i.id === 'accessory-shelf')?.isPlaced ?? false;
  const platformPlaced = items.find((i) => i.id === 'turntable-4m')?.isPlaced ?? false;

  return (
    <View style={styles.root}>
      <StepHeader
        step={6}
        title="NỘI THẤT & DECOR"
        statusLabel={`${placed.length} VẬT THỂ ĐÃ ĐẶT`}
        statusTone="success"
        statusIcon="checkmark-circle-outline"
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <AppText variant="section">Kiến tạo không gian trưng bày</AppText>
        <AppText variant="caption" style={styles.intro}>
          Thêm đèn rọi, kệ trưng bày và bục xoay để câu chuyện sản phẩm của bạn được kể trọn vẹn.
        </AppText>

        {/* DARK DECOR VIEWPORT */}
        <Viewport3DContainer height={250} style={styles.viewport}>
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <Model3DViewer
              carId={showroom.coverCarId}
              modelUri={showroom.model3D.modelUri}
              height={234}
              autoRotate={false}
              style={styles.car}
            />
          </View>

          <View style={styles.hudTop}>
            <CoordinateBadge dark>
              <Ionicons name="move-outline" size={11} color={COLORS.teal} />
              <HUDText style={styles.hudText}>CHẠM & GIỮ ĐỂ DI CHUYỂN</HUDText>
            </CoordinateBadge>
            <GlassHUD dark>
              <HUDText>DECOR 3D LIVE</HUDText>
            </GlassHUD>
          </View>

          <HotspotPin
            dark
            label="Đèn Track Rail"
            status={lightPlaced ? 'Đã đặt' : 'Chạm để thêm'}
            placed={lightPlaced}
            tone="orange"
            onPress={() => toggleItem('track-rail-ceiling')}
            style={[styles.hotspot, styles.hotspotLight]}
          />
          <HotspotPin
            dark
            label="Kệ phụ kiện"
            status={shelfPlaced ? 'Đã đặt' : 'Chạm để thêm'}
            placed={shelfPlaced}
            tone="teal"
            onPress={() => toggleItem('accessory-shelf')}
            style={[styles.hotspot, styles.hotspotShelf]}
          />
          <HotspotPin
            dark
            label="Bục xoay 360°"
            status={platformPlaced ? 'Đã đặt' : 'Chạm để thêm'}
            placed={platformPlaced}
            tone="teal"
            onPress={() => toggleItem('turntable-4m')}
            style={[styles.hotspot, styles.hotspotPlatform]}
          />

          <View style={styles.floatingBar}>
            <View style={styles.floatingInfo}>
              <Ionicons name="layers-outline" size={15} color={COLORS.teal} />
              <View style={styles.floatingTextBlock}>
                <AppText variant="caption" style={styles.floatingTitle}>
                  Đã thêm {placed.length} vật thể
                </AppText>
                <AppText variant="micro" style={styles.floatingValue} numberOfLines={1}>
                  {placed.map((item) => item.name).join(', ') || 'Chưa có vật thể nào'}
                </AppText>
              </View>
            </View>
            <View style={styles.floatingActions}>
              <Pressable
                accessibilityRole="button"
                onPress={placeAll}
                style={({ pressed }) => [styles.floatingBtn, styles.floatingBtnAdd, pressed && styles.pressed]}
              >
                <Ionicons name="add-circle-outline" size={12} color={COLORS.teal} />
                <AppText variant="caption" style={styles.floatingBtnAddText}>
                  Đặt tất cả
                </AppText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={removeAll}
                style={({ pressed }) => [styles.floatingBtn, styles.floatingBtnRemove, pressed && styles.pressed]}
              >
                <Ionicons name="trash-outline" size={12} color={COLORS.accentLight} />
                <AppText variant="caption" style={styles.removeText}>
                  Gỡ tất cả
                </AppText>
              </Pressable>
            </View>
          </View>
        </Viewport3DContainer>

        {/* CATEGORY FILTER TABS */}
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
                count={
                  item.id === 'all'
                    ? items.length
                    : items.filter((entry) => entry.category === item.id).length
                }
                style={styles.filterChip}
              />
            ))}
          </ScrollView>
        </View>

        {/* ACCESSORY LIST */}
        {visibleItems.map((item) => (
          <View key={item.id} style={styles.itemCard}>
            <View style={styles.itemThumb}>
              <Ionicons name={CATEGORY_ICONS[item.category]} size={22} color={COLORS.primary} />
            </View>
            <View style={styles.itemText}>
              <AppText variant="cardTitle" style={styles.itemName} numberOfLines={2}>
                {item.name}
              </AppText>
              <AppText variant="caption" style={styles.itemDesc} numberOfLines={2}>
                {item.description}
              </AppText>
              <AppText variant="caption" style={styles.itemPrice}>
                {formatPrice(item.price)}
              </AppText>
            </View>
            <View style={styles.itemAction}>
              <StatusChip
                label={item.isPlaced ? 'Đã thêm' : 'Chưa đặt'}
                tone={item.isPlaced ? 'success' : 'neutral'}
                style={styles.statusChip}
              />
              <AppButton
                label={item.isPlaced ? 'Gỡ' : 'Thêm'}
                icon={item.isPlaced ? 'remove' : 'add'}
                size="sm"
                variant={item.isPlaced ? 'secondary' : 'accent'}
                fullWidth={false}
                onPress={() => toggleItem(item.id)}
                style={styles.toggleButton}
              />
            </View>
          </View>
        ))}

        <InfoNote
          icon="bulb-outline"
          text="Nhấn vào điểm sáng trên khung 3D hoặc nút Thêm để đặt vật thể. Bạn có thể thêm tối đa 8 vật thể trong một showroom."
          style={styles.tip}
        />

        <AppButton
          label="Tiếp tục: Tinh chỉnh vị trí & Kích thước"
          icon="arrow-forward"
          iconPosition="right"
          onPress={() => navigation.navigate('Step7_AdjustPositionScale')}
        />
        <AppButton
          label="Bỏ qua bước này"
          variant="ghost"
          size="sm"
          onPress={() => navigation.navigate('Step7_AdjustPositionScale')}
          style={styles.skipButton}
        />
        <AppText variant="caption" align="center" style={styles.footnote}>
          Nội thất không bắt buộc — bạn có thể bỏ qua nếu muốn không gian tối giản.
        </AppText>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.screenPadding, paddingBottom: 40 },
  intro: { marginTop: 3, marginBottom: 12, lineHeight: 18 },
  viewport: { overflow: 'hidden' },
  car: { transform: [{ scale: 0.82 }] },
  hudTop: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  hudText: { color: COLORS.onPrimary, fontSize: 8.5, marginLeft: 4 },
  hotspot: { position: 'absolute', zIndex: 4 },
  hotspotLight: { top: 50, left: 8 },
  hotspotShelf: { top: 104, right: 8 },
  hotspotPlatform: { bottom: 60, left: 12 },
  floatingBar: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 10,
    zIndex: 5,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.glassDarkBg,
    borderWidth: 1,
    borderColor: COLORS.glassDarkBorder,
    borderRadius: RADIUS.button,
    paddingHorizontal: 10,
    paddingVertical: 8,
    ...SHADOWS.hudStyle,
  },
  floatingInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingRight: 8, gap: 7 },
  floatingTextBlock: { flex: 1 },
  floatingTitle: { color: COLORS.onPrimary, fontFamily: 'Inter_700Bold', fontSize: 12, lineHeight: 16 },
  floatingValue: { color: 'rgba(255,255,255,0.68)', fontSize: 8.5, lineHeight: 12 },
  floatingActions: { flexDirection: 'row', gap: 5 },
  floatingBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.small,
    paddingHorizontal: 8,
    paddingVertical: 5,
    gap: 4,
    borderWidth: 1,
  },
  floatingBtnAdd: {
    backgroundColor: 'rgba(31,168,188,0.16)',
    borderColor: 'rgba(31,168,188,0.45)',
  },
  floatingBtnAddText: { color: COLORS.teal, fontSize: 10.5, fontFamily: 'Inter_600SemiBold' },
  floatingBtnRemove: {
    backgroundColor: 'rgba(168,85,15,0.16)',
    borderColor: 'rgba(217,139,58,0.45)',
  },
  removeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(168,85,15,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(217,139,58,0.45)',
    borderRadius: RADIUS.small,
    paddingHorizontal: 8,
    paddingVertical: 5,
    gap: 4,
  },
  removeText: { color: COLORS.accentLight, fontSize: 10.5, fontFamily: 'Inter_600SemiBold' },
  pressed: { opacity: 0.7 },
  filterWrapper: { height: 46, justifyContent: 'center', marginTop: 12 },
  filterRow: { alignItems: 'center', paddingRight: 16 },
  filterChip: { height: 36, marginRight: 7, paddingHorizontal: 12 },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    padding: 10,
    marginBottom: 8,
    ...SHADOWS.cardStyle,
  },
  itemThumb: {
    width: 58,
    height: 58,
    borderRadius: 12,
    backgroundColor: COLORS.warmCream,
    borderWidth: 1,
    borderColor: '#ECD5BC',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  itemText: { flex: 1, paddingRight: 6 },
  itemName: { fontSize: 12.5, lineHeight: 17 },
  itemDesc: { fontSize: 9.5, lineHeight: 13, marginTop: 2 },
  itemPrice: { fontSize: 10, color: COLORS.primary, fontFamily: 'Inter_600SemiBold', marginTop: 3 },
  itemAction: { alignItems: 'flex-end', minWidth: 66, gap: 5 },
  statusChip: { height: 22, paddingHorizontal: 7 },
  toggleButton: { height: 32, paddingHorizontal: 10 },
  tip: { marginTop: 8, marginBottom: 14 },
  skipButton: { marginTop: 8 },
  footnote: { marginTop: 8, fontSize: 10, fontStyle: 'italic' },
});

export default Step6_AddFurnitureDecor;
