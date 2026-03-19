import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {GroupsStackParamList} from '@/types/navigation';

import GroupListScreen from '@/features/groups/GroupListScreen';
import CreateGroupScreen from '@/features/groups/CreateGroupScreen';
import GroupDetailScreen from '@/features/groups/GroupDetailScreen';
import AddExpenseScreen from '@/features/expenses/AddExpenseScreen';
import EditExpenseScreen from '@/features/expenses/EditExpenseScreen';
import ExpenseDetailScreen from '@/features/expenses/ExpenseDetailScreen';
import BalancesScreen from '@/features/balances/BalancesScreen';
import SettlementScreen from '@/features/balances/SettlementScreen';
import SettlementHistoryScreen from '@/features/balances/SettlementHistoryScreen';

const Stack = createNativeStackNavigator<GroupsStackParamList>();

export default function GroupsStackNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        headerBackTitleVisible: false,
        headerTintColor: '#333',
      }}>
      <Stack.Screen name="GroupList" component={GroupListScreen} options={{title: 'Groups'}} />
      <Stack.Screen name="CreateGroup" component={CreateGroupScreen} options={{title: 'New Group'}} />
      <Stack.Screen name="GroupDetail" component={GroupDetailScreen} options={{title: ''}} />
      <Stack.Screen name="AddExpense" component={AddExpenseScreen} options={{title: 'Add Expense'}} />
      <Stack.Screen name="EditExpense" component={EditExpenseScreen} options={{title: 'Edit Expense'}} />
      <Stack.Screen name="ExpenseDetail" component={ExpenseDetailScreen} options={{title: 'Expense Detail'}} />
      <Stack.Screen name="Balances" component={BalancesScreen} options={{title: 'Balances'}} />
      <Stack.Screen name="Settlement" component={SettlementScreen} options={{title: 'Record Settlement'}} />
      <Stack.Screen name="SettlementHistory" component={SettlementHistoryScreen} options={{title: 'Settlement History'}} />
    </Stack.Navigator>
  );
}
