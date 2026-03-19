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
      <Root.Navigator screenOptions={{headerShown: false}}>
        {!isOnboarded || !user ? (
          <Root.Screen name="Auth" component={AuthNavigator} />
        ) : (
          <Root.Screen name="App" component={AppNavigator} />
        )}
      </Root.Navigator>
    </NavigationContainer>
  );
}
