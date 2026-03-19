import React from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useAuthStore} from '@/store/auth.store';
import {
  triggerExpenseNotification,
  triggerSettlementNotification,
} from '@/utils/notifications';
import {generateId} from '@/utils/id';
import {formatCurrency} from '@/utils/currency';

export default function NotificationsScreen() {
  const {user} = useAuthStore();

  const handleSimulateExpense = async () => {
    const expenseId = generateId();
    await triggerExpenseNotification(
      expenseId,
      'Goa Trip 2025',
      'Dinner at Fisherman\'s Wharf',
      formatCurrency(1200, user?.preferredCurrency ?? 'INR'),
    );
  };

  const handleSimulateSettlement = async () => {
    const settlementId = generateId();
    await triggerSettlementNotification(
      settlementId,
      'Rahul',
      user?.displayName ?? 'You',
      formatCurrency(500, user?.preferredCurrency ?? 'INR'),
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.container}>
        <Text style={styles.heading}>Notification Simulator</Text>
        <Text style={styles.subtext}>
          Test local notifications with deep-link support.{'\n'}
          Tap a notification to navigate to the relevant screen.
        </Text>

        <TouchableOpacity style={styles.card} onPress={handleSimulateExpense}>
          <Text style={styles.cardEmoji}>🧾</Text>
          <View>
            <Text style={styles.cardTitle}>Simulate New Expense</Text>
            <Text style={styles.cardDesc}>Triggers a notification for a new expense. Tap it to open Expense Detail.</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.card, styles.cardGreen]} onPress={handleSimulateSettlement}>
          <Text style={styles.cardEmoji}>✅</Text>
          <View>
            <Text style={styles.cardTitle}>Simulate Settlement</Text>
            <Text style={styles.cardDesc}>Triggers a notification for a settlement. Tap it to open Settlement screen.</Text>
          </View>
        </TouchableOpacity>

        <Text style={styles.note}>
          💡 Works in foreground, background, and when app is closed (deep-link via splittab:// URL scheme).
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: '#f8f8fc'},
  container: {flex: 1, padding: 24},
  heading: {fontSize: 26, fontWeight: '800', color: '#1a1a2e', marginBottom: 8},
  subtext: {fontSize: 14, color: '#666', lineHeight: 22, marginBottom: 32},
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#6C5CE7',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.08,
    shadowRadius: 5,
  },
  cardGreen: {borderLeftColor: '#27ae60'},
  cardEmoji: {fontSize: 32},
  cardTitle: {fontSize: 16, fontWeight: '700', color: '#1a1a2e', marginBottom: 4},
  cardDesc: {fontSize: 13, color: '#666', lineHeight: 18, flex: 1},
  note: {fontSize: 13, color: '#888', lineHeight: 20, marginTop: 8, fontStyle: 'italic'},
});
