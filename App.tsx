import React, {useEffect, useState} from 'react';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import RootNavigator from '@/navigation/RootNavigator';
import {ThemeProvider} from '@/theme/ThemeContext';
import {getDatabase} from '@/database/db';
import {useGroupsStore} from '@/store/groups.store';
import {useExpensesStore} from '@/store/expenses.store';

export default function App() {
  const [isDbReady, setIsDbReady] = useState(false);

  useEffect(() => {
    const init = async () => {
      await getDatabase();
      setIsDbReady(true);
    };
    init();
  }, []);

  useEffect(() => {
    if (!isDbReady) return;
    console.log("Loading groups and expenses after DB ready");
    useGroupsStore.getState().loadGroups();
    useExpensesStore.getState().loadExpenses();
  }, [isDbReady]);

  if (!isDbReady) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <RootNavigator />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
