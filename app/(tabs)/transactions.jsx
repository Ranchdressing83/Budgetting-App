import { Text, TextInput } from '@/components/AppText';
import ScreenHeader from '@/components/ScreenHeader';
import { useBudget } from '@/components/BudgetContext';
import BudgetHealthWidget from '@/components/BudgetHealthWidget';
import CategoryIcon from '@/components/CategoryIcon';
import CategoryPicker from '@/components/CategoryPicker';
import DatePickerPanel from '@/components/DatePickerPanel';
import FilterChips from '@/components/FilterChips';
import FixedPayment from '@/components/FixedPayment';
import HeroCard from '@/components/HeroCard';
import { useIncomeSchedules } from '@/components/IncomeScheduleContext';
import { useSubscriptions } from '@/components/SubscriptionsContext';
import { useTransactions } from '@/components/TransactionsContext';
import { CATEGORIES, CATEGORY_COLORS } from '@/constants/categories';
import { COLORS, SCREEN_CONTENT } from '@/constants/colors';
import { FONTS } from '@/constants/fonts';
import {
  BUDGET_PERIOD_BIWEEKLY,
  BUDGET_PERIOD_OPTIONS,
  calculateBudgetHealth,
  calculateBudgetSpending,
  findBudget,
  formatBiweeklyPeriodLabel,
  formatBudgetPeriod,
  getBiweeklyPeriodKey,
  getBudgetName,
  getBudgetsForCategory,
  getBudgetType,
  getPeriodKeyForDate,
  getSelectableBudgetCategories,
  parseBiweeklyPeriodKey,
  BUDGET_TYPE_OVERALL,
  BUDGET_TYPE_CATEGORY,
  BUDGET_TYPE_GROUP,
  DEFAULT_OVERALL_CATEGORIES,
} from '@/utils/budgetUtils';
import {
  formatPayDayList,
  getPayDatesForMonth,
  parsePayDays,
} from '@/utils/incomeScheduleUtils';
import {
  formatSubscriptionDueRule,
  FIXED_COST_FREQUENCIES,
  parseDueDay,
  parseDueMonth,
} from '@/utils/subscriptionUtils';
import { confirmDelete } from '@/utils/confirmAlert';
import { formatMoney, toNumber } from '@/utils/moneyUtils';
import { showAlert } from '@/utils/showAlert';
import Feather from '@expo/vector-icons/Feather';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Switch, TouchableOpacity, View } from 'react-native';

// Helper to get period keys
const getCurrentWeekKey = (date) => {
  const year = date.getFullYear();
  const jan1 = new Date(year, 0, 1);
  const jan1Day = jan1.getDay();
  const jan1MondayBased = (jan1Day + 6) % 7;
  const daysToFirstMonday = jan1MondayBased === 0 ? 0 : 7 - jan1MondayBased;
  const firstMonday = new Date(year, 0, 1 + daysToFirstMonday);
  firstMonday.setHours(0, 0, 0, 0);
  const daysSinceFirstMonday = Math.floor((date - firstMonday) / (1000 * 60 * 60 * 24));
  
  if (daysSinceFirstMonday < 0) {
    const prevYear = year - 1;
    const prevJan1 = new Date(prevYear, 0, 1);
    const prevJan1Day = prevJan1.getDay();
    const prevJan1MondayBased = (prevJan1Day + 6) % 7;
    const prevDaysToFirstMonday = prevJan1MondayBased === 0 ? 0 : 7 - prevDaysToFirstMonday;
    const prevFirstMonday = new Date(prevYear, 0, 1 + prevDaysToFirstMonday);
    prevFirstMonday.setHours(0, 0, 0, 0);
    const prevDaysSinceFirstMonday = Math.floor((date - prevFirstMonday) / (1000 * 60 * 60 * 24));
    const prevWeekNumber = Math.floor(prevDaysSinceFirstMonday / 7) + 1;
    return `${prevYear}-W${prevWeekNumber.toString().padStart(2, '0')}`;
  }
  
  const weekNumber = Math.floor(daysSinceFirstMonday / 7) + 1;
  return `${year}-W${weekNumber.toString().padStart(2, '0')}`;
};

const getCurrentMonthKey = (date) => {
  return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;
};

const getCurrentYearKey = (date) => {
  return date.getFullYear().toString();
};

const VIEWS = [
  { key: 'expenses', label: 'Expenses', title: 'Add transaction' },
  { key: 'subscriptions', label: 'Fixed costs', title: 'Fixed costs' },
  { key: 'budget', label: 'Budget', title: 'Budget' },
  { key: 'income', label: 'Income', title: 'Income' },
];
const QUICK_CATEGORY_COUNT = 7;

