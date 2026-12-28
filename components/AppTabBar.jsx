import { Text } from '@/components/AppText';
import { HapticTab } from '@/components/haptic-tab';
import { COLORS } from '@/constants/colors';
import Feather from '@expo/vector-icons/Feather';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const ITEMS = [
  { name: 'home', label: 'Home', icon: 'home' },
  { name: 'activity', label: 'Activity', icon: 'repeat' },
  { name: 'transactions', label: 'Add transaction', icon: 'plus', isAdd: true },
  { name: 'graphs', label: 'Insights', icon: 'bar-chart-2' },
  { name: 'search', label: 'Search', icon: 'search' },
];

export default function AppTabBar({ state, navigation, isTop }) {
  const { top, bottom } = useSafeAreaInsets();
  const activeName = state.routes[state.index].name;

  const openTab = ({ name, isAdd }) => {
    const route = state.routes.find((item) => item.name === name);
    const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (event.defaultPrevented) return;
    navigation.navigate(name, isAdd ? { view: 'expenses' } : undefined);
  };

  return (
    <View
      style={[
        styles.container,
        isTop ? { paddingTop: top + 12 } : { paddingTop: 10, paddingBottom: Math.max(bottom, 12) },
      ]}>
      <View accessibilityRole="tablist" style={styles.bar}>
        {ITEMS.map((item) => {
          const isActive = item.name === activeName;
          const color = isActive ? COLORS.primary : COLORS.gray;
          return (
            <HapticTab
              key={item.name}
              accessibilityRole="tab"
              accessibilityLabel={item.label}
              accessibilityState={{ selected: isActive }}
              onPress={() => openTab(item)}
              style={[
                styles.item,
                item.isAdd ? styles.addItem : isActive && styles.activeItem,
                item.isAdd && !isTop && styles.addItemRaised,
              ]}>
              <Feather
                name={item.icon}
                size={item.isAdd ? 24 : 19}
                color={item.isAdd ? COLORS.white : color}
              />
              {!item.isAdd && (
                <Text style={[styles.label, { color }, isActive && styles.activeLabel]}>
                  {item.label}
                </Text>
              )}
            </HapticTab>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: COLORS.pageBackground, paddingHorizontal: 20 },
  bar: {
    width: '100%',
    maxWidth: 520,
    height: 68,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    borderRadius: 24,
    backgroundColor: COLORS.white,
  },
  item: {
    width: 56,
    height: 52,
    gap: 4,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeItem: { backgroundColor: COLORS.mint },
  addItem: { width: 52, backgroundColor: COLORS.primary },
  addItemRaised: { marginTop: -20 },
  label: { fontSize: 11, fontWeight: '500' },
  activeLabel: { fontWeight: '700' },
});
