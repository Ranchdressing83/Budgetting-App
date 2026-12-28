import { Text, TextInput } from '@/components/AppText';
import CategoryIcon from '@/components/CategoryIcon';
import CategoryPicker from '@/components/CategoryPicker';
import DatePickerPanel from '@/components/DatePickerPanel';
import FilterChips from '@/components/FilterChips';
import ScreenHeader from '@/components/ScreenHeader';
import { TransactionDayGroups } from '@/components/TransactionList';
import { useTransactions } from '@/components/TransactionsContext';
import { COLORS, SCREEN_CONTENT } from '@/constants/colors';
import { FONTS } from '@/constants/fonts';
import { confirmDelete } from '@/utils/confirmAlert';
import { formatMoney, toNumber } from '@/utils/moneyUtils';
import { matchesTransactionFilter, TRANSACTION_FILTERS } from '@/utils/overviewUtils';
import { showAlert } from '@/utils/showAlert';
import Feather from '@expo/vector-icons/Feather';
import React, { useMemo, useState } from 'react';
import { Modal, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

function getDefaultDates() {
  const to = new Date();
  const from = new Date(to.getFullYear(), to.getMonth(), 0);
  from.setDate(Math.min(to.getDate(), from.getDate()));
  return { from, to };
}

function formatDate(value) {
  return new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function sumByType(transactions, type) {
  return transactions
    .filter((t) => t.type === type)
    .reduce((sum, t) => sum + toNumber(t.amount), 0);
}

function FilterField({ label, value, icon, onPress }) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      style={styles.filterField}
      onPress={onPress}>
      <Text style={styles.filterLabel}>{label}</Text>
      <View style={styles.filterValueRow}>
        <Text style={styles.filterValue} numberOfLines={1}>{value}</Text>
        <Feather name={icon} size={15} color={COLORS.accent} />
      </View>
    </TouchableOpacity>
  );
}

