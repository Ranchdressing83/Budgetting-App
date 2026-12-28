import { Text } from '@/components/AppText';
import { useAuth } from '@/components/AuthContext';
import { useBudget } from '@/components/BudgetContext';
import CategoryIcon from '@/components/CategoryIcon';
import DashboardContent from '@/components/DashboardContent';
import HeroCard from '@/components/HeroCard';
import ScreenHeader, { HeaderButton } from '@/components/ScreenHeader';
import SpendingChart from '@/components/SpendingChart';
import { TransactionRow } from '@/components/TransactionList';
import { useTransactions } from '@/components/TransactionsContext';
import TrendLabel from '@/components/TrendLabel';
import { CATEGORY_COLORS } from '@/constants/categories';
import { COLORS, SCREEN_CONTENT } from '@/constants/colors';
import { FONTS } from '@/constants/fonts';
import { confirmAction } from '@/utils/confirmAlert';
import { calculateSocialSpending, generateInsights, getMonthKey } from '@/utils/insightsUtils';
import { formatMoney } from '@/utils/moneyUtils';
import {
  formatShare,
  getPastTransactions,
  getSpendingOverview,
  getWealthTotals,
  groupTransactionsByDay,
} from '@/utils/overviewUtils';
import Feather from '@expo/vector-icons/Feather';
import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

const QUICK_ACTIONS = [
  { view: 'expenses', label: 'Expense', icon: 'plus' },
  { view: 'income', label: 'Income', icon: 'arrow-down-left' },
  { view: 'budget', label: 'Budget', icon: 'target' },
  { view: 'subscriptions', label: 'Fixed costs', icon: 'repeat' },
];

const INSIGHT_STYLES = {
  weekly: { icon: 'bar-chart-2', color: COLORS.primary },
  monthly: { icon: 'calendar', color: COLORS.accent },
  category: { icon: 'tag', color: COLORS.expense },
  budget: { icon: 'target', color: COLORS.warning },
};

