import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AppText from '../ui/AppText';
import { COLORS, RADIUS } from '../../theme';

interface HomeHeaderProps {
  onBellPress?: () => void;
  language?: 'vi' | 'en';
  onLanguagePress?: () => void;
}

const HomeHeader = ({ onBellPress, language = 'vi', onLanguagePress }: HomeHeaderProps) => {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.wrapper, { paddingTop: insets.top + 6 }]}>
      <View style={styles.brandRow}>
        <View style={styles.logoMark}>
          <Image
            source={require('../../../assets/images/app_logo.png')}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </View>
        <View style={styles.brandText}>
          <AppText style={styles.brandName}>SHOWSPACE</AppText>
          <AppText style={styles.brandSub}>HOSAPITECH ĐÀ NẴNG</AppText>
        </View>
      </View>

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Thông báo"
          onPress={onBellPress}
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
        >
          <Ionicons name="notifications-outline" size={19} color={COLORS.textPrimary} />
          <View style={styles.notificationDot} />
        </Pressable>
        <View style={styles.avatar}>
          <AppText style={styles.avatarText}>MT</AppText>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
    backgroundColor: COLORS.background,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  logoMark: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    padding: 4,
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  brandText: { flex: 1 },
  brandName: {
    fontFamily: 'OpenSans_700Bold',
    fontSize: 15,
    lineHeight: 19,
    color: COLORS.textPrimary,
    letterSpacing: 0.4,
  },
  brandSub: {
    fontFamily: 'OpenSans_600SemiBold',
    fontSize: 8.5,
    lineHeight: 12,
    letterSpacing: 0.9,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  langButton: { width: 'auto', paddingHorizontal: 8, flexDirection: 'row', gap: 3 },
  langText: { fontFamily: 'OpenSans_700Bold', fontSize: 9, color: COLORS.primary },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
  notificationDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.accent,
    borderWidth: 1.5,
    borderColor: COLORS.surface,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: 'OpenSans_700Bold',
    fontSize: 11,
    color: COLORS.onPrimary,
    letterSpacing: 0.5,
  },
});

export default HomeHeader;
