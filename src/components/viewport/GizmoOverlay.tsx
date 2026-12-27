import React from 'react';
import { StyleSheet, View } from 'react-native';
import AppText from '../ui/AppText';
import { COLORS } from '../../theme';

/** Gizmo XYZ kiểu phần mềm 3D đặt tại tâm xe. */
const GizmoOverlay = () => (
  <View style={styles.root} pointerEvents="none">
    <View style={styles.axisX} />
    <View style={styles.axisY} />
    <View style={styles.axisZ} />
    <View style={styles.center} />
    <AppText style={[styles.label, styles.labelX]}>X</AppText>
    <AppText style={[styles.label, styles.labelY]}>Y</AppText>
    <AppText style={[styles.label, styles.labelZ]}>Z</AppText>
  </View>
);

const styles = StyleSheet.create({
  root: { position: 'absolute', left: '50%', top: '52%', width: 1, height: 1 },
  axisX: {
    position: 'absolute', left: 0, top: 0, width: 62, height: 2,
    marginTop: -1, backgroundColor: '#FF6B6B',
  },
  axisY: {
    position: 'absolute', left: 0, top: 0, width: 2, height: 62,
    marginLeft: -1, marginTop: -62, backgroundColor: '#69E29A',
  },
  axisZ: {
    position: 'absolute', left: 0, top: 0, width: 58, height: 2,
    marginTop: -1, backgroundColor: '#7CB8FF', transform: [{ rotate: '35deg' }],
  },
  center: {
    position: 'absolute', left: -5, top: -5, width: 10, height: 10,
    borderRadius: 5, backgroundColor: COLORS.accent, borderWidth: 2, borderColor: COLORS.onPrimary,
  },
  label: { position: 'absolute', fontFamily: 'OpenSans_700Bold', fontSize: 9, color: COLORS.onPrimary },
  labelX: { left: 64, top: -7 },
  labelY: { left: -3, top: -76 },
  labelZ: { left: 48, top: 22 },
});

export default GizmoOverlay;
