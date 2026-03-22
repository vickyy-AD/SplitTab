import React, {useEffect, useState} from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, SafeAreaView, ScrollView, Modal, FlatList, ActivityIndicator, Alert,
} from 'react-native';
import {useRoute, useNavigation} from '@react-navigation/native';
import {SettlementRouteProp, GroupsNavProp} from '@/types/navigation';
import {useBalancesStore} from '@/store/balances.store';
import {useAuthStore} from '@/store/auth.store';
import {Currency} from '@/types/models';
import CustomToolbar from '@/components/CustomToolbar';
import {useTheme} from '@/theme/ThemeContext';
import {groupRepository} from '@/database/repositories/groupRepository';
import {exchangeRateRepository} from '@/database/repositories/exchangeRateRepository';
import {useExpensesStore} from '@/store/expenses.store';
import {getUserName} from '@/utils/userMapper';
import {convertAmount, convertCurrency} from '@/api/currency.service';
import {convertAmount as convertSync} from '@/utils/currencyConverter';

const CURRENCIES: Currency[] = ['INR', 'USD', 'EUR'];

export default function SettlementScreen() {
  const {colors, isDark} = useTheme();
  const route = useRoute<SettlementRouteProp>();
  const navigation = useNavigation<GroupsNavProp>();
  const {groupId, fromUserId, toUserId: initialToUserId} = route.params;

  const {recordSettlement, computeBalances} = useBalancesStore();
  const {expenses, splitsByExpense} = useExpensesStore();
  const {user} = useAuthStore();

  const [baseAmount, setBaseAmount] = useState<number>(0);
  const [currency, setCurrency] = useState<Currency>(user?.preferredCurrency ?? 'INR');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [targetUserId, setTargetUserId] = useState(initialToUserId || '');
  const [members, setMembers] = useState<Array<{userId: string; displayName: string}>>([]);
  const [isPickerVisible, setIsPickerVisible] = useState(false);
  const [isLoadingMembers, setIsLoadingMembers] = useState(true);
  const [nameMap, setNameMap] = useState<Record<string, string>>({});
  const [ratesMap, setRatesMap] = useState<Record<string, number>>({});

  const from = fromUserId ?? user?.id ?? '';
  const baseCurrency = user?.preferredCurrency ?? 'INR';
  const selectedMember = members.find(m => m.userId === targetUserId);

  // The value shown in the UI input
  const displayValue = baseAmount > 0 
    ? convertSync(baseAmount, baseCurrency, currency, ratesMap).toString() 
    : '';

  const handleCurrencyChange = async (newCurrency: Currency) => {
    if (newCurrency === currency || !displayValue) {
      setCurrency(newCurrency);
      return;
    }

    setLoading(true);
    try {
      const numericAmount = parseFloat(displayValue);
      const converted = await convertCurrency(numericAmount, currency, newCurrency);
      // Update baseAmount so displayValue follows the new amount in base currency
      const result = await convertAmount(converted, newCurrency, baseCurrency);
      setBaseAmount(result.converted);
      setCurrency(newCurrency);
    } catch (e) {
      console.log('Conversion failed', e);
      Alert.alert('Error', 'Failed to convert currency. Check your connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const [mems, rates] = await Promise.all([
          groupRepository.getMembersWithNames(groupId),
          exchangeRateRepository.getAllLatest(),
        ]);
        setRatesMap(rates);
        const map: Record<string, string> = {};
        mems.forEach((m: any) => {
          map[m.userId] = m.displayName;
        });
        setNameMap(map);
        // Don't include the 'from' user in the 'to' list
        setMembers(mems.filter((m: any) => m.userId !== from));
      } finally {
        setIsLoadingMembers(false);
      }
    })();
  }, [groupId, from]);

  const handleSettle = async () => {
    if (!user || !displayValue || !targetUserId) {return;}
    const numericAmount = parseFloat(displayValue);
    if (isNaN(numericAmount) || numericAmount <= 0) {return;}

    setIsSubmitting(true);
    try {
      await recordSettlement(
        groupId,
        from,
        targetUserId,
        numericAmount,
        currency,
        note.trim() || undefined,
        user.id,
      );
      // Refresh balances immediately
      const formattedExpenses = expenses
        .filter(e => e.groupId === groupId)
        .map(e => ({
          paidBy: e.paidBy,
          splits: splitsByExpense[e.id] || [],
        }));
      await computeBalances(formattedExpenses, groupId, currency);
      navigation.goBack();
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderMemberItem = ({item}: {item: {userId: string; displayName: string}}) => (
    <TouchableOpacity
      style={[styles.memberItem, {borderBottomColor: colors.border}]}
      onPress={() => {
        setTargetUserId(item.userId);
        setIsPickerVisible(false);
      }}
    >
      <Text style={[styles.memberName, {color: colors.text}]}>
        {getUserName(item.userId, user?.id, nameMap)}
      </Text>
      {targetUserId === item.userId && <Text style={{color: colors.primary, fontWeight: '800'}}>✓</Text>}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.safe, {backgroundColor: colors.background}]}>
      <CustomToolbar title="Record Settlement" />
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Text style={[styles.label, {color: colors.subText}]}>From</Text>
        <Text style={[styles.value, {color: colors.text}]}>
          {getUserName(from, user?.id, nameMap)}
        </Text>

        <Text style={[styles.label, {color: colors.subText, marginTop: 24}]}>To</Text>
        <TouchableOpacity 
          style={[styles.selector, {backgroundColor: colors.card, borderColor: colors.border}]}
          onPress={() => setIsPickerVisible(true)}
          disabled={!!initialToUserId}
        >
          <Text style={[styles.value, {color: targetUserId ? colors.text : colors.subText}]}>
            {targetUserId ? getUserName(targetUserId, user?.id, nameMap) : 'Select member'}
          </Text>
          {!initialToUserId && <Text style={{color: colors.subText}}>▼</Text>}
        </TouchableOpacity>

        <Text style={[styles.label, {color: colors.text, marginTop: 32}]}>Amount</Text>
        <TextInput
          style={[styles.input, {backgroundColor: colors.card, borderColor: colors.border, color: colors.text}]}
          placeholder="0.00"
          placeholderTextColor={colors.subText}
          value={displayValue}
          onChangeText={val => {
            const numericVal = parseFloat(val) || 0;
            // Back-calculate baseAmount from the entered UI value
            setBaseAmount(convertSync(numericVal, currency, baseCurrency, ratesMap));
          }}
          keyboardType="decimal-pad"
        />

        <Text style={[styles.label, {color: colors.text}]}>Currency</Text>
        <View style={styles.row}>
          {CURRENCIES.map(c => (
            <TouchableOpacity 
              key={c} 
              style={[
                styles.chip, 
                {backgroundColor: currency === c ? colors.primary : colors.card, borderColor: colors.border}
              ]} 
              onPress={() => handleCurrencyChange(c)}
              disabled={loading}
            >
              <Text style={[styles.chipText, {color: currency === c ? '#FFF' : colors.subText}]}>{c}</Text>
            </TouchableOpacity>
          ))}
          {loading && (
            <ActivityIndicator color={colors.primary} style={{marginLeft: 8}} />
          )}
        </View>

        <Text style={[styles.label, {color: colors.text}]}>Note (optional)</Text>
        <TextInput 
          style={[styles.input, {backgroundColor: colors.card, borderColor: colors.border, color: colors.text}]} 
          placeholder="e.g. UPI transfer" 
          placeholderTextColor={colors.subText}
          value={note} 
          onChangeText={setNote} 
        />

        <TouchableOpacity
          style={[styles.btn, {backgroundColor: (displayValue && targetUserId) ? colors.primary : colors.border}, isSubmitting && styles.btnDisabled]}
          onPress={handleSettle}
          disabled={isSubmitting || !displayValue || !targetUserId}
          activeOpacity={0.8}
        >
          <Text style={styles.btnText}>{isSubmitting ? 'Saving…' : 'Record Settlement'}</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal visible={isPickerVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, {backgroundColor: colors.card}]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, {color: colors.text}]}>Select Member</Text>
              <TouchableOpacity onPress={() => setIsPickerVisible(false)}>
                <Text style={{color: colors.primary, fontWeight: '700'}}>Close</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={members}
              keyExtractor={item => item.userId}
              renderItem={renderMemberItem}
              ListEmptyComponent={
                <Text style={[styles.emptyText, {color: colors.subText}]}>
                  {isLoadingMembers ? 'Loading members...' : 'No other members found'}
                </Text>
              }
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1},
  container: {padding: 16, paddingBottom: 48},
  label: {fontSize: 14, fontWeight: '800', marginTop: 24, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 1},
  value: {fontSize: 18, fontWeight: '700'},
  selector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  input: {
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  row: {flexDirection: 'row', gap: 10, marginBottom: 8},
  chip: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
    borderWidth: 1.5,
  },
  chipText: {fontSize: 14, fontWeight: '700'},
  btn: {
    marginTop: 40,
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    elevation: 4,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  btnDisabled: {opacity: 0.6},
  btnText: {color: '#fff', fontWeight: '800', fontSize: 16},
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {fontSize: 20, fontWeight: '800'},
  memberItem: {
    paddingVertical: 16,
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  memberName: {fontSize: 16, fontWeight: '600'},
  emptyText: {textAlign: 'center', marginTop: 20, fontSize: 14},
});
