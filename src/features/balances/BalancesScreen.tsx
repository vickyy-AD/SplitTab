import React, {useEffect} from 'react';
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
import {DebtTransaction} from '@/types/models';
import {formatCurrency} from '@/utils/currency';
import EmptyState from '@/components/EmptyState';
import CustomToolbar from '@/components/CustomToolbar';

export default function BalancesScreen() {
  const route = useRoute<BalancesRouteProp>();
  const navigation = useNavigation<GroupsNavProp>();
  const {groupId} = route.params;

  const {balances, transactions, computeBalances} = useBalancesStore();
  const {expenses} = useExpensesStore();
  const {user} = useAuthStore();

  useEffect(() => {
    (async () => {
      const allSplits = await expenseRepository.getAllSplitsForGroup(groupId);
      const expensesWithSplits = expenses.map(e => ({
        paidBy: e.paidBy,
        splits: allSplits.filter(s => s.expenseId === e.id),
      }));
      computeBalances(expensesWithSplits, groupId, user?.preferredCurrency ?? 'INR');
    })();
  }, [computeBalances, expenses, groupId, user?.preferredCurrency]);

  const renderTransaction = ({item}: {item: DebtTransaction}) => (
    <View style={styles.txCard}>
      <Text style={styles.txFrom}>{item.from === user?.id ? 'You' : item.from}</Text>
      <View style={styles.txArrowContainer}>
        <Text style={styles.txArrow}>→</Text>
        <Text style={styles.txAmount}>{formatCurrency(item.amount, item.currency)}</Text>
      </View>
      <Text style={styles.txTo}>{item.to === user?.id ? 'You' : item.to}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <CustomToolbar 
        title="Balances" 
        rightComponent={
          <TouchableOpacity
            style={styles.historyBtn}
            onPress={() => navigation.navigate('SettlementHistory', {groupId})}>
            <Text style={styles.historyBtnText}>History</Text>
          </TouchableOpacity>
        }
      />
      
      <Text style={styles.sectionLabel}>Simplified Transactions</Text>
      <FlatList
        data={transactions}
        keyExtractor={(_, i) => String(i)}
        renderItem={renderTransaction}
        contentContainerStyle={transactions.length === 0 ? styles.empty : styles.list}
        ListEmptyComponent={
          <EmptyState emoji="🎉" title="All settled up!" subtitle="No outstanding debts in this group." />
        }
        ListFooterComponent={
          transactions.length > 0 ? (
            <TouchableOpacity
              style={styles.settleBtn}
              onPress={() => navigation.navigate('Settlement', {groupId})}>
              <Text style={styles.settleBtnText}>Record Settlement</Text>
            </TouchableOpacity>
          ) : null
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: '#f8f8fc'},
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  title: {fontSize: 22, fontWeight: '800', color: '#1a1a2e'},
  historyBtn: {paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20, borderWidth: 1, borderColor: '#6C5CE7'},
  historyBtnText: {color: '#6C5CE7', fontWeight: '600', fontSize: 13},
  sectionLabel: {fontSize: 12, fontWeight: '700', color: '#999', textTransform: 'uppercase', letterSpacing: 0.5, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8},
  list: {padding: 16, paddingBottom: 40},
  empty: {flex: 1},
  txCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.06,
    shadowRadius: 3,
  },
  txFrom: {fontSize: 14, fontWeight: '700', color: '#e74c3c', flex: 1},
  txArrowContainer: {alignItems: 'center'},
  txArrow: {fontSize: 18, color: '#999'},
  txAmount: {fontSize: 12, color: '#6C5CE7', fontWeight: '700'},
  txTo: {fontSize: 14, fontWeight: '700', color: '#27ae60', flex: 1, textAlign: 'right'},
  settleBtn: {backgroundColor: '#6C5CE7', paddingVertical: 16, borderRadius: 14, alignItems: 'center', marginTop: 8},
  settleBtnText: {color: '#fff', fontWeight: '700', fontSize: 15},
});
