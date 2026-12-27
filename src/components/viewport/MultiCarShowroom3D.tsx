import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Model3DViewer from './Model3DViewer';

export interface ShowroomCarSlot {
  id: string;
  carId?: string;
  modelUri?: string;
  rotation?: number;
}

interface MultiCarShowroom3DProps {
  cars: ShowroomCarSlot[];
  height: number;
  interactive?: boolean;
  exposure?: number;
  shadowIntensity?: number;
}

interface SlotLayout {
  left?: `${number}%`;
  right?: `${number}%`;
  top?: number;
  bottom?: number;
  width: `${number}%`;
  heightRatio: number;
  zIndex: number;
  orbit: string;
  autoRotate: boolean;
}

const getSlotLayouts = (count: number, containerHeight: number): SlotLayout[] => {
  if (count <= 1) {
    return [
      {
        left: '0%',
        bottom: 4,
        width: '100%',
        heightRatio: 0.88,
        zIndex: 4,
        orbit: '42deg 74deg auto',
        autoRotate: true,
      },
    ];
  }
  if (count === 2) {
    return [
      {
        left: '2%',
        bottom: 6,
        width: '54%',
        heightRatio: 0.8,
        zIndex: 4,
        orbit: '48deg 74deg auto',
        autoRotate: true,
      },
      {
        right: '2%',
        bottom: Math.round(containerHeight * 0.08),
        width: '50%',
        heightRatio: 0.72,
        zIndex: 3,
        orbit: '-48deg 74deg auto',
        autoRotate: false,
      },
    ];
  }
  if (count === 3) {
    return [
      {
        left: '20%',
        bottom: 2,
        width: '60%',
        heightRatio: 0.78,
        zIndex: 4,
        orbit: '42deg 74deg auto',
        autoRotate: true,
      },
      {
        left: '-4%',
        bottom: Math.round(containerHeight * 0.14),
        width: '48%',
        heightRatio: 0.58,
        zIndex: 3,
        orbit: '58deg 74deg auto',
        autoRotate: false,
      },
      {
        right: '-4%',
        bottom: Math.round(containerHeight * 0.14),
        width: '48%',
        heightRatio: 0.58,
        zIndex: 3,
        orbit: '-58deg 74deg auto',
        autoRotate: false,
      },
    ];
  }
  // Showroom 2 tầng: căn chính xác bánh xe đặt lên mặt sàn đá tầng 1 (3 xe) và tầng 2 (2 xe phía sau lan can kính)
  return [
    {
      // Tầng 1 — tâm điểm chính giữa sàn đá
      left: '28%',
      bottom: Math.round(containerHeight * 0.02),
      width: '44%',
      heightRatio: 0.36,
      zIndex: 5,
      orbit: '42deg 75deg auto',
      autoRotate: true,
    },
    {
      // Tầng 1 — bên trái, lọt hẳn vào trong cột đá & cây xanh
      left: '9%',
      bottom: Math.round(containerHeight * 0.13),
      width: '34%',
      heightRatio: 0.3,
      zIndex: 4,
      orbit: '48deg 75deg auto',
      autoRotate: false,
    },
    {
      // Tầng 1 — bên phải, lọt hẳn vào trong cầu thang & cây xanh
      right: '9%',
      bottom: Math.round(containerHeight * 0.13),
      width: '34%',
      heightRatio: 0.3,
      zIndex: 4,
      orbit: '-48deg 75deg auto',
      autoRotate: false,
    },
    {
      // Tầng 2 — đặt sát mặt sàn lửng phía sau lớp lan can kính (zIndex: 2 < kính zIndex: 3)
      left: '20%',
      top: Math.round(containerHeight * 0.29),
      width: '28%',
      heightRatio: 0.27,
      zIndex: 2,
      orbit: '38deg 77deg auto',
      autoRotate: false,
    },
    {
      // Tầng 2 — bên phải trên sàn lửng phía sau lớp lan can kính
      right: '20%',
      top: Math.round(containerHeight * 0.29),
      width: '28%',
      heightRatio: 0.27,
      zIndex: 2,
      orbit: '-38deg 77deg auto',
      autoRotate: false,
    },
  ];
};

/**
 * Hiển thị nhiều mô hình xe 3D thật (.glb) cùng lúc trên cùng một mặt sàn showroom
 * với bố cục chiều sâu (hàng trước / hai cánh / hàng sau) trong duy nhất một khung hình.
 */
