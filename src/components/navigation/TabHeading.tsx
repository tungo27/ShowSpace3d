import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppText from '../ui/AppText';
import { COLORS } from '../../theme';

const TabHeading = ({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
}) => {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrapper, { paddingTop: insets.top + 12 }]}>
      <AppText variant="micro" style={styles.eyebrow}>
        {eyebrow}
      </AppText>
      <AppText variant="hero" style={styles.title}>
        {title}
      </AppText>
      <AppText variant="caption" style={styles.subtitle}>
        {subtitle}
      </AppText>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: { paddingHorizontal: 16, paddingBottom: 12 },
  eyebrow: { color: COLORS.primary, letterSpacing: 1.1, marginBottom: 4 },
  title: { fontSize: 23, lineHeight: 29 },
  subtitle: { marginTop: 4, maxWidth: 330, lineHeight: 18 },
});

export default TabHeading;
