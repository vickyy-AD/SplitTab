import React, {useEffect, useState} from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, SafeAreaView,
} from 'react-native';
import {useRoute, useNavigation} from '@react-navigation/native';
import {BalancesRouteProp, GroupsNavProp} from '@/types/navigation';
import {useBalancesStore} from '@/store/balances.store';
import {useExpensesStore} from '@/store/expenses.store';
import {useAuthStore} from '@/store/auth.store';
import {expenseRepository} from '@/database/repositories/expenseRepository';
import {exchangeRateRepository} from '@/database/repositories/exchangeRateRepository';
import {groupRepository} from '@/database/repositories/groupRepository';
import {DebtTransaction, ExpenseSplit} from '@/types/models';
import {formatCurrency} from '@/utils/currency';
import EmptyState from '@/components/EmptyState';
import CustomToolbar from '@/components/CustomToolbar';
import {useTheme} from '@/theme/ThemeContext';
import {getUserName} from '@/utils/userMapper';

export default function BalancesScreen() {
  const {colors, isDark} = useTheme();
  const route = useRoute<BalancesRouteProp>();
  const navigation = useNavigation<GroupsNavProp>();
  const {groupId} = route.params;

  const {balances, transactions, computeBalances} = useBalancesStore();
  const {expenses} = useExpensesStore();
  const {user} = useAuthStore();
  const [nameMap, setNameMap] = useState<Record<string, string>>({});

  useEffect(() => {
    (async () => {
      const [allSplits, members, rates] = await Promise.all([
        expenseRepository.getAllSplitsForGroup(groupId),
        groupRepository.getMembersWithNames(groupId),
        exchangeRateRepository.getAllLatest(),
      ]);

      const map: Record<string, string> = {};
      members.forEach((m: any) => {
        map[m.userId] = m.displayName;
      });
      setNameMap(map);

      const prefCurrency = user?.preferredCurrency ?? 'INR';

      const expensesWithSplits = expenses
        .filter(e => e.groupId === groupId)
        .map(e => {
          const rate = e.historicalExchangeRate || 1;
          const convertedSplits = allSplits
            .filter((s: ExpenseSplit) => s.expenseId === e.id)
            .map((s: ExpenseSplit) => ({
              userId: s.userId,
              amount: s.amount * rate, // convert to preferred currency
            }));
          return {
            paidBy: e.paidBy,
            splits: convertedSplits,
          };
        });
      computeBalances(expensesWithSplits, groupId, prefCurrency);
    })();
  }, [computeBalances, expenses, groupId, user?.preferredCurrency]);

  const renderTransaction = ({item}: {item: DebtTransaction}) => (
    <View style={[styles.txCard, {backgroundColor: colors.card, shadowColor: colors.shadow, shadowOpacity: isDark ? 0.3 : 0.06}]}>
      <Text style={[styles.txFrom, {color: colors.error}]}>
        {getUserName(item.from, user?.id, nameMap)}
      </Text>
      <View style={styles.txArrowContainer}>
        <Text style={[styles.txArrow, {color: colors.subText}]}>→</Text>
        <Text style={[styles.txAmount, {color: colors.primary}]}>{formatCurrency(item.amount, item.currency)}</Text>
      </View>
      <Text style={[styles.txTo, {color: colors.success}]}>
        {getUserName(item.to, user?.id, nameMap)}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={[styles.safe, {backgroundColor: colors.background}]}>
      <CustomToolbar 
        title="Balances" 
        rightComponent={
          <TouchableOpacity
            style={[styles.historyBtn, {borderColor: colors.primary}]}
            onPress={() => navigation.navigate('SettlementHistory', {groupId})}>
            <Text style={[styles.historyBtnText, {color: colors.primary}]}>History</Text>
          </TouchableOpacity>
        }
      />
      
      <Text style={[styles.sectionLabel, {color: colors.subText}]}>Simplified Transactions</Text>
      <FlatList
        data={transactions}
        keyExtractor={(_, i) => String(i)}
        renderItem={renderTransaction}
        contentContainerStyle={transactions.length === 0 ? styles.empty : styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState emoji="🎉" title="All settled up!" subtitle="No outstanding debts in this group." />
        }
        ListFooterComponent={
          transactions.length > 0 ? (
            <TouchableOpacity
              style={[styles.settleBtn, {backgroundColor: colors.primary, shadowColor: colors.shadow}]}
              onPress={() => navigation.navigate('Settlement', {groupId})}>
              <Text style={[styles.settleBtnText, {color: colors.textOnPrimary}]}>Record Settlement</Text>
            </TouchableOpacity>
          ) : null
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1},
  historyBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  historyBtnText: {fontWeight: '700', fontSize: 13},
  sectionLabel: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  list: {padding: 16, paddingBottom: 40},
  empty: {flex: 1},
  txCard: {
    borderRadius: 18,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    elevation: 2,
    shadowOffset: {width: 0, height: 2},
    shadowRadius: 6,
  },
  txFrom: {fontSize: 15, fontWeight: '800', flex: 1},
  txArrowContainer: {alignItems: 'center', marginHorizontal: 12},
  txArrow: {fontSize: 20, fontWeight: '900'},
  txAmount: {fontSize: 12, fontWeight: '800', marginTop: 2},
  txTo: {fontSize: 15, fontWeight: '800', flex: 1, textAlign: 'right'},
  settleBtn: {
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 16,
    elevation: 4,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  settleBtnText: {fontWeight: '800', fontSize: 16},
});
