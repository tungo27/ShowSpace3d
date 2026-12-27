import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import StepHeader from '../components/navigation/StepHeader';
import Viewport3DContainer from '../components/viewport/Viewport3DContainer';
import Model3DViewer from '../components/viewport/Model3DViewer';
import AppButton from '../components/ui/AppButton';
import AppText from '../components/ui/AppText';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme';
import { LAYOUT_OPTIONS } from '../data/mockData';
import type { LayoutOption, RootStackParamList } from '../types';
import { useShowroom } from '../store/showroomStore';

const LAYOUT_ORBITS: Record<string, string> = {
  'hero-center': '0deg 34deg auto',
  'dynamic-angle': '-35deg 66deg auto',
  'linear-flow': '90deg 68deg auto',
};

const FRIENDLY_NAMES: Record<string, { title: string; desc: string }> = {
  'hero-center': {
    title: 'Chính giữa nổi bật',
    desc: 'Xe đặt ngay tâm showroom, khách dễ đi vòng quanh ngắm toàn bộ thân xe.',
  },
  'dynamic-angle': {
    title: 'Góc nghiêng nghệ thuật',
    desc: 'Xe xoay nghiêng nhẹ tạo chiều sâu, khoe trọn dáng xe thể thao sang trọng.',
  },
  'linear-flow': {
    title: 'Lối đi triển lãm',
    desc: 'Xe đặt dọc theo lối tham quan, phù hợp không gian rộng theo chiều dài.',
  },
};

const Step5_AISmartLayout = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { showroom, dispatch } = useShowroom();
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(300, width * 0.78);

  const selectLayout = (layout: LayoutOption) => dispatch({ type: 'SET_LAYOUT', layout });

  return (
    <View style={styles.root}>
      <StepHeader
        step={5}
        title="CHỌN BỐ CỤC ĐẶT XE"
        statusLabel="GỢI Ý THÔNG MINH"
        statusTone="teal"
        statusIcon="sparkles-outline"
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* KHUNG SHOWROOM 3D SẠCH */}
        <Viewport3DContainer
          height={246}
          style={styles.viewport}
          showGrid={false}
          neon={false}
          environment="showroom"
          templateCategory={showroom.template?.category ?? 'luxury'}
          floorColor={showroom.floorMaterial?.swatch}
        >
          <View style={styles.carSlot}>
            <Model3DViewer
              carId={showroom.coverCarId}
              modelUri={showroom.model3D.modelUri}
              height={240}
              autoRotate={false}
              showAttribution={false}
              cameraOrbit={LAYOUT_ORBITS[showroom.layout?.id ?? 'hero-center']}
            />
          </View>
        </Viewport3DContainer>

        {/* 3 PHƯƠNG ÁN ĐẶT XE TRỰC QUAN */}
        <View style={styles.carouselHeader}>
          <AppText variant="cardTitle">Chọn kiểu trưng bày</AppText>
          <AppText variant="caption" style={styles.carouselHint}>
            Vuốt sang ngang
          </AppText>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={cardWidth + 12}
          decelerationRate="fast"
          contentContainerStyle={styles.carouselContent}
          style={styles.carousel}
        >
          {LAYOUT_OPTIONS.map((layout) => {
            const active = showroom.layout?.id === layout.id;
            const friendly = FRIENDLY_NAMES[layout.id];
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
                <View pointerEvents="none">
                  <Viewport3DContainer
                    height={122}
                    showGrid={false}
                    neon={false}
                    style={styles.layoutPreview}
                    environment="showroom"
                    templateCategory={showroom.template?.category ?? 'luxury'}
                    floorColor={showroom.floorMaterial?.swatch}
                  >
                    <View style={StyleSheet.absoluteFill} pointerEvents="none">
                      <Model3DViewer
                        carId={showroom.coverCarId}
                        modelUri={showroom.model3D.modelUri}
                        height={122}
                        autoRotate={false}
                        interactive={false}
                        showAttribution={false}
                        cameraOrbit={LAYOUT_ORBITS[layout.id]}
                      />
                    </View>
                  </Viewport3DContainer>
                </View>

                <View style={styles.layoutBody}>
                  <View style={styles.layoutTitleRow}>
                    <AppText variant="cardTitle" style={styles.layoutName} numberOfLines={1}>
                      {friendly?.title ?? layout.name}
                    </AppText>
                    {active ? (
                      <Ionicons name="checkmark-circle" size={18} color={COLORS.primary} />
                    ) : null}
                  </View>
                  <AppText variant="caption" style={styles.layoutDesc} numberOfLines={2}>
                    {friendly?.desc ?? layout.description}
                  </AppText>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>

        <AppButton
          label="Tiếp tục: Trang trí showroom"
          icon="arrow-forward"
          iconPosition="right"
          disabled={!showroom.layout}
          onPress={() => navigation.navigate('Step6_AddFurnitureDecor')}
          style={styles.cta}
        />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.screenPadding, paddingBottom: 40 },
  viewport: { overflow: 'hidden', ...SHADOWS.cardStyle },
  carSlot: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  carouselHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
    marginBottom: 10,
  },
  carouselHint: { color: COLORS.textSecondary, fontSize: 11 },
  carousel: { marginHorizontal: -SPACING.screenPadding },
  carouselContent: { paddingHorizontal: SPACING.screenPadding, gap: 12 },
  layoutCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    overflow: 'hidden',
    ...SHADOWS.cardStyle,
  },
  layoutCardActive: { borderWidth: 2, borderColor: COLORS.primary },
  layoutCardIdle: { borderWidth: 1, borderColor: COLORS.borderAlt },
  layoutPreview: { borderRadius: 0, borderWidth: 0 },
  layoutBody: { padding: 13 },
  layoutTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  layoutName: { flex: 1, fontSize: 14.5, lineHeight: 20 },
  layoutDesc: { marginTop: 5, fontSize: 11.5, lineHeight: 16, color: COLORS.textSecondary },
  cta: { marginTop: 20 },
});

export default Step5_AISmartLayout;
