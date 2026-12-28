import { Text } from '@/components/AppText';
import { COLORS } from '@/constants/colors';
import Feather from '@expo/vector-icons/Feather';
import React from 'react';
import { StyleSheet, View } from 'react-native';

// Change in spending: up is coral, down is purple. Hidden when there is nothing to compare.
export default function TrendLabel({ change, color, size = 12 }) {
  if (change == null) return null;

  const rounded = Math.abs(change).toFixed(1);
  const isFlat = rounded === '0.0';
  const direction = change > 0 ? 'up' : 'down';
  const trendColor =
    color || (isFlat ? COLORS.gray : change > 0 ? COLORS.expense : COLORS.accent);

  return (
    <View
      accessible
      accessibilityLabel={isFlat ? 'No change' : `${direction} ${rounded} percent`}
      style={styles.row}>
      <Feather
        name={isFlat ? 'minus' : `trending-${direction}`}
        size={size + 1}
        color={trendColor}
      />
      <Text style={{ fontSize: size, fontWeight: '700', color: trendColor }}>{rounded}%</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
