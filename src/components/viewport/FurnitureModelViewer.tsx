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
import { Ionicons } from '@expo/vector-icons';
import AppText from '../ui/AppText';
import { getFurnitureModelAsset } from '../../data/furnitureModels';
import { getViewerScript, prepareModelSource } from '../../utils/viewerAssets';
import { COLORS } from '../../theme';

interface FurnitureModelViewerProps {
  /** ID hạng mục nội thất trong FURNITURE_CATALOG. */
  furnitureId: string;
  height?: number;
  autoRotate?: boolean;
  interactive?: boolean;
  showAttribution?: boolean;
  style?: StyleProp<ViewStyle>;
}

const escapeHtml = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Viewer 3D thật (glTF 2.0 PBR `.glb`) cho nội thất & phụ kiện showroom
 * (Đèn Track Rail, Kệ Mâm & Phụ Kiện, Bục Xoay Ø4m, Backdrop LED Wall, Trụ Logo Inox).
 */
const FurnitureModelViewer = ({
  furnitureId,
  height = 140,
  autoRotate = true,
  interactive = true,
  showAttribution = false,
  style,
}: FurnitureModelViewerProps) => {
  const [script, setScript] = useState('');
  const [source, setSource] = useState('');
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const hostRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const asset = useMemo(() => getFurnitureModelAsset(furnitureId), [furnitureId]);

  useEffect(() => {
    let active = true;
    setFailed(false);
    setReady(false);
    Promise.all([getViewerScript(), prepareModelSource(`furniture:${asset.id}`)])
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
        console.error('[FurnitureModelViewer] Lỗi nạp mô hình nội thất 3D:', error);
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [asset.id]);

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
    element.setAttribute('alt', `Mô hình 3D ${asset.name}`);
    if (interactive) element.setAttribute('camera-controls', '');
    element.setAttribute('touch-action', interactive ? 'pan-y' : 'none');
    element.setAttribute('environment-image', 'neutral');
    element.setAttribute('shadow-intensity', '1');
    element.setAttribute('exposure', '1.15');
    element.setAttribute('camera-orbit', asset.cameraOrbit);
    element.setAttribute('interaction-prompt', 'none');
    element.setAttribute('loading', 'eager');
    if (autoRotate) element.setAttribute('auto-rotate', '');
    (element as HTMLElement).style.width = '100%';
    (element as HTMLElement).style.height = '100%';
    (element as HTMLElement).style.backgroundColor = 'transparent';
    const onLoad = () => setReady(true);
    element.addEventListener('load', onLoad);
    host.appendChild(element);

    const timer = setTimeout(() => setReady(true), 1200);
    return () => {
      clearTimeout(timer);
      element.removeEventListener('load', onLoad);
      if (element.parentNode === host) host.removeChild(element);
    };
  }, [script, source, failed, asset.name, asset.cameraOrbit, autoRotate, interactive]);

  const html = useMemo(() => {
    if (!script || !source) return '';
    return `<!DOCTYPE html><html><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
<style>html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:transparent;}
model-viewer{width:100%;height:100%;background:transparent;--poster-color:transparent;}</style>
<script type="module">${script}</script></head>
<body><model-viewer id="mv" src="${escapeHtml(source)}" alt="${escapeHtml(asset.name)}"
  ${interactive ? 'camera-controls' : ''} touch-action="${interactive ? 'pan-y' : 'none'}"
  environment-image="neutral" interaction-prompt="none" shadow-intensity="1"
  exposure="1.15" camera-orbit="${escapeHtml(asset.cameraOrbit)}" loading="eager"${autoRotate ? ' auto-rotate' : ''}>
</model-viewer>
<script>
  var mv = document.getElementById('mv');
  if (mv) mv.addEventListener('load', function () {
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage('ready');
  });
</script></body></html>`;
  }, [script, source, asset.name, asset.cameraOrbit, autoRotate, interactive]);

  if (failed) {
    return (
      <View style={[styles.root, styles.center, { height }, style]}>
        <Ionicons name="cube-outline" size={24} color={COLORS.teal} />
        <AppText variant="micro" style={styles.fallbackText} numberOfLines={1}>
          {asset.name}
        </AppText>
      </View>
    );
  }

  if (!script || !source) {
    return (
      <View style={[styles.root, styles.center, { height }, style]}>
        <ActivityIndicator color={COLORS.teal} size="small" />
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
          onMessage={() => setReady(true)}
          onError={() => setFailed(true)}
        />
      )}
      {showAttribution ? (
        <View style={styles.badge} pointerEvents="none">
          <AppText variant="micro" style={styles.badgeText}>
            3D GLB • {asset.license}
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
  fallbackText: { marginTop: 4, fontSize: 8.5, color: COLORS.textSecondary },
  badge: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    backgroundColor: 'rgba(6,14,28,0.7)',
  },
  badgeText: { fontSize: 7.5, color: COLORS.accentLight },
  loader: { position: 'absolute', left: 8, bottom: 8 },
});

export default FurnitureModelViewer;
