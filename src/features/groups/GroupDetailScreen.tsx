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
import {useTheme} from '@/theme/ThemeContext';
import {groupRepository} from '@/database/repositories/groupRepository';
import {getUserName} from '@/utils/userMapper';
import {exchangeRateRepository} from '@/database/repositories/exchangeRateRepository';
import {convertAmount as convertSync} from '@/utils/currencyConverter';

export default function GroupDetailScreen() {
  const {colors, isDark} = useTheme();
  const route = useRoute<GroupDetailRouteProp>();
  const navigation = useNavigation<GroupsNavProp>();
  const {groupId} = route.params;

  const {groups, archiveGroup, unarchiveGroup} = useGroupsStore();
  const expenses = useExpensesStore(state => state.expenses);
  const {user} = useAuthStore();
  const [nameMap, setNameMap] = useState<Record<string, string>>({});
  const [ratesMap, setRatesMap] = useState<Record<string, number>>({});

  useEffect(() => {
    (async () => {
      const [members, rates] = await Promise.all([
        groupRepository.getMembersWithNames(groupId),
        exchangeRateRepository.getAllLatest(),
      ]);
      setRatesMap(rates);
      const map: Record<string, string> = {};
      members.forEach(m => {
        map[m.userId] = m.displayName;
      });
      setNameMap(map);
    })();
  }, [groupId]);

  const group = groups.find(g => g.id === groupId);
  const groupExpenses = expenses.filter(e => e.groupId === groupId);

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
    const prefCurrency = user?.preferredCurrency ?? 'INR';
    const amountInPref = convertSync(item.amount, item.currency as any, prefCurrency, ratesMap);
    return (
      <TouchableOpacity
        style={[
          styles.expenseCard, 
          {
            backgroundColor: colors.card,
            shadowColor: colors.shadow,
            shadowOpacity: isDark ? 0.3 : 0.06,
          }
        ]}
        onPress={() => navigation.navigate('ExpenseDetail', {expenseId: item.id})}
        activeOpacity={0.7}
      >
        <View style={[styles.expenseEmojiContainer, {backgroundColor: isDark ? '#2C2C2E' : '#F5F5F7'}]}>
          <Text style={styles.expenseEmoji}>{meta.emoji}</Text>
        </View>
        <View style={styles.expenseInfo}>
          <Text style={[styles.expenseDesc, {color: colors.text}]}>{item.description}</Text>
          <Text style={[styles.expenseDate, {color: colors.subText}]}>
            {formatDate(item.date)} · Paid by {getUserName(item.paidBy, user?.id, nameMap)}
          </Text>
        </View>
        <Text style={[styles.expenseAmount, {color: colors.primary}]}>
          {formatCurrency(amountInPref, prefCurrency)}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.safe, {backgroundColor: colors.background}]} edges={['top']}>
      <CustomToolbar title={group.name} />
      
      <View style={[styles.headerCard, {backgroundColor: colors.background, borderBottomColor: colors.border}]}>
        <View style={[styles.groupIconContainer, {backgroundColor: isDark ? colors.card : '#F0F0F0'}]}>
          <Text style={styles.groupIcon}>{group.icon}</Text>
        </View>
        <View style={{flex: 1}}>
          <Text style={[styles.groupName, {color: colors.text}]}>{group.name}</Text>
          {group.description ? (
            <Text style={[styles.groupDesc, {color: colors.subText}]}>{group.description}</Text>
          ) : null}
        </View>
        <TouchableOpacity 
          style={[styles.archiveBtn, {borderColor: colors.border, backgroundColor: isDark ? colors.card : 'transparent'}]} 
          onPress={handleArchiveToggle}
        >
          <Text style={[styles.archiveBtnText, {color: colors.subText}]}>
            {group.isArchived ? 'Unarchive' : 'Archive'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.actionBar, {backgroundColor: colors.background}]}>
        <TouchableOpacity
          style={[styles.actionBtn, {backgroundColor: colors.primary}]}
          onPress={() => navigation.navigate('AddExpense', {groupId})}>
          <Text style={styles.actionBtnText}>+ Add Expense</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionBtn, styles.actionBtnOutline, {borderColor: colors.primary, backgroundColor: colors.card}]}
          onPress={() => navigation.navigate('Balances', {groupId})}>
          <Text style={[styles.actionBtnOutlineText, {color: colors.primary}]}>Balances</Text>
        </TouchableOpacity>
      </View>

      <Text style={[styles.sectionLabel, {color: colors.subText}]}>Activity</Text>
      <FlatList
        data={groupExpenses}
        keyExtractor={e => e.id}
        renderItem={renderExpense}
        contentContainerStyle={groupExpenses.length === 0 ? styles.empty : styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState emoji="🧾" title="No expenses yet" subtitle="Tap 'Add Expense' to start tracking" />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1},
  headerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 16,
    borderBottomWidth: 1,
  },
  groupIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupIcon: {fontSize: 32},
  groupName: {fontSize: 20, fontWeight: '800'},
  groupDesc: {fontSize: 14, marginTop: 2},
  archiveBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  archiveBtnText: {fontSize: 11, fontWeight: '700', textTransform: 'uppercase'},
  actionBar: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  actionBtnOutline: {backgroundColor: 'transparent', borderWidth: 1.5},
  actionBtnText: {color: '#fff', fontWeight: '800', fontSize: 14},
  actionBtnOutlineText: {fontWeight: '800', fontSize: 14},
  sectionLabel: {
    fontSize: 12,
    fontWeight: '800',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 40,
    flexGrow: 1,
  },
  empty: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  expenseCard: {
    borderRadius: 18,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 12,
    elevation: 2,
    shadowOffset: {width: 0, height: 2},
    shadowRadius: 6,
  },
  expenseEmojiContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expenseEmoji: {fontSize: 24},
  expenseInfo: {flex: 1},
  expenseDesc: {fontSize: 15, fontWeight: '700'},
  expenseDate: {fontSize: 12, marginTop: 2},
  expenseAmount: {fontSize: 16, fontWeight: '800'},
});
