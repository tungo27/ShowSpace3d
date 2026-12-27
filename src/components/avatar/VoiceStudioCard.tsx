import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppText from '../ui/AppText';
import { COLORS, RADIUS, SHADOWS } from '../../theme';

interface VoiceStudioCardProps {
  label: string;
  detail: string;
  sample: string;
  gender?: 'male' | 'female';
  genderLabel?: string;
  active?: boolean;
  speaking?: boolean;
  badge?: string;
  onSelect: () => void;
  onPlay: () => void;
  style?: StyleProp<ViewStyle>;
}

/** Card chọn giọng nói phòng thu (Nam / Nữ) — thuần giao diện. */
const VoiceStudioCard = ({
  label,
  detail,
  gender = 'male',
  genderLabel,
  active = false,
  speaking = false,
  badge,
  onSelect,
  onPlay,
  style,
}: VoiceStudioCardProps) => {
  const [tick, setTick] = useState(0);
  const isMale = gender === 'male';

  useEffect(() => {
    if (!speaking) return;
    const timer = setInterval(() => setTick((value) => value + 1), 140);
    return () => clearInterval(timer);
  }, [speaking]);

  return (
    <View style={[styles.card, active && styles.cardActive, speaking && styles.cardSpeaking, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        onPress={onSelect}
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}
      >
        <View
          style={[
            styles.iconWrap,
            isMale ? styles.iconWrapMale : styles.iconWrapFemale,
            active && styles.iconWrapActive,
          ]}
        >
          <Ionicons
            name={isMale ? 'mic' : 'sparkles'}
            size={15}
            color={active ? COLORS.onPrimary : isMale ? COLORS.tealDeep : COLORS.primary}
          />
        </View>
        <View style={styles.info}>
          <View style={styles.titleRow}>
            <AppText variant="caption" style={[styles.label, active && styles.labelActive]} numberOfLines={1}>
              {label}
            </AppText>
          </View>
          <View style={styles.pillRow}>
            {genderLabel ? (
              <View style={[styles.genderPill, isMale ? styles.genderMale : styles.genderFemale]}>
                <AppText
                  variant="micro"
                  style={[styles.genderText, isMale ? styles.genderTextMale : styles.genderTextFemale]}
                >
                  {isMale ? 'Giọng Nam' : 'Giọng Nữ'}
                </AppText>
              </View>
            ) : null}
            {badge ? (
              <View style={styles.badge}>
                <AppText variant="micro" style={styles.badgeText}>{badge}</AppText>
              </View>
            ) : null}
          </View>
          <AppText variant="micro" style={styles.detail} numberOfLines={2}>{detail}</AppText>
          <View style={styles.wave}>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((index) => {
              const height = speaking
                ? 4 + ((index * 2 + tick) % 6) * 2.6
                : 3 + ((index + (isMale ? 0 : 1)) % 3) * 2;
              return (
                <View
                  key={index}
                  style={[
                    styles.waveBar,
                    {
                      height,
                      backgroundColor: speaking
                        ? COLORS.accent
                        : active
                          ? COLORS.primary
                          : isMale
                            ? COLORS.teal
                            : '#C06C84',
                    },
                  ]}
                />
              );
            })}
          </View>
        </View>
        <Ionicons
          name={active ? 'checkmark-circle' : 'ellipse-outline'}
          size={17}
          color={active ? COLORS.primary : COLORS.textSecondary}
        />
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Nghe giọng ${label}`}
        onPress={onPlay}
        style={({ pressed }) => [
          styles.play,
          speaking && styles.playSpeaking,
          pressed && styles.pressed,
        ]}
      >
        <Ionicons
          name={speaking ? 'stop-circle-outline' : 'play-circle-outline'}
          size={14}
          color={speaking ? COLORS.onPrimary : COLORS.primary}
        />
        <AppText variant="micro" style={[styles.playText, speaking && styles.playTextSpeaking]}>
          {speaking ? 'Đang phát…' : 'Nghe mẫu'}
        </AppText>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    width: '48.5%',
    minHeight: 162,
    padding: 10,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    justifyContent: 'space-between',
    ...SHADOWS.cardStyle,
  },
  cardActive: { borderColor: COLORS.primary, borderWidth: 1.8, backgroundColor: COLORS.warmCream },
  cardSpeaking: { borderColor: COLORS.accent, borderWidth: 2 },
  main: { flexDirection: 'row', alignItems: 'flex-start', gap: 7 },
  pressed: { opacity: 0.78 },
  iconWrap: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapMale: { backgroundColor: COLORS.tealSoft },
  iconWrapFemale: { backgroundColor: '#FBEFF3' },
  iconWrapActive: { backgroundColor: COLORS.primary },
  info: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  label: { fontSize: 11.5, fontFamily: 'OpenSans_700Bold', flexShrink: 1, color: COLORS.textPrimary },
  labelActive: { color: COLORS.primary },
  pillRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 4, marginTop: 4 },
  genderPill: { paddingHorizontal: 6, paddingVertical: 1.5, borderRadius: RADIUS.pill },
  genderMale: { backgroundColor: COLORS.tealSoft },
  genderFemale: { backgroundColor: '#FBEFF3' },
  genderText: { fontSize: 7.5, fontFamily: 'OpenSans_700Bold' },
  genderTextMale: { color: COLORS.tealDeep },
  genderTextFemale: { color: COLORS.primary },
  badge: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.accent,
  },
  badgeText: { fontSize: 7, color: COLORS.onPrimary, fontFamily: 'OpenSans_700Bold' },
  detail: { marginTop: 4, fontSize: 8.8, lineHeight: 12.5, color: COLORS.textSecondary },
  wave: { flexDirection: 'row', alignItems: 'flex-end', gap: 2.5, height: 18, marginTop: 7 },
  waveBar: { width: 2.5, borderRadius: 2 },
  play: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 9,
    paddingVertical: 6.5,
    borderRadius: RADIUS.buttonSmall,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surfaceSubtle,
  },
  playSpeaking: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  playText: { fontSize: 9.5, color: COLORS.primary, fontFamily: 'OpenSans_700Bold' },
  playTextSpeaking: { color: COLORS.onPrimary },
});

export default VoiceStudioCard;
