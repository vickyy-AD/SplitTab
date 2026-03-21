import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {BottomTabNavigationProp} from '@react-navigation/bottom-tabs';
import {CompositeNavigationProp, RouteProp} from '@react-navigation/native';

// ─── Auth Stack ───────────────────────────────────────────────

export type AuthStackParamList = {
  Onboarding: undefined;
  Login: undefined;
};

// ─── Groups Stack ─────────────────────────────────────────────

export type GroupsTabParamList = {
  GroupList: undefined;
};

// ─── App (Bottom Tabs) ────────────────────────────────────────

export type AppTabParamList = {
  GroupsTab: undefined; // This will point to GroupsTabNavigator/Screen
  AnalyticsTab: undefined;
  NotificationsTab: undefined;
  ProfileTab: undefined;
};

// ─── Root Navigator ───────────────────────────────────────────

export type RootStackParamList = {
  Auth: undefined;
  App: undefined;
  // Detail screens moved here to hide tabs
  CreateGroup: undefined;
  GroupDetail: {groupId: string}; // Changed back to flat
  AddExpense: {groupId: string};
  EditExpense: {expenseId: string; groupId: string};
  ExpenseDetail: {expenseId: string};
  Balances: {groupId: string};
  Settlement: {groupId: string; fromUserId?: string; toUserId?: string};
  SettlementHistory: {groupId: string};
};

// ─── Convenience Navigation Prop Types ───────────────────────

export type GroupsNavProp = CompositeNavigationProp<
  NativeStackNavigationProp<RootStackParamList>,
  BottomTabNavigationProp<AppTabParamList>
>;

export type GroupDetailRouteProp = RouteProp<RootStackParamList, 'GroupDetail'>;
export type AddExpenseRouteProp = RouteProp<RootStackParamList, 'AddExpense'>;
export type EditExpenseRouteProp = RouteProp<RootStackParamList, 'EditExpense'>;
export type ExpenseDetailRouteProp = RouteProp<RootStackParamList, 'ExpenseDetail'>;
export type BalancesRouteProp = RouteProp<RootStackParamList, 'Balances'>;
export type SettlementRouteProp = RouteProp<RootStackParamList, 'Settlement'>;
export type SettlementHistoryRouteProp = RouteProp<RootStackParamList, 'SettlementHistory'>;