export default function SearchScreen() {
  const { transactions, updateTransaction, deleteTransaction } = useTransactions();
  const [typeFilter, setTypeFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [searchCategory, setSearchCategory] = useState(null);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);

  const [defaultDates, setDefaultDates] = useState(getDefaultDates);
  const [fromDate, setFromDate] = useState(defaultDates.from);
  const [toDate, setToDate] = useState(defaultDates.to);
  const [openDatePicker, setOpenDatePicker] = useState(null); // 'from', 'to' or null

  const [editingId, setEditingId] = useState(null);
  const [editAmount, setEditAmount] = useState('');
  const [editCategory, setEditCategory] = useState('Eating Out(Solo)');
  const [editPlace, setEditPlace] = useState('');
  const [editDate, setEditDate] = useState(null);
  const [editDescription, setEditDescription] = useState('');
  const [showEditCategoryPicker, setShowEditCategoryPicker] = useState(false);
  const [showEditDatePicker, setShowEditDatePicker] = useState(false);

  const results = useMemo(() => {
    const from = new Date(fromDate);
    from.setHours(0, 0, 0, 0);
    const to = new Date(toDate);
    to.setHours(23, 59, 59, 999);
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);

    return transactions
      .filter((t) => {
        const date = new Date(t.date);
        if (date < from || date > to) return false;
        if (!matchesTransactionFilter(t, typeFilter)) return false;
        if (searchCategory && t.category !== searchCategory) return false;
        const text = [t.place, t.description, t.category].filter(Boolean).join(' ').toLowerCase();
        return words.every((word) => text.includes(word));
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [transactions, typeFilter, query, searchCategory, fromDate, toDate]);

  const moneyOut = sumByType(results, 'expense');
  const moneyIn = sumByType(results, 'income');

  const hasFilters = typeFilter !== 'all' || searchCategory || query.trim()
    || fromDate.toDateString() !== defaultDates.from.toDateString()
    || toDate.toDateString() !== defaultDates.to.toDateString();

  const clearFilters = () => {
    const dates = getDefaultDates();
    setDefaultDates(dates);
    setFromDate(dates.from);
    setToDate(dates.to);
    setTypeFilter('all');
    setSearchCategory(null);
    setQuery('');
    setOpenDatePicker(null);
  };

  const handleEdit = (transaction) => {
    setEditingId(transaction.id);
    setEditAmount(transaction.amount.toString());
    setEditCategory(transaction.category);
    setEditPlace(transaction.place || '');
    setEditDate(transaction.date ? new Date(transaction.date) : null);
    setEditDescription(transaction.description || '');
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditAmount('');
    setEditCategory('Eating Out(Solo)');
    setEditPlace('');
    setEditDate(null);
    setEditDescription('');
    setShowEditCategoryPicker(false);
    setShowEditDatePicker(false);
  };

  const handleSaveEdit = () => {
    const numAmount = Number(editAmount);
    if (!editAmount || !Number.isFinite(numAmount) || numAmount <= 0) {
      showAlert('Invalid Amount', 'Please enter a valid amount');
      return;
    }

    updateTransaction(editingId, {
      amount: numAmount,
      category: editCategory,
      place: editPlace.trim() || undefined,
      description: editDescription.trim() || undefined,
      date: (editDate || new Date()).toISOString(),
    });
    handleCancelEdit();
  };

  const handleDelete = ({ id, type }) => {
    confirmDelete(type === 'income' ? 'Delete Income' : 'Delete Expense', 'Are you sure?', () =>
      deleteTransaction(id)
    );
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="All transactions" />

      <ScrollView
        style={styles.content}
        contentContainerStyle={SCREEN_CONTENT}
        keyboardShouldPersistTaps="handled">
        <FilterChips options={TRANSACTION_FILTERS} value={typeFilter} onChange={setTypeFilter} />

        <View style={styles.searchBar}>
          <Feather name="search" size={18} color={COLORS.gray} />
          <TextInput
            style={styles.searchInput}
            value={query}
            onChangeText={setQuery}
            accessibilityLabel="Search transactions"
            placeholder="Search place, description or category"
            placeholderTextColor={COLORS.gray}
            autoCapitalize="none"
          />
          {query ? (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              hitSlop={12}
              onPress={() => setQuery('')}>
              <Feather name="x" size={18} color={COLORS.gray} />
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.filterGrid}>
          <FilterField
            label="From"
            value={formatDate(fromDate)}
            icon="calendar"
            onPress={() => setOpenDatePicker('from')}
          />
          <FilterField
            label="To"
            value={formatDate(toDate)}
            icon="calendar"
            onPress={() => setOpenDatePicker('to')}
          />
        </View>
        <DatePickerPanel
          visible={openDatePicker === 'from'}
          value={fromDate}
          onChange={setFromDate}
          onClose={() => setOpenDatePicker(null)}
          title="From date"
          maximumDate={toDate}
        />
        <DatePickerPanel
          visible={openDatePicker === 'to'}
          value={toDate}
          onChange={setToDate}
          onClose={() => setOpenDatePicker(null)}
          title="To date"
          minimumDate={fromDate}
          maximumDate={new Date()}
        />
        <View style={styles.filterGrid}>
          <FilterField
            label="Category"
            value={searchCategory || 'All categories'}
            icon="chevron-down"
            onPress={() => setShowCategoryPicker(true)}
          />
        </View>
        <CategoryPicker
          visible={showCategoryPicker}
          selectedCategory={searchCategory}
          onSelect={setSearchCategory}
          onClose={() => setShowCategoryPicker(false)}
          allLabel="All categories"
        />

        <View style={styles.summary}>
          <View style={styles.summaryText}>
            <Text style={styles.summaryCount}>
              {results.length} {results.length === 1 ? 'transaction' : 'transactions'}
            </Text>
            <Text style={styles.summaryTotals}>
              {formatMoney(moneyOut)} out · {formatMoney(moneyIn)} in
            </Text>
          </View>
          {hasFilters && (
            <TouchableOpacity accessibilityRole="button" hitSlop={12} onPress={clearFilters}>
              <Text style={styles.reset}>Reset filters</Text>
            </TouchableOpacity>
          )}
        </View>

        {results.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No transactions found</Text>
            <Text style={styles.emptyText}>Try a different search or a wider date range.</Text>
          </View>
        ) : (
          <TransactionDayGroups transactions={results} onEdit={handleEdit} onDelete={handleDelete} />
        )}
      </ScrollView>

      <Modal
        visible={editingId !== null}
        transparent
        animationType="slide"
        onRequestClose={handleCancelEdit}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.modalTitle}>Edit expense</Text>

              <Text style={styles.fieldLabel}>Amount</Text>
              <TextInput
                style={styles.input}
                value={editAmount}
                onChangeText={setEditAmount}
                accessibilityLabel="Amount"
                placeholder="0.00"
                placeholderTextColor={COLORS.gray}
                keyboardType="decimal-pad"
              />

              <Text style={styles.fieldLabel}>Category</Text>
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.selectField}
                onPress={() => setShowEditCategoryPicker(true)}>
                <CategoryIcon category={editCategory} size={30} />
                <Text style={styles.selectText}>{editCategory}</Text>
                <Feather name="chevron-down" size={18} color={COLORS.gray} />
              </TouchableOpacity>

              <Text style={styles.fieldLabel}>Place (optional)</Text>
              <TextInput
                style={styles.input}
                value={editPlace}
                onChangeText={setEditPlace}
                accessibilityLabel="Place"
                placeholder="e.g., Walmart, Amazon"
                placeholderTextColor={COLORS.gray}
                autoCapitalize="words"
              />

              <Text style={styles.fieldLabel}>Date</Text>
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.selectField}
                onPress={() => setShowEditDatePicker(true)}>
                <Feather name="calendar" size={18} color={COLORS.accent} />
                <Text style={styles.selectText}>{editDate ? formatDate(editDate) : 'Today'}</Text>
              </TouchableOpacity>
              <DatePickerPanel
                visible={showEditDatePicker}
                value={editDate || new Date()}
                onChange={setEditDate}
                onClose={() => setShowEditDatePicker(false)}
                maximumDate={new Date()}
              />

              <Text style={styles.fieldLabel}>Description (optional)</Text>
              <TextInput
                style={[styles.input, styles.multiline]}
                value={editDescription}
                onChangeText={setEditDescription}
                accessibilityLabel="Description"
                placeholder="e.g., lunch, birthday gift"
                placeholderTextColor={COLORS.gray}
                multiline
                numberOfLines={3}
              />

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  accessibilityRole="button"
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={handleCancelEdit}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  style={[styles.modalButton, styles.saveButton]}
                  onPress={handleSaveEdit}>
                  <Text style={styles.saveText}>Save</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
            <CategoryPicker
              visible={showEditCategoryPicker}
              selectedCategory={editCategory}
              onSelect={setEditCategory}
              onClose={() => setShowEditCategoryPicker(false)}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.pageBackground },
  content: { flex: 1 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 50,
    marginTop: 12,
    marginBottom: 10,
    paddingHorizontal: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    backgroundColor: COLORS.white,
  },
  searchInput: { flex: 1, minWidth: 0, minHeight: 48, fontSize: 16, color: COLORS.black },
  filterGrid: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  filterField: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: COLORS.white,
  },
  filterLabel: { fontSize: 11, color: COLORS.gray, marginBottom: 3 },
  filterValueRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  filterValue: { flex: 1, fontSize: 14, fontWeight: '600', color: COLORS.black },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 12,
    marginBottom: 20,
  },
  summaryText: { flex: 1 },
  summaryCount: { fontFamily: FONTS.display, fontSize: 18, color: COLORS.black },
  summaryTotals: { fontSize: 13, color: COLORS.gray, marginTop: 3 },
  reset: { fontSize: 13, fontWeight: '600', color: COLORS.accent },
  empty: { alignItems: 'center', padding: 32 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: COLORS.black, marginBottom: 6 },
  emptyText: { fontSize: 14, color: COLORS.gray, textAlign: 'center' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(29, 41, 34, 0.5)' },
  modalContent: {
    width: '100%',
    maxWidth: 640,
    maxHeight: '85%',
    alignSelf: 'center',
    padding: 20,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    backgroundColor: COLORS.white,
  },
  modalTitle: { fontFamily: FONTS.display, fontSize: 21, color: COLORS.black, marginBottom: 16 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: COLORS.black, marginBottom: 8 },
  input: {
    minHeight: 48,
    marginBottom: 16,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    backgroundColor: COLORS.offWhite,
    fontSize: 16,
    color: COLORS.black,
  },
  multiline: { minHeight: 84, paddingVertical: 12, textAlignVertical: 'top' },
  selectField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    marginBottom: 16,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.lightGray,
    backgroundColor: COLORS.offWhite,
  },
  selectText: { flex: 1, fontSize: 16, color: COLORS.black },
  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 4, marginBottom: 8 },
  modalButton: {
    flex: 1,
    minHeight: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: { backgroundColor: COLORS.offWhite, borderWidth: 1, borderColor: COLORS.lightGray },
  cancelText: { fontSize: 15, fontWeight: '600', color: COLORS.gray },
  saveButton: { backgroundColor: COLORS.primary },
  saveText: { fontSize: 15, fontWeight: '600', color: COLORS.white },
});
