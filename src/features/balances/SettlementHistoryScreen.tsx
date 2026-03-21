import React, {useEffect, useState} from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, SafeAreaView, ScrollView,
} from 'react-native';
import {useRoute} from '@react-navigation/native';
import {SettlementHistoryRouteProp} from '@/types/navigation';
import {useBalancesStore} from '@/store/balances.store';
import {useAuthStore} from '@/store/auth.store';
import {Settlement} from '@/types/models';
import {formatCurrency} from '@/utils/currency';
import {formatDateTime} from '@/utils/date';
import EmptyState from '@/components/EmptyState';
import CustomToolbar from '@/components/CustomToolbar';
import {useTheme} from '@/theme/ThemeContext';
import {groupRepository} from '@/database/repositories/groupRepository';
import {getUserName} from '@/utils/userMapper';

export default function SettlementHistoryScreen() {
  const {colors, isDark} = useTheme();
  const route = useRoute<SettlementHistoryRouteProp>();
  const {groupId} = route.params;

  const {settlements, loadSettlements} = useBalancesStore();
  const [filterUser, setFilterUser] = useState<string | null>(null);
  const {user} = useAuthStore();
  const [nameMap, setNameMap] = useState<Record<string, string>>({});

  useEffect(() => {
    loadSettlements(groupId);
    (async () => {
      const mems = await groupRepository.getMembersWithNames(groupId);
      const map: Record<string, string> = {};
      mems.forEach(m => {
        map[m.userId] = m.displayName;
      });
      setNameMap(map);
    })();
  }, [groupId, loadSettlements]);

  const uniqueUsers = Array.from(
    new Set(settlements.flatMap(s => [s.fromUserId, s.toUserId])),
  );

  const filtered = filterUser
    ? settlements.filter(s => s.fromUserId === filterUser || s.toUserId === filterUser)
    : settlements;

  const renderItem = ({item}: {item: Settlement}) => (
    <View style={[styles.card, {backgroundColor: colors.card, shadowColor: colors.shadow, shadowOpacity: isDark ? 0.3 : 0.06}]}>
      <View style={styles.cardLeft}>
        <View style={styles.settlementFlow}>
          <Text style={[styles.from, {color: colors.error}]}>
            {getUserName(item.fromUserId, user?.id, {[item.fromUserId]: item.fromName || ''})}
          </Text>
          <Text style={[styles.arrow, {color: colors.subText}]}>→</Text>
          <Text style={[styles.to, {color: colors.success}]}>
            {getUserName(item.toUserId, user?.id, {[item.toUserId]: item.toName || ''})}
          </Text>
        </View>
        {item.note && <Text style={[styles.note, {color: colors.subText}]}>{item.note}</Text>}
      </View>
      <View style={styles.cardRight}>
        <Text style={[styles.amount, {color: colors.primary}]}>{formatCurrency(item.amount, item.currency)}</Text>
        <Text style={[styles.date, {color: colors.subText}]}>{formatDateTime(item.settledAt)}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.safe, {backgroundColor: colors.background}]}>
      <CustomToolbar title="Settlement History" />
      
      <View style={[styles.filterRow, {backgroundColor: colors.background, borderBottomColor: colors.border}]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <TouchableOpacity
            style={[
              styles.filterChip, 
              {backgroundColor: !filterUser ? colors.primary : colors.card, borderColor: colors.border}
            ]}
            onPress={() => setFilterUser(null)}>
            <Text style={[styles.filterText, {color: !filterUser ? '#FFF' : colors.subText}]}>All</Text>
          </TouchableOpacity>
          {uniqueUsers.map(uid => (
            <TouchableOpacity
              key={uid}
              style={[
                styles.filterChip, 
                {backgroundColor: filterUser === uid ? colors.primary : colors.card, borderColor: colors.border}
              ]}
              onPress={() => setFilterUser(filterUser === uid ? null : uid)}>
              <Text style={[styles.filterText, {color: filterUser === uid ? '#FFF' : colors.subText}]}>
                {getUserName(uid, user?.id, nameMap)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={s => s.id}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={filtered.length === 0 ? styles.empty : styles.list}
        ListEmptyComponent={<EmptyState emoji="📋" title="No settlements" subtitle="Record a settlement to see it here." />}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1},
  filterRow: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1.5,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
  },
  filterText: {fontSize: 13, fontWeight: '700'},
  list: {padding: 16, paddingBottom: 40},
  empty: {flex: 1},
  card: {
    borderRadius: 18,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    elevation: 2,
    shadowOffset: {width: 0, height: 2},
    shadowRadius: 6,
  },
  cardLeft: {flex: 1, gap: 4},
  settlementFlow: {flexDirection: 'row', alignItems: 'center', gap: 10},
  from: {fontSize: 14, fontWeight: '800'},
  arrow: {fontSize: 18, fontWeight: '900'},
  to: {fontSize: 14, fontWeight: '800'},
  note: {fontSize: 12, fontWeight: '500', marginTop: 4},
  cardRight: {alignItems: 'flex-end', marginLeft: 12},
  amount: {fontSize: 16, fontWeight: '800'},
  date: {fontSize: 11, fontWeight: '500', marginTop: 4},
});
