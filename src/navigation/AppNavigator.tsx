import React from 'react';
import {View} from 'react-native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {AppTabParamList} from '@/types/navigation';
import GroupsStackNavigator from './GroupsStackNavigator';
import AnalyticsScreen from '@/features/analytics/AnalyticsScreen';
import NotificationsScreen from '@/features/notifications/NotificationsScreen';
import ProfileScreen from '@/features/profile/ProfileScreen';

const Tab = createBottomTabNavigator<AppTabParamList>();

export default function AppNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#6C5CE7',
        tabBarInactiveTintColor: '#999',
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopWidth: 0,
          elevation: 0,
          height: 60,
          paddingBottom: 8,
        },
        tabBarBackground: () => (
          <View style={{flex: 1, backgroundColor: '#fff'}} />
        ),
      }}>
      <Tab.Screen
        name="GroupsTab"
        component={GroupsStackNavigator}
        options={{title: 'Groups', tabBarLabel: 'Groups'}}
      />
      <Tab.Screen
        name="AnalyticsTab"
        component={AnalyticsScreen}
        options={{title: 'Analytics', tabBarLabel: 'Analytics'}}
      />
      <Tab.Screen
        name="NotificationsTab"
        component={NotificationsScreen}
        options={{title: 'Notifications', tabBarLabel: 'Alerts'}}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{title: 'Profile', tabBarLabel: 'Profile'}}
      />
    </Tab.Navigator>
  );
}
