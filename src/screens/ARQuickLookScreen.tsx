import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Viewport3DContainer from '../components/viewport/Viewport3DContainer';
import Model3DViewer from '../components/viewport/Model3DViewer';
import { GlassHUD, HUDText } from '../components/viewport/GlassHUD';
import { HotspotPin, PulseRing } from '../components/viewport/HotspotPin';
import Slider from '../components/inputs/Slider';
import ToggleSwitch from '../components/inputs/ToggleSwitch';
import AppText from '../components/ui/AppText';
import { StatusChip } from '../components/ui/Chip';
import { COLORS, GLASS, RADIUS } from '../theme';
import type { RootStackParamList } from '../types/navigation';
import { useShowroom } from '../store/showroomStore';
import { formatPrice } from '../utils/format';
import { showAlert } from '../utils/alertHelper';
import { buildShowroomShareUrl } from '../utils/shareUrl';

const HOTSPOT_STYLE = [
  { top: '29%', left: 18 },
  { top: '45%', right: 16 },
  { top: '58%', left: 34 },
] as const;

const ARQuickLookScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'ARQuickLook'>>();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { showroom, published } = useShowroom();

  const [scale, setScale] = useState(showroom.scale);
  const [showPlane, setShowPlane] = useState(true);
  const [showHotspots, setShowHotspots] = useState(true);
  const [hudExpanded, setHudExpanded] = useState(true);

  const displayName = route.params?.name ?? showroom.productInfo.name;
  const shareUrl =
    published.find((item) => item.name === displayName)?.shareUrl ??
    showroom.publishData?.shareUrl ??
    buildShowroomShareUrl(showroom.id);
  const features = showroom.productInfo.features;

  const close = () => {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate('MainTabs', { screen: 'Showroom' });
  };

  return (
    <View style={styles.root}>
      {/* FULLSCREEN SHOWROOM 3D VIEWPORT */}
      <Viewport3DContainer
        height={height}
        style={[StyleSheet.absoluteFill, styles.viewport]}
        showGrid={showPlane}
        gridOpacity={0.65}
        neon={false}
        environment="showroom"
        templateCategory={showroom.template?.category ?? 'luxury'}
        floorColor={showroom.floorMaterial?.swatch}
      >
        <View style={[StyleSheet.absoluteFill, styles.carSlot]} pointerEvents="box-none">
          <Model3DViewer
            carId={showroom.coverCarId}
            modelUri={showroom.model3D.modelUri}
            height={Math.round(height * 0.62)}
            autoRotate
            style={{ transform: [{ scale: scale / 100 }] }}
          />
        </View>

        {showHotspots ? (
          <View style={styles.hotspotLayer} pointerEvents="box-none">
            {features.slice(0, 3).map((feature, index) => (
              <View key={feature} style={[styles.hotspotAnchor, HOTSPOT_STYLE[index]]}>
                <HotspotPin
                  dark
                  placed
                  tone={index === 1 ? 'teal' : 'orange'}
                  label={feature}
                  status="ĐIỂM NHẤN AR"
                  onPress={() =>
                    showAlert('Chi tiết mô hình', `“${feature}” — ${displayName} tại HosapiTech Đà Nẵng.`)
                  }
                />
              </View>
            ))}
            <View style={styles.pulseAnchor}>
              <PulseRing color={COLORS.teal} size={22} />
            </View>
          </View>
        ) : null}

        <View style={styles.viewportHud}>
          <GlassHUD dark>
            <Ionicons name="cube-outline" size={11} color={COLORS.teal} />
            <HUDText style={styles.hudText}>AR 1:1 • {showroom.model3D.accuracy}</HUDText>
          </GlassHUD>
          <GlassHUD dark>
            <Ionicons name="layers-outline" size={11} color={COLORS.accentLight} />
            <HUDText style={styles.hudText}>{showroom.model3D.textureResolution} PBR</HUDText>
          </GlassHUD>
        </View>

        <View style={styles.scaleReference} pointerEvents="none">
          <View style={styles.scaleLine} />
          <View style={styles.scaleTick} />
          <AppText style={styles.scaleReferenceText}>TỶ LỆ {scale}%</AppText>
        </View>
      </Viewport3DContainer>

      {/* TOP BAR */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Đóng xem thử AR"
          onPress={close}
          style={({ pressed }) => [styles.glassButton, pressed && styles.pressed]}
        >
          <Ionicons name="close" size={19} color={COLORS.onPrimary} />
        </Pressable>

        <View style={styles.topCenter}>
          <View style={styles.liveRow}>
            <View style={styles.liveDot} />
            <AppText style={styles.liveText}>AR QUICK LOOK</AppText>
          </View>
          <AppText style={styles.topTitle} numberOfLines={1}>
            {displayName}
          </AppText>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Chia sẻ showroom AR"
          onPress={() => navigation.navigate('ShareSheet', { shareUrl })}
          style={({ pressed }) => [styles.glassButton, pressed && styles.pressed]}
        >
          <Ionicons name="share-outline" size={18} color={COLORS.onPrimary} />
        </Pressable>
      </View>

      {/* BOTTOM SHEET */}
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={hudExpanded ? 'Thu gọn điều khiển' : 'Mở rộng điều khiển'}
          onPress={() => setHudExpanded((prev) => !prev)}
          style={styles.grabberWrap}
        >
          <View style={styles.grabber} />
        </Pressable>

        <View style={styles.sheetHeader}>
          <View style={styles.sheetHeaderText}>
            <View style={styles.chipRow}>
              <StatusChip label="AR 1:1" tone="teal" icon="scan-outline" />
              <StatusChip
                label={showroom.productInfo.segment[0] ?? 'Ô tô'}
                tone="orange"
                icon="car-sport-outline"
              />
              <StatusChip label="60 FPS" tone="neutral" icon="flash-outline" />
            </View>
            <AppText variant="cardTitle" style={styles.sheetTitle} numberOfLines={2}>
              {displayName}
            </AppText>
            <AppText variant="caption" style={styles.sheetWorkshop} numberOfLines={1}>
              {showroom.productInfo.workshop}
            </AppText>
          </View>
          <AppText variant="price" style={styles.sheetPrice}>
            {formatPrice(showroom.productInfo.price)}
          </AppText>
        </View>

        {hudExpanded ? (
          <ScrollView
            style={styles.controls}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.controlsContent}
          >
            <View style={styles.controlCard}>
              <View style={styles.controlHeader}>
                <AppText variant="caption" style={styles.controlLabel}>
                  TỶ LỆ HIỂN THỊ
                </AppText>
                <AppText style={styles.controlValue}>{scale}%</AppText>
              </View>
              <Slider
                value={scale}
                min={50}
                max={150}
                step={1}
                trackColor="rgba(255,255,255,0.18)"
                fillColor={COLORS.teal}
                thumbColor={COLORS.onPrimary}
                onChange={setScale}
              />
              <View style={styles.scaleBounds}>
                <AppText style={styles.scaleBoundText}>50%</AppText>
                <AppText style={styles.scaleBoundText}>100%</AppText>
                <AppText style={styles.scaleBoundText}>150%</AppText>
              </View>
            </View>

            <View style={styles.controlCard}>
              <ToggleSwitch
                value={showPlane}
                onValueChange={setShowPlane}
                label="Lưới mặt phẳng AR"
                description="Hiển thị lưới nhận diện bề mặt khi đặt xe trong không gian thật."
                dark
              />
              <View style={styles.toggleDivider} />
              <ToggleSwitch
                value={showHotspots}
                onValueChange={setShowHotspots}
                label="Điểm nhấn tương tác"
                description="Hiện các điểm thông tin về tính năng nổi bật của xe."
                dark
              />
            </View>
          </ScrollView>
        ) : null}

        <View style={styles.actionRow}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setHudExpanded((prev) => !prev)}
            style={({ pressed }) => [styles.ghostAction, pressed && styles.pressed]}
          >
            <Ionicons name="options-outline" size={16} color={COLORS.onPrimary} />
            <AppText style={styles.ghostActionText}>{hudExpanded ? 'Thu gọn' : 'Tinh chỉnh'}</AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate('ShareSheet', { shareUrl })}
            style={({ pressed }) => [styles.primaryAction, pressed && styles.pressed]}
          >
            <Ionicons name="share-social-outline" size={16} color={COLORS.onPrimary} />
            <AppText style={styles.primaryActionText}>Chia Sẻ Showroom AR</AppText>
          </Pressable>
        </View>

        <View style={styles.sheetFooter}>
          <Ionicons name="information-circle-outline" size={11} color="rgba(255,255,255,0.55)" />
          <AppText style={styles.sheetFooterText}>
            Di chuyển điện thoại để quan sát mô hình 3D
          </AppText>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.viewport3DDeep },
  viewport: { borderRadius: 0, borderWidth: 0 },
  carSlot: { alignItems: 'center', justifyContent: 'center', marginTop: -46 },
  hotspotLayer: { ...StyleSheet.absoluteFill, zIndex: 4 },
  hotspotAnchor: { position: 'absolute' },
  pulseAnchor: { position: 'absolute', top: '52%', right: 28 },
  viewportHud: { position: 'absolute', top: '30%', left: 12, gap: 6, zIndex: 5 },
  hudText: { fontSize: 8.5, marginLeft: 4, color: COLORS.onPrimary },
  scaleReference: { position: 'absolute', left: 20, bottom: 322, alignItems: 'flex-start', zIndex: 5 },
  scaleLine: { width: 2, height: 40, backgroundColor: 'rgba(255,255,255,0.42)' },
  scaleTick: { position: 'absolute', top: 0, left: -5, width: 12, height: 2, backgroundColor: 'rgba(255,255,255,0.42)' },
  scaleReferenceText: {
    fontFamily: 'OpenSans_600SemiBold',
    fontSize: 7.5,
    color: 'rgba(255,255,255,0.72)',
    marginTop: 5,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingBottom: 8,
    zIndex: 8,
  },
  glassButton: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: GLASS.backgroundDark,
    borderWidth: 1,
    borderColor: GLASS.borderDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.72 },
  topCenter: { flex: 1, alignItems: 'center', paddingHorizontal: 8 },
  liveRow: { flexDirection: 'row', alignItems: 'center' },
  liveDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: COLORS.success, marginRight: 5 },
  liveText: { fontFamily: 'OpenSans_700Bold', fontSize: 7.5, letterSpacing: 1, color: COLORS.teal },
  topTitle: {
    fontFamily: 'OpenSans_700Bold',
    fontSize: 11.5,
    color: COLORS.onPrimary,
    marginTop: 2,
    textAlign: 'center',
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(6,14,28,0.94)',
    borderTopLeftRadius: RADIUS.bottomSheet,
    borderTopRightRadius: RADIUS.bottomSheet,
    borderTopWidth: 1,
    borderColor: GLASS.borderDark,
    paddingHorizontal: 14,
    paddingTop: 4,
    zIndex: 9,
  },
  grabberWrap: { alignItems: 'center', paddingVertical: 8 },
  grabber: { width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.3)' },
  sheetHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  sheetHeaderText: { flex: 1 },
  chipRow: { flexDirection: 'row', gap: 5, flexWrap: 'wrap' },
  sheetTitle: { color: COLORS.onPrimary, fontSize: 13.5, lineHeight: 18, marginTop: 6 },
  sheetWorkshop: { color: 'rgba(255,255,255,0.55)', fontSize: 8.5, marginTop: 2 },
  sheetPrice: {
    color: COLORS.accentLight,
    fontSize: 15,
    lineHeight: 20,
    textAlign: 'right',
    maxWidth: 128,
  },
  controls: { maxHeight: 212, marginTop: 10 },
  controlsContent: { paddingBottom: 2 },
  controlCard: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 7,
  },
  controlHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  controlLabel: { fontSize: 7.5, letterSpacing: 0.7, color: 'rgba(255,255,255,0.62)' },
  controlValue: {
    fontFamily: 'OpenSans_700Bold',
    fontSize: 10,
    color: COLORS.onPrimary,
    fontVariant: ['tabular-nums'],
  },
  scaleBounds: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 },
  scaleBoundText: { fontFamily: 'OpenSans_500Medium', fontSize: 7.5, color: 'rgba(255,255,255,0.45)' },
  toggleDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.08)', marginVertical: 6 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  ghostAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 46,
    paddingHorizontal: 14,
    borderRadius: RADIUS.button,
    borderWidth: 1,
    borderColor: GLASS.borderDark,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  ghostActionText: {
    fontFamily: 'OpenSans_600SemiBold',
    fontSize: 11,
    color: COLORS.onPrimary,
    marginLeft: 6,
  },
  primaryAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 46,
    borderRadius: RADIUS.button,
    backgroundColor: COLORS.accent,
  },
  primaryActionText: {
    fontFamily: 'OpenSans_700Bold',
    fontSize: 11.5,
    color: COLORS.onPrimary,
    marginLeft: 6,
  },
  sheetFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 9 },
  sheetFooterText: {
    fontFamily: 'OpenSans_400Regular',
    fontSize: 8,
    color: 'rgba(255,255,255,0.5)',
    marginLeft: 4,
    textAlign: 'center',
  },
});

export default ARQuickLookScreen;