export default function TransactionsScreen() {
  const { transactions, isLoading: transactionsLoading, saveFixedPayment, addTransaction, deleteTransaction, updateTransaction, syncScheduledIncome, removeScheduledIncome, getExpenses, getIncome } = useTransactions();
  const { budgets, addBudget, updateBudget, deleteBudget } = useBudget();
  const { subscriptions, addSubscription, updateSubscription, deleteSubscription } = useSubscriptions();
  const { incomeSchedules, addIncomeSchedule, updateIncomeSchedule, deleteIncomeSchedule } = useIncomeSchedules();
  const router = useRouter();
  // The open view lives in the route so other screens can link straight to it
  const { view } = useLocalSearchParams();
  const activeView = VIEWS.find(({ key }) => key === view) || VIEWS[0];
  const viewMode = activeView.key;

  // Expenses state
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Eating Out(Solo)');
  const [place, setPlace] = useState('');
  const [selectedDate, setSelectedDate] = useState(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [description, setDescription] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editAmount, setEditAmount] = useState('');
  const [editCategory, setEditCategory] = useState('Eating Out(Solo)');
  const [editPlace, setEditPlace] = useState('');
  const [editDate, setEditDate] = useState(null);
  const [showEditDatePicker, setShowEditDatePicker] = useState(false);
  const [editDescription, setEditDescription] = useState('');
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showEditCategoryDropdown, setShowEditCategoryDropdown] = useState(false);

  // Income state
  const [incomeAmount, setIncomeAmount] = useState('');
  const [incomeCategory, setIncomeCategory] = useState('Salary');
  const [salaryAmount, setSalaryAmount] = useState('');
  const [salaryCategory, setSalaryCategory] = useState('Salary');
  const [salaryPayDays, setSalaryPayDays] = useState(['1', '15']);
  const [editingScheduleId, setEditingScheduleId] = useState(null);
  const [showSalaryForm, setShowSalaryForm] = useState(true);

  // Subscription state
  const [subscriptionAmount, setSubscriptionAmount] = useState('');
  const [subscriptionCategory, setSubscriptionCategory] = useState(null);
  const [subscriptionName, setSubscriptionName] = useState('');
  const [subscriptionFrequency, setSubscriptionFrequency] = useState('monthly');
  const [subscriptionDueDay, setSubscriptionDueDay] = useState('1');
  const [subscriptionDueMonth, setSubscriptionDueMonth] = useState('1');
  const [subscriptionDueDayOfWeek, setSubscriptionDueDayOfWeek] = useState('1');
  const [editingSubscriptionId, setEditingSubscriptionId] = useState(null);
  const [editSubscriptionAmount, setEditSubscriptionAmount] = useState('');
  const [editSubscriptionCategory, setEditSubscriptionCategory] = useState('Eating Out(Solo)');
  const [editSubscriptionName, setEditSubscriptionName] = useState('');
  const [editSubscriptionFrequency, setEditSubscriptionFrequency] = useState('monthly');
  const [editSubscriptionDueDay, setEditSubscriptionDueDay] = useState('1');
  const [editSubscriptionDueMonth, setEditSubscriptionDueMonth] = useState('1');
  const [editSubscriptionDueDayOfWeek, setEditSubscriptionDueDayOfWeek] = useState('1');
  const [showSubscriptionCategoryDropdown, setShowSubscriptionCategoryDropdown] = useState(false);
  const [showEditSubscriptionCategoryDropdown, setShowEditSubscriptionCategoryDropdown] = useState(false);

  // Budget state
  const [budgetAmount, setBudgetAmount] = useState('');
  const [budgetType, setBudgetType] = useState(BUDGET_TYPE_CATEGORY);
  const [budgetName, setBudgetName] = useState('');
  const [budgetCategories, setBudgetCategories] = useState(['Eating Out(Solo)']);
  const [budgetPeriod, setBudgetPeriod] = useState('month');
  const [selectedPeriodDate, setSelectedPeriodDate] = useState(new Date());
  const [showPeriodDatePicker, setShowPeriodDatePicker] = useState(false);
  const [editingBudgetId, setEditingBudgetId] = useState(null);
  const [editBudgetAmount, setEditBudgetAmount] = useState('');
  const [editBudgetType, setEditBudgetType] = useState(BUDGET_TYPE_CATEGORY);
  const [editBudgetName, setEditBudgetName] = useState('');
  const [editBudgetCategories, setEditBudgetCategories] = useState(['Eating Out(Solo)']);
  const [editBudgetPeriod, setEditBudgetPeriod] = useState('month');
  const [editPeriodDate, setEditPeriodDate] = useState(new Date());
  const [showEditPeriodDatePicker, setShowEditPeriodDatePicker] = useState(false);
  const [isRecurring, setIsRecurring] = useState(false);
  const [editIsRecurring, setEditIsRecurring] = useState(false);

  const scrollViewRef = useRef(null);
  const contentRef = useRef(null);
  const editFormRef = useRef(null);
  const scrollToEditPending = useRef(false);

  const requestScrollToEdit = () => {
    scrollToEditPending.current = true;
  };

  const scrollToEditForm = () => {
    if (!scrollViewRef.current || !contentRef.current || !editFormRef.current) return;
    editFormRef.current.measureLayout(
      contentRef.current,
      (_x, y) => {
        scrollViewRef.current?.scrollTo({ y: Math.max(0, y), animated: true });
      },
      () => {}
    );
  };

  useEffect(() => {
    if (!scrollToEditPending.current) return;
    scrollToEditPending.current = false;
    const timer = setTimeout(scrollToEditForm, 100);
    return () => clearTimeout(timer);
  }, [editingId, editingBudgetId, editingSubscriptionId, editingScheduleId]);

  const expenses = getExpenses();
  const income = getIncome();

  // Most-used categories first; the selected one is always visible
  const quickCategories = useMemo(() => {
    const counts = {};
    transactions.forEach((t) => {
      if (t.type === 'expense') counts[t.category] = (counts[t.category] || 0) + 1;
    });
    const ranked = [...CATEGORIES]
      .sort((a, b) => (counts[b] || 0) - (counts[a] || 0))
      .slice(0, QUICK_CATEGORY_COUNT);
    return ranked.includes(category) ? ranked : [...ranked.slice(0, -1), category];
  }, [transactions, category]);

  // Budget helper functions
  const getPeriodKey = (period, date) => getPeriodKeyForDate(period, date);

  const formatPeriod = (budget) => formatBudgetPeriod(budget);

  const getPeriodSelectionLabel = (period) => {
    if (period === 'week') return 'Week';
    if (period === BUDGET_PERIOD_BIWEEKLY) return 'Bi-Weekly Period';
    if (period === 'month') return 'Month';
    return 'Year';
  };

  const formatSelectedPeriodDate = (period, date) => {
    if (period === 'week') {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
    if (period === BUDGET_PERIOD_BIWEEKLY) {
      return formatBiweeklyPeriodLabel(getBiweeklyPeriodKey(date));
    }
    if (period === 'month') {
      return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    }
    return date.getFullYear().toString();
  };

  const getRecurringDescription = (period) => {
    if (period === BUDGET_PERIOD_BIWEEKLY) {
      return 'Automatically applies to every bi-weekly period (1st–15th and 16th–end of each month)';
    }
    return `Automatically applies to all future ${period}s`;
  };

  // Calculate spending for each budget
  const budgetsWithSpending = useMemo(() => {
    const now = new Date();

    return budgets.map((budget) => {
      const periodKey = budget.isRecurring
        ? getPeriodKeyForDate(budget.period, now)
        : budget.periodKey;

      const spending = calculateBudgetSpending(budget, transactions, periodKey);
      return { ...budget, spending };
    });
  }, [budgets, transactions]);

  const budgetHealth = useMemo(() => {
    const now = new Date();
    const monthKey = getCurrentMonthKey(now);
    const biweeklyKey = getBiweeklyPeriodKey(now);
    const overallBudget =
      findBudget(budgets, 'Overall Spending', 'month', monthKey) ||
      findBudget(budgets, 'Overall', 'month', monthKey) ||
      findBudget(budgets, 'Overall Spending', BUDGET_PERIOD_BIWEEKLY, biweeklyKey) ||
      findBudget(budgets, 'Overall', BUDGET_PERIOD_BIWEEKLY, biweeklyKey);

    if (!overallBudget) return null;

    const periodKey =
      overallBudget.period === BUDGET_PERIOD_BIWEEKLY ? biweeklyKey : monthKey;
    const spending = calculateBudgetSpending(overallBudget, transactions, periodKey);
    return calculateBudgetHealth(overallBudget, spending, now);
  }, [budgets, transactions]);

  const primarySalarySchedule = incomeSchedules[0] || null;

  const upcomingPayDates = useMemo(() => {
    if (!primarySalarySchedule) return [];
    const now = new Date();
    return getPayDatesForMonth(
      primarySalarySchedule.payDays,
      now.getFullYear(),
      now.getMonth()
    );
  }, [primarySalarySchedule]);

  useEffect(() => {
    if (primarySalarySchedule) {
      setShowSalaryForm(false);
    }
  }, [primarySalarySchedule]);

  useEffect(() => {
    incomeSchedules.forEach((schedule) => {
      syncScheduledIncome(schedule);
    });
  }, [incomeSchedules, syncScheduledIncome]);

  // Expenses handlers
  const checkBudgetAlerts = (expenseAmount, expenseCategory, expenseDate) => {
    const date = new Date(expenseDate);
    const weekKey = getCurrentWeekKey(date);
    const biweeklyKey = getBiweeklyPeriodKey(date);
    const monthKey = getCurrentMonthKey(date);
    const yearKey = getCurrentYearKey(date);

    const budgetsToCheck = [
      ...getBudgetsForCategory(budgets, expenseCategory, 'week', weekKey),
      ...getBudgetsForCategory(budgets, expenseCategory, BUDGET_PERIOD_BIWEEKLY, biweeklyKey),
      ...getBudgetsForCategory(budgets, expenseCategory, 'month', monthKey),
      ...getBudgetsForCategory(budgets, expenseCategory, 'year', yearKey),
    ].filter((budget, index, self) =>
      index === self.findIndex((b) => b.id === budget.id) && budget.amount > 0
    );

    setTimeout(() => {
      budgetsToCheck.forEach((budget) => {
        const periodKey = getPeriodKeyForDate(budget.period, date);
        const currentSpending = calculateBudgetSpending(budget, transactions, periodKey);
        const percentage = (currentSpending / budget.amount) * 100;
        const budgetLabel = getBudgetName(budget);

        if (percentage >= 100) {
          showAlert(
            'Budget Exceeded!',
            `${budgetLabel} budget for ${budget.period} exceeded! You've spent ${percentage.toFixed(1)}% of your budget.`
          );
        } else if (percentage >= 95 && percentage < 100) {
          showAlert(
            'Budget Warning',
            `You're at ${percentage.toFixed(1)}% of your ${budgetLabel} ${budget.period} budget.`
          );
        } else if (percentage >= 90 && percentage < 95) {
          showAlert(
            'Budget Alert',
            `You're at ${percentage.toFixed(1)}% of your ${budgetLabel} ${budget.period} budget.`
          );
        } else if (percentage >= 75 && percentage < 90) {
          showAlert(
            'Budget Notice',
            `You've reached ${percentage.toFixed(1)}% of your ${budgetLabel} ${budget.period} budget.`
          );
        } else if (percentage >= 50 && percentage < 75) {
          showAlert(
            'Budget Update',
            `You've reached ${percentage.toFixed(1)}% of your ${budgetLabel} ${budget.period} budget.`
          );
        }
      });
    }, 200);
  };

  const handleAddExpense = () => {
    const numAmount = parseFloat(amount);
    if (!amount || isNaN(numAmount) || numAmount <= 0) {
      showAlert('Invalid Amount', 'Please enter a valid amount');
      return;
    }

    const expenseDate = selectedDate || new Date();
    addTransaction({
      type: 'expense',
      amount: numAmount,
      category,
      ...(place.trim() ? { place: place.trim() } : {}),
      ...(description.trim() ? { description: description.trim() } : {}),
      date: expenseDate.toISOString(),
    });

    checkBudgetAlerts(numAmount, category, expenseDate.toISOString());
    setAmount('');
    setCategory('Eating Out(Solo)');
    setPlace('');
    setSelectedDate(null);
    setDescription('');
  };

  const handleEdit = (expense) => {
    setEditingId(expense.id);
    setEditAmount(expense.amount.toString());
    setEditCategory(expense.category);
    setEditPlace(expense.place || '');
    setEditDate(expense.date ? new Date(expense.date) : null);
    setEditDescription(expense.description || '');
    requestScrollToEdit();
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditAmount('');
    setEditCategory('Eating Out(Solo)');
    setEditPlace('');
    setEditDate(null);
    setEditDescription('');
  };

  const handleSaveEdit = () => {
    const numAmount = parseFloat(editAmount);
    if (!editAmount || isNaN(numAmount) || numAmount <= 0) {
      showAlert('Invalid Amount', 'Please enter a valid amount');
      return;
    }

    const expenseDate = editDate || new Date();
    updateTransaction(editingId, {
      amount: numAmount,
      category: editCategory,
      place: editPlace.trim() || undefined,
      description: editDescription.trim() || undefined,
      date: expenseDate.toISOString(),
    });

    handleCancelEdit();
  };

  const handleDeleteExpense = (id) => {
    confirmDelete('Delete Expense', 'Are you sure?', () => deleteTransaction(id));
  };

  // Income handlers
  const handleAddIncome = () => {
    const numAmount = parseFloat(incomeAmount);
    if (!incomeAmount || isNaN(numAmount) || numAmount <= 0) {
      showAlert('Invalid Amount', 'Please enter a valid amount');
      return;
    }

    addTransaction({
      type: 'income',
      amount: numAmount,
      category: incomeCategory,
      date: new Date().toISOString(),
    });

    setIncomeAmount('');
    setIncomeCategory('Salary');
  };

  const handleDeleteIncome = (id) => {
    confirmDelete('Delete Income', 'Are you sure?', () => deleteTransaction(id));
  };

  const resetSalaryForm = () => {
    setSalaryAmount('');
    setSalaryCategory('Salary');
    setSalaryPayDays(['1', '15']);
    setEditingScheduleId(null);
  };

  const populateSalaryForm = (schedule) => {
    setSalaryAmount(schedule.amount.toString());
    setSalaryCategory(schedule.category);
    setSalaryPayDays((schedule.payDays || ['1', '15']).map(String));
    setEditingScheduleId(schedule.id);
    setShowSalaryForm(true);
    requestScrollToEdit();
  };

  const handleAddPayDay = () => {
    setSalaryPayDays((prev) => [...prev, '']);
  };

  const handleRemovePayDay = (index) => {
    setSalaryPayDays((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleUpdatePayDay = (index, value) => {
    setSalaryPayDays((prev) => prev.map((day, i) => (i === index ? value.replace(/[^0-9]/g, '') : day)));
  };

  const handleSaveSalarySchedule = () => {
    const numAmount = parseFloat(salaryAmount);
    if (!salaryAmount || Number.isNaN(numAmount) || numAmount <= 0) {
      showAlert('Invalid Amount', 'Please enter a valid paycheck amount');
      return;
    }

    const payDays = parsePayDays(salaryPayDays);
    if (payDays.length === 0) {
      showAlert('Invalid Pay Days', 'Add at least one pay day between 1 and 31');
      return;
    }

    const scheduleData = {
      category: salaryCategory.trim() || 'Salary',
      amount: numAmount,
      payDays,
    };

    let schedule;
    if (editingScheduleId) {
      updateIncomeSchedule(editingScheduleId, scheduleData);
      schedule = { id: editingScheduleId, ...scheduleData };
    } else {
      schedule = addIncomeSchedule(scheduleData);
    }

    syncScheduledIncome(schedule);
    resetSalaryForm();
    setShowSalaryForm(false);
  };

  const handleDeleteSalarySchedule = () => {
    if (!primarySalarySchedule) return;

    confirmDelete(
      'Delete Salary Schedule',
      'This removes your schedule and its scheduled paycheck entries.',
      () => {
        removeScheduledIncome(primarySalarySchedule.id);
        deleteIncomeSchedule(primarySalarySchedule.id);
        resetSalaryForm();
        setShowSalaryForm(true);
      }
    );
  };

  const handleSyncPaychecks = () => {
    if (!primarySalarySchedule) return;
    syncScheduledIncome(primarySalarySchedule);
    showAlert('Paychecks Synced', "This month's scheduled paychecks are up to date.");
  };

  // Subscription handlers
  const buildSubscriptionDueFields = (frequency, dueDay, dueMonth, dueDayOfWeek) => {
    if (frequency === 'monthly' || frequency === 'yearly') {
      const parsedDueDay = parseDueDay(dueDay);
      if (!parsedDueDay) return null;
      const fields = { dueDay: parsedDueDay };
      if (frequency === 'yearly') {
        const parsedDueMonth = parseDueMonth(dueMonth);
        if (!parsedDueMonth) return null;
        fields.dueMonth = parsedDueMonth;
      }
      return fields;
    }
    if (frequency === 'weekly') {
      const day = parseInt(dueDayOfWeek, 10);
      if (Number.isNaN(day) || day < 0 || day > 6) return null;
      return { dueDayOfWeek: day };
    }
    if (frequency === 'biweekly') {
      return {};
    }
    return {};
  };

  const resetSubscriptionForm = () => {
    setSubscriptionAmount('');
    setSubscriptionName('');
    setSubscriptionCategory(null);
    setSubscriptionFrequency('monthly');
    setSubscriptionDueDay('1');
    setSubscriptionDueMonth('1');
    setSubscriptionDueDayOfWeek('1');
  };

  const handleAddSubscription = () => {
    const numAmount = Number(subscriptionAmount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      showAlert('Invalid Amount', 'Please enter a valid amount');
      return;
    }
    if (!subscriptionName.trim()) {
      showAlert('Invalid Name', 'Please enter a fixed cost name');
      return;
    }

    if (!subscriptionCategory) {
      showAlert('Choose a category', 'Select a category such as Rent or Utilities.');
      return;
    }

    const dueFields = buildSubscriptionDueFields(
      subscriptionFrequency,
      subscriptionDueDay,
      subscriptionDueMonth,
      subscriptionDueDayOfWeek
    );
    if (dueFields === null) {
      showAlert('Invalid Due Date', 'Please enter a valid due day or month');
      return;
    }

    addSubscription({
      name: subscriptionName.trim(),
      amount: numAmount,
      category: subscriptionCategory,
      frequency: subscriptionFrequency,
      ...dueFields,
    });

    resetSubscriptionForm();
  };

  const handleEditSubscription = (subscription) => {
    setEditingSubscriptionId(subscription.id);
    setEditSubscriptionAmount(subscription.amount.toString());
    setEditSubscriptionCategory(subscription.category);
    setEditSubscriptionName(subscription.name);
    setEditSubscriptionFrequency(subscription.frequency);
    setEditSubscriptionDueDay(String(subscription.dueDay ?? 1));
    setEditSubscriptionDueMonth(String(subscription.dueMonth ?? 1));
    setEditSubscriptionDueDayOfWeek(String(subscription.dueDayOfWeek ?? 1));
    requestScrollToEdit();
  };

  const handleCancelEditSubscription = () => {
    setEditingSubscriptionId(null);
    setEditSubscriptionAmount('');
    setEditSubscriptionCategory('Eating Out(Solo)');
    setEditSubscriptionName('');
    setEditSubscriptionFrequency('monthly');
    setEditSubscriptionDueDay('1');
    setEditSubscriptionDueMonth('1');
    setEditSubscriptionDueDayOfWeek('1');
  };

  const handleSaveEditSubscription = () => {
    const numAmount = Number(editSubscriptionAmount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      showAlert('Invalid Amount', 'Please enter a valid amount');
      return;
    }
    if (!editSubscriptionName.trim()) {
      showAlert('Invalid Name', 'Please enter a fixed cost name');
      return;
    }

    const dueFields = buildSubscriptionDueFields(
      editSubscriptionFrequency,
      editSubscriptionDueDay,
      editSubscriptionDueMonth,
      editSubscriptionDueDayOfWeek
    );
    if (dueFields === null) {
      showAlert('Invalid Due Date', 'Please enter a valid due day or month');
      return;
    }

    updateSubscription(editingSubscriptionId, {
      name: editSubscriptionName.trim(),
      amount: numAmount,
      category: editSubscriptionCategory,
      frequency: editSubscriptionFrequency,
      ...dueFields,
    });

    handleCancelEditSubscription();
  };

  const handleDeleteSubscription = (id) => {
    confirmDelete('Delete Fixed Cost', 'Are you sure?', () => deleteSubscription(id));
  };

  // Budget handlers
  const buildBudgetPayload = (type, name, categories, amount, period, periodKey, recurring) => {
    const resolvedName =
      type === BUDGET_TYPE_OVERALL
        ? 'Overall Spending'
        : type === BUDGET_TYPE_CATEGORY
          ? categories[0]
          : name.trim();

    if (!resolvedName) {
      showAlert('Missing Name', 'Please enter a budget name');
      return null;
    }

    if (categories.length === 0) {
      showAlert('Missing Categories', 'Please select at least one category');
      return null;
    }

    return {
      name: resolvedName,
      budgetType: type,
      categories:
        type === BUDGET_TYPE_OVERALL ? [...DEFAULT_OVERALL_CATEGORIES] : [...categories],
      amount,
      period,
      periodKey,
      isRecurring: recurring,
      category: type === BUDGET_TYPE_OVERALL ? 'Overall' : categories[0],
    };
  };

  const toggleBudgetCategory = (category, selected, setSelected) => {
    if (selected.includes(category)) {
      setSelected(selected.filter((cat) => cat !== category));
    } else {
      setSelected([...selected, category]);
    }
  };

  const handleAddBudget = () => {
    const numAmount = parseFloat(budgetAmount);
    if (!budgetAmount || isNaN(numAmount) || numAmount <= 0) {
      showAlert('Invalid Amount', 'Please enter a valid budget amount');
      return;
    }

    const periodKey = isRecurring ? 'recurring' : getPeriodKey(budgetPeriod, selectedPeriodDate);
    const payload = buildBudgetPayload(
      budgetType,
      budgetName,
      budgetCategories,
      numAmount,
      budgetPeriod,
      periodKey,
      isRecurring
    );
    if (!payload) return;

    addBudget(payload);

    setBudgetAmount('');
    setBudgetType(BUDGET_TYPE_CATEGORY);
    setBudgetName('');
    setBudgetCategories(['Eating Out(Solo)']);
    setBudgetPeriod('month');
    setSelectedPeriodDate(new Date());
    setIsRecurring(false);
  };

  const handleEditBudget = (budget) => {
    setEditingBudgetId(budget.id);
    setEditBudgetAmount(budget.amount.toString());
    setEditBudgetType(getBudgetType(budget));
    setEditBudgetName(getBudgetName(budget));
    setEditBudgetCategories(budget.categories?.length ? [...budget.categories] : [budget.category].filter(Boolean));
    setEditBudgetPeriod(budget.period);
    setEditIsRecurring(budget.isRecurring || false);
    if (budget.isRecurring) {
      setEditPeriodDate(new Date());
    } else if (budget.period === 'week') {
      const [yearStr, weekStr] = budget.periodKey.split('-W');
      const year = parseInt(yearStr);
      const weekNumber = parseInt(weekStr);
      const jan1 = new Date(year, 0, 1);
      const jan1Day = jan1.getDay();
      const jan1MondayBased = (jan1Day + 6) % 7;
      const daysToFirstMonday = jan1MondayBased === 0 ? 0 : 7 - jan1MondayBased;
      const firstMonday = new Date(year, 0, 1 + daysToFirstMonday);
      firstMonday.setHours(0, 0, 0, 0);
      const weekStart = new Date(firstMonday);
      weekStart.setDate(weekStart.getDate() + (weekNumber - 1) * 7);
      setEditPeriodDate(weekStart);
    } else if (budget.period === 'month') {
      const [year, month] = budget.periodKey.split('-');
      setEditPeriodDate(new Date(year, parseInt(month) - 1, 1));
    } else if (budget.period === BUDGET_PERIOD_BIWEEKLY) {
      const parsed = parseBiweeklyPeriodKey(budget.periodKey);
      setEditPeriodDate(parsed?.startDate || new Date());
    } else {
      setEditPeriodDate(new Date(parseInt(budget.periodKey), 0, 1));
    }
    requestScrollToEdit();
  };

  const handleCancelEditBudget = () => {
    setEditingBudgetId(null);
    setEditBudgetAmount('');
    setEditBudgetType(BUDGET_TYPE_CATEGORY);
    setEditBudgetName('');
    setEditBudgetCategories(['Eating Out(Solo)']);
    setEditBudgetPeriod('month');
    setEditPeriodDate(new Date());
    setEditIsRecurring(false);
  };

  const handleSaveEditBudget = () => {
    const numAmount = parseFloat(editBudgetAmount);
    if (!editBudgetAmount || isNaN(numAmount) || numAmount <= 0) {
      showAlert('Invalid Amount', 'Please enter a valid budget amount');
      return;
    }

    const periodKey = editIsRecurring ? 'recurring' : getPeriodKey(editBudgetPeriod, editPeriodDate);
    const payload = buildBudgetPayload(
      editBudgetType,
      editBudgetName,
      editBudgetCategories,
      numAmount,
      editBudgetPeriod,
      periodKey,
      editIsRecurring
    );
    if (!payload) return;

    updateBudget(editingBudgetId, payload);
    handleCancelEditBudget();
  };

  const handleDeleteBudget = (id) => {
    confirmDelete('Delete Budget', 'Are you sure?', () => deleteBudget(id));
  };

  const formatDateDisplay = (date) => {
    if (!date) return 'Today';
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dateToCheck = new Date(date);
    dateToCheck.setHours(0, 0, 0, 0);
    if (dateToCheck.getTime() === today.getTime()) {
      return 'Today';
    }
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const renderExpensesView = () => (
    <>
      <HeroCard>
        <Text style={styles.heroLabel}>New expense</Text>
        <View style={styles.heroAmountRow}>
          <Text style={styles.heroCurrency}>$</Text>
          <TextInput
            style={styles.heroInput}
            value={amount}
            onChangeText={setAmount}
            accessibilityLabel="Expense amount"
            placeholder="0.00"
            placeholderTextColor="rgba(255, 255, 255, 0.5)"
            keyboardType="decimal-pad"
          />
        </View>
      </HeroCard>

      <Text style={styles.sectionTitle}>Choose a category</Text>
      <View style={styles.categoryGrid}>
        {quickCategories.map((cat) => {
          const isSelected = cat === category;
          return (
            <TouchableOpacity
              key={cat}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              style={[styles.categoryTile, isSelected && styles.categoryTileActive]}
              onPress={() => setCategory(cat)}>
              <CategoryIcon category={cat} size={36} />
              <Text
                numberOfLines={2}
                style={[styles.categoryTileText, isSelected && styles.categoryTileTextActive]}>
                {cat}
              </Text>
            </TouchableOpacity>
          );
        })}
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="More categories"
          style={styles.categoryTile}
          onPress={() => setShowCategoryDropdown(true)}>
          <View style={styles.moreIcon}>
            <Feather name="grid" size={17} color={COLORS.accent} />
          </View>
          <Text style={styles.categoryTileText}>More</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.form}>
        <CategoryPicker
          visible={showCategoryDropdown}
          selectedCategory={category}
          onSelect={setCategory}
          onClose={() => setShowCategoryDropdown(false)}
        />

        <Text style={styles.label}>Place of Purchase (Optional)</Text>
        <TextInput
          style={styles.input}
          value={place}
          onChangeText={setPlace}
          placeholder="e.g., Walmart, Amazon, Gas Station"
          autoCapitalize="words"
        />

        <Text style={styles.label}>Date (Optional)</Text>
        <View style={styles.dateSection}>
          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => setShowDatePicker(true)}>
            <Text style={styles.dateButtonText}>
              {selectedDate ? formatDateDisplay(selectedDate) : 'Today'}
            </Text>
          </TouchableOpacity>
          {selectedDate && (
            <TouchableOpacity
              style={styles.clearDateButton}
              onPress={() => setSelectedDate(null)}>
              <Text style={styles.clearDateText}>Clear</Text>
            </TouchableOpacity>
          )}
        </View>
        <DatePickerPanel
          visible={showDatePicker}
          value={selectedDate || new Date()}
          onChange={setSelectedDate}
          onClose={() => setShowDatePicker(false)}
          maximumDate={new Date()}
        />

        <Text style={styles.label}>Description (Optional)</Text>
        <TextInput
          style={styles.input}
          value={description}
          onChangeText={setDescription}
          placeholder="e.g., Lunch with team, Birthday gift, etc."
          multiline
          numberOfLines={3}
        />

        <TouchableOpacity style={styles.addButton} onPress={handleAddExpense}>
          <Text style={styles.addButtonText}>Add Expense</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.listHeader}>
        <Text style={styles.listTitle}>Recent Expenses</Text>
      </View>

      <View style={styles.list}>
        {expenses.length === 0 ? (
          <Text style={styles.emptyText}>No expenses yet. Add one above!</Text>
        ) : (
          expenses
            .slice()
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .map((expense) => (
              <View key={expense.id}>
                {editingId === expense.id ? (
                  <View style={styles.editForm} ref={editFormRef} collapsable={false}>
                    <Text style={styles.editFormTitle}>Edit Expense</Text>
                    
                    <Text style={styles.label}>Amount</Text>
                    <TextInput
                      style={styles.input}
                      value={editAmount}
                      onChangeText={setEditAmount}
                      placeholder="0.00"
                      keyboardType="decimal-pad"
                    />

                    <Text style={styles.label}>Category</Text>
                    <TouchableOpacity
                      style={styles.dropdownButton}
                      onPress={() => setShowEditCategoryDropdown(true)}>
                      <Text style={[styles.dropdownButtonText, { color: editCategory ? COLORS.black : COLORS.gray }]}>
                        {editCategory || 'Select Category'}
                      </Text>
                      <View
                        style={[
                          styles.categoryColorIndicator,
                          { backgroundColor: CATEGORY_COLORS[editCategory] || COLORS.gray },
                        ]}
                      />
                    </TouchableOpacity>

                    <CategoryPicker
                      visible={showEditCategoryDropdown}
                      selectedCategory={editCategory}
                      onSelect={setEditCategory}
                      onClose={() => setShowEditCategoryDropdown(false)}
                    />

                    <Text style={styles.label}>Place of Purchase (Optional)</Text>
                    <TextInput
                      style={styles.input}
                      value={editPlace}
                      onChangeText={setEditPlace}
                      placeholder="e.g., Walmart, Amazon, Gas Station"
                      autoCapitalize="words"
                    />

                    <Text style={styles.label}>Date (Optional)</Text>
                    <View style={styles.dateSection}>
                      <TouchableOpacity
                        style={styles.dateButton}
                        onPress={() => setShowEditDatePicker(true)}>
                        <Text style={styles.dateButtonText}>
                          {editDate ? formatDateDisplay(editDate) : 'Today'}
                        </Text>
                      </TouchableOpacity>
                      {editDate && (
                        <TouchableOpacity
                          style={styles.clearDateButton}
                          onPress={() => setEditDate(null)}>
                          <Text style={styles.clearDateText}>Clear</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                    <DatePickerPanel
                      visible={showEditDatePicker}
                      value={editDate || new Date()}
                      onChange={setEditDate}
                      onClose={() => setShowEditDatePicker(false)}
                      maximumDate={new Date()}
                    />

                    <Text style={styles.label}>Description (Optional)</Text>
                    <TextInput
                      style={styles.input}
                      value={editDescription}
                      onChangeText={setEditDescription}
                      placeholder="e.g., Lunch with team, Birthday gift, etc."
                      multiline
                      numberOfLines={3}
                    />

                    <View style={styles.editButtons}>
                      <TouchableOpacity style={styles.cancelButton} onPress={handleCancelEdit}>
                        <Text style={styles.cancelButtonText}>Cancel</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.saveButton} onPress={handleSaveEdit}>
                        <Text style={styles.saveButtonText}>Save</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  <View style={styles.expenseItem}>
                    <View style={styles.expenseInfo}>
                      <Text style={styles.expenseCategory}>{expense.category}</Text>
                      {expense.place && (
                        <Text style={styles.expensePlace}>{expense.place}</Text>
                      )}
                      {expense.description && (
                        <Text style={styles.expenseDescription}>{expense.description}</Text>
                      )}
                      <Text style={styles.expenseDate}>{formatDate(expense.date)}</Text>
                    </View>
                    <View style={styles.expenseRight}>
                      <Text style={styles.expenseAmount}>{formatMoney(expense.amount)}</Text>
                      <View style={styles.expenseActions}>
                        <TouchableOpacity onPress={() => handleEdit(expense)}>
                          <Text style={styles.editButton}>Edit</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => handleDeleteExpense(expense.id)}>
                          <Text style={styles.deleteButton}>Delete</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                )}
              </View>
            ))
        )}
      </View>
    </>
  );

  const renderIncomeView = () => (
    <>
      <View
        style={styles.form}
        ref={editingScheduleId ? editFormRef : undefined}
        collapsable={false}>
        <Text style={styles.formTitle}>Salary Schedule</Text>
        <Text style={styles.helperText}>
          Set your paycheck amount and the days of each month you get paid.
        </Text>

        {primarySalarySchedule && !showSalaryForm ? (
          <View style={styles.scheduleCard}>
            <Text style={styles.scheduleTitle}>{primarySalarySchedule.category}</Text>
            <Text style={styles.scheduleDetail}>
              {formatMoney(primarySalarySchedule.amount)} per paycheck
            </Text>
            <Text style={styles.scheduleDetail}>
              Paid on the {formatPayDayList(primarySalarySchedule.payDays || [])} of each month
            </Text>
            {upcomingPayDates.length > 0 && (
              <Text style={styles.scheduleSubdetail}>
                This month:{' '}
                {upcomingPayDates
                  .map((date) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }))
                  .join(', ')}
              </Text>
            )}
            <View style={styles.scheduleActions}>
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => populateSalaryForm(primarySalarySchedule)}>
                <Text style={styles.secondaryButtonText}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondaryButton} onPress={handleSyncPaychecks}>
                <Text style={styles.secondaryButtonText}>Sync Paychecks</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleDeleteSalarySchedule}>
                <Text style={styles.deleteButton}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <>
            <Text style={styles.label}>Paycheck Amount</Text>
            <TextInput
              style={styles.input}
              value={salaryAmount}
              onChangeText={setSalaryAmount}
              placeholder="0.00"
              keyboardType="decimal-pad"
            />

            <Text style={styles.label}>Category</Text>
            <TextInput
              style={styles.input}
              value={salaryCategory}
              onChangeText={setSalaryCategory}
              placeholder="Salary"
            />

            <Text style={styles.label}>Pay Days of the Month</Text>
            <Text style={styles.helperText}>
              Enter the day number for each paycheck (e.g. 1 and 15 for twice monthly).
            </Text>

            <TouchableOpacity
              style={styles.presetButton}
              onPress={() => setSalaryPayDays(['1', '15'])}>
              <Text style={styles.presetButtonText}>Use 1st & 15th</Text>
            </TouchableOpacity>

            {salaryPayDays.map((day, index) => (
              <View key={index} style={styles.payDayRow}>
                <TextInput
                  style={[styles.input, styles.payDayInput]}
                  value={day}
                  onChangeText={(value) => handleUpdatePayDay(index, value)}
                  placeholder="Day (1-31)"
                  keyboardType="number-pad"
                  maxLength={2}
                />
                {salaryPayDays.length > 1 && (
                  <TouchableOpacity
                    style={styles.removePayDayButton}
                    onPress={() => handleRemovePayDay(index)}>
                    <Text style={styles.removePayDayText}>Remove</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))}

            <TouchableOpacity style={styles.addPayDayButton} onPress={handleAddPayDay}>
              <Text style={styles.addPayDayText}>+ Add Pay Date</Text>
            </TouchableOpacity>

            <View style={styles.editButtons}>
              {primarySalarySchedule && (
                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => {
                    resetSalaryForm();
                    setShowSalaryForm(false);
                  }}>
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[styles.saveButton, !primarySalarySchedule && { flex: 1 }]}
                onPress={handleSaveSalarySchedule}>
                <Text style={styles.saveButtonText}>
                  {editingScheduleId ? 'Update Schedule' : 'Save Schedule'}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>

      <View style={styles.form}>
        <Text style={styles.formTitle}>Other Income</Text>
        <Text style={styles.helperText}>Log one-time income like freelance or bonuses.</Text>

        <Text style={styles.label}>Amount</Text>
        <TextInput
          style={styles.input}
          value={incomeAmount}
          onChangeText={setIncomeAmount}
          placeholder="0.00"
          keyboardType="decimal-pad"
        />

        <Text style={styles.label}>Category</Text>
        <TextInput
          style={styles.input}
          value={incomeCategory}
          onChangeText={setIncomeCategory}
          placeholder="Freelance, Bonus, etc."
        />

        <TouchableOpacity style={styles.addButton} onPress={handleAddIncome}>
          <Text style={styles.addButtonText}>Add Income</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.listHeader}>
        <Text style={styles.listTitle}>Income History</Text>
        <Text style={styles.totalText}>Total: {formatMoney(income.reduce((sum, i) => sum + toNumber(i.amount), 0))}</Text>
      </View>

      <View style={styles.list}>
        {income.length === 0 ? (
          <Text style={styles.emptyText}>No income entries yet. Set up your salary or add income above.</Text>
        ) : (
          income
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .map((entry) => (
              <View key={entry.id} style={styles.incomeItem}>
                <View style={styles.incomeInfo}>
                  <View style={styles.incomeTitleRow}>
                    <Text style={styles.incomeCategory}>{entry.category}</Text>
                    {entry.scheduleId && (
                      <Text style={styles.scheduledBadge}>Scheduled</Text>
                    )}
                  </View>
                  <Text style={styles.incomeDate}>{formatDate(entry.date)}</Text>
                </View>
                <View style={styles.incomeRight}>
                  <Text style={styles.incomeAmount}>{formatMoney(entry.amount)}</Text>
                  <TouchableOpacity onPress={() => handleDeleteIncome(entry.id)}>
                    <Text style={styles.deleteButton}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
        )}
      </View>
    </>
  );

  const renderBudgetView = () => (
    <>
      {editingBudgetId === null ? (
        <View style={styles.form}>
          <Text style={styles.formTitle}>Add Budget</Text>

          <Text style={styles.label}>Amount</Text>
          <TextInput
            style={styles.input}
            value={budgetAmount}
            onChangeText={setBudgetAmount}
            placeholder="0.00"
            keyboardType="decimal-pad"
          />

          <Text style={styles.label}>Budget Type</Text>
          <View style={styles.periodContainer}>
            {[
              { key: BUDGET_TYPE_OVERALL, label: 'Overall' },
              { key: BUDGET_TYPE_GROUP, label: 'Group' },
              { key: BUDGET_TYPE_CATEGORY, label: 'Category' },
            ].map(({ key, label }) => (
              <TouchableOpacity
                key={key}
                style={[styles.periodButton, budgetType === key && styles.periodButtonActive]}
                onPress={() => {
                  setBudgetType(key);
                  if (key === BUDGET_TYPE_CATEGORY && budgetCategories.length !== 1) {
                    setBudgetCategories(['Eating Out(Solo)']);
                  }
                  if (key === BUDGET_TYPE_OVERALL) {
                    setBudgetCategories([...DEFAULT_OVERALL_CATEGORIES]);
                  }
                }}>
                <Text style={[styles.periodText, budgetType === key && styles.periodTextActive]}>
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {budgetType === BUDGET_TYPE_GROUP && (
            <>
              <Text style={styles.label}>Group Name</Text>
              <TextInput
                style={styles.input}
                value={budgetName}
                onChangeText={setBudgetName}
                placeholder="Social Life"
              />
            </>
          )}

          {budgetType === BUDGET_TYPE_OVERALL ? (
            <Text style={styles.helperText}>
              Tracks: {DEFAULT_OVERALL_CATEGORIES.join(', ')}
            </Text>
          ) : (
            <>
              <Text style={styles.label}>
                {budgetType === BUDGET_TYPE_GROUP ? 'Categories in Group' : 'Category'}
              </Text>
              <View style={styles.categoryChipContainer}>
                {getSelectableBudgetCategories().map((cat) => {
                  const selected = budgetCategories.includes(cat);
                  const categoryColor = CATEGORY_COLORS[cat] || COLORS.gray;
                  return (
                    <TouchableOpacity
                      key={cat}
                      style={[
                        styles.categoryChip,
                        selected && { backgroundColor: categoryColor + '30', borderColor: categoryColor },
                      ]}
                      onPress={() => {
                        if (budgetType === BUDGET_TYPE_CATEGORY) {
                          setBudgetCategories([cat]);
                        } else {
                          toggleBudgetCategory(cat, budgetCategories, setBudgetCategories);
                        }
                      }}>
                      <Text style={[styles.categoryChipText, selected && { fontWeight: '600' }]}>
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          )}

          <Text style={styles.label}>Period</Text>
          <View style={styles.periodContainer}>
            {BUDGET_PERIOD_OPTIONS.map(({ key, label }) => (
              <TouchableOpacity
                key={key}
                style={[
                  styles.budgetPeriodButton,
                  budgetPeriod === key && styles.periodButtonActive,
                ]}
                onPress={() => setBudgetPeriod(key)}>
                <Text style={[styles.periodText, budgetPeriod === key && styles.periodTextActive]}>
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.recurringContainer}>
            <Text style={styles.label}>Recurring Budget</Text>
            <Text style={styles.recurringDescription}>
              {getRecurringDescription(budgetPeriod)}
            </Text>
            <View style={styles.switchContainer}>
              <Switch
                value={isRecurring}
                onValueChange={setIsRecurring}
                trackColor={{ false: COLORS.lightGray, true: COLORS.accent }}
                thumbColor={isRecurring ? COLORS.white : COLORS.white}
              />
              <Text style={styles.switchLabel}>
                {isRecurring ? 'Enabled' : 'Disabled'}
              </Text>
            </View>
          </View>

          {!isRecurring && (
            <>
              <Text style={styles.label}>Select {getPeriodSelectionLabel(budgetPeriod)}</Text>
              <TouchableOpacity
                style={styles.dateButton}
                onPress={() => setShowPeriodDatePicker(true)}>
                <Text style={styles.dateButtonText}>
                  {formatSelectedPeriodDate(budgetPeriod, selectedPeriodDate)}
                </Text>
              </TouchableOpacity>
              {budgetPeriod === BUDGET_PERIOD_BIWEEKLY && (
                <Text style={styles.helperText}>
                  Pick any date in the half-month you want. Days 1–15 use the 1st–15th period; days 16+ use the 16th–end period.
                </Text>
              )}
            </>
          )}
          <DatePickerPanel
            visible={showPeriodDatePicker && !isRecurring}
            value={selectedPeriodDate}
            onChange={setSelectedPeriodDate}
            onClose={() => setShowPeriodDatePicker(false)}
            title={`Select ${getPeriodSelectionLabel(budgetPeriod)}`}
          />

          <TouchableOpacity style={styles.addButton} onPress={handleAddBudget}>
            <Text style={styles.addButtonText}>Add Budget</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.form} ref={editFormRef} collapsable={false}>
          <Text style={styles.formTitle}>Edit Budget</Text>

          <Text style={styles.label}>Amount</Text>
          <TextInput
            style={styles.input}
            value={editBudgetAmount}
            onChangeText={setEditBudgetAmount}
            placeholder="0.00"
            keyboardType="decimal-pad"
          />

          <Text style={styles.label}>Budget Type</Text>
          <View style={styles.periodContainer}>
            {[
              { key: BUDGET_TYPE_OVERALL, label: 'Overall' },
              { key: BUDGET_TYPE_GROUP, label: 'Group' },
              { key: BUDGET_TYPE_CATEGORY, label: 'Category' },
            ].map(({ key, label }) => (
              <TouchableOpacity
                key={key}
                style={[styles.periodButton, editBudgetType === key && styles.periodButtonActive]}
                onPress={() => {
                  setEditBudgetType(key);
                  if (key === BUDGET_TYPE_CATEGORY && editBudgetCategories.length !== 1) {
                    setEditBudgetCategories(['Eating Out(Solo)']);
                  }
                  if (key === BUDGET_TYPE_OVERALL) {
                    setEditBudgetCategories([...DEFAULT_OVERALL_CATEGORIES]);
                  }
                }}>
                <Text style={[styles.periodText, editBudgetType === key && styles.periodTextActive]}>
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {editBudgetType === BUDGET_TYPE_GROUP && (
            <>
              <Text style={styles.label}>Group Name</Text>
              <TextInput
                style={styles.input}
                value={editBudgetName}
                onChangeText={setEditBudgetName}
                placeholder="Social Life"
              />
            </>
          )}

          {editBudgetType === BUDGET_TYPE_OVERALL ? (
            <Text style={styles.helperText}>
              Tracks: {DEFAULT_OVERALL_CATEGORIES.join(', ')}
            </Text>
          ) : (
            <>
              <Text style={styles.label}>
                {editBudgetType === BUDGET_TYPE_GROUP ? 'Categories in Group' : 'Category'}
              </Text>
              <View style={styles.categoryChipContainer}>
                {getSelectableBudgetCategories().map((cat) => {
                  const selected = editBudgetCategories.includes(cat);
                  const categoryColor = CATEGORY_COLORS[cat] || COLORS.gray;
                  return (
                    <TouchableOpacity
                      key={cat}
                      style={[
                        styles.categoryChip,
                        selected && { backgroundColor: categoryColor + '30', borderColor: categoryColor },
                      ]}
                      onPress={() => {
                        if (editBudgetType === BUDGET_TYPE_CATEGORY) {
                          setEditBudgetCategories([cat]);
                        } else {
                          toggleBudgetCategory(cat, editBudgetCategories, setEditBudgetCategories);
                        }
                      }}>
                      <Text style={[styles.categoryChipText, selected && { fontWeight: '600' }]}>
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          )}

          <Text style={styles.label}>Period</Text>
          <View style={styles.periodContainer}>
            {BUDGET_PERIOD_OPTIONS.map(({ key, label }) => (
              <TouchableOpacity
                key={key}
                style={[
                  styles.budgetPeriodButton,
                  editBudgetPeriod === key && styles.periodButtonActive,
                ]}
                onPress={() => setEditBudgetPeriod(key)}>
                <Text style={[styles.periodText, editBudgetPeriod === key && styles.periodTextActive]}>
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.recurringContainer}>
            <Text style={styles.label}>Recurring Budget</Text>
            <Text style={styles.recurringDescription}>
              {getRecurringDescription(editBudgetPeriod)}
            </Text>
            <View style={styles.switchContainer}>
              <Switch
                value={editIsRecurring}
                onValueChange={setEditIsRecurring}
                trackColor={{ false: COLORS.lightGray, true: COLORS.accent }}
                thumbColor={editIsRecurring ? COLORS.white : COLORS.white}
              />
              <Text style={styles.switchLabel}>
                {editIsRecurring ? 'Enabled' : 'Disabled'}
              </Text>
            </View>
          </View>

          {!editIsRecurring && (
            <>
              <Text style={styles.label}>Select {getPeriodSelectionLabel(editBudgetPeriod)}</Text>
              <TouchableOpacity
                style={styles.dateButton}
                onPress={() => setShowEditPeriodDatePicker(true)}>
                <Text style={styles.dateButtonText}>
                  {formatSelectedPeriodDate(editBudgetPeriod, editPeriodDate)}
                </Text>
              </TouchableOpacity>
              {editBudgetPeriod === BUDGET_PERIOD_BIWEEKLY && (
                <Text style={styles.helperText}>
                  Pick any date in the half-month you want. Days 1–15 use the 1st–15th period; days 16+ use the 16th–end period.
                </Text>
              )}
            </>
          )}
          <DatePickerPanel
            visible={showEditPeriodDatePicker && !editIsRecurring}
            value={editPeriodDate}
            onChange={setEditPeriodDate}
            onClose={() => setShowEditPeriodDatePicker(false)}
            title={`Select ${getPeriodSelectionLabel(editBudgetPeriod)}`}
          />

          <View style={styles.editButtons}>
            <TouchableOpacity style={styles.cancelButton} onPress={handleCancelEditBudget}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveButton} onPress={handleSaveEditBudget}>
              <Text style={styles.saveButtonText}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Your Budgets</Text>
        {budgetsWithSpending.length === 0 ? (
          <Text style={styles.emptyText}>No budgets yet. Add one above!</Text>
        ) : (
          budgetsWithSpending.map((budget) => {
            return (
              <View key={budget.id} style={styles.budgetCard}>
                <View style={styles.budgetHeader}>
                  <View style={styles.budgetHeaderInfo}>
                    <Text style={styles.budgetCategory}>
                      {getBudgetName(budget)}
                    </Text>
                    <Text style={styles.budgetPeriod}>{formatPeriod(budget)}</Text>
                    {getBudgetType(budget) === BUDGET_TYPE_GROUP && budget.categories?.length > 0 && (
                      <Text style={styles.budgetCategories} numberOfLines={2}>
                        {budget.categories.join(', ')}
                      </Text>
                    )}
                    {getBudgetType(budget) === BUDGET_TYPE_OVERALL && (
                      <Text style={styles.budgetCategories}>Lifestyle spending</Text>
                    )}
                  </View>
                  <View style={styles.budgetActions}>
                    <TouchableOpacity onPress={() => handleEditBudget(budget)}>
                      <Text style={styles.editButton}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleDeleteBudget(budget.id)}>
                      <Text style={styles.deleteButton}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                </View>
                <View style={styles.budgetAmounts}>
                  <Text style={styles.budgetSpent}>
                    Spent: {formatMoney(budget.spending)}
                  </Text>
                  <Text style={styles.budgetTotal}>
                    Budget: {formatMoney(budget.amount)}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </View>

      <View style={styles.section}>
        <TouchableOpacity
          style={styles.goToGraphsButton}
          onPress={() => router.push('/(tabs)/graphs')}>
          <Text style={styles.goToGraphsButtonText}>Go to Insights</Text>
        </TouchableOpacity>
      </View>
    </>
  );

  const renderSubscriptionDueFields = (
    frequency,
    dueDay,
    setDueDay,
    dueMonth,
    setDueMonth,
    dueDayOfWeek,
    setDueDayOfWeek
  ) => {
    if (frequency === 'daily') {
      return (
        <Text style={styles.helperText}>Daily fixed costs are due every day.</Text>
      );
    }

    if (frequency === 'biweekly') {
      return (
        <Text style={styles.helperText}>
          Due on the 1st and 16th of each month (matches bi-weekly budget periods).
        </Text>
      );
    }

    if (frequency === 'weekly') {
      return (
        <>
          <Text style={styles.label}>Due Day of Week</Text>
          <View style={styles.periodSelector}>
            {[
              { label: 'Sun', value: '0' },
              { label: 'Mon', value: '1' },
              { label: 'Tue', value: '2' },
              { label: 'Wed', value: '3' },
              { label: 'Thu', value: '4' },
              { label: 'Fri', value: '5' },
              { label: 'Sat', value: '6' },
            ].map((day) => (
              <TouchableOpacity
                key={day.value}
                style={[
                  styles.periodButton,
                  dueDayOfWeek === day.value && styles.periodButtonActive,
                ]}
                onPress={() => setDueDayOfWeek(day.value)}>
                <Text
                  style={[
                    styles.periodText,
                    dueDayOfWeek === day.value && styles.periodTextActive,
                  ]}>
                  {day.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      );
    }

    if (frequency === 'yearly') {
      return (
        <>
          <Text style={styles.label}>Due Month</Text>
          <TextInput
            style={styles.input}
            value={dueMonth}
            onChangeText={(value) => setDueMonth(value.replace(/[^0-9]/g, ''))}
            placeholder="1-12"
            keyboardType="number-pad"
            maxLength={2}
          />
          <Text style={styles.label}>Due Day</Text>
          <TextInput
            style={styles.input}
            value={dueDay}
            onChangeText={(value) => setDueDay(value.replace(/[^0-9]/g, ''))}
            placeholder="1-31"
            keyboardType="number-pad"
            maxLength={2}
          />
        </>
      );
    }

    return (
      <>
        <Text style={styles.label}>Due Day of Month</Text>
        <Text style={styles.helperText}>
          Enter the day each month this is due (e.g. 1 for rent on the 1st).
        </Text>
        <TextInput
          style={styles.input}
          value={dueDay}
          onChangeText={(value) => setDueDay(value.replace(/[^0-9]/g, ''))}
          placeholder="1-31"
          keyboardType="number-pad"
          maxLength={2}
        />
      </>
    );
  };

  const renderSubscriptionsView = () => (
    <>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Scheduled payments</Text>
        {subscriptions.length === 0 ? (
          <Text style={styles.emptyText}>Add a fixed cost below to track rent, utilities, or another recurring payment.</Text>
        ) : (
          subscriptions.map((subscription) => (
            <View key={subscription.id} style={styles.budgetCard}>
              <View style={styles.budgetHeader}>
                <View style={styles.subscriptionInfo}>
                  <Text style={styles.budgetCategory}>{subscription.name}</Text>
                  <Text style={styles.budgetPeriod}>
                    {subscription.category}
                  </Text>
                  <Text style={styles.subscriptionDueRule}>
                    {formatSubscriptionDueRule(subscription)}
                  </Text>
                </View>
                <View style={styles.budgetActions}>
                  <TouchableOpacity onPress={() => handleEditSubscription(subscription)}>
                    <Text style={styles.editButton}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDeleteSubscription(subscription.id)}>
                    <Text style={styles.deleteButton}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>
              <View style={styles.budgetAmounts}>
                <Text style={styles.budgetTotal}>
                  {formatMoney(subscription.amount)} per payment
                </Text>
              </View>
              <FixedPayment
                key={subscription.frequency}
                subscription={subscription}
                transactions={transactions}
                isLoading={transactionsLoading}
                onSave={saveFixedPayment}
              />
            </View>
          ))
        )}
      </View>
      {editingSubscriptionId === null ? (
        <View style={styles.form}>
          <Text style={styles.formTitle}>Add Fixed Cost</Text>

          <Text style={styles.label}>Name</Text>
          <TextInput
            style={styles.input}
            value={subscriptionName}
            onChangeText={setSubscriptionName}
            placeholder="e.g., Rent, Netflix, Gym, Internet"
          />

          <Text style={styles.label}>Amount</Text>
          <TextInput
            style={styles.input}
            value={subscriptionAmount}
            onChangeText={setSubscriptionAmount}
            placeholder="0.00"
            keyboardType="decimal-pad"
          />

          <Text style={styles.label}>Category</Text>
          <TouchableOpacity
            style={styles.dropdownButton}
            onPress={() => setShowSubscriptionCategoryDropdown(true)}>
            <Text style={[styles.dropdownButtonText, { color: subscriptionCategory ? COLORS.black : COLORS.gray }]}>
              {subscriptionCategory || 'Select Category'}
            </Text>
            <View
              style={[
                styles.categoryColorIndicator,
                { backgroundColor: CATEGORY_COLORS[subscriptionCategory] || COLORS.gray },
              ]}
            />
          </TouchableOpacity>

          <CategoryPicker
            visible={showSubscriptionCategoryDropdown}
            selectedCategory={subscriptionCategory}
            onSelect={setSubscriptionCategory}
            onClose={() => setShowSubscriptionCategoryDropdown(false)}
          />

          <Text style={styles.label}>Frequency</Text>
          <View style={styles.fixedCostFrequencyContainer}>
            {FIXED_COST_FREQUENCIES.map(({ key, label }) => (
              <TouchableOpacity
                key={key}
                style={[
                  styles.fixedCostFrequencyButton,
                  subscriptionFrequency === key && styles.periodButtonActive,
                ]}
                onPress={() => setSubscriptionFrequency(key)}>
                <Text style={[styles.periodText, subscriptionFrequency === key && styles.periodTextActive]}>
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {renderSubscriptionDueFields(
            subscriptionFrequency,
            subscriptionDueDay,
            setSubscriptionDueDay,
            subscriptionDueMonth,
            setSubscriptionDueMonth,
            subscriptionDueDayOfWeek,
            setSubscriptionDueDayOfWeek
          )}

          <TouchableOpacity style={styles.addButton} onPress={handleAddSubscription}>
            <Text style={styles.addButtonText}>Add Fixed Cost</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.form} ref={editFormRef} collapsable={false}>
          <Text style={styles.formTitle}>Edit Fixed Cost</Text>

          <Text style={styles.label}>Name</Text>
          <TextInput
            style={styles.input}
            value={editSubscriptionName}
            onChangeText={setEditSubscriptionName}
            placeholder="e.g., Rent, Netflix, Gym, Internet"
          />

          <Text style={styles.label}>Amount</Text>
          <TextInput
            style={styles.input}
            value={editSubscriptionAmount}
            onChangeText={setEditSubscriptionAmount}
            placeholder="0.00"
            keyboardType="decimal-pad"
          />

          <Text style={styles.label}>Category</Text>
          <TouchableOpacity
            style={styles.dropdownButton}
            onPress={() => setShowEditSubscriptionCategoryDropdown(true)}>
            <Text style={[styles.dropdownButtonText, { color: editSubscriptionCategory ? COLORS.black : COLORS.gray }]}>
              {editSubscriptionCategory || 'Select Category'}
            </Text>
            <View
              style={[
                styles.categoryColorIndicator,
                { backgroundColor: CATEGORY_COLORS[editSubscriptionCategory] || COLORS.gray },
              ]}
            />
          </TouchableOpacity>

          <CategoryPicker
            visible={showEditSubscriptionCategoryDropdown}
            selectedCategory={editSubscriptionCategory}
            onSelect={setEditSubscriptionCategory}
            onClose={() => setShowEditSubscriptionCategoryDropdown(false)}
          />

          <Text style={styles.label}>Frequency</Text>
          <View style={styles.fixedCostFrequencyContainer}>
            {FIXED_COST_FREQUENCIES.map(({ key, label }) => (
              <TouchableOpacity
                key={key}
                style={[
                  styles.fixedCostFrequencyButton,
                  editSubscriptionFrequency === key && styles.periodButtonActive,
                ]}
                onPress={() => setEditSubscriptionFrequency(key)}>
                <Text style={[styles.periodText, editSubscriptionFrequency === key && styles.periodTextActive]}>
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {renderSubscriptionDueFields(
            editSubscriptionFrequency,
            editSubscriptionDueDay,
            setEditSubscriptionDueDay,
            editSubscriptionDueMonth,
            setEditSubscriptionDueMonth,
            editSubscriptionDueDayOfWeek,
            setEditSubscriptionDueDayOfWeek
          )}

          <View style={styles.editButtons}>
            <TouchableOpacity style={styles.cancelButton} onPress={handleCancelEditSubscription}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveButton} onPress={handleSaveEditSubscription}>
              <Text style={styles.saveButtonText}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

    </>
  );

  return (
    <View style={styles.container}>
      <ScreenHeader title={activeView.title}>
        <View style={styles.viewChips}>
          <FilterChips
            options={VIEWS}
            value={viewMode}
            onChange={(key) => router.setParams({ view: key })}
          />
        </View>
      </ScreenHeader>

      <ScrollView ref={scrollViewRef} style={styles.content} contentContainerStyle={SCREEN_CONTENT} keyboardShouldPersistTaps="handled">
        <View ref={contentRef} collapsable={false}>
          {viewMode === 'expenses' && (
            <BudgetHealthWidget health={budgetHealth} />
          )}
          {viewMode === 'expenses' && renderExpensesView()}
          {viewMode === 'subscriptions' && renderSubscriptionsView()}
          {viewMode === 'income' && renderIncomeView()}
          {viewMode === 'budget' && renderBudgetView()}
        </View>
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
  viewChips: {
    marginTop: 12,
  },
  heroLabel: {
    fontSize: 13,
    color: COLORS.onPrimaryMuted,
    marginBottom: 12,
  },
  heroAmountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.25)',
  },
  heroCurrency: {
    fontFamily: FONTS.display,
    fontSize: 28,
    color: COLORS.onPrimaryAccent,
  },
  heroInput: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 8,
    fontFamily: FONTS.display,
    fontSize: 38,
    color: COLORS.white,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  categoryTile: {
    flexGrow: 1,
    flexBasis: '22%',
    minHeight: 92,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 4,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: COLORS.tileBackground,
  },
  categoryTileActive: {
    borderColor: COLORS.accent,
    backgroundColor: COLORS.accentLight,
  },
  categoryTileText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.gray,
    textAlign: 'center',
  },
  categoryTileTextActive: {
    color: COLORS.accentDark,
  },
  moreIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.accentLight,
  },
  form: {
    backgroundColor: COLORS.tileBackground,
    borderRadius: 24,
    padding: 20,
    marginBottom: 10,
  },
  formTitle: {
    fontFamily: FONTS.display,
    fontSize: 19,
    color: COLORS.black,
    marginBottom: 16,
  },
  helperText: {
    fontSize: 13,
    color: COLORS.gray,
    marginBottom: 12,
    lineHeight: 18,
  },
  scheduleCard: {
    backgroundColor: COLORS.tileBackground,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    borderRadius: 16,
    padding: 16,
  },
  scheduleTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.black,
    marginBottom: 6,
  },
  scheduleDetail: {
    fontSize: 15,
    color: COLORS.darkGray,
    marginBottom: 4,
  },
  scheduleSubdetail: {
    fontSize: 13,
    color: COLORS.gray,
    marginTop: 8,
    marginBottom: 12,
  },
  scheduleActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
    marginTop: 8,
  },
  secondaryButton: {
    backgroundColor: COLORS.accentLight,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.accentLight,
  },
  secondaryButtonText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  presetButton: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.lightGray,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    marginBottom: 12,
  },
  presetButtonText: {
    color: COLORS.gray,
    fontSize: 13,
    fontWeight: '600',
  },
  payDayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  payDayInput: {
    flex: 1,
    marginBottom: 0,
  },
  removePayDayButton: {
    paddingVertical: 8,
  },
  removePayDayText: {
    color: COLORS.gray,
    fontSize: 14,
  },
  addPayDayButton: {
    alignSelf: 'flex-start',
    marginBottom: 16,
  },
  addPayDayText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  incomeTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  scheduledBadge: {
    fontSize: 11,
    color: COLORS.accentDark,
    backgroundColor: COLORS.accentLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
  },
  subscriptionInfo: {
    flex: 1,
    paddingRight: 12,
  },
  subscriptionDueRule: {
    fontSize: 13,
    color: COLORS.gray,
    marginTop: 4,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    color: COLORS.black,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    borderRadius: 16,
    padding: 12,
    fontSize: 16,
    marginBottom: 20,
    backgroundColor: COLORS.offWhite,
  },
  dropdownButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    borderRadius: 16,
    padding: 12,
    marginBottom: 20,
    backgroundColor: COLORS.offWhite,
  },
  dropdownButtonText: {
    fontSize: 16,
    flex: 1,
  },
  categoryColorIndicator: {
    width: 20,
    height: 20,
    borderRadius: 12,
    marginLeft: 8,
  },
  dateSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 20,
  },
  dateButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    borderRadius: 16,
    padding: 12,
    backgroundColor: COLORS.offWhite,
  },
  dateButtonText: {
    fontSize: 16,
    color: COLORS.black,
  },
  clearDateButton: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: COLORS.offWhite,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  clearDateText: {
    fontSize: 14,
    color: COLORS.gray,
    fontWeight: '600',
  },
  addButton: {
    backgroundColor: COLORS.primary,
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  addButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  listTitle: {
    fontFamily: FONTS.display,
    fontSize: 19,
    color: COLORS.black,
  },
  totalText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.income,
  },
  list: {
    backgroundColor: COLORS.tileBackground,
    borderRadius: 24,
    overflow: 'hidden',
    marginBottom: 20,
  },
  expenseItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.tileBackground,
    padding: 16,
    marginBottom: 1,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  expenseInfo: {
    flex: 1,
  },
  expenseCategory: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.black,
    marginBottom: 4,
  },
  expensePlace: {
    fontSize: 14,
    color: COLORS.gray,
    marginBottom: 2,
  },
  expenseDescription: {
    fontSize: 14,
    color: COLORS.gray,
    marginBottom: 2,
  },
  expenseDate: {
    fontSize: 14,
    color: COLORS.gray,
  },
  expenseRight: {
    alignItems: 'flex-end',
  },
  expenseAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.expense,
    marginBottom: 4,
  },
  expenseActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  editButton: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.accent,
  },
  deleteButton: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.error,
  },
  editForm: {
    backgroundColor: COLORS.tileBackground,
    padding: 16,
    marginBottom: 1,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
    borderTopWidth: 2,
    borderTopColor: COLORS.primary,
  },
  editFormTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.black,
    marginBottom: 16,
  },
  editButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: COLORS.offWhite,
    padding: 12,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  cancelButtonText: {
    color: COLORS.gray,
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    flex: 1,
    backgroundColor: COLORS.primary,
    padding: 12,
    borderRadius: 16,
    alignItems: 'center',
  },
  saveButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
  emptyText: {
    textAlign: 'center',
    color: COLORS.gray,
    padding: 24,
    fontSize: 14,
    lineHeight: 20,
  },
  incomeItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.tileBackground,
    padding: 16,
    marginBottom: 1,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  incomeInfo: {
    flex: 1,
  },
  incomeCategory: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.black,
    marginBottom: 4,
  },
  incomeDate: {
    fontSize: 14,
    color: COLORS.gray,
  },
  incomeRight: {
    alignItems: 'flex-end',
  },
  incomeAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.income,
    marginBottom: 4,
  },
  section: {
    paddingVertical: 12,
  },
  sectionTitle: {
    fontFamily: FONTS.display,
    fontSize: 19,
    color: COLORS.black,
    marginBottom: 12,
  },
  budgetCard: {
    backgroundColor: COLORS.tileBackground,
    padding: 16,
    borderRadius: 24,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
  },
  budgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  budgetHeaderInfo: {
    flex: 1,
    minWidth: 0,
    paddingRight: 12,
  },
  budgetCategory: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.black,
    marginBottom: 4,
  },
  budgetPeriod: {
    fontSize: 14,
    color: COLORS.gray,
  },
  budgetCategories: {
    fontSize: 12,
    color: COLORS.gray,
    marginTop: 4,
  },
  categoryChipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  categoryChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    backgroundColor: COLORS.tileBackground,
  },
  categoryChipText: {
    fontSize: 12,
    color: COLORS.black,
  },
  budgetActions: {
    flexDirection: 'row',
    gap: 12,
    flexShrink: 0,
    alignItems: 'center',
    paddingTop: 2,
  },
  budgetAmounts: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  budgetSpent: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.black,
  },
  budgetTotal: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.gray,
  },
  goToGraphsButton: {
    backgroundColor: COLORS.primary,
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 10,
  },
  goToGraphsButtonText: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '600',
  },
  periodContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  budgetPeriodButton: {
    flexGrow: 1,
    flexBasis: '47%',
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: COLORS.lightGray,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    alignItems: 'center',
  },
  periodSelector: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  fixedCostFrequencyContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  fixedCostFrequencyButton: {
    flexGrow: 1,
    flexBasis: '30%',
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 12,
    backgroundColor: COLORS.lightGray,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    alignItems: 'center',
  },
  periodButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: COLORS.lightGray,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    minHeight: 36,
  },
  periodButtonActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  periodText: {
    fontSize: 12,
    color: COLORS.gray,
    fontWeight: '600',
  },
  periodTextActive: {
    color: COLORS.white,
  },
  recurringContainer: {
    marginBottom: 20,
  },
  recurringDescription: {
    fontSize: 12,
    color: COLORS.gray,
    marginBottom: 8,
    marginTop: 4,
  },
  switchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  switchLabel: {
    fontSize: 16,
    color: COLORS.black,
    fontWeight: '500',
  },
});
