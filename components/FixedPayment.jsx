import { Text } from '@/components/AppText';
import DatePickerPanel from '@/components/DatePickerPanel';
import { COLORS } from '@/constants/colors';
import { confirmAction } from '@/utils/confirmAlert';
import { showAlert } from '@/utils/showAlert';
import {
  getAdjacentSubscriptionPeriod,
  getDueDate,
  getSubscriptionDueStatus,
  getSubscriptionPayments,
  getSubscriptionPeriodKey,
} from '@/utils/subscriptionUtils';
import { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

const formatDate = (date) => date.toLocaleDateString('en-US', {
  month: 'short', day: 'numeric', year: 'numeric',
});

export default function FixedPayment({ subscription, transactions, isLoading, onSave }) {
  const [selectedPeriod, setSelectedPeriod] = useState(null);
  const [paymentDate, setPaymentDate] = useState(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const today = new Date();
  const period = selectedPeriod ?? today;
  const periodKey = getSubscriptionPeriodKey(subscription, period);
  const dueDate = getDueDate(subscription, period);
  const payments = getSubscriptionPayments(transactions, subscription.id, periodKey);
  const isPaid = payments.length > 0;
  const isBusy = isLoading || isSaving;
  const { status, label } = getSubscriptionDueStatus(dueDate, isPaid, today);

  const changePeriod = (step) => {
    const next = getAdjacentSubscriptionPeriod(subscription, period, step);
    setSelectedPeriod(getSubscriptionPeriodKey(subscription, next)
      === getSubscriptionPeriodKey(subscription, today) ? null : next);
    setPaymentDate(null);
    setShowDatePicker(false);
  };

  const save = async (date, ids) => {
    setIsSaving(true);
    try {
      await onSave(subscription, periodKey, date, ids);
      setPaymentDate(null);
      setShowDatePicker(false);
    } catch {
      showAlert('Payment could not be saved', 'Check your connection and try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View style={styles.panel}>
      <View style={styles.periodRow}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Previous installment"
          disabled={isBusy} onPress={() => changePeriod(-1)} style={styles.arrow}>
          <Text style={styles.arrowText}>‹</Text>
        </TouchableOpacity>
        <View style={styles.periodText}>
          <Text style={styles.date}>{formatDate(dueDate)}</Text>
          <Text style={[styles.status, status === 'overdue' && styles.overdue, isPaid && styles.paid]}>
            {isLoading ? 'Loading payments…' : label}
          </Text>
        </View>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Next installment"
          disabled={isBusy} onPress={() => changePeriod(1)} style={styles.arrow}>
          <Text style={styles.arrowText}>›</Text>
        </TouchableOpacity>
      </View>
      {isPaid && (
        <Text style={styles.detail}>
          Recorded {formatDate(new Date(payments[0].date))}
        </Text>
      )}
      {!isPaid && paymentDate && (
        <View style={styles.confirmation}>
          <Text style={styles.detail}>Payment date</Text>
          <TouchableOpacity accessibilityRole="button" style={styles.secondary}
            onPress={() => setShowDatePicker(true)}>
            <Text style={styles.link}>{formatDate(paymentDate)}</Text>
          </TouchableOpacity>
          <DatePickerPanel visible={showDatePicker} value={paymentDate}
            onChange={(date) => { if (date <= new Date().setHours(23, 59, 59, 999)) setPaymentDate(date); }} onClose={() => setShowDatePicker(false)} maximumDate={today} />
          <TouchableOpacity accessibilityRole="button" disabled={isBusy}
            style={styles.primary} onPress={() => save(paymentDate)}>
            <Text style={styles.primaryText}>{isSaving ? 'Saving…' : 'Save payment'}</Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" disabled={isBusy} style={styles.secondary}
            onPress={() => { setPaymentDate(null); setShowDatePicker(false); }}>
            <Text style={styles.link}>Cancel</Text>
          </TouchableOpacity>
        </View>
      )}
      {!paymentDate && !isLoading && (
        isPaid ? (
          <TouchableOpacity accessibilityRole="button" disabled={isBusy} style={styles.secondary}
            onPress={() => confirmAction(
              'Undo payment',
              `Remove the ${payments.length === 1 ? 'expense' : 'linked expenses'} recorded for this installment?`,
              'Undo payment',
              () => save(null, payments.map((payment) => payment.id))
            )}>
            <Text style={styles.link}>{isSaving ? 'Saving…' : 'Undo payment'}</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity accessibilityRole="button" disabled={isBusy} style={styles.primary}
            onPress={() => setPaymentDate(new Date())}>
            <Text style={styles.primaryText}>Record payment</Text>
          </TouchableOpacity>
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 8, marginTop: 12 },
  periodRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.offWhite, borderRadius: 10 },
  periodText: { flex: 1, alignItems: 'center', paddingVertical: 8 },
  arrow: { minHeight: 48, minWidth: 48, alignItems: 'center', justifyContent: 'center' },
  arrowText: { color: COLORS.primary, fontSize: 27 },
  date: { color: COLORS.black, fontWeight: '700', fontSize: 15 },
  status: { color: COLORS.darkGray, fontSize: 13 },
  overdue: { color: COLORS.error },
  paid: { color: COLORS.income, fontWeight: '700' },
  detail: { color: COLORS.darkGray, fontSize: 14 },
  confirmation: { gap: 6 },
  primary: { minHeight: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.primary, borderRadius: 10 },
  primaryText: { color: COLORS.white, fontWeight: '700' },
  secondary: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start', paddingHorizontal: 8 },
  link: { color: COLORS.primary, fontWeight: '600' },
});
