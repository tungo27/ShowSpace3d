import React, { useState } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppText from '../ui/AppText';
import { COLORS, RADIUS, SIZES } from '../../theme';

interface TextFieldProps {
  label?: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  required?: boolean;
  suffix?: string;
  prefix?: string;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  multiline?: boolean;
  numberOfLines?: number;
  maxLength?: number;
  counter?: string;
  keyboardType?: KeyboardTypeOptions;
  error?: string;
  helper?: string;
  editable?: boolean;
  style?: StyleProp<ViewStyle>;
}

const TextField = ({
  label,
  value,
  onChangeText,
  placeholder,
  required = false,
  suffix,
  prefix,
  icon,
  multiline = false,
  numberOfLines = 4,
  maxLength,
  counter,
  keyboardType = 'default',
  error,
  helper,
  editable = true,
  style,
}: TextFieldProps) => {
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.wrapper, style]}>
      {label ? (
        <View style={styles.labelRow}>
          <AppText variant="caption" style={styles.label}>
            {label}
            {required ? <AppText style={styles.required}> *</AppText> : null}
          </AppText>
          {counter ? (
            <AppText variant="caption" style={styles.counter}>
              {counter}
            </AppText>
          ) : null}
        </View>
      ) : null}

      <View
        style={[
          styles.field,
          multiline ? styles.fieldMultiline : null,
          focused ? styles.fieldFocused : null,
          error ? styles.fieldError : null,
          !editable ? styles.fieldDisabled : null,
        ]}
      >
        {icon ? <Ionicons name={icon} size={17} color={focused ? COLORS.primary : COLORS.textSecondary} style={styles.icon} /> : null}
        {prefix ? (
          <AppText variant="body" style={styles.affix}>
            {prefix}
          </AppText>
        ) : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#6B7280"
          keyboardType={keyboardType}
          multiline={multiline}
          numberOfLines={multiline ? numberOfLines : undefined}
          maxLength={maxLength}
          editable={editable}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[
            styles.input,
            multiline ? styles.inputMultiline : null,
            (prefix || suffix) ? styles.inputWithAffix : null,
            !editable ? styles.inputDisabled : null,
          ]}
        />
        {suffix ? (
          <AppText variant="caption" style={styles.suffix}>
            {suffix}
          </AppText>
        ) : null}
      </View>

      {error ? (
        <AppText variant="caption" style={styles.error}>
          {error}
        </AppText>
      ) : helper ? (
        <AppText variant="caption" style={styles.helper}>
          {helper}
        </AppText>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: { marginBottom: 14 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  label: { color: COLORS.textSecondary, fontFamily: 'OpenSans_600SemiBold', fontSize: 12 },
  required: { color: COLORS.error, fontSize: 12 },
  counter: { fontSize: 10.5, color: COLORS.textSecondary },
  field: {
    minHeight: SIZES.input,
    borderRadius: RADIUS.input,
    borderWidth: 1,
    borderColor: COLORS.creamSand,
    backgroundColor: COLORS.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  fieldMultiline: { alignItems: 'flex-start', paddingVertical: 10, minHeight: 110 },
  fieldFocused: {
    borderColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOpacity: 0.12,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 0 },
    elevation: 2,
  },
  fieldError: { borderColor: COLORS.error, backgroundColor: '#FFF8F7' },
  fieldDisabled: { backgroundColor: COLORS.surfaceSubtle },
  icon: { marginRight: 8 },
  affix: { color: COLORS.textSecondary, fontFamily: 'OpenSans_600SemiBold', marginRight: 4 },
  suffix: { color: COLORS.textSecondary, fontFamily: 'OpenSans_600SemiBold', marginLeft: 6 },
  input: {
    flex: 1,
    fontFamily: 'OpenSans_400Regular',
    fontSize: 14,
    color: COLORS.textPrimary,
    paddingVertical: 0,
    minHeight: 44,
  },
  inputWithAffix: { paddingHorizontal: 2 },
  inputMultiline: { textAlignVertical: 'top', minHeight: 86, lineHeight: 20, paddingTop: 2 },
  inputDisabled: { color: COLORS.textSecondary },
  helper: { marginTop: 5, fontSize: 11, color: COLORS.textSecondary },
  error: { marginTop: 5, fontSize: 11, color: COLORS.error, fontFamily: 'OpenSans_500Medium' },
});

export default TextField;
