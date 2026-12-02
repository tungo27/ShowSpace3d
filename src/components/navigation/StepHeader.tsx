import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import AppText from '../ui/AppText';
import { StatusChip } from '../ui/Chip';
import { COLORS, RADIUS, SHADOWS } from '../../theme';
import type { RootStackParamList } from '../../types';
import { isStepComplete, useShowroom } from '../../store/showroomStore';

interface StepHeaderProps {
  step: number;
  title: string;
  statusLabel?: string;
  statusTone?: 'orange' | 'teal' | 'success' | 'neutral';
  statusIcon?: React.ComponentProps<typeof Ionicons>['name'];
  hideBack?: boolean;
}

const StepHeader = ({
  step,
  title,
  statusLabel,
  statusTone = 'orange',
  statusIcon,
  hideBack = false,
}: StepHeaderProps) => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { showroom } = useShowroom();

  const goHome = () => {
    navigation.navigate('MainTabs', { screen: 'Showroom' });
  };

  return (
    <View style={[styles.wrapper, { paddingTop: insets.top + 6 }]}>
      <View style={styles.topRow}>
        {hideBack ? (
          <View style={styles.sideButtonPlaceholder} />
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quay lại bước trước"
            onPress={() => (navigation.canGoBack() ? navigation.goBack() : goHome())}
            style={({ pressed }) => [styles.sideButton, pressed && styles.pressed]}
          >
            <Ionicons name="chevron-back" size={19} color={COLORS.textPrimary} />
          </Pressable>
        )}

        <View style={styles.titleBlock}>
          <AppText variant="micro" style={styles.breadcrumb} numberOfLines={1}>
            BƯỚC {step}/10
          </AppText>
          <AppText variant="cardTitle" style={styles.title} numberOfLines={1}>
            {title}
          </AppText>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Đóng và về trang chủ"
          onPress={goHome}
          style={({ pressed }) => [styles.sideButton, pressed && styles.pressed]}
        >
          <Ionicons name="close" size={19} color={COLORS.textPrimary} />
        </Pressable>
      </View>

      <View style={styles.progressRow}>
        {Array.from({ length: 10 }).map((_, index) => {
          const stepNumber = index + 1;
          const completed = stepNumber < step ? isStepComplete(showroom, stepNumber) : false;
          return (
            <View
              key={`step-segment-${stepNumber}`}
              style={[
                styles.segment,
                stepNumber === step
                  ? styles.segmentActive
                  : completed
                  ? styles.segmentDone
                  : styles.segmentIdle,
              ]}
            />
          );
        })}
      </View>

      {statusLabel ? (
        <View style={styles.statusRow}>
          <StatusChip label={statusLabel} tone={statusTone} icon={statusIcon} />
          <AppText variant="caption" style={styles.savedHint}>
            Tự động lưu
          </AppText>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderAlt,
    zIndex: 5,
    ...SHADOWS.hudStyle,
    shadowOpacity: 0.04,
    elevation: 3,
  },
  topRow: { flexDirection: 'row', alignItems: 'center', minHeight: 46 },
  sideButton: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.buttonSmall,
    backgroundColor: COLORS.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sideButtonPlaceholder: { width: 38, height: 38 },
  pressed: { opacity: 0.7, transform: [{ scale: 0.96 }] },
  titleBlock: { flex: 1, alignItems: 'center', paddingHorizontal: 8 },
  breadcrumb: {
    color: COLORS.textSecondary,
    fontSize: 9.5,
    letterSpacing: 1,
    marginBottom: 1,
  },
  title: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 12.5,
    lineHeight: 17,
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  progressRow: { flexDirection: 'row', gap: 3, marginTop: 8 },
  segment: { flex: 1, height: 3, borderRadius: 2 },
  segmentActive: { backgroundColor: COLORS.primary },
  segmentDone: { backgroundColor: COLORS.accentLight },
  segmentIdle: { backgroundColor: COLORS.border },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  savedHint: { fontSize: 9.5, color: COLORS.textSecondary, fontStyle: 'italic' },
});

export default StepHeader;
