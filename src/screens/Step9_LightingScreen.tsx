import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import StepHeader from '../components/navigation/StepHeader';
import Viewport3DContainer from '../components/viewport/Viewport3DContainer';
import Model3DViewer from '../components/viewport/Model3DViewer';
import PlacedFurnitureScene from '../components/viewport/PlacedFurnitureScene';
import Slider from '../components/inputs/Slider';
import ToggleSwitch from '../components/inputs/ToggleSwitch';
import AppButton from '../components/ui/AppButton';
import AppText from '../components/ui/AppText';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme';
import { FLOOR_MATERIALS } from '../data/mockData';
import type { ColorTemperature, RootStackParamList } from '../types';
import { useShowroom } from '../store/showroomStore';

const BRIGHTNESS_PRESETS = [
  { value: 35, label: 'Dịu nhẹ' },
  { value: 75, label: 'Vừa đủ' },
  { value: 100, label: 'Rực rỡ' },
];

const LIGHT_TONES: {
  value: ColorTemperature;
  name: string;
  swatch: string;
  description: string;
}[] = [
  {
    value: 3200,
    name: 'Vàng ấm',
    swatch: '#FFB168',
    description: 'Sang trọng, ấm cúng',
  },
  {
    value: 5000,
    name: 'Trắng tự nhiên',
    swatch: '#FFE9C9',
    description: 'Trung thực màu xe',
  },
  {
    value: 6500,
    name: 'Xanh hiện đại',
    swatch: '#B8DEFF',
    description: 'Sắc nét, trẻ trung',
  },
];

const VIEWPORT_HEIGHT = 256;

