import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import StepHeader from '../components/navigation/StepHeader';
import Viewport3DContainer from '../components/viewport/Viewport3DContainer';
import Model3DViewer from '../components/viewport/Model3DViewer';
import { GlassHUD, HUDText } from '../components/viewport/GlassHUD';
import Slider from '../components/inputs/Slider';
import ToggleSwitch from '../components/inputs/ToggleSwitch';
import AppButton from '../components/ui/AppButton';
import AppText from '../components/ui/AppText';
import { InfoNote } from '../components/ui/SectionHeading';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme';
import { FLOOR_MATERIALS } from '../data/mockData';
import type { ColorTemperature, RootStackParamList } from '../types';
import { useShowroom } from '../store/showroomStore';

const LUX_MARKERS = [
  { value: 35, label: 'Dịu 35%' },
  { value: 85, label: 'Chuẩn 85%' },
  { value: 100, label: 'Tối đa 100%' },
];

const COLOR_TEMPERATURES: {
  value: ColorTemperature;
  label: string;
  name: string;
  swatch: string;
  description: string;
}[] = [
  {
    value: 3200,
    label: '3200K',
    name: 'Amber Ấm',
    swatch: '#FFB168',
    description: 'Ánh sáng hổ phách ấm, hợp không gian Heritage và nội thất da.',
  },
  {
    value: 5000,
    label: '5000K',
    name: 'Neutral',
    swatch: '#FFE9C9',
    description: 'Chuẩn studio, tái hiện trung thực màu sơn xe cao cấp.',
  },
  {
    value: 6500,
    label: '6500K',
    name: 'Cool Lạnh',
    swatch: '#D8ECFF',
    description: 'Ánh sáng lạnh, hợp phong cách Cyber và chi tiết kim loại.',
  },
];

