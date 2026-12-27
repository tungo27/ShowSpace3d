import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { WebView } from 'react-native-webview';
import AppText from '../ui/AppText';
import { getCarModelAsset } from '../../data/carModels';
import { getViewerScript, invalidateModelSourceCache, prepareModelSource } from '../../utils/viewerAssets';
import { COLORS } from '../../theme';

interface Model3DViewerProps {
  /** ID xe trong mockData để chọn mô hình 3D thật tương ứng. */
  carId?: string;
  /** URI .glb do pipeline tự tải tạo ra. Ưu tiên hơn mô hình đóng gói sẵn. */
  modelUri?: string;
  height?: number;
  autoRotate?: boolean;
  interactive?: boolean;
  /** Góc nhìn camera-orbit cho <model-viewer> (vd: '45deg 74deg auto'). */
  cameraOrbit?: string;
  /** Độ phơi sáng PBR (0.5–1.8), mặc định 1.1. */
  exposure?: number;
  /** Cường độ bóng đổ (0–2), mặc định 1.1. */
  shadowIntensity?: number;
  style?: StyleProp<ViewStyle>;
  /** Nhãn nhỏ góc phải hiển thị nguồn mô hình 3D. */
  showAttribution?: boolean;
  /** Ẩn poster chữ nhật khi đang tải (hữu ích khi ghép nhiều xe 3D lên cùng 1 phông nền showroom). */
  hideLoadingPoster?: boolean;
}

const escapeHtml = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Viewer 3D thật dùng Google <model-viewer> (WebGL/PBR).
 * - Cập nhật mượt cameraOrbit / exposure / shadowIntensity trên cả Web lẫn iOS/Android
 *   mà KHÔNG reload lại WebView.
 * - Khi interactive=false, vô hiệu hóa bắt sự kiện chạm trên WebView để thẻ Pressable
 *   bọc bên ngoài (Bước 4, Bước 5) luôn nhận tap nhạy 100%.
 */