const Step9_LightingMaterials = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { showroom, dispatch } = useShowroom();
  const { lighting, floorMaterial } = showroom;

  const setLighting = (patch: Partial<typeof lighting>) =>
    dispatch({ type: 'SET_LIGHTING', patch });

  const activeTone =
    LIGHT_TONES.find((item) => item.value === lighting.colorTemperature) ?? LIGHT_TONES[1];

  return (
    <View style={styles.root}>
      <StepHeader
        step={9}
        title="ÁNH SÁNG & MẶT SÀN"
        statusLabel={activeTone.name.toUpperCase()}
        statusTone="orange"
        statusIcon="sunny-outline"
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* KHUNG SHOWROOM 3D — ÁNH SÁNG TÁC ĐỘNG TOÀN BỘ KHÔNG GIAN */}
        <Viewport3DContainer
          height={VIEWPORT_HEIGHT}
          showGrid={false}
          neon={false}
          style={styles.viewport}
          environment="showroom"
          templateCategory={showroom.template?.category ?? 'luxury'}
          floorColor={showroom.floorMaterial?.swatch}
          luxIntensity={lighting.luxIntensity}
          colorTemperature={lighting.colorTemperature}
          raytracedShadows={lighting.raytracedShadows}
        >
          <PlacedFurnitureScene items={showroom.furniture} height={VIEWPORT_HEIGHT} layer="back" />
          <View style={styles.carSlot}>
            <Model3DViewer
              carId={showroom.coverCarId}
              modelUri={showroom.model3D.modelUri}
              height={232}
              autoRotate={false}
              showAttribution={false}
              exposure={Number((0.45 + (lighting.luxIntensity / 100) * 1.15).toFixed(2))}
              shadowIntensity={lighting.raytracedShadows ? 1.55 : 0.35}
            />
          </View>
          <PlacedFurnitureScene items={showroom.furniture} height={VIEWPORT_HEIGHT} layer="front" />
        </Viewport3DContainer>

        {/* ĐỘ SÁNG KHÔNG GIAN */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <AppText variant="cardTitle" style={styles.cardTitle}>
              Độ sáng không gian
            </AppText>
            <AppText variant="caption" style={styles.valueText}>
              {lighting.luxIntensity}%
            </AppText>
          </View>
          <Slider
            value={lighting.luxIntensity}
            min={15}
            max={100}
            step={5}
            onChange={(value) => setLighting({ luxIntensity: value })}
          />
          <View style={styles.presetRow}>
            {BRIGHTNESS_PRESETS.map((preset) => {
              const active = Math.abs(lighting.luxIntensity - preset.value) <= 8;
              return (
                <Pressable
                  key={preset.value}
                  accessibilityRole="button"
                  onPress={() => setLighting({ luxIntensity: preset.value })}
                  style={({ pressed }) => [
                    styles.presetBtn,
                    active && styles.presetBtnActive,
                    pressed && styles.pressed,
                  ]}
                >
                  <AppText
                    variant="caption"
                    style={[styles.presetText, active && styles.presetTextActive]}
                  >
                    {preset.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* TÔNG ÁNH SÁNG */}
        <View style={styles.card}>
          <AppText variant="cardTitle" style={styles.cardTitle}>
            Tông ánh sáng phòng
          </AppText>
          <View style={styles.toneRow}>
            {LIGHT_TONES.map((tone) => {
              const active = lighting.colorTemperature === tone.value;
              return (
                <Pressable
                  key={tone.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setLighting({ colorTemperature: tone.value })}
                  style={({ pressed }) => [
                    styles.toneCard,
                    active && styles.toneCardActive,
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={[styles.toneSwatch, { backgroundColor: tone.swatch }]} />
                  <AppText variant="caption" style={styles.toneName} numberOfLines={1}>
                    {tone.name}
                  </AppText>
                  <AppText variant="micro" style={styles.toneDesc} numberOfLines={1}>
                    {tone.description}
                  </AppText>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.switchWrap}>
            <ToggleSwitch
              value={lighting.raytracedShadows}
              onValueChange={(value) => setLighting({ raytracedShadows: value })}
              label="Hiệu ứng phản chiếu sàn"
              description="Tạo độ bóng tự nhiên cho mặt sàn và thân xe"
            />
          </View>
        </View>

        {/* CHẤT LIỆU MẶT SÀN */}
        <View style={styles.card}>
          <AppText variant="cardTitle" style={styles.cardTitle}>
            Chất liệu mặt sàn
          </AppText>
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
                    active && styles.materialCardActive,
                    pressed && styles.pressed,
                  ]}
                >
                  <View style={[styles.materialSwatch, { backgroundColor: material.swatch }]}>
                    <View style={[styles.materialSwatchHalf, { backgroundColor: material.swatchAlt }]} />
                    {active ? (
                      <View style={styles.materialCheck}>
                        <Ionicons name="checkmark" size={11} color={COLORS.onPrimary} />
                      </View>
                    ) : null}
                  </View>
                  <AppText variant="caption" style={styles.materialName} numberOfLines={2}>
                    {material.name}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        <AppButton
          label="Tiếp tục: Hoàn tất showroom"
          icon="arrow-forward"
          iconPosition="right"
          onPress={() => navigation.navigate('Step10_PublishQRAR')}
          style={styles.cta}
        />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.screenPadding, paddingBottom: 42 },
  viewport: { ...SHADOWS.cardStyle },
  carSlot: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  card: {
    marginTop: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    padding: 14,
    ...SHADOWS.cardStyle,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  cardTitle: { fontSize: 14 },
  valueText: { fontSize: 12.5, color: COLORS.primary, fontFamily: 'OpenSans_700Bold' },
  presetRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  presetBtn: {
    flex: 1,
    height: 34,
    borderRadius: RADIUS.buttonSmall,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  presetText: { fontSize: 11, color: COLORS.textBody, fontFamily: 'OpenSans_600SemiBold' },
  presetTextActive: { color: COLORS.onPrimary },
  toneRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  toneCard: {
    flex: 1,
    alignItems: 'center',
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    backgroundColor: COLORS.surfaceSubtle,
    paddingVertical: 10,
    paddingHorizontal: 6,
  },
  toneCardActive: {
    borderWidth: 2,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
  },
  toneSwatch: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.08)',
    marginBottom: 6,
  },
  toneName: { fontSize: 11.5, color: COLORS.textPrimary, fontFamily: 'OpenSans_600SemiBold' },
  toneDesc: { marginTop: 2, fontSize: 9, color: COLORS.textSecondary },
  switchWrap: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderAlt,
  },
  materialGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  materialCard: {
    width: '48.5%',
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    backgroundColor: COLORS.surfaceSubtle,
    padding: 8,
  },
  materialCardActive: {
    borderWidth: 2,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
  },
  materialSwatch: {
    height: 44,
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 7,
  },
  materialSwatchHalf: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: '36%',
    opacity: 0.65,
  },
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
  },
  materialName: { fontSize: 11.5, lineHeight: 15, color: COLORS.textPrimary, fontFamily: 'OpenSans_600SemiBold' },
  cta: { marginTop: 18 },
  pressed: { opacity: 0.78 },
});

export default Step9_LightingMaterials;
