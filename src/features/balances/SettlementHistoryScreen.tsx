import React, {useEffect, useState} from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, SafeAreaView,
} from 'react-native';
import {useRoute} from '@react-navigation/native';
import {SettlementHistoryRouteProp} from '@/types/navigation';
import {useBalancesStore} from '@/store/balances.store';
import {Settlement} from '@/types/models';
import {formatCurrency} from '@/utils/currency';
import {formatDateTime} from '@/utils/date';
import EmptyState from '@/components/EmptyState';
import CustomToolbar from '@/components/CustomToolbar';

export default function SettlementHistoryScreen() {
  const route = useRoute<SettlementHistoryRouteProp>();
  const {groupId} = route.params;

  const {settlements, loadSettlements} = useBalancesStore();
  const [filterUser, setFilterUser] = useState<string | null>(null);

  useEffect(() => {
    loadSettlements(groupId);
  }, [groupId, loadSettlements]);

  const uniqueUsers = Array.from(
    new Set(settlements.flatMap(s => [s.fromUserId, s.toUserId])),
  );

  const filtered = filterUser
    ? settlements.filter(s => s.fromUserId === filterUser || s.toUserId === filterUser)
    : settlements;

  const renderItem = ({item}: {item: Settlement}) => (
    <View style={styles.card}>
      <View style={styles.cardLeft}>
        <Text style={styles.from}>{item.fromUserId}</Text>
        <Text style={styles.arrow}>→</Text>
        <Text style={styles.to}>{item.toUserId}</Text>
      </View>
      <View style={styles.cardRight}>
        <Text style={styles.amount}>{formatCurrency(item.amount, item.currency)}</Text>
        <Text style={styles.date}>{formatDateTime(item.settledAt)}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <CustomToolbar title="Settlement History" />
      {/* Filter by member */}
      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.filterChip, !filterUser && styles.filterActive]}
          onPress={() => setFilterUser(null)}>
          <Text style={[styles.filterText, !filterUser && styles.filterTextActive]}>All</Text>
        </TouchableOpacity>
        {uniqueUsers.map(uid => (
          <TouchableOpacity
            key={uid}
            style={[styles.filterChip, filterUser === uid && styles.filterActive]}
            onPress={() => setFilterUser(filterUser === uid ? null : uid)}>
            <Text style={[styles.filterText, filterUser === uid && styles.filterTextActive]}>
              {uid.length > 10 ? uid.slice(0, 10) + '…' : uid}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={s => s.id}
        renderItem={renderItem}
        contentContainerStyle={filtered.length === 0 ? styles.empty : styles.list}
        ListEmptyComponent={<EmptyState emoji="📋" title="No settlements" subtitle="Record a settlement to see it here." />}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: '#f8f8fc'},
  filterRow: {flexDirection: 'row', flexWrap: 'wrap', padding: 12, gap: 8, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0'},
  filterChip: {paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, backgroundColor: '#f0f0f0'},
  filterActive: {backgroundColor: '#6C5CE7'},
  filterText: {fontSize: 13, fontWeight: '600', color: '#555'},
  filterTextActive: {color: '#fff'},
  list: {padding: 16, paddingBottom: 40},
  empty: {flex: 1},
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.06,
    shadowRadius: 3,
  },
  cardLeft: {flexDirection: 'row', alignItems: 'center', gap: 8},
  from: {fontSize: 14, fontWeight: '700', color: '#e74c3c'},
  arrow: {fontSize: 16, color: '#999'},
  to: {fontSize: 14, fontWeight: '700', color: '#27ae60'},
  cardRight: {alignItems: 'flex-end'},
  amount: {fontSize: 15, fontWeight: '700', color: '#6C5CE7'},
  date: {fontSize: 11, color: '#999', marginTop: 3},
});
