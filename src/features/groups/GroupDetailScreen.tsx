import React, {useEffect, useState} from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, Alert,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useRoute, useNavigation} from '@react-navigation/native';
import {GroupDetailRouteProp, GroupsNavProp} from '@/types/navigation';
import {useGroupsStore} from '@/store/groups.store';
import {useExpensesStore} from '@/store/expenses.store';
import {useAuthStore} from '@/store/auth.store';
import {Expense} from '@/types/models';
import {formatCurrency} from '@/utils/currency';
import {formatDate} from '@/utils/date';
import {getCategoryMeta} from '@/constants/categories';
import EmptyState from '@/components/EmptyState';
import CustomToolbar from '@/components/CustomToolbar';

export default function GroupDetailScreen() {
  const route = useRoute<GroupDetailRouteProp>();
  const navigation = useNavigation<GroupsNavProp>();
  const {groupId} = route.params;

  const {groups, archiveGroup, unarchiveGroup} = useGroupsStore();
  const expenses = useExpensesStore(state => state.expenses);
  const {user} = useAuthStore();

  const group = groups.find(g => g.id === groupId);
  const groupExpenses = expenses.filter(e => e.groupId === groupId);

  useEffect(() => {
    // No-op for native header as it's hidden, title handled by CustomToolbar
  }, [group, navigation]);

  const handleArchiveToggle = () => {
    if (!group) {return;}
    Alert.alert(
      group.isArchived ? 'Unarchive Group' : 'Archive Group',
      `Are you sure you want to ${group.isArchived ? 'unarchive' : 'archive'} "${group.name}"?`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Confirm',
          onPress: () =>
            group.isArchived
              ? unarchiveGroup(group.id)
              : archiveGroup(group.id),
        },
      ],
    );
  };

  if (!group) {return null;}

  const renderExpense = ({item}: {item: Expense}) => {
    const meta = getCategoryMeta(item.category);
    return (
      <TouchableOpacity
        style={styles.expenseCard}
        onPress={() => navigation.navigate('ExpenseDetail', {expenseId: item.id})}>
        <Text style={styles.expenseEmoji}>{meta.emoji}</Text>
        <View style={styles.expenseInfo}>
          <Text style={styles.expenseDesc}>{item.description}</Text>
          <Text style={styles.expenseDate}>{formatDate(item.date)} · Paid by {item.paidBy === user?.id ? 'you' : item.paidBy}</Text>
        </View>
        <Text style={styles.expenseAmount}>
          {formatCurrency(item.amount, item.currency)}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <CustomToolbar title={group.name} />
      {/* Header card */}
      <View style={styles.headerCard}>
        <Text style={styles.groupIcon}>{group.icon}</Text>
        <View style={{flex: 1}}>
          <Text style={styles.groupName}>{group.name}</Text>
          {group.description ? (
            <Text style={styles.groupDesc}>{group.description}</Text>
          ) : null}
        </View>
        <TouchableOpacity style={styles.archiveBtn} onPress={handleArchiveToggle}>
          <Text style={styles.archiveBtnText}>
            {group.isArchived ? 'Unarchive' : 'Archive'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Action bar */}
      <View style={styles.actionBar}>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => navigation.navigate('AddExpense', {groupId})}>
          <Text style={styles.actionBtnText}>+ Add Expense</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionBtn, styles.actionBtnOutline]}
          onPress={() => navigation.navigate('Balances', {groupId})}>
          <Text style={styles.actionBtnOutlineText}>Balances</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionLabel}>Activity</Text>
      <FlatList
        data={groupExpenses}
        keyExtractor={e => e.id}
        renderItem={renderExpense}
        contentContainerStyle={groupExpenses.length === 0 ? styles.empty : styles.list}
        ListEmptyComponent={
          <EmptyState emoji="🧾" title="No expenses yet" subtitle="Tap 'Add Expense' to start tracking" />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: '#fff'},
  headerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  groupIcon: {fontSize: 36},
  groupName: {fontSize: 18, fontWeight: '700', color: '#1a1a2e'},
  groupDesc: {fontSize: 13, color: '#666', marginTop: 2},
  archiveBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  archiveBtnText: {fontSize: 12, color: '#666'},
  actionBar: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
  },
  actionBtn: {
    flex: 1,
    backgroundColor: '#6C5CE7',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  actionBtnOutline: {backgroundColor: 'transparent', borderWidth: 1, borderColor: '#6C5CE7'},
  actionBtnText: {color: '#fff', fontWeight: '700', fontSize: 14},
  actionBtnOutlineText: {color: '#6C5CE7', fontWeight: '700', fontSize: 14},
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#999',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 120,
    flexGrow: 1,
    backgroundColor: '#fff',
  },
  empty: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  expenseCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.06,
    shadowRadius: 3,
  },
  expenseEmoji: {fontSize: 28},
  expenseInfo: {flex: 1},
  expenseDesc: {fontSize: 15, fontWeight: '600', color: '#1a1a2e'},
  expenseDate: {fontSize: 12, color: '#999', marginTop: 2},
  expenseAmount: {fontSize: 15, fontWeight: '700', color: '#6C5CE7'},
});
