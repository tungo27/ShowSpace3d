import React, { useRef, useState } from 'react';
import {
  Image,
  PanResponder,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppText from '../ui/AppText';
import { getAvatarTemplate } from '../../data/receptionistAvatars';
import { getAvatarModelAsset } from '../../data/avatarModels';
import { COLORS, RADIUS } from '../../theme';
import type { AppLanguage } from '../../store/languageStore';
import type { Receptionist } from '../../types';

interface ReceptionistCompanionProps {
  receptionist: Receptionist;
  language: AppLanguage;
  speaking?: boolean;
  onAsk: () => void;
  style?: StyleProp<ViewStyle>;
}

const clamp = (value: number) => Math.min(0.94, Math.max(0.06, value));

/**
 * Tiếp tân người thật đồng hành cùng khách trong showroom (thuần Tiếng Việt).
 */
const ReceptionistCompanion = ({
  receptionist,
  speaking = false,
  onAsk,
  style,
}: ReceptionistCompanionProps) => {
  const [size, setSize] = useState({ width: 156, height: 128 });
  const [user, setUser] = useState({ x: 0.5, y: 0.6 });
  const [host, setHost] = useState({ x: 0.5, y: 0.24 });
  const latest = useRef({ user, size });
  latest.current = { user, size };
  const startRef = useRef({ x: 0.5, y: 0.6 });
  const template = getAvatarTemplate(receptionist.avatarId);
  const avatarAsset = getAvatarModelAsset(template.modelId);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 1 || Math.abs(g.dy) > 1,
      onPanResponderGrant: () => {
        startRef.current = latest.current.user;
      },
      onPanResponderMove: (_e, g) => {
        const cur = latest.current;
        const next = {
          x: clamp(startRef.current.x + g.dx / Math.max(1, cur.size.width)),
          y: clamp(startRef.current.y + g.dy / Math.max(1, cur.size.height)),
        };
        setUser(next);
        setHost({
          x: clamp(next.x + (next.x > 0.5 ? -0.06 : 0.06)),
          y: clamp(next.y - 0.2),
        });
      },
      onPanResponderTerminationRequest: () => false,
    })
  ).current;

  const hostLeft = host.x * size.width - 28;
  const hostTop = host.y * size.height - 34;

  return (
    <View
      style={[styles.root, style]}
      onLayout={(event) =>
        setSize({
          width: event.nativeEvent.layout.width || 156,
          height: event.nativeEvent.layout.height || 128,
        })
      }
    >
      <View style={styles.doorMark} pointerEvents="none">
        <View style={styles.doorDot} />
        <AppText variant="micro" style={styles.doorText}>
          CỬA SHOWROOM
        </AppText>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Trò chuyện với tiếp tân"
        onPress={onAsk}
        style={({ pressed }) => [
          styles.host,
          { left: hostLeft, top: hostTop },
          pressed && styles.pressed,
        ]}
      >
        <View style={[styles.hostPhotoRing, speaking && styles.hostPhotoSpeaking]}>
          <Image source={avatarAsset.photoImage} style={styles.hostPhoto} resizeMode="cover" />
        </View>
        <View style={styles.namePill}>
          <AppText variant="micro" style={styles.nameText} numberOfLines={1}>
            {receptionist.name}
          </AppText>
        </View>
      </Pressable>

      <View
        {...panResponder.panHandlers}
        style={[
          styles.you,
          { left: user.x * size.width - 17, top: user.y * size.height - 17 },
        ]}
      >
        <View style={styles.youRing}>
          <Ionicons name="person" size={14} color={COLORS.onPrimary} />
        </View>
        <AppText variant="micro" style={styles.youText}>
          BẠN
        </AppText>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { width: 156, height: 128, borderRadius: RADIUS.card, overflow: 'hidden' },
  doorMark: {
    position: 'absolute', top: 4, left: 8, flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 6, paddingVertical: 2, borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(4,10,22,0.62)', borderWidth: 1, borderColor: COLORS.glassDarkBorder,
  },
  doorDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: COLORS.accentLight },
  doorText: { fontSize: 6.5, letterSpacing: 0.4, color: COLORS.accentLight },
  host: { position: 'absolute', width: 56, height: 66, alignItems: 'center', justifyContent: 'flex-end', zIndex: 2 },
  hostPhotoRing: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: COLORS.accentLight,
    overflow: 'hidden',
    backgroundColor: COLORS.viewport3DBg,
  },
  hostPhotoSpeaking: {
    borderColor: COLORS.teal,
    borderWidth: 2.5,
  },
  hostPhoto: { width: '100%', height: '100%' },
  namePill: {
    marginTop: 2,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: COLORS.accentLight,
  },
  nameText: { fontSize: 6.5, color: COLORS.onPrimary },
  you: { position: 'absolute', width: 34, height: 38, alignItems: 'center', zIndex: 4 },
  youRing: {
    width: 30, height: 30, borderRadius: 15, backgroundColor: COLORS.tealDeep,
    borderWidth: 2, borderColor: COLORS.teal, alignItems: 'center', justifyContent: 'center',
  },
  youText: { marginTop: 1, fontSize: 6.5, letterSpacing: 0.5, color: COLORS.onPrimary },
  pressed: { opacity: 0.8 },
});

export default ReceptionistCompanion;
