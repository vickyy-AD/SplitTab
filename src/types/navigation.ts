import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {BottomTabNavigationProp} from '@react-navigation/bottom-tabs';
import {CompositeNavigationProp, RouteProp} from '@react-navigation/native';

// ─── Auth Stack ───────────────────────────────────────────────

export type AuthStackParamList = {
  Onboarding: undefined;
  Login: undefined;
};

// ─── Groups Stack ─────────────────────────────────────────────

export type GroupsStackParamList = {
  GroupList: undefined;
  CreateGroup: undefined;
  GroupDetail: {groupId: string};
  AddExpense: {groupId: string};
  EditExpense: {expenseId: string; groupId: string};
  ExpenseDetail: {expenseId: string};
  Balances: {groupId: string};
  Settlement: {groupId: string; fromUserId?: string; toUserId?: string};
  SettlementHistory: {groupId: string};
};

// ─── App (Bottom Tabs) ────────────────────────────────────────

export type AppTabParamList = {
  GroupsTab: undefined;
  AnalyticsTab: undefined;
  NotificationsTab: undefined;
  ProfileTab: undefined;
};

// ─── Root Navigator ───────────────────────────────────────────

export type RootStackParamList = {
  Auth: undefined;
  App: undefined;
};

// ─── Convenience Navigation Prop Types ───────────────────────

export type GroupsNavProp = CompositeNavigationProp<
  NativeStackNavigationProp<GroupsStackParamList>,
  BottomTabNavigationProp<AppTabParamList>
>;

export type GroupDetailRouteProp = RouteProp<GroupsStackParamList, 'GroupDetail'>;
export type AddExpenseRouteProp = RouteProp<GroupsStackParamList, 'AddExpense'>;
export type EditExpenseRouteProp = RouteProp<GroupsStackParamList, 'EditExpense'>;
export type ExpenseDetailRouteProp = RouteProp<GroupsStackParamList, 'ExpenseDetail'>;
export type BalancesRouteProp = RouteProp<GroupsStackParamList, 'Balances'>;
export type SettlementRouteProp = RouteProp<GroupsStackParamList, 'Settlement'>;
export type SettlementHistoryRouteProp = RouteProp<GroupsStackParamList, 'SettlementHistory'>;
