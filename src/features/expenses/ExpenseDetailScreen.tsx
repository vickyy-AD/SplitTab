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
import {useTheme} from '@/theme/ThemeContext';

export default function ExpenseDetailScreen() {
  const {colors, isDark} = useTheme();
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
      <SafeAreaView style={[styles.safe, {backgroundColor: colors.background}]}>
        <CustomToolbar title="Expense Detail" />
        <View style={styles.centered}>
          <Text style={[styles.notFound, {color: colors.subText}]}>Expense not found.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const meta = getCategoryMeta(expense.category);

  return (
    <SafeAreaView style={[styles.safe, {backgroundColor: colors.background}]}>
      <CustomToolbar title="Expense Detail" />
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={[styles.headerCard, {backgroundColor: colors.card, shadowColor: colors.shadow, shadowOpacity: isDark ? 0.3 : 0.08}]}>
          <View style={[styles.emojiContainer, {backgroundColor: colors.background}]}>
            <Text style={styles.emoji}>{meta.emoji}</Text>
          </View>
          <Text style={[styles.title, {color: colors.text}]}>{expense.description}</Text>
          <Text style={[styles.amount, {color: colors.primary}]}>{formatCurrency(expense.amount, expense.currency)}</Text>
          <Text style={[styles.date, {color: colors.subText}]}>{formatDate(expense.date)} · {meta.label}</Text>
        </View>

        {/* Split breakdown */}
        <Text style={[styles.sectionTitle, {color: colors.subText}]}>Split breakdown</Text>
        <View style={[styles.section, {backgroundColor: colors.card}]}>
          {splits.length === 0 ? (
            <Text style={[styles.empty, {color: colors.subText}]}>No split details found.</Text>
          ) : (
            splits.map((split, i) => (
              <View key={split.id} style={[styles.splitRow, i < splits.length - 1 && {borderBottomColor: colors.border, borderBottomWidth: 1}]}>
                <Text style={[styles.splitUser, {color: colors.text}]}>
                  {resolveSplitName(split.userId)}
                </Text>
                <Text style={[styles.splitAmount, {color: colors.text}]}>{formatCurrency(split.amount, expense.currency)}</Text>
              </View>
            ))
          )}
        </View>

        {/* Receipt */}
        {expense.receiptImageUri ? (
          <>
            <Text style={[styles.sectionTitle, {color: colors.subText}]}>Receipt</Text>
            <Image source={{uri: expense.receiptImageUri}} style={styles.receipt} resizeMode="cover" />
          </>
        ) : null}

        {/* Location */}
        {expense.locationName ? (
          <>
            <Text style={[styles.sectionTitle, {color: colors.subText}]}>Location</Text>
            <TouchableOpacity
              style={[styles.locationRow, {backgroundColor: colors.card}]}
              activeOpacity={0.7}
              onPress={() =>
                expense.locationLat && expense.locationLon
                  ? openInMaps(String(expense.locationLat), String(expense.locationLon), expense.locationName!)
                  : null
              }>
              <View style={styles.locationInfo}>
                <Text style={[styles.locationText, {color: colors.text}]} numberOfLines={1}>📍 {expense.locationName}</Text>
                <Text style={[styles.mapsLink, {color: colors.primary}]}>Open in Maps</Text>
              </View>
              <Text style={[styles.arrow, {color: colors.subText}]}>→</Text>
            </TouchableOpacity>
          </>
        ) : null}

        {/* Audit history */}
        <Text style={[styles.sectionTitle, {color: colors.subText}]}>Audit history</Text>
        <View style={[styles.section, {backgroundColor: colors.card}]}>
          {auditLogs.length === 0 ? (
            <Text style={[styles.empty, {color: colors.subText}]}>No changes recorded.</Text>
          ) : (
            auditLogs.map((log, i) => (
              <View key={log.id} style={[styles.auditRow, i < auditLogs.length - 1 && {borderBottomColor: colors.border, borderBottomWidth: 1}]}>
                <Text style={[styles.auditAction, {color: colors.primary}]}>{log.action.toUpperCase()}</Text>
                <Text style={[styles.auditTime, {color: colors.subText}]}>{formatDateTime(log.timestamp)}</Text>
              </View>
            ))
          )}
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.editBtn, {backgroundColor: colors.primary}]}
            onPress={() =>
              navigation.navigate('EditExpense', {expenseId, groupId: expense.groupId})
            }>
            <Text style={[styles.editBtnText, {color: colors.textOnPrimary}]}>Edit Expense</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.deleteBtn, {borderColor: colors.error}]} 
            onPress={handleDelete}
          >
            <Text style={[styles.deleteBtnText, {color: colors.error}]}>Delete</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1},
  container: {padding: 16, paddingBottom: 48},
  centered: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  notFound: {fontSize: 16, fontWeight: '600'},
  headerCard: {
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    marginBottom: 24,
    elevation: 4,
    shadowOffset: {width: 0, height: 4},
    shadowRadius: 12,
  },
  emojiContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    elevation: 2,
  },
  emoji: {fontSize: 40},
  title: {fontSize: 22, fontWeight: '800', textAlign: 'center'},
  amount: {fontSize: 32, fontWeight: '900', marginTop: 8},
  date: {fontSize: 14, fontWeight: '600', marginTop: 6},
  sectionTitle: {
    fontSize: 12, 
    fontWeight: '800', 
    textTransform: 'uppercase', 
    letterSpacing: 1, 
    marginTop: 28, 
    marginBottom: 12,
    marginLeft: 4,
  },
  section: {
    borderRadius: 20,
    paddingHorizontal: 16,
    overflow: 'hidden',
  },
  splitRow: {
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    paddingVertical: 16,
  },
  splitUser: {fontSize: 16, fontWeight: '600'},
  splitAmount: {fontSize: 16, fontWeight: '700'},
  receipt: {width: '100%', height: 250, borderRadius: 20, marginTop: 4},
  locationRow: {
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    padding: 16, 
    borderRadius: 20,
  },
  locationInfo: {flex: 1},
  locationText: {fontSize: 15, fontWeight: '700'},
  mapsLink: {fontSize: 13, fontWeight: '600', marginTop: 4},
  arrow: {fontSize: 18, fontWeight: '900'},
  auditRow: {
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    paddingVertical: 14,
  },
  auditAction: {fontSize: 13, fontWeight: '800'},
  auditTime: {fontSize: 12, fontWeight: '500'},
  empty: {fontSize: 14, fontStyle: 'italic', paddingVertical: 16, textAlign: 'center'},
  actions: {flexDirection: 'row', gap: 12, marginTop: 40},
  editBtn: {
    flex: 2, 
    paddingVertical: 18, 
    borderRadius: 16, 
    alignItems: 'center',
    elevation: 4,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  editBtnText: {fontWeight: '800', fontSize: 16},
  deleteBtn: {
    flex: 1, 
    paddingVertical: 18, 
    borderRadius: 16, 
    alignItems: 'center', 
    borderWidth: 2,
  },
  deleteBtnText: {fontWeight: '800', fontSize: 15},
});
