import { Tabs } from 'expo-router';
import React from 'react';
import { Platform, useWindowDimensions } from 'react-native';

import AppTabBar from '@/components/AppTabBar';
import { COLORS } from '@/constants/colors';

export default function TabLayout() {
  const { width } = useWindowDimensions();
  const isDesktop = Platform.OS === 'web' && width >= 768;

  return (
    <Tabs
      initialRouteName="home"
      tabBar={(props) => <AppTabBar {...props} isTop={isDesktop} />}
      screenOptions={{
        tabBarPosition: isDesktop ? 'top' : 'bottom',
        headerShown: false,
        sceneStyle: { backgroundColor: COLORS.pageBackground },
      }}>
      <Tabs.Screen name="home" options={{ title: 'Home' }} />
      <Tabs.Screen name="activity" options={{ title: 'Activity' }} />
      <Tabs.Screen name="transactions" options={{ title: 'Add transaction' }} />
      <Tabs.Screen name="graphs" options={{ title: 'Insights' }} />
      <Tabs.Screen name="search" options={{ title: 'Search' }} />
      <Tabs.Screen name="categories" options={{ title: 'Categories' }} />
      <Tabs.Screen name="index" options={{ href: null }} />
      <Tabs.Screen name="dashboard" options={{ href: null }} />
    </Tabs>
  );
}
