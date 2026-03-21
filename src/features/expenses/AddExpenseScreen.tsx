import React, {useState} from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, SafeAreaView, ScrollView, Alert,
} from 'react-native';
import {useRoute, useNavigation} from '@react-navigation/native';
import {AddExpenseRouteProp, GroupsNavProp} from '@/types/navigation';
import {useExpensesStore} from '@/store/expenses.store';
import {useGroupsStore} from '@/store/groups.store';
import {useAuthStore} from '@/store/auth.store';
import {SplitType, Category, Currency} from '@/types/models';
import {CATEGORIES} from '@/constants/categories';
import {calculateSplits} from '@/algorithms/splitCalculator';
import {convertAmount} from '@/api/currency.service';
import {generateId} from '@/utils/id';
import {launchImageLibrary} from 'react-native-image-picker';
import {searchLocations, LocationResult} from '@/api/location.service';
import {CONTACTS} from '@/constants/contacts';
import CustomToolbar from '@/components/CustomToolbar';

const SPLIT_TYPES: {key: SplitType; label: string}[] = [
  {key: 'equal', label: 'Equal'},
  {key: 'exact', label: 'Exact'},
  {key: 'percentage', label: '%'},
  {key: 'shares', label: 'Shares'},
];

const CURRENCIES: Currency[] = ['INR', 'USD', 'EUR'];

