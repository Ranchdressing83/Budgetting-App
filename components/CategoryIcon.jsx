import { CATEGORY_COLORS } from '@/constants/categories';
import { COLORS } from '@/constants/colors';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React from 'react';
import { StyleSheet, View } from 'react-native';

const CATEGORY_ICONS = {
  'Eating Out(Solo)': 'silverware-fork-knife',
  'Eating Out(Social)': 'account-group-outline',
  Groceries: 'basket-outline',
  Alcohol: 'glass-cocktail',
  Transit: 'train',
  'Misc.': 'dots-horizontal',
  Uber: 'taxi',
  Gambling: 'cards-playing-outline',
  Car: 'car-outline',
  'Home Essentials': 'sofa-outline',
  Laundry: 'washing-machine',
  Clothing: 'tshirt-crew-outline',
  Events: 'ticket-outline',
  Travel: 'airplane',
  Rent: 'home-outline',
  Utilities: 'flash-outline',
  Savings: 'piggy-bank-outline',
  'Investments - Brokerage': 'chart-line',
  'Investments - Company Stock': 'domain',
};

export default function CategoryIcon({ category, isIncome = false, size = 42 }) {
  const color = isIncome ? COLORS.income : CATEGORY_COLORS[category] || COLORS.gray;
  const name = isIncome ? 'arrow-bottom-left' : CATEGORY_ICONS[category] || 'dots-horizontal';

  return (
    <View
      style={[
        styles.tile,
        { width: size, height: size, borderRadius: size * 0.34, backgroundColor: `${color}1F` },
      ]}>
      <MaterialCommunityIcons name={name} size={Math.round(size * 0.48)} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
});
