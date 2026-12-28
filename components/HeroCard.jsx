import { COLORS } from '@/constants/colors';
import React from 'react';
import { StyleSheet, View } from 'react-native';

export default function HeroCard({ children, style }) {
  return (
    <View style={[styles.card, style]}>
      <View pointerEvents="none" style={[styles.ring, styles.topRing]} />
      <View pointerEvents="none" style={[styles.ring, styles.bottomRing]} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.primary,
    borderRadius: 26,
    padding: 20,
    marginBottom: 24,
    overflow: 'hidden',
  },
  ring: { position: 'absolute', borderRadius: 999 },
  topRing: {
    width: 160,
    height: 160,
    top: -48,
    right: -40,
    borderWidth: 22,
    borderColor: 'rgba(60, 118, 91, 0.5)',
  },
  bottomRing: {
    width: 128,
    height: 128,
    bottom: -54,
    right: 24,
    borderWidth: 18,
    borderColor: 'rgba(124, 91, 168, 0.22)',
  },
});
