import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppText from '../ui/AppText';
import { CAR_MODEL_ASSETS } from '../../data/carModels';
import { COLORS, RADIUS } from '../../theme';

interface CarModelSelectorProps {
  selectedCarId: string;
  onSelect: (carId: string) => void;
}

const SHORT_CAR_NAMES: Record<string, string> = {
  'mercedes-c300-amg': 'Mercedes C300',
  'bmw-x5-xdrive40i': 'BMW X5',
  'vinfast-vf8-plus': 'VinFast VF8',
  'bmw-m8-2020': 'BMW M8',
  'porsche-cayenne-gts': 'Porsche Cayenne',
};

/**
 * Thanh chọn nhanh 5 mẫu mô hình xe 3D thật — hoạt động trực tiếp ở Bước 3, 4, 5.
 */
const CarModelSelector = ({ selectedCarId, onSelect }: CarModelSelectorProps) => (
  <View style={styles.wrap}>
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {CAR_MODEL_ASSETS.map((item) => {
        const active = item.id === selectedCarId;
        return (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(item.id)}
            style={({ pressed }) => [
              styles.chip,
              active && styles.chipActive,
              pressed && styles.pressed,
            ]}
          >
            <Ionicons
              name="car-sport-outline"
              size={13}
              color={active ? COLORS.onPrimary : COLORS.primary}
            />
            <AppText
              variant="caption"
              style={[styles.label, active && styles.labelActive]}
              numberOfLines={1}
            >
              {SHORT_CAR_NAMES[item.id] ?? item.carName}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  </View>
);

const styles = StyleSheet.create({
  wrap: { marginTop: 10, marginBottom: 4 },
  row: { gap: 8, paddingRight: 16 },
  chip: {
    height: 34,
    paddingHorizontal: 11,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  label: {
    fontSize: 11,
    color: COLORS.textPrimary,
    fontFamily: 'OpenSans_600SemiBold',
  },
  labelActive: { color: COLORS.onPrimary },
  pressed: { opacity: 0.78 },
});

export default CarModelSelector;
