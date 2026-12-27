import React from 'react';
import { StyleSheet, View } from 'react-native';
import FurnitureModelViewer from './FurnitureModelViewer';
import type { FurnitureItem } from '../../types';

/**
 * Đặt trực tiếp các mô hình nội thất & decor 3D thật (`.glb`, nền trong suốt)
 * vào đúng vị trí kiến trúc bên trong showroom:
 * - layer='back' (phía sau & dưới xe): Màn hình LED tường sau + Bục xoay dưới gầm xe.
 * - layer='front' (trần & hai bên xe): Đèn trần + Kệ phụ kiện bên trái + Trụ logo bên phải.
 */
const PlacedFurnitureScene = ({
  items,
  height,
  layer = 'all',
}: {
  items: FurnitureItem[];
  height: number;
  layer?: 'back' | 'front' | 'all';
}) => {
  const placed = items.filter((item) => item.isPlaced);
  if (placed.length === 0) return null;

  const hasLed = placed.some((item) => item.id === 'led-backdrop');
  const hasTurntable = placed.some((item) => item.id === 'turntable-4m');
  const hasLamp = placed.some((item) => item.id === 'track-rail-ceiling');
  const hasShelf = placed.some((item) => item.id === 'accessory-shelf');
  const hasLogo = placed.some((item) => item.id === 'logo-pillar');

  const showBack = layer === 'back' || layer === 'all';
  const showFront = layer === 'front' || layer === 'all';

  return (
    <View style={[styles.scene, { height }]} pointerEvents="none">
      {/* LỚP SAU XE: Màn hình LED tường sau & Bục xoay ngay dưới bánh xe */}
      {showBack && hasLed ? (
        <View style={[styles.ledSlot, { height: Math.round(height * 0.56) }]}>
          <FurnitureModelViewer
            furnitureId="led-backdrop"
            height={Math.round(height * 0.56)}
            autoRotate={false}
            interactive={false}
            showAttribution={false}
          />
        </View>
      ) : null}

      {showBack && hasTurntable ? (
        <View style={[styles.turntableSlot, { height: Math.round(height * 0.44) }]}>
          <FurnitureModelViewer
            furnitureId="turntable-4m"
            height={Math.round(height * 0.44)}
            autoRotate
            interactive={false}
            showAttribution={false}
          />
        </View>
      ) : null}

      {/* LỚP TRẦN & HAI BÊN: Đèn trần chiếu xuống, Kệ mâm trái, Trụ logo phải */}
      {showFront && hasLamp ? (
        <>
          <View style={[styles.spotlightBeam, { height: Math.round(height * 0.72) }]} />
          <View style={[styles.lampSlot, { height: Math.round(height * 0.3) }]}>
            <FurnitureModelViewer
              furnitureId="track-rail-ceiling"
              height={Math.round(height * 0.3)}
              autoRotate={false}
              interactive={false}
              showAttribution={false}
            />
          </View>
        </>
      ) : null}

      {showFront && hasShelf ? (
        <View style={[styles.shelfSlot, { height: Math.round(height * 0.48) }]}>
          <FurnitureModelViewer
            furnitureId="accessory-shelf"
            height={Math.round(height * 0.48)}
            autoRotate={false}
            interactive={false}
            showAttribution={false}
          />
        </View>
      ) : null}

      {showFront && hasLogo ? (
        <View style={[styles.logoSlot, { height: Math.round(height * 0.5) }]}>
          <FurnitureModelViewer
            furnitureId="logo-pillar"
            height={Math.round(height * 0.5)}
            autoRotate={false}
            interactive={false}
            showAttribution={false}
          />
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  scene: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
  },
  ledSlot: {
    position: 'absolute',
    top: 8,
    left: '10%',
    right: '10%',
  },
  turntableSlot: {
    position: 'absolute',
    bottom: -14,
    left: '10%',
    right: '10%',
  },
  spotlightBeam: {
    position: 'absolute',
    top: 12,
    left: '18%',
    right: '18%',
    borderRadius: 120,
    backgroundColor: 'rgba(255, 240, 200, 0.14)',
  },
  lampSlot: {
    position: 'absolute',
    top: -8,
    left: '28%',
    right: '28%',
  },
  shelfSlot: {
    position: 'absolute',
    bottom: 16,
    left: -4,
    width: 102,
  },
  logoSlot: {
    position: 'absolute',
    bottom: 14,
    right: 2,
    width: 82,
  },
});

export default PlacedFurnitureScene;
