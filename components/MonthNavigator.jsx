import { Text } from '@/components/AppText';
import { COLORS } from '@/constants/colors';
import { getMonthKey, getNextMonthKey, getPreviousMonthKey } from '@/utils/insightsUtils';
import Feather from '@expo/vector-icons/Feather';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

function formatMonth(monthKey) {
  const [year, month] = monthKey.split('-').map(Number);
  return new Date(year, month - 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export default function MonthNavigator({ monthKey, onChange }) {
  const isCurrentMonth = monthKey === getMonthKey(new Date());

  return (
    <View style={styles.container}>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Previous month"
        style={styles.arrow}
        onPress={() => onChange(getPreviousMonthKey(monthKey))}>
        <Feather name="chevron-left" size={20} color={COLORS.primary} />
      </TouchableOpacity>
      <View style={styles.label}>
        <Feather name="calendar" size={16} color={COLORS.accent} />
        <Text style={styles.labelText}>{formatMonth(monthKey)}</Text>
      </View>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Next month"
        accessibilityState={{ disabled: isCurrentMonth }}
        disabled={isCurrentMonth}
        style={[styles.arrow, isCurrentMonth && styles.disabled]}
        onPress={() => onChange(getNextMonthKey(monthKey))}>
        <Feather name="chevron-right" size={20} color={COLORS.primary} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 18,
    marginBottom: 20,
  },
  arrow: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.3 },
  label: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  labelText: { fontSize: 14, fontWeight: '600', color: COLORS.primary },
});