export default function AddExpenseScreen() {
  const route = useRoute<AddExpenseRouteProp>();
  const navigation = useNavigation<GroupsNavProp>();
  const {groupId} = route.params;

  const {addExpense} = useExpensesStore();
  const {getMembersForGroup, updateLastActivity} = useGroupsStore();
  const {user} = useAuthStore();

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>(user?.preferredCurrency ?? 'INR');
  const [category, setCategory] = useState<Category>('Food');
  const [splitType, setSplitType] = useState<SplitType>('equal');
  const [paidBy, setPaidBy] = useState(user?.id ?? '');
  const [receiptUri, setReceiptUri] = useState<string | undefined>();
  const [locationName, setLocationName] = useState<string | undefined>();
  const [locationResults, setLocationResults] = useState<LocationResult[]>([]);
  const [locationQuery, setLocationQuery] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [members, setMembers] = useState<{userId: string; displayName: string}[]>([]);
  const [exactAmounts, setExactAmounts] = useState<Record<string, string>>({});
  const [percentages, setPercentages] = useState<Record<string, string>>({});

  React.useEffect(() => {
    getMembersForGroup(groupId).then(groupMembers => {
      const formatted = groupMembers.map(m => {
        let name = 'Unknown';
        if (m.userId === user?.id) name = 'You';
        else if (m.userId.startsWith('contact_')) {
          const c = CONTACTS.find(c => c.id === m.userId);
          name = c?.displayName || 'Unknown';
        }
        return {userId: m.userId, displayName: name};
      });
      setMembers(formatted);
    });
  }, [groupId, getMembersForGroup, user?.id]);

  const handlePickReceipt = async () => {
    const result = await launchImageLibrary({mediaType: 'photo', quality: 0.8});
    if (result.assets?.[0]?.uri) {
      setReceiptUri(result.assets[0].uri);
    }
  };

  const handleLocationSearch = async (query: string) => {
    setLocationQuery(query);
    if (query.length < 2) {setLocationResults([]); return;}
    try {
      const results = await searchLocations(query);
      setLocationResults(results);
    } catch {}
  };

  const handleLocationSelect = (result: LocationResult) => {
    setLocationName(result.displayName);
    setLocationQuery(result.displayName);
    setLocationResults([]);
  };

  const handleSubmit = async () => {
    if (!user || !description.trim() || !amount) {return;}
    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      Alert.alert('Invalid amount');
      return;
    }

    setIsSubmitting(true);
    try {
      const memberIds = members.map(m => m.userId);

      const parsedExact: Record<string, number> = {};
      const parsedPercents: Record<string, number> = {};

      if (splitType === 'exact') {
        let sum = 0;
        for (const m of memberIds) {
          const val = parseFloat(exactAmounts[m]) || 0;
          parsedExact[m] = val;
          sum += val;
        }
        if (Math.abs(sum - numericAmount) > 0.01) {
          Alert.alert('Validation Error', `Exact amounts sum to ${sum}, but total is ${numericAmount}.`);
          setIsSubmitting(false);
          return;
        }
      } else if (splitType === 'percentage') {
        let sum = 0;
        for (const m of memberIds) {
          const val = parseFloat(percentages[m]) || 0;
          parsedPercents[m] = val;
          sum += val;
        }
        if (Math.abs(sum - 100) > 0.01) {
          Alert.alert('Validation Error', `Percentages sum to ${sum}%, but must equal 100%.`);
          setIsSubmitting(false);
          return;
        }
      }

      const expenseId = generateId();
      const splits = calculateSplits({
        expenseId,
        amount: numericAmount,
        memberIds,
        type: splitType,
        exactAmounts: parsedExact,
        percentages: parsedPercents,
      });

      const {rate} = await convertAmount(numericAmount, currency, user.preferredCurrency).catch(() => ({rate: 1, converted: numericAmount}));

      await addExpense(
        {
          groupId,
          description: description.trim(),
          amount: numericAmount,
          currency,
          category,
          paidBy,
          splitType,
          receiptImageUri: receiptUri,
          locationName,
          date: new Date().toISOString(),
          historicalExchangeRate: rate,
        },
        splits.map(({id: _id, ...s}) => s),
        user.id,
      );

      console.log("Splits:", splits);

      await updateLastActivity(groupId, numericAmount);
      navigation.goBack();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <CustomToolbar title="Add Expense" />
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">

        <Text style={styles.label}>Description *</Text>
        <TextInput style={styles.input} placeholder="What was this for?" value={description} onChangeText={setDescription} />

        <Text style={styles.label}>Amount *</Text>
        <View style={styles.row}>
          <TextInput
            style={[styles.input, {flex: 1}]}
            placeholder="0.00"
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
          />
          <View style={styles.currencyRow}>
            {CURRENCIES.map(c => (
              <TouchableOpacity key={c} style={[styles.chip, currency === c && styles.chipActive]} onPress={() => setCurrency(c)}>
                <Text style={[styles.chipText, currency === c && styles.chipTextActive]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <Text style={styles.label}>Category</Text>
        <View style={styles.row}>
          {CATEGORIES.map(cat => (
            <TouchableOpacity key={cat.key} style={[styles.chip, category === cat.key && styles.chipActive]} onPress={() => setCategory(cat.key)}>
              <Text style={[styles.chipText, category === cat.key && styles.chipTextActive]}>{cat.emoji} {cat.key}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Split type</Text>
        <View style={styles.row}>
          {SPLIT_TYPES.map(st => (
            <TouchableOpacity key={st.key} style={[styles.chip, splitType === st.key && styles.chipActive]} onPress={() => setSplitType(st.key)}>
              <Text style={[styles.chipText, splitType === st.key && styles.chipTextActive]}>{st.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {splitType === 'exact' && (
          <View style={styles.listSection}>
            <Text style={styles.label}>Exact Amounts</Text>
            {members.map(m => (
              <View key={m.userId} style={styles.splitInputRow}>
                <Text style={styles.splitInputName}>{m.displayName}</Text>
                <TextInput
                  style={styles.splitInputField}
                  keyboardType="decimal-pad"
                  placeholder="0.00"
                  value={exactAmounts[m.userId] || ''}
                  onChangeText={val => setExactAmounts(prev => ({...prev, [m.userId]: val}))}
                />
              </View>
            ))}
          </View>
        )}

        {splitType === 'percentage' && (
          <View style={styles.listSection}>
            <Text style={styles.label}>Percentages</Text>
            {members.map(m => (
              <View key={m.userId} style={styles.splitInputRow}>
                <Text style={styles.splitInputName}>{m.displayName}</Text>
                <TextInput
                  style={styles.splitInputField}
                  keyboardType="decimal-pad"
                  placeholder="0%"
                  value={percentages[m.userId] || ''}
                  onChangeText={val => setPercentages(prev => ({...prev, [m.userId]: val}))}
                />
              </View>
            ))}
          </View>
        )}

        <Text style={styles.label}>Location (optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="Search location..."
          value={locationQuery}
          onChangeText={handleLocationSearch}
        />
        {locationResults.map(r => (
          <TouchableOpacity key={r.placeId} style={styles.locationResult} onPress={() => handleLocationSelect(r)}>
            <Text style={styles.locationText} numberOfLines={1}>{r.displayName}</Text>
          </TouchableOpacity>
        ))}

        <TouchableOpacity style={styles.receiptBtn} onPress={handlePickReceipt}>
          <Text style={styles.receiptBtnText}>
            {receiptUri ? '✅ Receipt attached' : '📷 Attach receipt'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.submitBtn, isSubmitting && styles.submitDisabled]}
          onPress={handleSubmit}
          disabled={isSubmitting}>
          <Text style={styles.submitText}>{isSubmitting ? 'Saving…' : 'Add Expense'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: '#fff'},
  container: {padding: 20, paddingBottom: 48},
  label: {fontSize: 14, fontWeight: '600', color: '#555', marginTop: 16, marginBottom: 8},
  input: {borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: '#333'},
  row: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center'},
  currencyRow: {flexDirection: 'row', gap: 6, marginLeft: 8},
  chip: {paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#e0e0e0', backgroundColor: '#f9f9f9'},
  chipActive: {borderColor: '#6C5CE7', backgroundColor: '#6C5CE7'},
  chipText: {fontSize: 13, fontWeight: '600', color: '#333'},
  chipTextActive: {color: '#fff'},
  locationResult: {padding: 12, borderBottomWidth: 1, borderBottomColor: '#f0f0f0'},
  locationText: {fontSize: 14, color: '#333'},
  receiptBtn: {marginTop: 16, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#e0e0e0', alignItems: 'center', backgroundColor: '#f9f9f9'},
  receiptBtnText: {fontSize: 14, fontWeight: '600', color: '#333'},
  submitBtn: {marginTop: 24, backgroundColor: '#6C5CE7', paddingVertical: 16, borderRadius: 14, alignItems: 'center'},
  submitDisabled: {opacity: 0.6},
  submitText: {color: '#fff', fontWeight: '700', fontSize: 16},
  listSection: {marginTop: 16, backgroundColor: '#f9f9f9', padding: 12, borderRadius: 12},
  splitInputRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8},
  splitInputName: {fontSize: 14, color: '#333', flex: 1},
  splitInputField: {width: 80, borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8, padding: 8, textAlign: 'right', backgroundColor: '#fff', color: '#333', fontSize: 16},
});
