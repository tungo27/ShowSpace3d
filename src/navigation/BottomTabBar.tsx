import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AppText from '../components/ui/AppText';
import { COLORS, RADIUS, SHADOWS } from '../theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const TAB_META: Record<string, { label: string; icon: IconName; activeIcon: IconName }> = {
  Showroom: { label: 'Trang Chủ', icon: 'home-outline', activeIcon: 'home' },
  MyShowroomList: { label: 'Showroom', icon: 'cube-outline', activeIcon: 'cube' },
  AIScanCenter: { label: 'AI Scan', icon: 'scan-outline', activeIcon: 'scan' },
  Analytics: { label: 'Thống Kê', icon: 'stats-chart-outline', activeIcon: 'stats-chart' },
  BusinessProfile: { label: 'Hồ Sơ DN', icon: 'business-outline', activeIcon: 'business' },
};

const BottomTabBar = ({ state, navigation }: BottomTabBarProps) => {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { height: 62 + insets.bottom, paddingBottom: insets.bottom + 2 }]}>
      {state.routes.map((route, index) => {
        const meta = TAB_META[route.name] ?? {
          label: route.name,
          icon: 'ellipse-outline' as IconName,
          activeIcon: 'ellipse' as IconName,
        };
        const focused = state.index === index;
        const isCenter = route.name === 'AIScanCenter';

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        if (isCenter) {
          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityLabel="AI Scan Center"
              onPress={onPress}
              style={styles.centerSlot}
            >
              <View style={[styles.centerButton, focused ? styles.centerButtonActive : null]}>
                <View style={styles.centerRing}>
                  <Ionicons name={meta.icon} size={23} color={COLORS.onPrimary} />
                </View>
              </View>
              <AppText
                style={[
                  styles.centerLabel,
                  { color: focused ? COLORS.primary : COLORS.textSecondary },
                ]}
              >
                {meta.label}
              </AppText>
            </Pressable>
          );
        }

        return (
          <Pressable
            key={route.key}
            accessibilityRole="button"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={meta.label}
            onPress={onPress}
            style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
          >
            <View style={[styles.iconWrap, focused ? styles.iconWrapActive : null]}>
              <Ionicons
                name={focused ? meta.activeIcon : meta.icon}
                size={20}
                color={focused ? COLORS.primary : COLORS.textSecondary}
              />
            </View>
            <AppText
              numberOfLines={1}
              style={[
                styles.label,
                {
                  color: focused ? COLORS.primary : COLORS.textSecondary,
                  fontFamily: focused ? 'Inter_700Bold' : 'Inter_500Medium',
                },
              ]}
            >
              {meta.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderAlt,
    paddingHorizontal: 6,
    ...SHADOWS.tabBarStyle,
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', height: '100%' },
  pressed: { opacity: 0.65 },
  iconWrap: {
    width: 34,
    height: 26,
    borderRadius: RADIUS.small,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: { backgroundColor: COLORS.warmCream },
  label: { fontSize: 9.5, lineHeight: 13, marginTop: 1 },
  centerSlot: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' },
  centerButton: {
    width: 56,
    height: 56,
    borderRadius: 18,
    marginTop: -26,
    backgroundColor: COLORS.primary,
    borderWidth: 3,
    borderColor: COLORS.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.orangeGlowStyle,
  },
  centerButtonActive: { backgroundColor: COLORS.primaryDark },
  centerRing: {
    width: 40,
    height: 40,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.32)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerLabel: {
    fontSize: 9.5,
    lineHeight: 13,
    marginTop: 3,
    fontFamily: 'Inter_700Bold',
  },
});

export default BottomTabBar;
