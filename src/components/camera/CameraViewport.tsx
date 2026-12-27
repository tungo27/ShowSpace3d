import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  type ReactNode,
} from 'react';
import { Image, Platform, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { getCarStudioImage } from '../../data/showroomImages';
import AppText from '../ui/AppText';
import { showAlert } from '../../utils/alertHelper';
import { COLORS, RADIUS } from '../../theme';

export interface CameraViewportHandle {
  /** Chụp một khung hình. Trả về URI ảnh, hoặc null nếu người dùng hủy / lỗi. */
  capture: () => Promise<string | null>;
}

interface CameraViewportProps {
  height?: number;
  children?: ReactNode;
  onCaptured?: (uri: string) => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Camera thật của điện thoại (expo-camera).
 * - iOS/Android: CameraView facing="back", takePictureAsync().
 * - Web: expo-camera không hỗ trợ → cho chọn ảnh từ máy để vẫn đi được luồng demo.
 */
const CameraViewport = forwardRef<CameraViewportHandle, CameraViewportProps>(
  ({ height = 300, children, onCaptured, style }, ref) => {
    const cameraRef = useRef<React.ComponentRef<typeof CameraView> | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const pendingResolve = useRef<((uri: string | null) => void) | null>(null);
    const [permission, requestPermission] = useCameraPermissions();

    useEffect(() => {
      if (Platform.OS !== 'web') return;
      const doc = (globalThis as { document?: Document }).document;
      if (!doc) return;
      const input = doc.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.style.display = 'none';

      const settle = (uri: string | null) => {
        const resolve = pendingResolve.current;
        if (!resolve) return;
        pendingResolve.current = null;
        resolve(uri);
      };
      const handleChange = () => {
        const file = input.files?.[0];
        if (!file) {
          settle(null);
          return;
        }
        const uri = URL.createObjectURL(file);
        onCaptured?.(uri);
        settle(uri);
        input.value = '';
      };
      // Người dùng bấm Cancel trên dialog chọn file → 'change' không bao giờ firing.
      // Nếu không xử lý, promise trong capture() treo vĩnh viễn.
      const handleCancel = () => settle(null);

      input.addEventListener('change', handleChange);
      input.addEventListener('cancel', handleCancel);
      fileInputRef.current = input;
      return () => {
        input.removeEventListener('change', handleChange);
        input.removeEventListener('cancel', handleCancel);
        settle(null);
        input.remove();
        fileInputRef.current = null;
      };
    }, [onCaptured]);

    useImperativeHandle(ref, () => ({
      capture: async () => {
        if (Platform.OS === 'web') {
          if (!fileInputRef.current) return null;
          return new Promise<string | null>((resolve) => {
            pendingResolve.current = resolve;
            fileInputRef.current?.click();
          });
        }
        if (!permission?.granted) {
          const result = await requestPermission();
          if (!result.granted) {
            showAlert(
              'Chưa cấp quyền camera',
              'Hãy cho phép ShowSpace dùng camera trong phần Cài đặt của điện thoại để quét xe.'
            );
            return null;
          }
        }
        try {
          const picture = await cameraRef.current?.takePictureAsync({ quality: 0.7 });
          if (!picture?.uri) return null;
          onCaptured?.(picture.uri);
          return picture.uri;
        } catch (error) {
          console.error('[CameraViewport] Lỗi chụp ảnh:', error);
          showAlert('Chụp ảnh thất bại', 'Không thể chụp khung hình lúc này. Vui lòng thử lại.');
          return null;
        }
      },
    }));

    if (Platform.OS === 'web') {
      return (
        <View style={[styles.root, { height }, style]}>
          <View style={styles.mockScene} pointerEvents="none">
            <Image
              source={getCarStudioImage('bmw-m8-2020')}
              style={{ width: '100%', height: '100%', opacity: 0.9 }}
              resizeMode="cover"
            />
          </View>
          <View style={styles.webNotice} pointerEvents="box-none">
            <AppText variant="micro" style={styles.webNoticeText}>
              Trình duyệt không có camera native — chọn ảnh để giả lập khung quét
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Chọn ảnh từ máy tính"
              onPress={() => fileInputRef.current?.click()}
              style={({ pressed }) => [styles.webPickButton, pressed && styles.pressed]}
            >
              <Ionicons name="image-outline" size={13} color={COLORS.onPrimary} />
              <AppText variant="micro" style={styles.webPickText}>
                Chọn ảnh
              </AppText>
            </Pressable>
          </View>
          {children}
        </View>
      );
    }

    if (!permission) {
      return <View style={[styles.root, styles.center, { height }, style]} />;
    }

    if (!permission.granted) {
      return (
        <View style={[styles.root, styles.center, { height }, style]}>
          <Ionicons name="camera-outline" size={34} color={COLORS.accentLight} />
          <AppText variant="caption" style={styles.permissionText}>
            ShowSpace cần quyền camera để quét xe 360°
          </AppText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cấp quyền camera"
            onPress={requestPermission}
            style={({ pressed }) => [styles.permissionButton, pressed && styles.pressed]}
          >
            <AppText variant="caption" style={styles.permissionButtonText}>
              Cấp quyền camera
            </AppText>
          </Pressable>
        </View>
      );
    }

    return (
      <View style={[styles.root, { height }, style]}>
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          facing="back"
          flash="off"
        />
        <View style={styles.cameraShade} pointerEvents="none" />
        <View style={styles.overlayHost} pointerEvents="box-none">
          {children}
        </View>
      </View>
    );
  }
);

CameraViewport.displayName = 'CameraViewport';

const styles = StyleSheet.create({
  root: { width: '100%', overflow: 'hidden', backgroundColor: '#111A2E' },
  center: { alignItems: 'center', justifyContent: 'center' },
  cameraShade: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(6,14,28,0.14)',
  },
  overlayHost: { ...StyleSheet.absoluteFill, zIndex: 2 },
  mockScene: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  webNotice: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  webNoticeText: { flex: 1, fontSize: 9, lineHeight: 13, color: 'rgba(255,255,255,0.82)' },
  webPickButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.small,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  webPickText: { color: COLORS.onPrimary, fontSize: 9 },
  permissionText: {
    marginTop: 10,
    marginHorizontal: 24,
    textAlign: 'center',
    color: 'rgba(255,255,255,0.86)',
  },
  permissionButton: {
    marginTop: 14,
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.button,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  permissionButtonText: { color: COLORS.onPrimary },
  pressed: { opacity: 0.7 },
});

export default CameraViewport;
