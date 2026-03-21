import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {GroupsTabParamList} from '@/types/navigation';

import GroupListScreen from '@/features/groups/GroupListScreen';

const Stack = createNativeStackNavigator<GroupsTabParamList>();

export default function GroupsStackNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        headerBackTitleVisible: false,
        headerTintColor: '#333',
      }}>
      <Stack.Screen name="GroupList" component={GroupListScreen} options={{title: 'Groups'}} />
    </Stack.Navigator>
  );
}
