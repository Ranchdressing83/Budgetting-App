import { Text } from '@/components/AppText';
import CategoryIcon from '@/components/CategoryIcon';
import { isWealthBuildingCategory } from '@/constants/categories';
import { COLORS } from '@/constants/colors';
import { FONTS } from '@/constants/fonts';
import { formatMoney } from '@/utils/moneyUtils';
import { groupTransactionsByDay } from '@/utils/overviewUtils';
import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

function getBadge(transaction) {
  if (transaction.scheduleId) return 'Scheduled';
  if (transaction.subscriptionId) return 'Fixed cost';
  if (transaction.type === 'expense' && isWealthBuildingCategory(transaction.category)) {
    return transaction.category === 'Savings' ? 'Saved' : 'Invested';
  }
  return null;
}

export function TransactionRow({ transaction, isLast, detail, onEdit, onDelete }) {
  const isIncome = transaction.type === 'income';
  const title = transaction.place || transaction.description || transaction.category;
  const subtitle = [
    detail,
    isIncome ? 'Income' : title !== transaction.category && transaction.category,
    transaction.place && transaction.description,
  ]
    .filter(Boolean)
    .join(' · ');
  const badge = getBadge(transaction);

  return (
    <View style={[styles.row, !isLast && styles.rowBorder]}>
      <CategoryIcon category={transaction.category} isIncome={isIncome} />
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
        {(subtitle || badge) && (
          <View style={styles.meta}>
            {subtitle ? <Text style={styles.subtitle} numberOfLines={2}>{subtitle}</Text> : null}
            {badge && <Text style={styles.badge}>{badge}</Text>}
          </View>
        )}
      </View>
      <View style={styles.right}>
        <Text style={[styles.amount, isIncome && styles.incomeAmount]}>
          {isIncome ? '+' : '−'}{formatMoney(transaction.amount)}
        </Text>
        {(onEdit || onDelete) && (
          <View style={styles.actions}>
            {onEdit && (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`Edit ${title}`}
                hitSlop={10}
                onPress={() => onEdit(transaction)}>
                <Text style={styles.edit}>Edit</Text>
              </TouchableOpacity>
            )}
            {onDelete && (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`Delete ${title}`}
                hitSlop={10}
                onPress={() => onDelete(transaction)}>
                <Text style={styles.delete}>Delete</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

export function TransactionDayGroups({ transactions, onEdit, onDelete }) {
  return groupTransactionsByDay(transactions).map((group) => (
    <View key={group.key} style={styles.group}>
      <View style={styles.groupHeader}>
        <Text style={styles.groupLabel}>{group.label}</Text>
        <Text style={[styles.groupTotal, group.net >= 0 && styles.incomeAmount]}>
          {group.net >= 0 ? '+' : '−'}{formatMoney(Math.abs(group.net))}
        </Text>
      </View>
      <View style={styles.card}>
        {group.items.map((transaction, index) => (
          <TransactionRow
            key={transaction.id}
            transaction={transaction}
            isLast={index === group.items.length - 1}
            onEdit={transaction.type === 'expense' ? onEdit : undefined}
            onDelete={onDelete}
          />
        ))}
      </View>
    </View>
  ));
}

const styles = StyleSheet.create({
  group: { marginBottom: 24 },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  groupLabel: { fontFamily: FONTS.display, fontSize: 16, color: COLORS.gray },
  groupTotal: { fontSize: 12, fontWeight: '700', color: COLORS.expense },
  card: { backgroundColor: COLORS.white, borderRadius: 24, paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: COLORS.lightGray },
  info: { flex: 1, minWidth: 0 },
  title: { fontSize: 14, fontWeight: '700', color: COLORS.black },
  meta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  subtitle: { fontSize: 12, color: COLORS.gray, flexShrink: 1 },
  badge: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.accentDark,
    backgroundColor: COLORS.accentLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: 'hidden',
  },
  right: { alignItems: 'flex-end' },
  amount: { fontSize: 14, fontWeight: '700', color: COLORS.expense },
  incomeAmount: { color: COLORS.income },
  actions: { flexDirection: 'row', gap: 16, marginTop: 8 },
  edit: { fontSize: 13, fontWeight: '600', color: COLORS.accent },
  delete: { fontSize: 13, fontWeight: '600', color: COLORS.error },
});