function getGreeting(date) {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function Section({ title, subtitle, actionLabel, onAction, order = 0, children }) {
  return (
    <Animated.View entering={FadeInDown.duration(450).delay(order * 80)} style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionHeading}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>{title}</Text>
          {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
        </View>
        {actionLabel ? (
          <TouchableOpacity accessibilityRole="button" hitSlop={12} onPress={onAction}>
            <Text style={styles.sectionAction}>{actionLabel}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      {children}
    </Animated.View>
  );
}

function ProgressMetric({ label, total, thisYear }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue} numberOfLines={1} adjustsFontSizeToFit>
        {formatMoney(total)}
      </Text>
      <Text style={styles.metricTrend}>
        +{formatMoney(thisYear)} <Text style={styles.metricTrendLabel}>this year</Text>
      </Text>
    </View>
  );
}

function CategoryCard({ item }) {
  const color = CATEGORY_COLORS[item.category] || COLORS.gray;
  return (
    <View style={styles.categoryCard}>
      <View style={styles.categoryTop}>
        <CategoryIcon category={item.category} size={36} />
        <Text style={styles.categoryShare}>{formatShare(item.share)}</Text>
      </View>
      <Text style={styles.categoryName} numberOfLines={1}>{item.category}</Text>
      <Text style={styles.categoryAmount}>{formatMoney(item.amount)}</Text>
      <View style={[styles.track, { backgroundColor: `${color}22` }]}>
        <View style={[styles.fill, { width: `${item.share}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

function SocialMetric({ label, value }) {
  return (
    <View style={styles.socialMetric}>
      <Text style={styles.socialLabel}>{label}</Text>
      <Text style={styles.socialValue}>{value}</Text>
    </View>
  );
}

function InsightCard({ insight }) {
  const { icon, color } = INSIGHT_STYLES[insight.type] || { icon: 'info', color: COLORS.gray };
  return (
    <View style={styles.insightCard}>
      <View style={[styles.insightIcon, { backgroundColor: `${color}1F` }]}>
        <Feather name={icon} size={18} color={color} />
      </View>
      <View style={styles.insightBody}>
        <Text style={styles.insightTitle}>{insight.title}</Text>
        <Text style={styles.insightMessage}>{insight.message}</Text>
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const { user, logOut } = useAuth();
  const { transactions } = useTransactions();
  const { budgets } = useBudget();

  const now = new Date();
  const monthKey = getMonthKey(now);
  const overview = useMemo(
    () => getSpendingOverview(transactions, monthKey),
    [transactions, monthKey]
  );
  const wealth = useMemo(() => getWealthTotals(transactions), [transactions]);
  const recentGroups = useMemo(
    () => groupTransactionsByDay(getPastTransactions(transactions).slice(0, 4)),
    [transactions]
  );
  const social = useMemo(() => calculateSocialSpending(transactions), [transactions]);
  const insights = useMemo(
    () => generateInsights(transactions, budgets).filter(({ type }) => type !== 'social'),
    [transactions, budgets]
  );

  const recent = recentGroups.flatMap(({ label, items }) =>
    items.map((transaction) => ({ label, transaction }))
  );
  const name = user?.displayName || user?.email?.split('@')[0] || 'Home';

  return (
    <View style={styles.container}>
      <ScreenHeader
        home
        eyebrow={getGreeting(now)}
        title={name}
        action={
          <HeaderButton
            icon="log-out"
            label="Sign out"
            onPress={() => confirmAction('Sign out', 'Sign out of your budget?', 'Sign out', logOut)}
          />
        }
      />

      <ScrollView style={styles.content} contentContainerStyle={SCREEN_CONTENT}>
        <Animated.View entering={FadeInDown.duration(450)}>
          <HeroCard>
            <Text style={styles.heroTitle}>Your progress</Text>
            <View style={styles.metrics}>
              <ProgressMetric label="Total saved" total={wealth.saved} thisYear={wealth.savedThisYear} />
              <View style={styles.metricDivider} />
              <ProgressMetric
                label="Total invested"
                total={wealth.invested}
                thisYear={wealth.investedThisYear}
              />
            </View>
          </HeroCard>
        </Animated.View>

        <Section title="Quick actions" order={1}>
          <View style={styles.actions}>
            {QUICK_ACTIONS.map(({ view, label, icon }, index) => (
              <TouchableOpacity
                key={view}
                accessibilityRole="button"
                style={[styles.action, index === 0 && styles.actionPrimary]}
                onPress={() => router.navigate({ pathname: '/transactions', params: { view } })}>
                <View style={[styles.actionIcon, index === 0 && styles.actionIconPrimary]}>
                  <Feather name={icon} size={17} color={index === 0 ? COLORS.accent : COLORS.primary} />
                </View>
                <Text style={styles.actionLabel} numberOfLines={1}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Section>

        <Section
          title="Spending overview"
          subtitle={now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          order={2}>
          <View style={styles.card}>
            <View style={styles.spentRow}>
              <View>
                <Text style={styles.cardLabel}>Total spent</Text>
                <Text style={styles.spentValue}>{formatMoney(overview.total)}</Text>
              </View>
              {overview.change != null && (
                <View style={styles.comparison}>
                  <TrendLabel change={overview.change} />
                  <Text style={styles.comparisonLabel}>{overview.comparisonLabel}</Text>
                </View>
              )}
            </View>
            <SpendingChart
              cumulative={overview.cumulative}
              daysInMonth={overview.daysInMonth}
              monthLabel={now.toLocaleDateString('en-US', { month: 'short' })}
            />
          </View>
        </Section>

        <Section
          title="Top categories"
          actionLabel="View all"
          onAction={() => router.navigate('/categories')}
          order={3}>
          {overview.categories.length === 0 ? (
            <Text style={styles.empty}>No spending recorded this month yet.</Text>
          ) : (
            <View style={styles.categories}>
              {overview.categories.slice(0, 2).map((item) => (
                <CategoryCard key={item.category} item={item} />
              ))}
            </View>
          )}
        </Section>

        <Section
          title="Recent transactions"
          actionLabel="See all"
          onAction={() => router.navigate('/search')}
          order={4}>
          {recent.length === 0 ? (
            <Text style={styles.empty}>Add your first transaction to see it here.</Text>
          ) : (
            <View style={styles.listCard}>
              {recent.map(({ label, transaction }, index) => (
                <TransactionRow
                  key={transaction.id}
                  transaction={transaction}
                  detail={label}
                  isLast={index === recent.length - 1}
                />
              ))}
            </View>
          )}
        </Section>

        <Section title="This pay period" order={5}>
          <DashboardContent />
        </Section>

        {social.monthlySocialSpend > 0 && (
          <Section title="Social life" subtitle={social.monthLabel} order={5}>
            <View style={[styles.card, styles.socialGrid]}>
              <SocialMetric label="Spending" value={formatMoney(social.monthlySocialSpend)} />
              <SocialMetric label="Social days" value={social.socialDays} />
              <SocialMetric label="Avg / day" value={formatMoney(social.averageCostPerSocialDay)} />
            </View>
          </Section>
        )}

        <Section title="Spending insights" order={5}>
          {insights.length === 0 ? (
            <Text style={styles.empty}>
              Add more transactions to see insights about your spending patterns.
            </Text>
          ) : (
            insights.map((insight, index) => <InsightCard key={index} insight={insight} />)
          )}
        </Section>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.pageBackground },
  content: { flex: 1 },
  section: { marginBottom: 24 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12,
  },
  sectionHeading: { flex: 1 },
  sectionTitle: { fontFamily: FONTS.display, fontSize: 18, letterSpacing: -0.3, color: COLORS.black },
  sectionSubtitle: { fontSize: 12, color: COLORS.gray, marginTop: 3 },
  sectionAction: { fontSize: 13, fontWeight: '600', color: COLORS.primary },
  card: { backgroundColor: COLORS.white, borderRadius: 24, padding: 16 },
  listCard: { backgroundColor: COLORS.white, borderRadius: 24, paddingHorizontal: 16 },
  cardLabel: { fontSize: 12, color: COLORS.gray },
  empty: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 24,
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.gray,
    textAlign: 'center',
    overflow: 'hidden',
  },
  heroTitle: { fontSize: 13, color: COLORS.onPrimaryMuted, marginBottom: 20 },
  metrics: { flexDirection: 'row', gap: 16 },
  metric: { flex: 1, minWidth: 0 },
  metricDivider: { width: 1, backgroundColor: 'rgba(255, 255, 255, 0.15)' },
  metricLabel: { fontSize: 12, color: COLORS.onPrimaryMuted, marginBottom: 6 },
  metricValue: { fontFamily: FONTS.display, fontSize: 26, letterSpacing: -0.5, color: COLORS.white },
  metricTrend: { fontSize: 12, fontWeight: '700', color: COLORS.onPrimaryAccent, marginTop: 10 },
  metricTrendLabel: { fontSize: 12, color: COLORS.onPrimaryMuted },
  actions: { flexDirection: 'row', gap: 8 },
  action: {
    flex: 1,
    minHeight: 80,
    gap: 8,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
  },
  actionPrimary: { backgroundColor: '#EBE4F3' },
  actionIcon: {
    width: 32,
    height: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.pageBackground,
  },
  actionIconPrimary: { backgroundColor: COLORS.white },
  actionLabel: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
  spentRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  spentValue: { fontFamily: FONTS.display, fontSize: 25, color: COLORS.black, marginTop: 4 },
  comparison: { alignItems: 'flex-end', gap: 3 },
  comparisonLabel: { fontSize: 11, color: COLORS.gray },
  categories: { flexDirection: 'row', gap: 12 },
  categoryCard: {
    flex: 1,
    minWidth: 0,
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 16,
  },
  categoryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  categoryShare: { fontSize: 12, fontWeight: '600', color: COLORS.gray },
  categoryName: { fontSize: 13, fontWeight: '600', color: COLORS.black },
  categoryAmount: { fontSize: 17, fontWeight: '700', color: COLORS.black, marginTop: 4 },
  track: { height: 6, borderRadius: 3, marginTop: 12, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
  socialGrid: { flexDirection: 'row', gap: 12 },
  socialMetric: { flex: 1 },
  socialLabel: { fontSize: 12, color: COLORS.gray, marginBottom: 4 },
  socialValue: { fontSize: 17, fontWeight: '700', color: COLORS.black },
  insightCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 16,
    marginBottom: 10,
  },
  insightIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insightBody: { flex: 1 },
  insightTitle: { fontSize: 14, fontWeight: '700', color: COLORS.black, marginBottom: 4 },
  insightMessage: { fontSize: 13, lineHeight: 19, color: COLORS.gray },
});
