import React, {useEffect, useState} from 'react';
import {
  View, Text, ScrollView, StyleSheet, SafeAreaView,
  TouchableOpacity, Alert, Image,
} from 'react-native';
import {useRoute, useNavigation} from '@react-navigation/native';
import {ExpenseDetailRouteProp, GroupsNavProp} from '@/types/navigation';
import {useExpensesStore} from '@/store/expenses.store';
import {useGroupsStore} from '@/store/groups.store';
import {useAuthStore} from '@/store/auth.store';
import {ExpenseSplit, AuditLog} from '@/types/models';
import {formatCurrency} from '@/utils/currency';
import {formatDate, formatDateTime} from '@/utils/date';
import {getCategoryMeta} from '@/constants/categories';
import {openInMaps} from '@/api/location.service';
import {shallow} from 'zustand/shallow';
import {CONTACTS} from '@/constants/contacts';
import CustomToolbar from '@/components/CustomToolbar';

export default function ExpenseDetailScreen() {
  const route = useRoute<ExpenseDetailRouteProp>();
  const navigation = useNavigation<GroupsNavProp>();
  const {expenseId} = route.params;

  const expense = useExpensesStore(state => state.expenses.find(e => e.id === expenseId));
  const loadSplits = useExpensesStore(state => state.loadSplits);
  const getAuditLog = useExpensesStore(state => state.getAuditLog);
  const deleteExpense = useExpensesStore(state => state.deleteExpense);
  const splits = useExpensesStore(state => state.splitsByExpense[expenseId] || []);
  
  const {getMembersWithNames} = useGroupsStore();
  const {user} = useAuthStore();
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [memberNames, setMemberNames] = useState<Record<string, string>>({});

  useEffect(() => {
  console.log("UI splits:", splits);
}, [splits]);

  useEffect(() => {
    if (!expenseId || !expense?.groupId) {return;}
    
    loadSplits(expenseId);
    getAuditLog(expenseId).then(setAuditLogs);
    
    getMembersWithNames(expense.groupId).then(members => {
      const mapping: Record<string, string> = {};
      members.forEach(m => {
        mapping[m.userId] = m.displayName;
      });
      setMemberNames(mapping);
    });
  }, [expenseId, expense?.groupId, loadSplits, getAuditLog, getMembersWithNames]);

  const handleDelete = () => {
    if (!user || !expense) {return;}
    Alert.alert('Delete Expense', `Delete "${expense.description}"? This cannot be undone.`, [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteExpense(expenseId, user.id);
          navigation.goBack();
        },
      },
    ]);
  };

  const resolveSplitName = (splitUserId: string) => {
    if (splitUserId === user?.id) return 'You';
    if (splitUserId.startsWith('contact_')) {
      const contact = CONTACTS.find(c => c.id === splitUserId);
      return contact?.displayName || 'Unknown';
    }
    return memberNames[splitUserId] || 'Unknown';
  };

  if (!expense) {
    return (
      <SafeAreaView style={styles.safe}>
        <Text style={styles.notFound}>Expense not found.</Text>
      </SafeAreaView>
    );
  }

  const meta = getCategoryMeta(expense.category);

  return (
    <SafeAreaView style={styles.safe}>
      <CustomToolbar title="Expense Detail" />
      <ScrollView contentContainerStyle={styles.container}>
        {/* Header */}
        <View style={styles.headerCard}>
          <Text style={styles.emoji}>{meta.emoji}</Text>
          <Text style={styles.title}>{expense.description}</Text>
          <Text style={styles.amount}>{formatCurrency(expense.amount, expense.currency)}</Text>
          <Text style={styles.date}>{formatDate(expense.date)} · {meta.label}</Text>
        </View>

        {/* Split breakdown */}
        <Text style={styles.sectionTitle}>Split breakdown</Text>
        {splits.length === 0 ? (
          <Text style={styles.empty}>No split details found.</Text>
        ) : (
          splits.map(split => (
            <View key={split.id} style={styles.splitRow}>
              <Text style={styles.splitUser}>
                {resolveSplitName(split.userId)}
              </Text>
              <Text style={styles.splitAmount}>{formatCurrency(split.amount, expense.currency)}</Text>
            </View>
          ))
        )}

        {/* Receipt */}
        {expense.receiptImageUri ? (
          <>
            <Text style={styles.sectionTitle}>Receipt</Text>
            <Image source={{uri: expense.receiptImageUri}} style={styles.receipt} resizeMode="cover" />
          </>
        ) : null}

        {/* Location */}
        {expense.locationName ? (
          <>
            <Text style={styles.sectionTitle}>Location</Text>
            <TouchableOpacity
              style={styles.locationRow}
              onPress={() =>
                expense.locationLat && expense.locationLon
                  ? openInMaps(String(expense.locationLat), String(expense.locationLon), expense.locationName!)
                  : null
              }>
              <Text style={styles.locationText}>📍 {expense.locationName}</Text>
              <Text style={styles.mapsLink}>Open Maps →</Text>
            </TouchableOpacity>
          </>
        ) : null}

        {/* Audit history */}
        <Text style={styles.sectionTitle}>Audit history</Text>
        {auditLogs.length === 0 ? (
          <Text style={styles.empty}>No changes recorded.</Text>
        ) : (
          auditLogs.map(log => (
            <View key={log.id} style={styles.auditRow}>
              <Text style={styles.auditAction}>{log.action.toUpperCase()}</Text>
              <Text style={styles.auditTime}>{formatDateTime(log.timestamp)}</Text>
            </View>
          ))
        )}

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.editBtn}
            onPress={() =>
              navigation.navigate('EditExpense', {expenseId, groupId: expense.groupId})
            }>
            <Text style={styles.editBtnText}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
            <Text style={styles.deleteBtnText}>Delete</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: '#f8f8fc'},
  container: {padding: 16, paddingBottom: 48},
  notFound: {textAlign: 'center', marginTop: 48, color: '#999'},
  headerCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  emoji: {fontSize: 40, marginBottom: 8},
  title: {fontSize: 20, fontWeight: '700', color: '#1a1a2e', textAlign: 'center'},
  amount: {fontSize: 28, fontWeight: '800', color: '#6C5CE7', marginTop: 4},
  date: {fontSize: 13, color: '#999', marginTop: 4},
  sectionTitle: {fontSize: 13, fontWeight: '700', color: '#999', textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 20, marginBottom: 10},
  splitRow: {flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f0f0f0'},
  splitUser: {fontSize: 15, color: '#333'},
  splitAmount: {fontSize: 15, fontWeight: '600', color: '#333'},
  receipt: {width: '100%', height: 200, borderRadius: 12},
  locationRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, backgroundColor: '#fff', borderRadius: 12},
  locationText: {fontSize: 14, color: '#333', flex: 1},
  mapsLink: {fontSize: 13, color: '#6C5CE7', fontWeight: '600'},
  auditRow: {flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f5f5f5'},
  auditAction: {fontSize: 13, fontWeight: '700', color: '#6C5CE7'},
  auditTime: {fontSize: 12, color: '#999'},
  empty: {fontSize: 13, color: '#bbb', fontStyle: 'italic'},
  actions: {flexDirection: 'row', gap: 12, marginTop: 28},
  editBtn: {flex: 1, backgroundColor: '#6C5CE7', paddingVertical: 14, borderRadius: 12, alignItems: 'center'},
  editBtnText: {color: '#fff', fontWeight: '700'},
  deleteBtn: {flex: 1, backgroundColor: '#fff', paddingVertical: 14, borderRadius: 12, alignItems: 'center', borderWidth: 1, borderColor: '#e74c3c'},
  deleteBtnText: {color: '#e74c3c', fontWeight: '700'},
});