const Step9_LightingMaterials = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { showroom, dispatch } = useShowroom();
  const { lighting, floorMaterial } = showroom;

  const setLighting = (patch: Partial<typeof lighting>) =>
    dispatch({ type: 'SET_LIGHTING', patch });

  const activeTemperature =
    COLOR_TEMPERATURES.find((item) => item.value === lighting.colorTemperature) ?? COLOR_TEMPERATURES[1];

  return (
    <View style={styles.root}>
      <StepHeader
        step={9}
        title="ÁNH SÁNG & VẬT LIỆU"
        statusLabel="STUDIO LIGHTING"
        statusTone="orange"
        statusIcon="sparkles-outline"
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <AppText variant="section">Thiết lập ánh sáng studio</AppText>
        <AppText variant="caption" style={styles.intro}>
          Tinh chỉnh cường độ Lux, nhiệt độ màu và bóng đổ ray-tracing để tôn lên từng đường nét của xe.
        </AppText>

        {/* RAYTRACING VIEWPORT */}
        <Viewport3DContainer height={254} gridOpacity={0.9} neon style={styles.viewport}>
          <View style={styles.neonGlow} pointerEvents="none" />
          <View style={styles.carSlot}>
            <Model3DViewer
              carId={showroom.coverCarId}
              modelUri={showroom.model3D.modelUri}
              height={236}
              autoRotate={false}
            />
          </View>

          <View style={styles.hudTop}>
            <GlassHUD dark>
              <Ionicons name="sunny-outline" size={11} color={COLORS.accentLight} />
              <HUDText style={styles.hudNumeric}>{lighting.luxIntensity}% LUX</HUDText>
            </GlassHUD>
            <GlassHUD dark>
              <View style={[styles.tempDot, { backgroundColor: activeTemperature?.swatch ?? COLORS.accentLight }]} />
              <HUDText style={styles.hudNumeric}>{lighting.colorTemperature}K</HUDText>
            </GlassHUD>
          </View>

          <View style={styles.viewportTag}>
            <GlassHUD dark>
              <Ionicons name="layers-outline" size={10} color={COLORS.teal} />
              <HUDText>{floorMaterial.name}</HUDText>
            </GlassHUD>
          </View>

          <View style={styles.viewportToggle}>
            <View style={styles.viewportTogglePanel}>
              <ToggleSwitch
                dark
                value={lighting.raytracedShadows}
                onValueChange={(value) => setLighting({ raytracedShadows: value })}
                label="Ray-tracing nhanh"
                description="Bóng đổ và phản xạ thời gian thực"
              />
            </View>
          </View>

          <View style={styles.hudBottom}>
            <GlassHUD dark>
              <Ionicons
                name={lighting.raytracedShadows ? 'sparkles-outline' : 'moon-outline'}
                size={10}
                color={lighting.raytracedShadows ? COLORS.success : COLORS.onPrimary}
              />
              <HUDText style={styles.hudNumeric}>
                BÓNG ĐỔ {lighting.raytracedShadows ? 'NÂNG CAO' : 'CƠ BẢN'}
              </HUDText>
            </GlassHUD>
          </View>
        </Viewport3DContainer>

        {/* LUX */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleRow}>
              <Ionicons name="bulb-outline" size={15} color={COLORS.primary} />
              <AppText variant="cardTitle" style={styles.cardTitle}>
                Cường độ sáng
              </AppText>
            </View>
            <View style={styles.valueBadge}>
              <AppText variant="micro" style={styles.valueBadgeText}>
                {lighting.luxIntensity}% Lux
              </AppText>
            </View>
          </View>

          <Slider
            value={lighting.luxIntensity}
            min={0}
            max={100}
            step={1}
            onChange={(value) => setLighting({ luxIntensity: value })}
            fillColor={COLORS.accentLight}
          />

          <View style={styles.markerRow}>
            {LUX_MARKERS.map((marker) => {
              const active = lighting.luxIntensity === marker.value;
              return (
                <Pressable
                  key={marker.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setLighting({ luxIntensity: marker.value })}
                  style={({ pressed }) => [
                    styles.marker,
                    active ? styles.markerActive : null,
                    pressed && styles.pressed,
                  ]}
                >
                  <AppText
                    variant="caption"
                    style={[styles.markerText, active ? styles.markerTextActive : null]}
                  >
                    {marker.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* COLOR TEMPERATURE */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleRow}>
              <Ionicons name="thermometer-outline" size={15} color={COLORS.primary} />
              <AppText variant="cardTitle" style={styles.cardTitle}>
                Nhiệt độ màu
              </AppText>
            </View>
          </View>

          {COLOR_TEMPERATURES.map((item) => {
            const active = lighting.colorTemperature === item.value;
            return (
              <Pressable
                key={item.value}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setLighting({ colorTemperature: item.value })}
                style={({ pressed }) => [
                  styles.tempOption,
                  active ? styles.tempOptionActive : null,
                  pressed && styles.pressed,
                ]}
              >
                <View style={[styles.tempSwatch, { backgroundColor: item.swatch }]}>
                  <Ionicons
                    name="sunny"
                    size={15}
                    color={item.value === 6500 ? COLORS.navySlate : COLORS.warning}
                  />
                </View>
                <View style={styles.tempText}>
                  <View style={styles.tempTitleRow}>
                    <AppText variant="body" style={styles.tempName}>
                      {item.label} • {item.name}
                    </AppText>
                    {item.value === 5000 ? (
                      <View style={styles.defaultChip}>
                        <AppText variant="micro" style={styles.defaultChipText}>
                          MẶC ĐỊNH
                        </AppText>
                      </View>
                    ) : null}
                  </View>
                  <AppText variant="caption" style={styles.tempDesc}>
                    {item.description}
                  </AppText>
                </View>
                <View style={[styles.radio, active ? styles.radioActive : null]}>
                  {active ? <View style={styles.radioDot} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>

        {/* RAYTRACED SHADOWS */}
        <View style={styles.card}>
          <ToggleSwitch
            value={lighting.raytracedShadows}
            onValueChange={(value) => setLighting({ raytracedShadows: value })}
            label="Bóng đổ nâng cao"
            description="Tính toán bóng mềm và phản xạ kim loại chính xác hơn."
          />
          <View style={styles.rayStats}>
            <View style={styles.rayStatItem}>
              <AppText variant="micro" style={styles.rayStatLabel}>
                CHẤT LƯỢNG
              </AppText>
              <AppText variant="metric" style={styles.rayStatValue}>
                {lighting.raytracedShadows ? 'Cao' : 'Cơ bản'}
              </AppText>
            </View>
            <View style={styles.rayDivider} />
            <View style={styles.rayStatItem}>
              <AppText variant="micro" style={styles.rayStatLabel}>
                TỐC ĐỘ
              </AppText>
              <AppText variant="metric" style={styles.rayStatValue}>
                {lighting.raytracedShadows ? 'Mượt' : 'Nhanh'}
              </AppText>
            </View>
            <View style={styles.rayDivider} />
            <View style={styles.rayStatItem}>
              <AppText variant="micro" style={styles.rayStatLabel}>
                FPS
              </AppText>
              <AppText variant="metric" style={styles.rayStatValue}>
                {lighting.raytracedShadows ? '60' : '120'}
              </AppText>
            </View>
          </View>
        </View>

        {/* FLOOR MATERIALS */}
        <View style={styles.materialHeader}>
          <AppText variant="cardTitle">Vật liệu sàn trưng bày</AppText>
          <AppText variant="caption" style={styles.materialCount}>
            {FLOOR_MATERIALS.length} lựa chọn
          </AppText>
        </View>

        <View style={styles.materialGrid}>
          {FLOOR_MATERIALS.map((material) => {
            const active = floorMaterial.id === material.id;
            return (
              <Pressable
                key={material.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => dispatch({ type: 'SET_FLOOR_MATERIAL', material })}
                style={({ pressed }) => [
                  styles.materialCard,
                  active ? styles.materialCardActive : null,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.materialSwatch}>
                  <View style={[styles.materialSwatchTop, { backgroundColor: material.swatch }]}>
                    <View style={styles.materialShine} />
                    <View style={styles.materialLine} />
                    <View style={[styles.materialLine, styles.materialLineLower]} />
                  </View>
                  <View style={[styles.materialSwatchBottom, { backgroundColor: material.swatchAlt }]} />
                  {active ? (
                    <View style={styles.materialCheck}>
                      <Ionicons name="checkmark" size={12} color={COLORS.onPrimary} />
                    </View>
                  ) : null}
                </View>
                <AppText variant="body" style={styles.materialName} numberOfLines={2}>
                  {material.name}
                </AppText>
                <AppText variant="caption" style={styles.materialDetail} numberOfLines={1}>
                  {material.detail}
                </AppText>
                <View style={styles.materialGloss}>
                  <Ionicons name="sparkles-outline" size={10} color={COLORS.textSecondary} />
                  <AppText variant="micro" style={styles.materialGlossText}>
                    Độ bóng {material.gloss}
                  </AppText>
                </View>
              </Pressable>
            );
          })}
        </View>

        <InfoNote
          icon="color-filter-outline"
          tone="teal"
          text="Vật liệu sàn phản chiếu trực tiếp mô hình 3D trong AR. Cẩm thạch trắng là lựa chọn mặc định của ShowSpace Auto Gallery Hà Nội."
          style={styles.note}
        />

        <AppText variant="caption" align="center" style={styles.renderCaption}>
          Ánh sáng: {lighting.luxIntensity}% Lux • {lighting.colorTemperature}K • {lighting.raytracedShadows ? 'Bóng đổ nâng cao' : 'Bóng đổ cơ bản'} • 60 FPS
        </AppText>

        <AppButton
          label="Lưu Thiết Lập & Xuất Bản Showroom"
          icon="rocket-outline"
          iconPosition="right"
          onPress={() => navigation.navigate('Step10_PublishQRAR')}
          style={styles.cta}
        />
        <AppText variant="caption" align="center" style={styles.footnote}>
          Cấu hình mặc định: 85% Lux • 5000K Neutral • Ray-tracing ON • Cẩm thạch trắng
        </AppText>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.screenPadding, paddingBottom: 40 },
  intro: { marginTop: 3, marginBottom: 12, lineHeight: 18 },
  viewport: { ...SHADOWS.hudStyle },
  neonGlow: {
    ...StyleSheet.absoluteFill,
    backgroundColor: COLORS.neonGlow,
    opacity: 0.35,
  },
  carSlot: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  hudTop: {
    position: 'absolute',
    top: 26,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  hudBottom: { position: 'absolute', left: 10, bottom: 12 },
  hudNumeric: { fontVariant: ['tabular-nums'] },
  tempDot: { width: 8, height: 8, borderRadius: 4, marginRight: 5 },
  viewportTag: { position: 'absolute', top: 68, left: 10, maxWidth: 190 },
  viewportToggle: { position: 'absolute', right: 10, bottom: 10, width: 212 },
  viewportTogglePanel: {
    backgroundColor: 'rgba(10,16,32,0.72)',
    borderColor: COLORS.glassDarkBorder,
    borderWidth: 1,
    borderRadius: RADIUS.button,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  card: {
    marginTop: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    padding: 13,
    ...SHADOWS.cardStyle,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  cardTitle: { fontSize: 13.5, lineHeight: 18, marginLeft: 6 },
  valueBadge: {
    backgroundColor: COLORS.warmCream,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  valueBadgeText: { fontSize: 9, color: COLORS.accent, fontVariant: ['tabular-nums'] },
  markerRow: { flexDirection: 'row', gap: 6, marginTop: 10 },
  marker: {
    flex: 1,
    minHeight: 30,
    borderRadius: RADIUS.small,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  markerText: { fontSize: 9.5, color: COLORS.textPrimary, fontFamily: 'Inter_500Medium' },
  markerTextActive: { color: COLORS.onPrimary, fontFamily: 'Inter_600SemiBold' },
  pressed: { opacity: 0.85 },
  tempOption: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    borderRadius: RADIUS.button,
    padding: 9,
    marginTop: 7,
    backgroundColor: COLORS.surface,
  },
  tempOptionActive: { borderColor: COLORS.primary, backgroundColor: COLORS.warmCream },
  tempSwatch: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 9,
    borderWidth: 1,
    borderColor: 'rgba(23,35,61,0.08)',
  },
  tempText: { flex: 1, paddingRight: 6 },
  tempTitleRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  tempName: { fontFamily: 'Inter_600SemiBold', fontSize: 12, lineHeight: 16 },
  defaultChip: {
    marginLeft: 6,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  defaultChipText: { fontSize: 7, color: COLORS.onPrimary, letterSpacing: 0.4 },
  tempDesc: { fontSize: 9.5, lineHeight: 13, marginTop: 2 },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: { borderColor: COLORS.primary },
  radioDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: COLORS.primary },
  rayStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderAlt,
  },
  rayStatItem: { flex: 1, alignItems: 'center' },
  rayStatLabel: { fontSize: 7.5, color: COLORS.textSecondary, letterSpacing: 0.5, textAlign: 'center' },
  rayStatValue: { fontSize: 15, lineHeight: 19, marginTop: 2, fontVariant: ['tabular-nums'] },
  rayDivider: { width: 1, height: 26, backgroundColor: COLORS.border },
  materialHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 8,
  },
  materialCount: { fontSize: 9.5 },
  materialGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  materialCard: {
    width: '48.6%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    padding: 8,
    ...SHADOWS.cardStyle,
  },
  materialCardActive: { borderWidth: 2, borderColor: COLORS.primary },
  materialSwatch: {
    height: 68,
    borderRadius: RADIUS.small,
    overflow: 'hidden',
    marginBottom: 7,
    borderWidth: 1,
    borderColor: 'rgba(23,35,61,0.06)',
  },
  materialSwatchTop: { flex: 1 },
  materialShine: {
    position: 'absolute',
    left: 10,
    top: 8,
    width: 40,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.32)',
    transform: [{ rotate: '-8deg' }],
  },
  materialLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '38%',
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  materialLineLower: { top: '58%' },
  materialSwatchBottom: { height: 16 },
  materialCheck: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.surface,
  },
  materialName: { fontFamily: 'Inter_600SemiBold', fontSize: 11, lineHeight: 15 },
  materialDetail: { fontSize: 8.5, lineHeight: 12, marginTop: 2 },
  materialGloss: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  materialGlossText: { fontSize: 8, marginLeft: 3, color: COLORS.textSecondary },
  note: { marginTop: 12 },
  renderCaption: { marginTop: 10, fontSize: 9, lineHeight: 14, fontVariant: ['tabular-nums'] },
  cta: { marginTop: 14 },
  footnote: { marginTop: 8, fontSize: 9.5, fontStyle: 'italic' },
});

export default Step9_LightingMaterials;
