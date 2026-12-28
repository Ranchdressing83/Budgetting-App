import ScreenHeader from '@/components/ScreenHeader';
import DashboardContent from '@/components/DashboardContent';
import { COLORS, SCREEN_CONTENT } from '@/constants/colors';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

export default function DashboardScreen() {

  return (
    <View style={styles.container}>
      <ScreenHeader title="Dashboard" />

      <ScrollView style={styles.content} contentContainerStyle={SCREEN_CONTENT}>
        <DashboardContent />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.pageBackground,
  },
  content: {
    flex: 1,
  },
});
