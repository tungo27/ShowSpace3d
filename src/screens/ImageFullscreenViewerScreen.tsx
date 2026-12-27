import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppText from '../components/ui/AppText';
import Model3DViewer from '../components/viewport/Model3DViewer';
import Viewport3DContainer from '../components/viewport/Viewport3DContainer';
import { GlassHUD, HUDText } from '../components/viewport/GlassHUD';
import { COLORS, RADIUS } from '../theme';
import type { RootStackParamList } from '../types';
import { useShowroom } from '../store/showroomStore';

/** Modal xem fullscreen ảnh/render 3D của showroom. */
const ImageFullscreenViewerScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute();
  const params = (route.params ?? {}) as { title?: string; kind?: string };
  const { showroom } = useShowroom();

  return (
    <View style={styles.overlay}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <AppText variant="micro" style={styles.eyebrow}>
              SHOWSPACE VIEWER
            </AppText>
            <AppText variant="cardTitle" style={styles.title} numberOfLines={1}>
              {params.title ?? showroom.productInfo.name}
            </AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Đóng trình xem"
            onPress={() => navigation.goBack()}
            style={({ pressed }) => [styles.close, pressed && styles.pressed]}
          >
            <Ionicons name="close" size={20} color={COLORS.onPrimary} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <Viewport3DContainer height={380} environment="showroom" floorColor={showroom.floorMaterial?.swatch}>
            <View style={styles.carWrap}>
              <Model3DViewer
                carId={showroom.coverCarId}
                modelUri={showroom.model3D.modelUri}
                height={360}
                style={{ width: 320 }}
              />
            </View>
            <View style={styles.tagTop}>
              <GlassHUD>
                <HUDText>{params.kind ?? 'RENDER PBR 4K'}</HUDText>
              </GlassHUD>
            </View>
          </Viewport3DContainer>
          <AppText variant="caption" style={styles.hint}>
            Vuốt để đóng trình xem. Mô hình được dựng từ dữ liệu LiDAR 60 góc, hiển thị ở tỷ lệ 1:1.
          </AppText>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: COLORS.viewport3DDeep },
  safe: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 12,
  },
  headerText: { flex: 1, paddingRight: 12 },
  eyebrow: { color: COLORS.accent, marginBottom: 3 },
  title: { color: COLORS.onPrimary },
  close: {
    width: 40, height: 40, borderRadius: RADIUS.button,
    backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
  content: { padding: 16, paddingBottom: 32 },
  carWrap: { position: 'absolute', left: '50%', top: '36%', marginLeft: -160 },
  tagTop: { position: 'absolute', left: 12, top: 12 },
  hint: { color: 'rgba(255,255,255,0.7)', marginTop: 16, lineHeight: 18 },
});

export default ImageFullscreenViewerScreen;
