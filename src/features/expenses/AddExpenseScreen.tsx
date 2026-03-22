import React, {useState} from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, SafeAreaView, ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import {useRoute, useNavigation} from '@react-navigation/native';
import {AddExpenseRouteProp, GroupsNavProp} from '@/types/navigation';
import {useExpensesStore} from '@/store/expenses.store';
import {useGroupsStore} from '@/store/groups.store';
import {useAuthStore} from '@/store/auth.store';
import {SplitType, Category, Currency} from '@/types/models';
import {CATEGORIES} from '@/constants/categories';
import {calculateSplits} from '@/algorithms/splitCalculator';
import {generateId} from '@/utils/id';
import {launchImageLibrary} from 'react-native-image-picker';
import {searchLocations, LocationResult} from '@/api/location.service';
import CustomToolbar from '@/components/CustomToolbar';
import {useTheme} from '@/theme/ThemeContext';
import {getUserName} from '@/utils/userMapper';
import {exchangeRateRepository} from '@/database/repositories/exchangeRateRepository';
import {convertAmount as convertSync} from '@/utils/currencyConverter';
import {convertCurrency} from '@/api/currency.service';

const SPLIT_TYPES: {key: SplitType; label: string}[] = [
  {key: 'equal', label: 'Equal'},
  {key: 'exact', label: 'Exact'},
  {key: 'percentage', label: '%'},
  {key: 'shares', label: 'Shares'},
];

const CURRENCIES: Currency[] = ['INR', 'USD', 'EUR'];

