import { Text } from '@/components/AppText';
import FilterChips from '@/components/FilterChips';
import MonthNavigator from '@/components/MonthNavigator';
import ScreenHeader from '@/components/ScreenHeader';
import { TransactionDayGroups } from '@/components/TransactionList';
import { useTransactions } from '@/components/TransactionsContext';
import { COLORS, SCREEN_CONTENT } from '@/constants/colors';
import { getMonthKey } from '@/utils/insightsUtils';
import {
  getPastTransactions,
  matchesTransactionFilter,
  TRANSACTION_FILTERS,
} from '@/utils/overviewUtils';
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

export default function ActivityScreen() {
  const { transactions } = useTransactions();
  const [monthKey, setMonthKey] = useState(() => getMonthKey(new Date()));
  const [filter, setFilter] = useState('all');

  const visible = useMemo(
    () =>
      getPastTransactions(transactions).filter(
        (t) => getMonthKey(new Date(t.date)) === monthKey && matchesTransactionFilter(t, filter)
      ),
    [transactions, monthKey, filter]
  );

  return (
    <View style={styles.container}>
      <ScreenHeader title="Activity" />
      <ScrollView style={styles.content} contentContainerStyle={SCREEN_CONTENT}>
        <MonthNavigator monthKey={monthKey} onChange={setMonthKey} />
        <View style={styles.filters}>
          <FilterChips options={TRANSACTION_FILTERS} value={filter} onChange={setFilter} />
        </View>
        {visible.length === 0 ? (
          <Text style={styles.empty}>No activity to show for this month.</Text>
        ) : (
          <TransactionDayGroups transactions={visible} />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.pageBackground },
  content: { flex: 1 },
  filters: { marginBottom: 20 },
  empty: { textAlign: 'center', fontSize: 14, color: COLORS.gray, padding: 32 },
});
