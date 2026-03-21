import React, {useEffect} from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {RootStackParamList} from '@/types/navigation';
import {useAuthStore} from '@/store/auth.store';
import {useExpensesStore} from '@/store/expenses.store';
import {linking} from './linkingConfig';
import AuthNavigator from './AuthNavigator';
import AppNavigator from './AppNavigator';
import {prewarmRateCache} from '@/api/currency.service';
import {requestNotificationPermissions} from '@/utils/notifications';

import CreateGroupScreen from '@/features/groups/CreateGroupScreen';
import GroupDetailScreen from '@/features/groups/GroupDetailScreen';
import AddExpenseScreen from '@/features/expenses/AddExpenseScreen';
import EditExpenseScreen from '@/features/expenses/EditExpenseScreen';
import ExpenseDetailScreen from '@/features/expenses/ExpenseDetailScreen';
import BalancesScreen from '@/features/balances/BalancesScreen';
import SettlementScreen from '@/features/balances/SettlementScreen';
import SettlementHistoryScreen from '@/features/balances/SettlementHistoryScreen';
import { StatusBar } from 'react-native';

const Root = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  const {user, isOnboarded, isLoading, loadSession} = useAuthStore();

  useEffect(() => {
    // Boot sequence: session → permissions → cache 
    // (DB is handled by App.tsx wrapper before mounting)
    (async () => {
      await loadSession();       // restore user session
      await requestNotificationPermissions().catch(() => {});
      await prewarmRateCache().catch(() => {}); // best-effort
    })();
  }, [loadSession]);

  if (isLoading) {
    // Placeholder – SplashScreen or loading indicator would go here
    return null;
  }

  return (
    <NavigationContainer linking={linking}>
      <StatusBar backgroundColor={'black'} barStyle={'light-content'} />
      <Root.Navigator screenOptions={{headerShown: false}}>
        {!isOnboarded || !user ? (
          <Root.Screen name="Auth" component={AuthNavigator} />
        ) : (
          <>
            <Root.Screen name="App" component={AppNavigator} />
            
            {/* Detail Screens - Moved here to hide tabs */}
            <Root.Screen name="GroupDetail" component={GroupDetailScreen} options={{headerShown: false, title: '', headerBackTitleVisible: false, headerTintColor: '#333'}} />
            <Root.Screen name="CreateGroup" component={CreateGroupScreen} options={{headerShown: false, title: 'New Group', headerBackTitleVisible: false, headerTintColor: '#333'}} />
            <Root.Screen name="AddExpense" component={AddExpenseScreen} options={{headerShown: false, title: 'Add Expense', headerBackTitleVisible: false, headerTintColor: '#333'}} />
            <Root.Screen name="EditExpense" component={EditExpenseScreen} options={{headerShown: false, title: 'Edit Expense', headerBackTitleVisible: false, headerTintColor: '#333'}} />
            <Root.Screen name="ExpenseDetail" component={ExpenseDetailScreen} options={{headerShown: false, title: 'Expense Detail', headerBackTitleVisible: false, headerTintColor: '#333'}} />
            <Root.Screen name="Balances" component={BalancesScreen} options={{headerShown: false, title: 'Balances', headerBackTitleVisible: false, headerTintColor: '#333'}} />
            <Root.Screen name="Settlement" component={SettlementScreen} options={{headerShown: false}} />
            <Root.Screen name="SettlementHistory" component={SettlementHistoryScreen} options={{headerShown: false}} />
          </>
        )}
      </Root.Navigator>
    </NavigationContainer>
  );
}