export default function AddExpenseScreen() {
  const {colors, isDark} = useTheme();
  const route = useRoute<AddExpenseRouteProp>();
  const navigation = useNavigation<GroupsNavProp>();
  const {groupId} = route.params;

  const {addExpense} = useExpensesStore();
  const {getMembersForGroup, updateLastActivity} = useGroupsStore();
  const {user} = useAuthStore();

  const [description, setDescription] = useState('');
  const [baseAmount, setBaseAmount] = useState<number>(0);
  const [currency, setCurrency] = useState<Currency>(user?.preferredCurrency ?? 'INR');
  const [category, setCategory] = useState<Category>('Food');
  const [splitType, setSplitType] = useState<SplitType>('equal');
  const [paidBy, setPaidBy] = useState(user?.id ?? '');
  const [receiptUri, setReceiptUri] = useState<string | undefined>();
  const [locationName, setLocationName] = useState<string | undefined>();
  const [locationResults, setLocationResults] = useState<LocationResult[]>([]);
  const [locationQuery, setLocationQuery] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [members, setMembers] = useState<{userId: string; displayName: string}[]>([]);
  const [exactAmounts, setExactAmounts] = useState<Record<string, string>>({});
  const [percentages, setPercentages] = useState<Record<string, string>>({});
  const [ratesMap, setRatesMap] = useState<Record<string, number>>({});

  const baseCurrency = user?.preferredCurrency ?? 'INR';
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
      // Update baseAmount to match the new converted value so displayValue reflects it
      setBaseAmount(convertSync(converted, newCurrency, baseCurrency, ratesMap));
      setCurrency(newCurrency);
    } catch (e) {
      console.log('Conversion failed', e);
      Alert.alert('Error', 'Failed to convert currency. Check your connection.');
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    exchangeRateRepository.getAllLatest().then(setRatesMap);

    getMembersForGroup(groupId).then(groupMembers => {
      const formatted = groupMembers.map(m => ({
        userId: m.userId,
        displayName: getUserName(m.userId, user?.id),
      }));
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
    if (!user || !description.trim() || !displayValue) {return;}
    const numericAmount = parseFloat(displayValue);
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

      const rateKey = `${currency}_${user.preferredCurrency}`;
      const rate = ratesMap[rateKey] || 1;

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

      const amountInBase = convertSync(numericAmount, currency, 'INR', ratesMap);
      await updateLastActivity(groupId, amountInBase);
      navigation.goBack();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, {backgroundColor: colors.background}]}>
      <CustomToolbar title="Add Expense" />
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        <Text style={[styles.label, {color: colors.text}]}>Description *</Text>
        <TextInput 
          style={[styles.input, {backgroundColor: colors.card, borderColor: colors.border, color: colors.text}]} 
          placeholder="What was this for?" 
          placeholderTextColor={colors.subText}
          value={description} 
          onChangeText={setDescription} 
        />

        <Text style={[styles.label, {color: colors.text}]}>Amount *</Text>
        <View style={styles.row}>
          <TextInput
            style={[styles.input, {flex: 1, backgroundColor: colors.card, borderColor: colors.border, color: colors.text}]}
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
          <View style={styles.currencyRow}>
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
        </View>

        <Text style={[styles.label, {color: colors.text}]}>Category</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
          <View style={styles.row}>
            {CATEGORIES.map(cat => (
              <TouchableOpacity 
                key={cat.key} 
                style={[
                  styles.chip, 
                  {backgroundColor: category === cat.key ? colors.primary : colors.card, borderColor: colors.border}
                ]} 
                onPress={() => setCategory(cat.key)}
              >
                <Text style={[styles.chipText, {color: category === cat.key ? '#FFF' : colors.subText}]}>
                  {cat.emoji} {cat.key}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        <Text style={[styles.label, {color: colors.text}]}>Split type</Text>
        <View style={styles.row}>
          {SPLIT_TYPES.map(st => (
            <TouchableOpacity 
              key={st.key} 
              style={[
                styles.chip, 
                {backgroundColor: splitType === st.key ? colors.primary : colors.card, borderColor: colors.border}
              ]} 
              onPress={() => setSplitType(st.key)}
            >
              <Text style={[styles.chipText, {color: splitType === st.key ? '#FFF' : colors.subText}]}>{st.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {splitType === 'exact' && (
          <View style={[styles.listSection, {backgroundColor: colors.card}]}>
            <Text style={[styles.label, {color: colors.text, marginTop: 0}]}>Exact Amounts</Text>
            {members.map(m => (
              <View key={m.userId} style={styles.splitInputRow}>
                <Text style={[styles.splitInputName, {color: colors.text}]}>{m.displayName}</Text>
                <TextInput
                  style={[styles.splitInputField, {backgroundColor: colors.background, borderColor: colors.border, color: colors.text}]}
                  keyboardType="decimal-pad"
                  placeholder="0.00"
                  placeholderTextColor={colors.subText}
                  value={exactAmounts[m.userId] || ''}
                  onChangeText={val => setExactAmounts(prev => ({...prev, [m.userId]: val}))}
                />
              </View>
            ))}
          </View>
        )}

        {splitType === 'percentage' && (
          <View style={[styles.listSection, {backgroundColor: colors.card}]}>
            <Text style={[styles.label, {color: colors.text, marginTop: 0}]}>Percentages</Text>
            {members.map(m => (
              <View key={m.userId} style={styles.splitInputRow}>
                <Text style={[styles.splitInputName, {color: colors.text}]}>{m.displayName}</Text>
                <TextInput
                  style={[styles.splitInputField, {backgroundColor: colors.background, borderColor: colors.border, color: colors.text}]}
                  keyboardType="decimal-pad"
                  placeholder="0%"
                  placeholderTextColor={colors.subText}
                  value={percentages[m.userId] || ''}
                  onChangeText={val => setPercentages(prev => ({...prev, [m.userId]: val}))}
                />
              </View>
            ))}
          </View>
        )}

        <Text style={[styles.label, {color: colors.text}]}>Location (optional)</Text>
        <TextInput
          style={[styles.input, {backgroundColor: colors.card, borderColor: colors.border, color: colors.text}]}
          placeholder="Search location..."
          placeholderTextColor={colors.subText}
          value={locationQuery}
          onChangeText={handleLocationSearch}
        />
        {locationResults.map(r => (
          <TouchableOpacity 
            key={r.placeId} 
            style={[styles.locationResult, {borderBottomColor: colors.border}]} 
            onPress={() => handleLocationSelect(r)}
          >
            <Text style={[styles.locationText, {color: colors.text}]} numberOfLines={1}>{r.displayName}</Text>
          </TouchableOpacity>
        ))}

        <TouchableOpacity 
          style={[styles.receiptBtn, {backgroundColor: colors.card, borderColor: colors.border}]} 
          onPress={handlePickReceipt}
        >
          <Text style={[styles.receiptBtnText, {color: colors.text}]}>
            {receiptUri ? '✅ Receipt attached' : '📷 Attach receipt'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.submitBtn, {backgroundColor: colors.primary}, isSubmitting && styles.submitDisabled]}
          onPress={handleSubmit}
          disabled={isSubmitting}
          activeOpacity={0.8}
        >
          <Text style={styles.submitText}>{isSubmitting ? 'Saving…' : 'Add Expense'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1},
  container: {padding: 16, paddingBottom: 48},
  label: {fontSize: 14, fontWeight: '800', marginTop: 20, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 1},
  input: {
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    fontWeight: '600',
  },
  row: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center'},
  chipScroll: {marginTop: 4},
  currencyRow: {flexDirection: 'row', gap: 6, marginLeft: 8},
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 25,
    borderWidth: 1.5,
  },
  chipText: {fontSize: 13, fontWeight: '700'},
  locationResult: {padding: 14, borderBottomWidth: 1},
  locationText: {fontSize: 14, fontWeight: '500'},
  receiptBtn: {
    marginTop: 20,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  receiptBtnText: {fontSize: 14, fontWeight: '700'},
  submitBtn: {
    marginTop: 32,
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    elevation: 4,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  submitDisabled: {opacity: 0.6},
  submitText: {color: '#fff', fontWeight: '800', fontSize: 16},
  listSection: {marginTop: 20, padding: 16, borderRadius: 16},
  splitInputRow: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12},
  splitInputName: {fontSize: 15, fontWeight: '600', flex: 1},
  splitInputField: {
    width: 90,
    borderWidth: 1.5,
    borderRadius: 10,
    padding: 10,
    textAlign: 'right',
    fontSize: 16,
    fontWeight: '700',
  },
});