const MultiCarShowroom3D = ({
  cars,
  height,
  interactive = true,
  exposure = 1.12,
  shadowIntensity = 1.1,
}: MultiCarShowroom3DProps) => {
  const visibleCars = cars.slice(0, 5);
  const layouts = getSlotLayouts(visibleCars.length, height);
  const [mountedSlots, setMountedSlots] = useState(1);

  useEffect(() => {
    setMountedSlots(1);
    if (visibleCars.length <= 1) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    for (let i = 1; i < visibleCars.length; i += 1) {
      timers.push(setTimeout(() => setMountedSlots((prev) => Math.max(prev, i + 1)), i * 240));
    }
    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, [visibleCars.length]);

  const showGlassBalustrade = visibleCars.length >= 4;
  const turntableSize = Math.round(height * 0.42);

  return (
    <View style={[styles.stage, { height }]} pointerEvents="box-none">
      {/* Bục xoay tròn 3D hình elip chuẩn phối cảnh (khớp đúng trục ngang left:28%/width:44% và cao độ bánh xe trung tâm) */}
      {visibleCars.length > 0 ? (
        <View
          pointerEvents="none"
          style={[
            styles.turntableAnchor,
            {
              left: '28%',
              width: '44%',
              bottom: Math.round(height * 0.075),
              height: Math.round(turntableSize * 0.4),
            },
          ]}
        >
          {/* Bóng đổ mềm xuống sàn đá */}
          <View
            style={[
              styles.turntableCircle,
              {
                width: turntableSize,
                height: turntableSize,
                borderRadius: turntableSize / 2,
                backgroundColor: 'rgba(10, 16, 28, 0.32)',
                transform: [{ translateY: 5 }, { scaleY: 0.36 }],
              },
            ]}
          />
          {/* Thành khối trụ kim loại tạo độ dày 3D */}
          <View
            style={[
              styles.turntableCircle,
              {
                width: turntableSize,
                height: turntableSize,
                borderRadius: turntableSize / 2,
                backgroundColor: '#3A4656',
                borderWidth: 1.5,
                borderColor: '#6D7D92',
                transform: [{ translateY: 3 }, { scaleY: 0.36 }],
              },
            ]}
          />
          {/* Mặt bục xoay kim loại bạc + vòng rãnh đồng tâm */}
          <View
            style={[
              styles.turntableCircle,
              styles.turntableTop,
              {
                width: turntableSize,
                height: turntableSize,
                borderRadius: turntableSize / 2,
                transform: [{ scaleY: 0.36 }],
              },
            ]}
          >
            <View
              style={[
                styles.turntableDeckCircle,
                {
                  width: Math.round(turntableSize * 0.88),
                  height: Math.round(turntableSize * 0.88),
                  borderRadius: Math.round(turntableSize * 0.44),
                },
              ]}
            >
              <View
                style={[
                  styles.turntableInnerGroove,
                  {
                    width: Math.round(turntableSize * 0.68),
                    height: Math.round(turntableSize * 0.68),
                    borderRadius: Math.round(turntableSize * 0.34),
                  },
                ]}
              />
            </View>
          </View>
        </View>
      ) : null}

      {visibleCars.slice(0, mountedSlots).map((car, index) => {
        const slot = layouts[index] ?? layouts[0];
        const slotHeight = Math.max(88, Math.round(height * slot.heightRatio));
        return (
          <View
            key={car.id}
            pointerEvents={interactive && index === 0 ? 'auto' : 'none'}
            style={[
              styles.carSlot,
              {
                width: slot.width,
                height: slotHeight,
                zIndex: slot.zIndex,
                ...(slot.left !== undefined ? { left: slot.left } : {}),
                ...(slot.right !== undefined ? { right: slot.right } : {}),
                ...(slot.top !== undefined ? { top: slot.top } : {}),
                ...(slot.bottom !== undefined ? { bottom: slot.bottom } : {}),
              },
            ]}
          >
            <Model3DViewer
              carId={car.carId}
              modelUri={car.modelUri}
              height={slotHeight}
              autoRotate={slot.autoRotate}
              interactive={interactive && index === 0}
              cameraOrbit={slot.orbit}
              exposure={exposure}
              shadowIntensity={shadowIntensity}
              showAttribution={false}
              hideLoadingPoster
            />
          </View>
        );
      })}

      {/* Lớp lan can kính cường lực + tay vịn đồng nằm PHÍA TRƯỚC 2 xe tầng 2 (zIndex: 3 > xe tầng 2 zIndex: 2) */}
      {showGlassBalustrade ? (
        <View
          pointerEvents="none"
          style={[
            styles.glassBalustrade,
            {
              top: Math.round(height * 0.42),
              height: Math.max(24, Math.round(height * 0.11)),
            },
          ]}
        >
          <View style={styles.handrailBar} />
          <View style={styles.glassSheet}>
            <View style={styles.glassGlareTop} />
            <View style={[styles.glassSeam, { left: '24%' }]} />
            <View style={[styles.glassSeam, { left: '50%' }]} />
            <View style={[styles.glassSeam, { left: '76%' }]} />
          </View>
          <View style={styles.fasciaEdge} />
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  stage: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  carSlot: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  turntableAnchor: {
    position: 'absolute',
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  turntableCircle: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  turntableTop: {
    backgroundColor: '#D6DFEA',
    borderWidth: 2,
    borderColor: '#F4F7FB',
  },
  turntableDeckCircle: {
    backgroundColor: '#5B697D',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.45)',
  },
  turntableInnerGroove: {
    backgroundColor: '#76869C',
    borderWidth: 1.5,
    borderColor: 'rgba(235, 243, 252, 0.45)',
  },
  glassBalustrade: {
    position: 'absolute',
    left: '9%',
    right: '9%',
    zIndex: 3,
  },
  handrailBar: {
    height: 2.5,
    width: '100%',
    backgroundColor: '#56493F',
    opacity: 0.92,
  },
  glassSheet: {
    flex: 1,
    backgroundColor: 'rgba(214, 234, 244, 0.30)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.45)',
    overflow: 'hidden',
  },
  glassGlareTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '45%',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  glassSeam: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.36)',
  },
  fasciaEdge: {
    height: 3,
    width: '100%',
    backgroundColor: 'rgba(84, 71, 60, 0.88)',
  },
});

export default MultiCarShowroom3D;
