import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import GridFloor from './GridFloor';
import { getShowroomBackdropImage } from '../../data/showroomImages';
import type { ColorTemperature, TemplateCategory } from '../../types';

export type ViewportEnvironment = 'showroom' | 'dark';

interface ShowroomBackdropProps {
  height: number;
  /** Loại kiến trúc showroom (luxury / studio / industrial / cyber). */
  templateCategory?: TemplateCategory;
  /** Màu nền sàn theo vật liệu showroom đang chọn (vd: gạch, cẩm thạch, gỗ). */
  floorColor?: string;
  /** Lớp phủ nhiệt độ màu ánh sáng tùy chọn. */
  lightTint?: string;
  /** Cường độ sáng của toàn bộ không gian trưng bày (0–100% Lux). */
  luxIntensity?: number;
  /** Nhiệt độ màu ánh sáng toàn không gian (3200K / 5000K / 6500K). */
  colorTemperature?: ColorTemperature;
  /** Bật phản xạ sàn & ánh sáng studio ray-tracing cho toàn không gian. */
  raytracedShadows?: boolean;
  /** Hiển thị lưới kỹ thuật nhẹ trên sàn khi căn chỉnh. */
  showGrid?: boolean;
  gridOpacity?: number;
  children?: React.ReactNode;
}

const TEMP_WASH: Record<ColorTemperature, { wash: string; glow: string; opacity: number }> = {
  3200: { wash: '#FF9E44', glow: '#FFD29D', opacity: 0.28 },
  5000: { wash: '#FFF8EC', glow: '#FFFFFF', opacity: 0.08 },
  6500: { wash: '#6EB8FF', glow: '#CBEAFF', opacity: 0.28 },
};

/**
 * Phông nền showroom ô tô thực tế độ phân giải cao (4 không gian kiến trúc:
 * Luxury Marble / Minimalist Studio / Industrial Loft / Cyber Neon), hỗ trợ
 * điều khiển ánh sáng toàn không gian (Lux, nhiệt độ màu K, ray-tracing, sàn).
 */
const ShowroomBackdrop = ({
  height,
  templateCategory = 'luxury',
  floorColor,
  lightTint,
  luxIntensity,
  colorTemperature,
  raytracedShadows,
  showGrid = false,
  gridOpacity = 0.25,
  children,
}: ShowroomBackdropProps) => {
  const floorBand = Math.min(110, Math.round(height * 0.42));
  const backdropSource = getShowroomBackdropImage(templateCategory);

  const hasLux = typeof luxIntensity === 'number';
  const clampedLux = hasLux ? Math.min(100, Math.max(0, luxIntensity)) : 85;
  // Chỉ phủ lớp sáng/tối khi người dùng thực sự chỉnh Lux/nhiệt độ màu khác mặc định,
  // giữ nguyên độ sắc nét và tương phản thật của ảnh chụp showroom.
  const dimOpacity = hasLux && clampedLux < 75 ? Number((((75 - clampedLux) / 75) * 0.65).toFixed(3)) : 0;
  const boostOpacity = hasLux && clampedLux > 90 ? Number((((clampedLux - 90) / 10) * 0.12).toFixed(3)) : 0;
  const tempStyle =
    colorTemperature && colorTemperature !== 5000 ? TEMP_WASH[colorTemperature] : null;
  const showFloorTint = Boolean(floorColor) && templateCategory !== 'luxury';

  return (
    <View style={[styles.scene, { height }]}>
      <Image source={backdropSource} style={styles.photo} resizeMode="cover" />

      {/* Phủ màu nhẹ theo vật liệu sàn (bỏ qua cho nền ảnh 2 tầng để không làm đục sàn đá thật) */}
      {showFloorTint ? (
        <View
          style={[styles.floorTint, { height: floorBand, backgroundColor: floorColor }]}
          pointerEvents="none"
        />
      ) : null}

      {/* Phủ nhiệt độ màu ánh sáng khi chọn 3200K ấm hoặc 6500K lạnh */}
      {tempStyle ? (
        <View
          style={[
            styles.lightTint,
            { backgroundColor: tempStyle.wash, opacity: tempStyle.opacity },
          ]}
          pointerEvents="none"
        />
      ) : lightTint ? (
        <View style={[styles.lightTint, { backgroundColor: lightTint }]} pointerEvents="none" />
      ) : null}

      {/* Điều chỉnh độ sáng / tối tổng thể của cả showroom theo cường độ Lux */}
      {dimOpacity > 0 ? (
        <View
          style={[styles.roomDimmer, { opacity: dimOpacity }]}
          pointerEvents="none"
        />
      ) : null}
      {boostOpacity > 0 ? (
        <View
          style={[styles.roomBooster, { opacity: boostOpacity }]}
          pointerEvents="none"
        />
      ) : null}

      {/* Lưới tọa độ kỹ thuật mờ khi bật showGrid */}
      {showGrid ? (
        <GridFloor height={floorBand} floorColor="transparent" opacity={Math.min(0.32, gridOpacity * 0.35)} />
      ) : null}

      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  scene: { position: 'relative', width: '100%', backgroundColor: '#0E1525' },
  photo: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  ceilingBloom: {
    position: 'absolute',
    top: -12,
    left: '10%',
    right: '10%',
    height: 54,
    borderBottomLeftRadius: 90,
    borderBottomRightRadius: 90,
  },
  floorReflection: {
    position: 'absolute',
    bottom: 0,
    left: '8%',
    right: '8%',
    borderTopLeftRadius: 120,
    borderTopRightRadius: 120,
  },
  depthVignetteTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 36,
    backgroundColor: 'rgba(6, 12, 24, 0.2)',
  },
  depthVignetteBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 44,
    backgroundColor: 'rgba(6, 12, 24, 0.16)',
  },
  floorTint: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    opacity: 0.24,
  },
  lightTint: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0.14,
  },
  roomDimmer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#040812',
  },
  roomBooster: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#FFFDF8',
  },
});

export default ShowroomBackdrop;
