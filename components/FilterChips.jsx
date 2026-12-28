import { Text } from '@/components/AppText';
import { COLORS } from '@/constants/colors';
import React from 'react';
import { ScrollView, StyleSheet, TouchableOpacity } from 'react-native';

export default function FilterChips({ options, value, onChange }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.row}>
      {options.map(({ key, label }) => {
        const isActive = key === value;
        return (
          <TouchableOpacity
            key={key}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
            style={[styles.chip, isActive && styles.chipActive]}
            onPress={() => onChange(key)}>
            <Text style={[styles.label, isActive && styles.labelActive]}>{label}</Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0 },
  row: { gap: 8, paddingVertical: 4 },
  chip: {
    minHeight: 42,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    backgroundColor: COLORS.white,
  },
  chipActive: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.primary },
  labelActive: { color: COLORS.white },
});
