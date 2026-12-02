import React from 'react';
import { StyleSheet, Text, type StyleProp, type TextProps, type TextStyle } from 'react-native';
import { TYPOGRAPHY } from '../../theme';

type Variant = 'hero' | 'section' | 'cardTitle' | 'body' | 'caption' | 'micro' | 'price' | 'metric';

interface AppTextProps extends TextProps {
  variant?: Variant;
  color?: string;
  align?: TextStyle['textAlign'];
  style?: StyleProp<TextStyle>;
}

const VARIANT_STYLES: Record<Variant, TextStyle> = {
  hero: TYPOGRAPHY.heroDisplay,
  section: TYPOGRAPHY.sectionTitle,
  cardTitle: TYPOGRAPHY.cardTitle,
  body: TYPOGRAPHY.bodyText,
  caption: TYPOGRAPHY.caption,
  micro: TYPOGRAPHY.microTag,
  price: TYPOGRAPHY.price,
  metric: TYPOGRAPHY.metric,
};

const AppText = ({ variant = 'body', color, align, style, ...rest }: AppTextProps) => {
  return (
    <Text
      {...rest}
      style={[VARIANT_STYLES[variant], color ? { color } : null, align ? { textAlign: align } : null, style]}
    />
  );
};

export const cardTitleStyle = StyleSheet.create({
  root: { ...TYPOGRAPHY.cardTitle },
});

export default AppText;
