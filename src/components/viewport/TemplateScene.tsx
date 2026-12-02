import React from 'react';
import { StyleSheet, View } from 'react-native';
import CarIllustration from './CarIllustration';
import Viewport3DContainer from './Viewport3DContainer';
import type { FloorMaterial, ShowroomTemplate } from '../../types';
import { COLORS } from '../../theme';

const CATEGORY_ACCENT: Record<ShowroomTemplate['category'], string> = {
  luxury: COLORS.accentLight,
  studio: COLORS.metalLight,
  industrial: COLORS.accent,
  cyber: COLORS.teal,
};

/** Khung nhìn 3D thu nhỏ cho card template / showroom / preview. */
const TemplateScene = ({
  template,
  floorMaterial,
  height = 170,
}: {
  template: ShowroomTemplate | null;
  floorMaterial?: FloorMaterial;
  height?: number;
}) => (
  <Viewport3DContainer height={height} style={styles.viewport}>
    <View style={styles.carWrap}>
      <CarIllustration
        width={226}
        height={106}
        bodyColor={floorMaterial?.id === 'white-marble' ? COLORS.carSilver : COLORS.metalMid}
        accentColor={CATEGORY_ACCENT[template?.category ?? 'studio']}
        reflection
      />
    </View>
  </Viewport3DContainer>
);

const styles = StyleSheet.create({
  viewport: { width: '100%' },
  carWrap: { position: 'absolute', left: '50%', top: '34%', marginLeft: -113 },
});

export default TemplateScene;
