import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {GroupsTabParamList, RootStackParamList} from '@/types/navigation';
import {CompositeNavigationProp} from '@react-navigation/native';
import {useGroupsStore} from '@/store/groups.store';
import {useAuthStore} from '@/store/auth.store';
import {Group} from '@/types/models';
import Avatar from '@/components/Avatar';
import EmptyState from '@/components/EmptyState';
import {timeAgo} from '@/utils/date';
import {formatCurrency} from '@/utils/currency';
import {useTheme} from '@/theme/ThemeContext';
import {exchangeRateRepository} from '@/database/repositories/exchangeRateRepository';
import {convertAmount as convertSync} from '@/utils/currencyConverter';

type Props = {
  navigation: CompositeNavigationProp<
    NativeStackNavigationProp<GroupsTabParamList, 'GroupList'>,
    NativeStackNavigationProp<RootStackParamList>
  >;
};

export default function GroupListScreen({navigation}: Props) {
  const {colors, isDark} = useTheme();
  const groups = useGroupsStore(state => state.groups);
  const setActiveGroup = useGroupsStore(state => state.setActiveGroup);
  const user = useAuthStore(state => state.user);
  const [showArchived, setShowArchived] = useState(false);
  const [ratesMap, setRatesMap] = useState<Record<string, number>>({});

  useEffect(() => {
    exchangeRateRepository.getAllLatest().then(setRatesMap);
  }, []);

  const activeGroups = groups.filter(g => !g.isArchived);
  const archivedGroups = groups.filter(g => !!g.isArchived);
  const displayData = [...(showArchived ? archivedGroups : activeGroups)].reverse();

  const handlePress = (group: Group) => {
    setActiveGroup(group.id);
    navigation.navigate('GroupDetail', {groupId: group.id});
  };

  const renderItem = ({item}: {item: Group}) => (
    <TouchableOpacity 
      style={[
        styles.card, 
        {
          backgroundColor: colors.card,
          shadowColor: colors.shadow,
          shadowOpacity: isDark ? 0.3 : 0.08,
        }
      ]} 
      onPress={() => handlePress(item)}
      activeOpacity={0.7}
    >
      <View style={styles.cardLeft}>
        <View style={[styles.iconContainer, {backgroundColor: isDark ? '#2C2C2E' : '#F0F0F0'}]}>
          <Text style={styles.icon}>{item.icon}</Text>
        </View>
        <View>
          <Text style={[styles.groupName, {color: colors.text}]}>{item.name}</Text>
          <Text style={[styles.activity, {color: colors.subText}]}>{timeAgo(item.lastActivityAt)}</Text>
        </View>
      </View>
      <View style={styles.cardRight}>
        <Text style={[styles.spend, {color: colors.primary}]}>
          {formatCurrency(
            convertSync(item.totalSpend, 'INR', user?.preferredCurrency ?? 'INR', ratesMap), 
            user?.preferredCurrency ?? 'INR'
          )}
        </Text>
        <Text style={[styles.spendLabel, {color: colors.subText}]}>total spend</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.safe, {backgroundColor: colors.background}]} edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.title, {color: colors.text}]}>Groups</Text>
        {user && <Avatar name={user.displayName} color={user.avatarColor} size={40} />}
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity
          style={[
            styles.tab, 
            !showArchived ? {backgroundColor: colors.primary} : {backgroundColor: isDark ? '#1C1C1E' : '#EEE'}
          ]}
          onPress={() => setShowArchived(false)}>
          <Text style={[
            styles.tabText, 
            !showArchived ? {color: '#FFF'} : {color: colors.subText}
          ]}>Active</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tab, 
            showArchived ? {backgroundColor: colors.primary} : {backgroundColor: isDark ? '#1C1C1E' : '#EEE'}
          ]}
          onPress={() => setShowArchived(true)}>
          <Text style={[
            styles.tabText, 
            showArchived ? {color: '#FFF'} : {color: colors.subText}
          ]}>Archived</Text>
        </TouchableOpacity>
      </View>

      {displayData.length > 0 ? (
        <FlatList
          data={displayData}
          keyExtractor={g => g.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <View style={styles.empty}>
          <EmptyState
            emoji="🏖️"
            title="No groups yet"
            subtitle="Tap + to create your first group"
          />
        </View>
      )}

      <TouchableOpacity
        style={[
          styles.fab, 
          {
            backgroundColor: colors.primary,
            shadowColor: colors.primary,
          }
        ]}
        onPress={() => navigation.navigate('CreateGroup')}
        activeOpacity={0.8}
      >
        <Text style={styles.fabText}>＋</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
  },
  title: {fontSize: 28, fontWeight: '800'},
  tabs: {flexDirection: 'row', paddingHorizontal: 16, marginBottom: 16, gap: 10},
  tab: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 25,
  },
  tabText: {fontSize: 14, fontWeight: '700'},
  list: {
    paddingHorizontal: 16,
    paddingBottom: 100,
    flexGrow: 1,
  },
  empty: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  card: {
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 4,
    shadowOffset: {width: 0, height: 4},
    shadowRadius: 10,
  },
  cardLeft: {flexDirection: 'row', alignItems: 'center', gap: 16},
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {fontSize: 24},
  groupName: {fontSize: 17, fontWeight: '700'},
  activity: {fontSize: 12, marginTop: 2},
  cardRight: {alignItems: 'flex-end'},
  spend: {fontSize: 17, fontWeight: '800'},
  spendLabel: {fontSize: 11, fontWeight: '600', textTransform: 'uppercase', marginTop: 2},
  fab: {
    position: 'absolute',
    right: 24,
    bottom: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowOffset: {width: 0, height: 6},
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  fabText: {fontSize: 32, color: '#fff', lineHeight: 36},
});
