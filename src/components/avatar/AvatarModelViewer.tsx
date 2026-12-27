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
import type { AvatarModelId, AvatarOutfit } from '../../types';
import { getAvatarModelAsset } from '../../data/avatarModels';
import { getViewerScript, prepareModelSource } from '../../utils/viewerAssets';
import { COLORS } from '../../theme';

interface AvatarModelViewerProps {
  modelId: AvatarModelId;
  outfit: AvatarOutfit;
  height?: number;
  autoRotate?: boolean;
  interactive?: boolean;
  speaking?: boolean;
  showAttribution?: boolean;
  style?: StyleProp<ViewStyle>;
}

const escapeHtml = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Tiếp tân 3D dựng trực tiếp từ ảnh người thật (glTF 2.0 `.glb` nội bộ).
 * Khi đang tải hoặc fallback sẽ hiển thị ảnh chụp người thật sắc nét —
 * hoàn toàn không dùng nhân vật hoạt hình.
 */
const AvatarModelViewer = ({
  modelId,
  height = 260,
  autoRotate = false,
  interactive = true,
  speaking = false,
  showAttribution = false,
  style,
}: AvatarModelViewerProps) => {
  const [script, setScript] = useState('');
  const [source, setSource] = useState('');
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [waveTick, setWaveTick] = useState(0);
  const hostRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const asset = useMemo(() => getAvatarModelAsset(modelId), [modelId]);

  useEffect(() => {
    if (!speaking) return;
    const timer = setInterval(() => setWaveTick((v) => v + 1), 130);
    return () => clearInterval(timer);
  }, [speaking]);

  useEffect(() => {
    let active = true;
    setFailed(false);
    setReady(false);
    setScript('');
    setSource('');
    Promise.all([getViewerScript(), prepareModelSource(`avatar:${asset.id}`)])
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
        console.error('[AvatarModelViewer] Lỗi nạp model tiếp tân 3D:', error);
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
    element.setAttribute('alt', asset.label);
    if (interactive) element.setAttribute('camera-controls', '');
    element.setAttribute('touch-action', interactive ? 'pan-y' : 'none');
    element.setAttribute('environment-image', 'neutral');
    element.setAttribute('shadow-intensity', '0.9');
    element.setAttribute('exposure', '1.08');
    element.setAttribute('camera-orbit', asset.cameraOrbit);
    element.setAttribute('min-camera-orbit', '-55deg 55deg auto');
    element.setAttribute('max-camera-orbit', '55deg 105deg auto');
    element.setAttribute('interaction-prompt', 'none');
    element.setAttribute('loading', 'eager');
    if (autoRotate) element.setAttribute('auto-rotate', '');
    (element as HTMLElement).style.width = '100%';
    (element as HTMLElement).style.height = '100%';
    (element as HTMLElement).style.backgroundColor = 'transparent';
    const onLoad = () => setReady(true);
    element.addEventListener('load', onLoad);
    host.appendChild(element);

    const timer = setTimeout(() => setReady(true), 1400);
    return () => {
      clearTimeout(timer);
      element.removeEventListener('load', onLoad);
      if (element.parentNode === host) host.removeChild(element);
    };
  }, [script, source, failed, autoRotate, interactive, asset.label, asset.cameraOrbit]);

  const html = useMemo(() => {
    if (!script || !source) return '';
    return `<!DOCTYPE html><html><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
<style>html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:transparent;}
model-viewer{width:100%;height:100%;background:transparent;--poster-color:transparent;}</style>
<script type="module">${script}</script></head>
<body><model-viewer id="mv" src="${escapeHtml(source)}" alt="${escapeHtml(asset.label)}"
 ${interactive ? 'camera-controls' : ''} touch-action="${interactive ? 'pan-y' : 'none'}"
 environment-image="neutral" interaction-prompt="none" shadow-intensity="0.9"
 exposure="1.08" camera-orbit="${escapeHtml(asset.cameraOrbit)}"
 min-camera-orbit="-55deg 55deg auto" max-camera-orbit="55deg 105deg auto"
 loading="eager"${autoRotate ? ' auto-rotate' : ''}></model-viewer>
<script>
  var mv = document.getElementById('mv');
  if (mv) mv.addEventListener('load', function () {
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage('ready');
  });
</script></body></html>`;
  }, [script, source, autoRotate, interactive, asset.label, asset.cameraOrbit]);

  if (failed) {
    return (
      <View style={[styles.root, { height }, style]}>
        <Image source={asset.photoImage} style={styles.photoFallback} resizeMode="cover" />
      </View>
    );
  }

  if (!script || !source) {
    return (
      <View style={[styles.root, styles.center, { height }, style]}>
        <Image source={asset.photoImage} style={styles.photoLoading} resizeMode="cover" />
        <ActivityIndicator color={COLORS.teal} size="small" />
      </View>
    );
  }

  return (
    <View
      style={[styles.root, { height }, style]}
      pointerEvents={interactive ? 'auto' : 'none'}
    >
      {!ready ? (
        <Image source={asset.photoImage} style={styles.photoLoading} resizeMode="cover" />
      ) : null}
      {Platform.OS === 'web' ? (
        <View ref={hostRef} style={styles.webHost} />
      ) : (
        <WebView
          style={styles.webView}
          source={{ html }}
          originWhitelist={['*']}
          javaScriptEnabled
          domStorageEnabled
          scrollEnabled={interactive}
          allowsFullscreenVideo
          onMessage={() => setReady(true)}
          onError={() => setFailed(true)}
        />
      )}
      {speaking ? (
        <View style={styles.speakingRibbon} pointerEvents="none">
          <View style={styles.speakingDot} />
          <View style={styles.speakingBars}>
            {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
              <View
                key={idx}
                style={[
                  styles.speakingBar,
                  { height: 4 + ((idx * 2 + waveTick) % 5) * 3 },
                ]}
              />
            ))}
          </View>
          <AppText variant="micro" style={styles.speakingLabel}>
            Đang giới thiệu…
          </AppText>
        </View>
      ) : null}
      {showAttribution ? (
        <View style={styles.attribution} pointerEvents="none">
          <AppText variant="micro" style={styles.attributionText}>
            3D TỪ ẢNH NGƯỜI THẬT
          </AppText>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { width: '100%', overflow: 'hidden', backgroundColor: 'transparent', alignItems: 'center' },
  center: { justifyContent: 'center' },
  webHost: { flex: 1, width: '100%' },
  webView: { flex: 1, width: '100%', backgroundColor: 'transparent' },
  photoFallback: { width: '100%', height: '100%' },
  photoLoading: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
    opacity: 0.45,
  },
  speakingRibbon: {
    position: 'absolute',
    bottom: 10,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(10, 16, 30, 0.84)',
    borderWidth: 1,
    borderColor: 'rgba(94, 234, 212, 0.55)',
  },
  speakingDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.teal,
  },
  speakingBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2.5,
    height: 16,
  },
  speakingBar: {
    width: 2.5,
    borderRadius: 2,
    backgroundColor: COLORS.accentLight,
  },
  speakingLabel: {
    fontSize: 9,
    color: COLORS.onPrimary,
    fontFamily: 'OpenSans_600SemiBold',
  },
  attribution: {
    position: 'absolute',
    right: 8,
    bottom: 6,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
    backgroundColor: 'rgba(6,14,28,0.72)',
  },
  attributionText: { fontSize: 7.5, color: COLORS.accentLight },
});

export default AvatarModelViewer;
