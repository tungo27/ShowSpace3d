import React from 'react';
import { StyleSheet, View } from 'react-native';
import Model3DViewer from './Model3DViewer';
import Viewport3DContainer, { type ViewportEnvironment } from './Viewport3DContainer';
import type { FloorMaterial, ShowroomTemplate } from '../../types';

/**
 * Khung nhìn 3D thật cho card template / danh sách showroom:
 * ghép ảnh kiến trúc showroom thực tế (Luxury / Studio / Industrial / Cyber)
 * cùng mô hình xe 3D PBR `.glb` thật — thay cho hình vẽ CarIllustration 2D.
 */
const TemplateScene = ({
  template,
  floorMaterial,
  carId,
  modelUri,
  height = 170,
  environment = 'showroom',
  interactive = false,
}: {
  template: ShowroomTemplate | null;
  floorMaterial?: FloorMaterial;
  carId?: string;
  modelUri?: string;
  height?: number;
  environment?: ViewportEnvironment;
  interactive?: boolean;
}) => (
  <Viewport3DContainer
    height={height}
    style={styles.viewport}
    environment={environment}
    templateCategory={template?.category ?? 'luxury'}
    floorColor={floorMaterial?.swatch}
    showGrid={false}
    neon={false}
  >
    <View style={styles.carWrap} pointerEvents={interactive ? 'box-none' : 'none'}>
      <Model3DViewer
        carId={carId}
        modelUri={modelUri}
        height={Math.max(100, height - 14)}
        autoRotate={false}
        interactive={interactive}
        showAttribution={false}
      />
    </View>
  </Viewport3DContainer>
);

const styles = StyleSheet.create({
  viewport: { width: '100%' },
  carWrap: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'flex-end',
    paddingBottom: 4,
  },
});

export default TemplateScene;
