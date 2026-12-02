import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { WebView } from 'react-native-webview';
import Avatar3D from './Avatar3D';
import AppText from '../ui/AppText';
import type { AvatarModelId, AvatarOutfit } from '../../types';
import { getAvatarModelAsset } from '../../data/avatarModels';
import { getViewerScript, prepareModelSource } from '../../utils/viewerAssets';
import { COLORS } from '../../theme';

interface AvatarModelViewerProps {
  modelId: AvatarModelId;
  outfit: AvatarOutfit;
  height?: number;
  autoRotate?: boolean;
  /** Khi đang nói thì hiện lớp Avatar3D mô phỏng môi mấp máy bên cạnh. */
  speaking?: boolean;
  style?: StyleProp<ViewStyle>;
}

const escapeHtml = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Tiếp tân 3D thật bằng <model-viewer> + GLB nội bộ (không CDN).
 * Native nhúng trong WebView, Web tạo DOM trực tiếp. Nếu lỗi tải thì fallback
 * sang Avatar3D (View thuần) để màn hình không bao giờ trống.
 */
const AvatarModelViewer = ({
  modelId,
  outfit,
  height = 260,
  autoRotate = true,
  speaking = false,
  style,
}: AvatarModelViewerProps) => {
  const [script, setScript] = useState('');
  const [source, setSource] = useState('');
  const [failed, setFailed] = useState(false);
  const hostRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const asset = useMemo(() => getAvatarModelAsset(modelId), [modelId]);

  useEffect(() => {
    let active = true;
    setFailed(false);
    setScript('');
    setSource('');
    Promise.all([getViewerScript(), prepareModelSource(`avatar:${modelId}`)])
      .then(([viewerScript, modelSource]) => {
        if (!active) return;
        if (!viewerScript || !modelSource) {
          setFailed(true);
          return;
        }
        setScript(viewerScript);
        setSource(modelSource);
      })
      .catch((error) => {
        console.error('[AvatarModelViewer] Lỗi nạp model tiếp tân:', error);
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [modelId]);

  useEffect(() => {
    if (Platform.OS !== 'web' || !script || !source || failed) return;
    const doc = (globalThis as { document?: Document }).document;
    const host = hostRef.current as unknown as HTMLElement | null;
    if (!doc || !host) return;

    if (!doc.getElementById('showspace-model-viewer-script')) {
      const scriptEl = doc.createElement('script');
      scriptEl.id = 'showspace-model-viewer-script';
      scriptEl.type = 'module';
      scriptEl.textContent = script;
      doc.head.appendChild(scriptEl);
    }

    const element = doc.createElement('model-viewer');
    element.setAttribute('src', source);
    element.setAttribute('alt', 'Tiếp tân ảo 3D');
    element.setAttribute('camera-controls', '');
    element.setAttribute('touch-action', 'pan-y');
    element.setAttribute('environment-image', 'neutral');
    element.setAttribute('shadow-intensity', '1');
    element.setAttribute('exposure', '1.05');
    element.setAttribute('loading', 'eager');
    if (autoRotate) element.setAttribute('auto-rotate', '');
    (element as HTMLElement).style.width = '100%';
    (element as HTMLElement).style.height = '100%';
    (element as HTMLElement).style.backgroundColor = 'transparent';
    host.appendChild(element);
    return () => {
      if (element.parentNode === host) host.removeChild(element);
    };
  }, [script, source, failed, autoRotate]);

  const html = useMemo(() => {
    if (!script || !source) return '';
    return `<!DOCTYPE html><html><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
<style>html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:transparent;}
model-viewer{width:100%;height:100%;background:transparent;--poster-color:transparent;}</style>
<script type="module">${script}</script></head>
<body><model-viewer src="${escapeHtml(source)}" alt="Tiếp tân ảo 3D" camera-controls
 touch-action="pan-y" environment-image="neutral" shadow-intensity="1"
 exposure="1.05" loading="eager"${autoRotate ? ' auto-rotate' : ''}></model-viewer></body></html>`;
  }, [script, source, autoRotate]);

  if (failed) {
    return (
      <View style={[styles.root, { height }, style]}>
        <Avatar3D outfit={outfit} size={height} speaking={speaking} autoRotate={autoRotate} />
        <AppText variant="micro" style={styles.fallbackText}>
          Đang dùng avatar View 3D — mô hình GLB chưa sẵn sàng
        </AppText>
      </View>
    );
  }

  if (!script || !source) {
    return (
      <View style={[styles.root, styles.center, { height }, style]}>
        <ActivityIndicator color={COLORS.teal} size="small" />
        <AppText variant="micro" style={styles.loadingText}>Đang nạp tiếp tân 3D…</AppText>
      </View>
    );
  }

  return (
    <View style={[styles.root, { height }, style]}>
      {Platform.OS === 'web' ? (
        <View ref={hostRef} style={styles.webHost} />
      ) : (
        <WebView
          style={styles.webView}
          source={{ html }}
          originWhitelist={['*']}
          javaScriptEnabled
          domStorageEnabled
          allowsFullscreenVideo
        />
      )}
      <View style={styles.attribution} pointerEvents="none">
        <AppText variant="micro" style={styles.attributionText}>
          MÔ HÌNH MINH HỌA • {asset.license}
        </AppText>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { width: '100%', overflow: 'hidden', backgroundColor: 'transparent', alignItems: 'center' },
  center: { justifyContent: 'center' },
  webHost: { flex: 1, width: '100%' },
  webView: { flex: 1, width: '100%', backgroundColor: 'transparent' },
  loadingText: { marginTop: 8, color: 'rgba(255,255,255,0.75)' },
  fallbackText: { color: 'rgba(255,255,255,0.72)', fontSize: 9, marginTop: 4 },
  attribution: {
    position: 'absolute',
    right: 8,
    bottom: 6,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
    backgroundColor: 'rgba(6,14,28,0.7)',
  },
  attributionText: { fontSize: 7.5, color: COLORS.accentLight },
});

export default AvatarModelViewer;
