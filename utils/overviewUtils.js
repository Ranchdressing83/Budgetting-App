import { INVESTMENT_CATEGORIES, isWealthBuildingCategory } from '../constants/categories';
import { BUDGET_PERIOD_BIWEEKLY, calculateBudgetSpending, findBudget } from './budgetUtils';
import { calculateCategoryTotals, getMonthKey, getPreviousMonthKey } from './insightsUtils';
import { toNumber } from './moneyUtils';

export const TRANSACTION_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'expense', label: 'Expenses' },
  { key: 'income', label: 'Income' },
  { key: 'wealth', label: 'Savings' },
];

const sumAmounts = (transactions) =>
  transactions.reduce((sum, t) => sum + toNumber(t.amount), 0);

const isWealth = (t) => t.type === 'expense' && isWealthBuildingCategory(t.category);

// Money moved into savings or investments is not counted as spending.
const isSpending = (t) => t.type === 'expense' && !isWealthBuildingCategory(t.category);

export function matchesTransactionFilter(transaction, filter) {
  if (filter === 'expense') return isSpending(transaction);
  if (filter === 'income') return transaction.type === 'income';
  if (filter === 'wealth') return isWealth(transaction);
  return true;
}

export function formatShare(share) {
  return share > 0 && share < 1 ? '<1%' : `${share.toFixed(0)}%`;
}

export function getPercentChange(current, previous) {
  return previous > 0 ? ((current - previous) / previous) * 100 : null;
}

// Scheduled paychecks can be dated later this month; leave those out of history.
export function getPastTransactions(transactions, now = new Date()) {
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);
  return transactions
    .filter((t) => new Date(t.date) <= endOfToday)
    .sort((a, b) => new Date(b.date) - new Date(a.date));
}

export function getWealthTotals(transactions, now = new Date()) {
  const wealth = getPastTransactions(transactions, now).filter(isWealth);
  const saved = wealth.filter((t) => t.category === 'Savings');
  const invested = wealth.filter((t) => INVESTMENT_CATEGORIES.includes(t.category));
  const isThisYear = (t) => new Date(t.date).getFullYear() === now.getFullYear();

  return {
    saved: sumAmounts(saved),
    savedThisYear: sumAmounts(saved.filter(isThisYear)),
    invested: sumAmounts(invested),
    investedThisYear: sumAmounts(invested.filter(isThisYear)),
  };
}

// The current month is compared with the same number of days last month, so a
// half-finished month does not look like a drop in spending.
export function getSpendingOverview(transactions, monthKey, now = new Date()) {
  const isCurrentMonth = monthKey === getMonthKey(now);
  const [year, month] = monthKey.split('-').map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();
  const lastDay = isCurrentMonth ? now.getDate() : daysInMonth;
  const previousLastDay = isCurrentMonth && lastDay < daysInMonth ? lastDay : 31;
  const previousMonthKey = getPreviousMonthKey(monthKey);

  const current = [];
  const previous = [];
  transactions.filter(isSpending).forEach((t) => {
    const date = new Date(t.date);
    const key = getMonthKey(date);
    if (key === monthKey && date.getDate() <= lastDay) current.push(t);
    if (key === previousMonthKey && date.getDate() <= previousLastDay) previous.push(t);
  });

  const total = sumAmounts(current);
  const previousTotals = calculateCategoryTotals(previous);
  const categories = Object.entries(calculateCategoryTotals(current))
    .map(([category, amount]) => ({
      category,
      amount,
      share: total > 0 ? (amount / total) * 100 : 0,
      change: getPercentChange(amount, previousTotals[category] || 0),
    }))
    .sort((a, b) => b.amount - a.amount);

  const dailyTotals = new Array(lastDay).fill(0);
  current.forEach((t) => {
    dailyTotals[new Date(t.date).getDate() - 1] += toNumber(t.amount);
  });
  let runningTotal = 0;
  const cumulative = dailyTotals.map((amount) => (runningTotal += amount));

  return {
    total,
    change: getPercentChange(total, sumAmounts(previous)),
    comparisonLabel: isCurrentMonth ? 'vs. same point last month' : 'vs. the month before',
    categories,
    cumulative,
    daysInMonth,
  };
}

// Overall budget for a month, adding both halves together when it is bi-weekly.
export function getMonthOverallBudget(budgets, transactions, monthKey) {
  const find = (period, key) =>
    findBudget(budgets, 'Overall Spending', period, key) ||
    findBudget(budgets, 'Overall', period, key);

  const monthly = find('month', monthKey);
  const periods = monthly
    ? [{ budget: monthly, key: monthKey }]
    : ['H1', 'H2'].map((half) => {
        const key = `${monthKey}-${half}`;
        return { budget: find(BUDGET_PERIOD_BIWEEKLY, key), key };
      });

  if (periods.some(({ budget }) => !budget)) return null;

  const amount = periods.reduce((sum, { budget }) => sum + toNumber(budget.amount), 0);
  if (amount <= 0) return null;
  const spent = periods.reduce(
    (sum, { budget, key }) => sum + calculateBudgetSpending(budget, transactions, key),
    0
  );
  return { amount, spent, remaining: amount - spent };
}

function formatDayLabel(date, now) {
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === now.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    ...(date.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }),
  });
}

// Expects transactions sorted by date; keeps that order.
export function groupTransactionsByDay(transactions, now = new Date()) {
  const groups = new Map();
  transactions.forEach((t) => {
    const date = new Date(t.date);
    const key = date.toDateString();
    if (!groups.has(key)) {
      groups.set(key, { key, label: formatDayLabel(date, now), net: 0, items: [] });
    }
    const group = groups.get(key);
    group.items.push(t);
    group.net += t.type === 'income' ? toNumber(t.amount) : -toNumber(t.amount);
  });
  return [...groups.values()];
}
