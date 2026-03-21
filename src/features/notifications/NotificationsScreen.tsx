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
import {useTheme} from '@/theme/ThemeContext';

export default function NotificationsScreen() {
  const {colors, isDark} = useTheme();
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
    <SafeAreaView style={[styles.safe, {backgroundColor: colors.background}]} edges={['top']}>
      <View style={styles.container}>
        <Text style={[styles.heading, {color: colors.text}]}>Simulate Alerts</Text>
        <Text style={[styles.subtext, {color: colors.subText}]}>
          Test local notifications with deep-link support. Tap a notification to navigate to screens.
        </Text>

        <TouchableOpacity 
          style={[styles.card, {backgroundColor: colors.card, borderLeftColor: colors.primary, shadowColor: colors.shadow, shadowOpacity: isDark ? 0.3 : 0.08}]} 
          onPress={handleSimulateExpense}
          activeOpacity={0.7}
        >
          <View style={[styles.emojiBg, {backgroundColor: colors.background}]}>
            <Text style={styles.cardEmoji}>🧾</Text>
          </View>
          <View style={styles.cardContent}>
            <Text style={[styles.cardTitle, {color: colors.text}]}>New Expense</Text>
            <Text style={[styles.cardDesc, {color: colors.subText}]}>Triggers a notification for a new expense. Tap to open detail.</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.card, {backgroundColor: colors.card, borderLeftColor: colors.success, shadowColor: colors.shadow, shadowOpacity: isDark ? 0.3 : 0.08}]} 
          onPress={handleSimulateSettlement}
          activeOpacity={0.7}
        >
          <View style={[styles.emojiBg, {backgroundColor: colors.background}]}>
            <Text style={styles.cardEmoji}>✅</Text>
          </View>
          <View style={styles.cardContent}>
            <Text style={[styles.cardTitle, {color: colors.text}]}>New Settlement</Text>
            <Text style={[styles.cardDesc, {color: colors.subText}]}>Triggers a notification for a settlement. Tap to open settlement.</Text>
          </View>
        </TouchableOpacity>

        <View style={[styles.noteContainer, {backgroundColor: isDark ? '#1C1C1E' : '#F0F0FF'}]}>
          <Text style={[styles.note, {color: isDark ? colors.subText : colors.primary}]}>
            💡 Works in foreground, background, and when app is closed via deep-links.
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1},
  container: {flex: 1, padding: 20},
  heading: {fontSize: 32, fontWeight: '900', marginBottom: 12, letterSpacing: -0.5},
  subtext: {fontSize: 15, fontWeight: '500', lineHeight: 22, marginBottom: 32},
  card: {
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    borderLeftWidth: 6,
    elevation: 4,
    shadowOffset: {width: 0, height: 4},
    shadowRadius: 10,
  },
  emojiBg: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  cardEmoji: {fontSize: 28},
  cardContent: {flex: 1},
  cardTitle: {fontSize: 18, fontWeight: '800', marginBottom: 4},
  cardDesc: {fontSize: 13, fontWeight: '500', lineHeight: 18},
  noteContainer: {
    marginTop: 24,
    padding: 16,
    borderRadius: 16,
  },
  note: {fontSize: 13, fontWeight: '600', textAlign: 'center', lineHeight: 20},
});
