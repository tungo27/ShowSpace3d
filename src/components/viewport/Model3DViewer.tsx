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
import CarIllustration from './CarIllustration';
import AppText from '../ui/AppText';
import { getCarModelAsset } from '../../data/carModels';
import { getViewerScript, invalidateModelSourceCache, prepareModelSource } from '../../utils/viewerAssets';
import { COLORS } from '../../theme';

interface Model3DViewerProps {
  /** ID xe trong mockData để chọn mô hình minh họa tương ứng. */
  carId?: string;
  /** URI .glb do pipeline tự tải tạo ra. Ưu tiên hơn mô hình minh họa. */
  modelUri?: string;
  height?: number;
  autoRotate?: boolean;
  interactive?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Nhãn nhỏ góc phải — mặc định ghi "mô hình minh họa" khi dùng asset có sẵn. */
  showAttribution?: boolean;
}

const escapeHtml = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Viewer 3D thật dùng Google <model-viewer> (WebGL/PBR).
 * - iOS / Android: nhúng vào WebView, script + model đều lấy từ asset nội bộ.
 * - Web: tạo thẳng phần tử DOM <model-viewer> trong một View (react-native-web).
 * Khi không nạp được, fallback về CarIllustration để app không bao giờ trắng màn.
 */
const Model3DViewer = ({
  carId,
  modelUri,
  height = 240,
  autoRotate = true,
  interactive = true,
  style,
  showAttribution = true,
}: Model3DViewerProps) => {
  const [script, setScript] = useState('');
  const [source, setSource] = useState('');
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [viewerKey, setViewerKey] = useState(0);
  const hostRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const asset = useMemo(() => getCarModelAsset(carId), [carId]);
  const isReconstructed = !!modelUri;
  const prevModelUriRef = useRef(modelUri);

  useEffect(() => {
    let active = true;
    setFailed(false);
    setReady(false);
    // Khi modelUri thay đổi (sau reconstruct), xóa cache cũ để load model mới
    if (prevModelUriRef.current !== modelUri) {
      if (prevModelUriRef.current) invalidateModelSourceCache(prevModelUriRef.current);
      prevModelUriRef.current = modelUri;
      setViewerKey((k) => k + 1);
    }
    Promise.all([getViewerScript(), prepareModelSource(isReconstructed ? modelUri : `sample:${asset.id}`)])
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
        console.error('[Model3DViewer] Lỗi khởi tạo:', error);
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [asset.id, isReconstructed, modelUri]);

  useEffect(() => {
    if (Platform.OS !== 'web' || !script || !source || failed) return;
    const doc = (globalThis as { document?: Document }).document;
    if (!doc) return;
    const host = hostRef.current as unknown as HTMLElement | null;
    if (!host) return;

    if (!doc.getElementById('showspace-model-viewer-script')) {
      const scriptEl = doc.createElement('script');
      scriptEl.id = 'showspace-model-viewer-script';
      scriptEl.type = 'module';
      scriptEl.textContent = script;
      // Giữ lại script ở <head>: nhiều viewer có thể mount/unmount lần lượt.
      doc.head.appendChild(scriptEl);
    }

    const element = doc.createElement('model-viewer');
    element.setAttribute('src', source);
    element.setAttribute('alt', `Mô hình 3D ${asset.carName}`);
    if (interactive) element.setAttribute('camera-controls', '');
    element.setAttribute('touch-action', interactive ? 'pan-y' : 'none');
    element.setAttribute('environment-image', 'neutral');
    element.setAttribute('shadow-intensity', '1');
    element.setAttribute('exposure', '1.1');
    element.setAttribute('loading', 'eager');
    if (autoRotate) element.setAttribute('auto-rotate', '');
    (element as HTMLElement).style.width = '100%';
    (element as HTMLElement).style.height = '100%';
    (element as HTMLElement).style.backgroundColor = 'transparent';
    element.addEventListener('load', () => setReady(true));
    host.appendChild(element);

    const timer = setTimeout(() => setReady(true), 1200);
    return () => {
      clearTimeout(timer);
      if (element.parentNode === host) host.removeChild(element);
    };
  }, [script, source, failed, asset.carName, autoRotate, interactive]);

  const html = useMemo(() => {
    if (!script || !source) return '';
    const safeSource = escapeHtml(source);
    return `<!DOCTYPE html><html><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
<style>
  html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:transparent;}
  model-viewer{width:100%;height:100%;background:transparent;--poster-color:transparent;}
</style>
<script type="module">${script}</script></head>
<body><model-viewer id="mv" src="${safeSource}" alt="Mô hình 3D ${escapeHtml(asset.carName)}"
  camera-controls touch-action="pan-y" environment-image="neutral"
  shadow-intensity="1" exposure="1.1" loading="eager"${autoRotate ? ' auto-rotate' : ''}>
</model-viewer>
<script>
  var mv = document.getElementById('mv');
  if (mv) mv.addEventListener('load', function () {
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage('ready');
  });
</script></body></html>`;
  }, [script, source, asset.carName, autoRotate]);

  if (failed) {
    return (
      <View style={[styles.root, { height }, style]}>
        <CarIllustration width={240} height={112} bodyColor={COLORS.carSilver} accentColor={COLORS.teal} reflection />
        <AppText variant="micro" style={styles.fallbackText}>
          Chưa tải được trình xem 3D — đang dùng ảnh minh họa 2D
        </AppText>
      </View>
    );
  }

  if (!script || !source) {
    return (
      <View style={[styles.root, styles.center, { height }, style]}>
        <ActivityIndicator color={COLORS.teal} size="small" />
        <AppText variant="micro" style={styles.loadingText}>
          Đang nạp mô hình 3D...
        </AppText>
      </View>
    );
  }

  return (
    <View style={[styles.root, { height }, style]}>
      {Platform.OS === 'web' ? (
        <View ref={hostRef} style={styles.webHost} />
      ) : (
        <WebView
          key={viewerKey}
          style={styles.webView}
          source={{ html }}
          originWhitelist={['*']}
          javaScriptEnabled
          domStorageEnabled
          scalesPageToFit
          allowsFullscreenVideo
          onMessage={() => setReady(true)}
          onError={() => setFailed(true)}
        />
      )}
      {showAttribution ? (
        <View style={styles.badge} pointerEvents="none">
          <AppText variant="micro" style={styles.badgeText}>
            {isReconstructed
              ? 'MÔ HÌNH TỰ DỰNG • COLMAP'
              : `MÔ HÌNH MINH HỌA • ${asset.license}`}
          </AppText>
        </View>
      ) : null}
      {!ready ? <ActivityIndicator color={COLORS.teal} size="small" style={styles.loader} /> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { width: '100%', overflow: 'hidden', backgroundColor: 'transparent' },
  center: { alignItems: 'center', justifyContent: 'center' },
  webHost: { flex: 1 },
  webView: { flex: 1, backgroundColor: 'transparent' },
  loadingText: { marginTop: 8, color: 'rgba(255,255,255,0.72)' },
  fallbackText: {
    marginTop: 6,
    textAlign: 'center',
    fontSize: 9,
    color: 'rgba(255,255,255,0.72)',
  },
  badge: {
    position: 'absolute',
    right: 10,
    bottom: 8,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
    backgroundColor: 'rgba(6,14,28,0.66)',
  },
  badgeText: { fontSize: 8, color: COLORS.accentLight },
  loader: { position: 'absolute', left: 12, bottom: 10 },
});

export default Model3DViewer;