const Model3DViewer = ({
  carId,
  modelUri,
  height = 240,
  autoRotate = true,
  interactive = true,
  cameraOrbit,
  exposure = 1.1,
  shadowIntensity = 1.1,
  style,
  showAttribution = true,
  hideLoadingPoster = false,
}: Model3DViewerProps) => {
  const [script, setScript] = useState('');
  const [source, setSource] = useState('');
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [viewerKey, setViewerKey] = useState(0);
  const hostRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const mvRef = useRef<HTMLElement | null>(null);
  const webViewRef = useRef<WebView | null>(null);
  const asset = useMemo(() => getCarModelAsset(carId), [carId]);
  const resolvedOrbit = cameraOrbit || asset.defaultOrbit;
  const isReconstructed = !!modelUri;
  const prevModelUriRef = useRef(modelUri);
  const prevAssetIdRef = useRef(asset.id);
  const initialConfigRef = useRef({ resolvedOrbit, exposure, shadowIntensity });

  useEffect(() => {
    let active = true;
    setFailed(false);
    setReady(false);
    if (prevModelUriRef.current !== modelUri) {
      if (prevModelUriRef.current) invalidateModelSourceCache(prevModelUriRef.current);
      prevModelUriRef.current = modelUri;
      setViewerKey((k) => k + 1);
    } else if (prevAssetIdRef.current !== asset.id) {
      prevAssetIdRef.current = asset.id;
      setViewerKey((k) => k + 1);
    }
    initialConfigRef.current = { resolvedOrbit, exposure, shadowIntensity };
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
      doc.head.appendChild(scriptEl);
    }

    const element = doc.createElement('model-viewer');
    element.setAttribute('src', source);
    element.setAttribute('alt', `Mô hình 3D ${asset.carName}`);
    if (interactive) element.setAttribute('camera-controls', '');
    element.setAttribute('touch-action', interactive ? 'pan-y' : 'none');
    element.setAttribute('environment-image', 'neutral');
    element.setAttribute('shadow-intensity', String(shadowIntensity));
    element.setAttribute('shadow-softness', '0.85');
    element.setAttribute('exposure', String(exposure));
    element.setAttribute('camera-orbit', resolvedOrbit);
    element.setAttribute('interaction-prompt', 'none');
    element.setAttribute('loading', 'eager');
    if (autoRotate) element.setAttribute('auto-rotate', '');
    (element as HTMLElement).style.width = '100%';
    (element as HTMLElement).style.height = '100%';
    (element as HTMLElement).style.backgroundColor = 'transparent';
    const onLoad = () => setReady(true);
    element.addEventListener('load', onLoad);
    host.appendChild(element);
    mvRef.current = element as HTMLElement;

    const timer = setTimeout(() => setReady(true), 1600);
    return () => {
      clearTimeout(timer);
      element.removeEventListener('load', onLoad);
      mvRef.current = null;
      if (element.parentNode === host) host.removeChild(element);
    };
  }, [script, source, failed, asset.carName, autoRotate, interactive]);

  // Cập nhật mượt góc camera & ánh sáng PBR trên cả Web và Native WebView (không reload GLB)
  useEffect(() => {
    if (Platform.OS === 'web') {
      if (!mvRef.current) return;
      mvRef.current.setAttribute('camera-orbit', resolvedOrbit);
      mvRef.current.setAttribute('exposure', String(exposure));
      mvRef.current.setAttribute('shadow-intensity', String(shadowIntensity));
      return;
    }
    if (!ready || !webViewRef.current) return;
    const js = `
      (function(){
        var mv = document.getElementById('mv');
        if (!mv) return;
        mv.setAttribute('camera-orbit', ${JSON.stringify(resolvedOrbit)});
        mv.setAttribute('exposure', ${JSON.stringify(String(exposure))});
        mv.setAttribute('shadow-intensity', ${JSON.stringify(String(shadowIntensity))});
      })();
      true;
    `;
    webViewRef.current.injectJavaScript(js);
  }, [resolvedOrbit, exposure, shadowIntensity, ready]);

  const html = useMemo(() => {
    if (!script || !source) return '';
    const safeSource = escapeHtml(source);
    const init = initialConfigRef.current;
    return `<!DOCTYPE html><html><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
<style>
  html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:transparent;}
  model-viewer{width:100%;height:100%;background:transparent;--poster-color:transparent;}
</style>
<script type="module">${script}</script></head>
<body><model-viewer id="mv" src="${safeSource}" alt="Mô hình 3D ${escapeHtml(asset.carName)}"
  ${interactive ? 'camera-controls' : ''} touch-action="${interactive ? 'pan-y' : 'none'}"
  environment-image="neutral" interaction-prompt="none"
  shadow-intensity="${init.shadowIntensity}" shadow-softness="0.85" exposure="${init.exposure}"
  camera-orbit="${escapeHtml(init.resolvedOrbit)}" loading="eager"${autoRotate ? ' auto-rotate' : ''}>
</model-viewer>
<script>
  var mv = document.getElementById('mv');
  if (mv) mv.addEventListener('load', function () {
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage('ready');
  });
</script></body></html>`;
  }, [script, source, asset.carName, autoRotate, interactive]);

  if (failed) {
    return (
      <View style={[styles.root, { height }, style]} pointerEvents={interactive ? 'auto' : 'none'}>
        <Image source={asset.posterImage} style={styles.posterImage} resizeMode="cover" />
      </View>
    );
  }

  if (!script || !source) {
    return (
      <View style={[styles.root, styles.center, { height }, style]} pointerEvents={interactive ? 'auto' : 'none'}>
        {!hideLoadingPoster ? (
          <Image source={asset.posterImage} style={styles.loadingPoster} resizeMode="cover" />
        ) : null}
        <ActivityIndicator color={COLORS.teal} size="small" />
      </View>
    );
  }

  return (
    <View style={[styles.root, { height }, style]} pointerEvents={interactive ? 'box-none' : 'none'}>
      {!ready && !hideLoadingPoster ? (
        <Image source={asset.posterImage} style={styles.loadingPoster} resizeMode="cover" />
      ) : null}
      {Platform.OS === 'web' ? (
        <View ref={hostRef} style={styles.webHost} pointerEvents={interactive ? 'auto' : 'none'} />
      ) : (
        <View style={styles.webView} pointerEvents={interactive ? 'auto' : 'none'}>
          <WebView
            ref={webViewRef}
            key={viewerKey}
            style={styles.webView}
            source={{ html }}
            originWhitelist={['*']}
            javaScriptEnabled
            domStorageEnabled
            scrollEnabled={interactive}
            scalesPageToFit
            allowsFullscreenVideo
            onMessage={() => setReady(true)}
            onError={() => setFailed(true)}
          />
        </View>
      )}
      {showAttribution ? (
        <View style={styles.badge} pointerEvents="none">
          <AppText variant="micro" style={styles.badgeText}>
            {isReconstructed
              ? 'MÔ HÌNH 3D TỰ DỰNG • COLMAP'
              : `3D PBR GLB • ${asset.license}`}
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
  posterImage: { width: '100%', height: '100%' },
  loadingPoster: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
    opacity: 0.35,
  },
  badge: {
    position: 'absolute',
    right: 10,
    bottom: 8,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
    backgroundColor: 'rgba(6,14,28,0.68)',
  },
  badgeText: { fontSize: 8, color: COLORS.accentLight },
  loader: { position: 'absolute', left: 12, bottom: 10 },
});

export default Model3DViewer;
