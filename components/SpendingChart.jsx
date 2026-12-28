import { Text } from '@/components/AppText';
import { COLORS } from '@/constants/colors';
import { formatMoney } from '@/utils/moneyUtils';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

const HEIGHT = 110;
const INSET = 7;

// Running total for the month. The line stops at today; the axis spans the month.
export default function SpendingChart({ cumulative, daysInMonth, monthLabel }) {
  const [width, setWidth] = useState(0);
  const max = Math.max(...cumulative, 1);
  const baseline = HEIGHT - INSET;

  const points = cumulative.map((value, index) => ({
    x: INSET + (index / (daysInMonth - 1)) * (width - INSET * 2),
    y: baseline - (value / max) * (HEIGHT - INSET * 2),
  }));
  const last = points[points.length - 1];
  const line = points.map(({ x, y }, index) => `${index ? 'L' : 'M'}${x} ${y}`).join(' ');
  const area = `${line} L${last.x} ${baseline} L${points[0].x} ${baseline} Z`;
  const labelDays = [1, 8, 15, 22, daysInMonth];

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Spending so far in ${monthLabel}: ${formatMoney(cumulative[cumulative.length - 1])}`}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      <View style={styles.chart}>
        {width > 0 && (
          <Svg width={width} height={HEIGHT}>
            {[0, 0.5, 1].map((step) => {
              const y = INSET + step * (HEIGHT - INSET * 2);
              return (
                <Path key={step} d={`M0 ${y} H${width}`} stroke={COLORS.lightGray} strokeWidth={1} />
              );
            })}
            <Path d={area} fill={COLORS.mint} />
            <Path
              d={line}
              stroke={COLORS.primary}
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <Circle
              cx={last.x}
              cy={last.y}
              r={5}
              fill={COLORS.accent}
              stroke={COLORS.white}
              strokeWidth={2}
            />
          </Svg>
        )}
      </View>
      <View style={styles.labels}>
        {labelDays.map((day) => (
          <Text key={day} style={styles.label}>{monthLabel} {day}</Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { height: HEIGHT },
  labels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  label: { fontSize: 11, color: COLORS.gray },
});
