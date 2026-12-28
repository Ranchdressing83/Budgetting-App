import { Text } from '@/components/AppText';
import { useBudget } from '@/components/BudgetContext';
import CategoryIcon from '@/components/CategoryIcon';
import HeroCard from '@/components/HeroCard';
import MonthNavigator from '@/components/MonthNavigator';
import ScreenHeader from '@/components/ScreenHeader';
import { useTransactions } from '@/components/TransactionsContext';
import TrendLabel from '@/components/TrendLabel';
import { CATEGORY_COLORS } from '@/constants/categories';
import { COLORS, SCREEN_CONTENT } from '@/constants/colors';
import { FONTS } from '@/constants/fonts';
import { getMonthKey } from '@/utils/insightsUtils';
import { formatMoney } from '@/utils/moneyUtils';
import { formatShare, getMonthOverallBudget, getSpendingOverview } from '@/utils/overviewUtils';
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

function CategoryRow({ item }) {
  const color = CATEGORY_COLORS[item.category] || COLORS.gray;
  return (
    <View style={styles.row}>
      <View style={styles.rowTop}>
        <CategoryIcon category={item.category} size={44} />
        <View style={styles.rowInfo}>
          <View style={styles.rowLine}>
            <Text style={styles.name} numberOfLines={1}>{item.category}</Text>
            <Text style={styles.amount}>{formatMoney(item.amount)}</Text>
          </View>
          <View style={styles.rowLine}>
            <Text style={styles.share}>{formatShare(item.share)} of spending</Text>
            <TrendLabel change={item.change} />
          </View>
        </View>
      </View>
      <View style={[styles.track, { backgroundColor: `${color}22` }]}>
        <View style={[styles.fill, { width: `${item.share}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

export default function CategoriesScreen() {
  const { transactions } = useTransactions();
  const { budgets } = useBudget();
  const [monthKey, setMonthKey] = useState(() => getMonthKey(new Date()));

  const overview = useMemo(
    () => getSpendingOverview(transactions, monthKey),
    [transactions, monthKey]
  );
  const budget = useMemo(
    () => getMonthOverallBudget(budgets, transactions, monthKey),
    [budgets, transactions, monthKey]
  );
  const count = overview.categories.length;

  return (
    <View style={styles.container}>
      <ScreenHeader title="Categories" />

      <ScrollView style={styles.content} contentContainerStyle={SCREEN_CONTENT}>
        <MonthNavigator monthKey={monthKey} onChange={setMonthKey} />

        <HeroCard>
          <Text style={styles.heroLabel}>Monthly spending</Text>
          <Text style={styles.heroValue}>{formatMoney(overview.total)}</Text>
          {overview.change != null && (
            <View style={styles.heroTrend}>
              <View style={styles.trendPill}>
                <TrendLabel change={overview.change} color={COLORS.white} />
              </View>
              <Text style={styles.heroLabel}>{overview.comparisonLabel}</Text>
            </View>
          )}
          {budget && (
            <View style={styles.budgetRow}>
              <View style={styles.budgetItem}>
                <Text style={styles.budgetLabel}>Overall budget</Text>
                <Text style={styles.budgetValue}>{formatMoney(budget.amount)}</Text>
              </View>
              <View style={[styles.budgetItem, styles.budgetDivider]}>
                <Text style={styles.budgetLabel}>
                  {budget.remaining >= 0 ? 'Remaining' : 'Over budget by'}
                </Text>
                <Text style={[styles.budgetValue, styles.budgetRemaining]}>
                  {formatMoney(Math.abs(budget.remaining))}
                </Text>
              </View>
            </View>
          )}
        </HeroCard>

        <View style={styles.listHeader}>
          <Text accessibilityRole="header" style={styles.listTitle}>All categories</Text>
          <Text style={styles.listSubtitle}>
            {count} {count === 1 ? 'category' : 'categories'} · Savings and investments not included
          </Text>
        </View>

        {count === 0 ? (
          <Text style={styles.empty}>No spending recorded for this month.</Text>
        ) : (
          overview.categories.map((item) => <CategoryRow key={item.category} item={item} />)
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.pageBackground },
  content: { flex: 1 },
  heroLabel: { fontSize: 13, color: COLORS.onPrimaryMuted },
  heroValue: {
    fontFamily: FONTS.display,
    fontSize: 34,
    letterSpacing: -0.7,
    color: COLORS.white,
    marginTop: 6,
  },
  heroTrend: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  trendPill: {
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  budgetRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.15)',
  },
  budgetItem: { flex: 1 },
  budgetDivider: {
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(255, 255, 255, 0.15)',
    paddingLeft: 16,
  },
  budgetLabel: { fontSize: 12, color: COLORS.onPrimaryMuted, marginBottom: 4 },
  budgetValue: { fontSize: 17, fontWeight: '600', color: COLORS.white },
  budgetRemaining: { color: COLORS.onPrimaryAccent },
  listHeader: { marginBottom: 12 },
  listTitle: { fontFamily: FONTS.display, fontSize: 19, letterSpacing: -0.3, color: COLORS.black },
  listSubtitle: { fontSize: 12, color: COLORS.gray, marginTop: 4 },
  row: { backgroundColor: COLORS.white, borderRadius: 22, padding: 16, marginBottom: 12 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowInfo: { flex: 1, minWidth: 0, gap: 4 },
  rowLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  name: { flexShrink: 1, fontSize: 14, fontWeight: '600', color: COLORS.black },
  amount: { fontSize: 15, fontWeight: '700', color: COLORS.black },
  share: { fontSize: 12, color: COLORS.gray },
  track: { height: 6, borderRadius: 3, marginTop: 14, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  empty: { textAlign: 'center', fontSize: 14, color: COLORS.gray, padding: 32 },
});
