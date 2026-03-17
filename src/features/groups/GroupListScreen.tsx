import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {GroupsStackParamList} from '@/types/navigation';
import {useGroupsStore} from '@/store/groups.store';
import {useAuthStore} from '@/store/auth.store';
import {Group} from '@/types/models';
import Avatar from '@/components/Avatar';
import EmptyState from '@/components/EmptyState';
import {timeAgo} from '@/utils/date';
import {formatCurrency} from '@/utils/currency';

type Props = {
  navigation: NativeStackNavigationProp<GroupsStackParamList, 'GroupList'>;
};

export default function GroupListScreen({navigation}: Props) {
  const {groups, loadGroups, setActiveGroup} = useGroupsStore();
  const {user} = useAuthStore();
  const [showArchived, setShowArchived] = useState(false);

  useEffect(() => {
    loadGroups();
  }, [loadGroups]);

  const filtered = groups.filter(g => g.isArchived === showArchived);

  const handlePress = (group: Group) => {
    setActiveGroup(group.id);
    navigation.navigate('GroupDetail', {groupId: group.id});
  };

  const renderItem = ({item}: {item: Group}) => (
    <TouchableOpacity style={styles.card} onPress={() => handlePress(item)}>
      <View style={styles.cardLeft}>
        <Text style={styles.icon}>{item.icon}</Text>
        <View>
          <Text style={styles.groupName}>{item.name}</Text>
          <Text style={styles.activity}>{timeAgo(item.lastActivityAt)}</Text>
        </View>
      </View>
      <View style={styles.cardRight}>
        <Text style={styles.spend}>
          {formatCurrency(item.totalSpend, user?.preferredCurrency ?? 'INR')}
        </Text>
        <Text style={styles.spendLabel}>total spend</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Groups</Text>
        {user && <Avatar name={user.displayName} color={user.avatarColor} size={36} />}
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, !showArchived && styles.tabActive]}
          onPress={() => setShowArchived(false)}>
          <Text style={[styles.tabText, !showArchived && styles.tabTextActive]}>Active</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, showArchived && styles.tabActive]}
          onPress={() => setShowArchived(true)}>
          <Text style={[styles.tabText, showArchived && styles.tabTextActive]}>Archived</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={g => g.id}
        renderItem={renderItem}
        contentContainerStyle={filtered.length === 0 ? styles.empty : styles.list}
        ListEmptyComponent={
          <EmptyState
            emoji="🏖️"
            title="No groups yet"
            subtitle="Tap + to create your first group"
          />
        }
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('CreateGroup')}>
        <Text style={styles.fabText}>＋</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: '#f8f8fc'},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
  },
  title: {fontSize: 28, fontWeight: '800', color: '#1a1a2e'},
  tabs: {flexDirection: 'row', paddingHorizontal: 20, marginBottom: 8, gap: 8},
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#eee',
  },
  tabActive: {backgroundColor: '#6C5CE7'},
  tabText: {fontSize: 14, fontWeight: '600', color: '#666'},
  tabTextActive: {color: '#fff'},
  list: {paddingHorizontal: 16, paddingBottom: 100},
  empty: {flex: 1},
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  cardLeft: {flexDirection: 'row', alignItems: 'center', gap: 12},
  icon: {fontSize: 32},
  groupName: {fontSize: 16, fontWeight: '700', color: '#1a1a2e'},
  activity: {fontSize: 12, color: '#999', marginTop: 2},
  cardRight: {alignItems: 'flex-end'},
  spend: {fontSize: 16, fontWeight: '700', color: '#6C5CE7'},
  spendLabel: {fontSize: 11, color: '#999'},
  fab: {
    position: 'absolute',
    right: 24,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#6C5CE7',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#6C5CE7',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  fabText: {fontSize: 28, color: '#fff', lineHeight: 32},
});
