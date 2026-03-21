import React from 'react';
import {View, Text, StyleSheet, SafeAreaView} from 'react-native';
import {useRoute} from '@react-navigation/native';
import {EditExpenseRouteProp} from '@/types/navigation';
import CustomToolbar from '@/components/CustomToolbar';

/**
 * EditExpenseScreen
 *
 * Uses the same form as AddExpenseScreen, pre-populated with existing expense data.
 * For brevity the form is omitted here – wire it up the same way as AddExpenseScreen
 * but load initial state from `useExpensesStore().expenses.find(e => e.id === expenseId)`.
 */
export default function EditExpenseScreen() {
  const route = useRoute<EditExpenseRouteProp>();
  const {expenseId} = route.params;

  return (
    <SafeAreaView style={styles.safe}>
      <CustomToolbar title="Edit Expense" />
      <View style={styles.container}>
        <Text style={styles.title}>Edit Expense</Text>
        <Text style={styles.subtitle}>
          Editing expense: {expenseId}{'\n\n'}
          Reuse &lt;AddExpenseScreen /&gt; logic with pre-populated state.{'\n'}
          Call expensesStore.editExpense() on submit.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: '#fff'},
  container: {flex: 1, padding: 24, justifyContent: 'center', alignItems: 'center'},
  title: {fontSize: 22, fontWeight: '700', color: '#1a1a2e', marginBottom: 12},
  subtitle: {fontSize: 14, color: '#666', textAlign: 'center', lineHeight: 22},
});
