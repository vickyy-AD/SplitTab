import React, {useState, useEffect} from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, SafeAreaView, ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import {useRoute, useNavigation} from '@react-navigation/native';
import {EditExpenseRouteProp, GroupsNavProp} from '@/types/navigation';
import {useExpensesStore} from '@/store/expenses.store';
import {useGroupsStore} from '@/store/groups.store';
import {useAuthStore} from '@/store/auth.store';
import {SplitType, Category, Currency, Expense} from '@/types/models';
import {CATEGORIES} from '@/constants/categories';
import {calculateSplits} from '@/algorithms/splitCalculator';
import {generateId} from '@/utils/id';
import CustomToolbar from '@/components/CustomToolbar';
import {useTheme} from '@/theme/ThemeContext';
import {groupRepository} from '@/database/repositories/groupRepository';
import {getUserName} from '@/utils/userMapper';
import {exchangeRateRepository} from '@/database/repositories/exchangeRateRepository';
import {convertAmount as convertSync} from '@/utils/currencyConverter';
import {convertCurrency, convertAmount} from '@/api/currency.service';

const SPLIT_TYPES: {key: SplitType; label: string}[] = [
  {key: 'equal', label: 'Equal'},
  {key: 'exact', label: 'Exact'},
  {key: 'percentage', label: '%'},
  {key: 'shares', label: 'Shares'},
];

const CURRENCIES: Currency[] = ['INR', 'USD', 'EUR'];

export default function EditExpenseScreen() {
  const {colors, isDark} = useTheme();
  const route = useRoute<EditExpenseRouteProp>();
  const navigation = useNavigation<GroupsNavProp>();
  const {expenseId} = route.params;

  const {expenses, splitsByExpense, editExpense, loadSplits} = useExpensesStore();
  const {updateLastActivity} = useGroupsStore();
  const {user} = useAuthStore();

  const existingExpense = expenses.find(e => e.id === expenseId);
  const existingSplits = splitsByExpense[expenseId] || [];

  const [description, setDescription] = useState(existingExpense?.description || '');
  const [baseAmount, setBaseAmount] = useState<number>(existingExpense?.amount || 0);
  const [currency, setCurrency] = useState<Currency>(existingExpense?.currency || user?.preferredCurrency || 'INR');
  const [category, setCategory] = useState<Category>(existingExpense?.category || 'Food');
  const [splitType, setSplitType] = useState<SplitType>(existingExpense?.splitType || 'equal');
  const [paidBy, setPaidBy] = useState(existingExpense?.paidBy || user?.id || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const [exactAmounts, setExactAmounts] = useState<Record<string, string>>({});
  const [percentages, setPercentages] = useState<Record<string, string>>({});
  const [nameMap, setNameMap] = useState<Record<string, string>>({});
  const [ratesMap, setRatesMap] = useState<Record<string, number>>({});

  const baseCurrency = user?.preferredCurrency ?? 'INR';

  // Derived display value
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
    exchangeRateRepository.getAllLatest().then(setRatesMap);
    if (existingSplits.length === 0) {
      loadSplits(expenseId);
    } else {
      const exacts: Record<string, string> = {};
      const percents: Record<string, string> = {};
      existingSplits.forEach(s => {
        exacts[s.userId] = s.amount.toString();
        if (s.percentage) percents[s.userId] = s.percentage.toString();
      });
      setExactAmounts(exacts);
      setPercentages(percents);
    }
  }, [expenseId, existingSplits, loadSplits]);

  useEffect(() => {
    if (existingExpense?.groupId) {
      groupRepository.getMembersWithNames(existingExpense.groupId).then(mems => {
        const map: Record<string, string> = {};
        mems.forEach(m => {map[m.userId] = m.displayName;});
        setNameMap(map);
      });
    }
  }, [existingExpense?.groupId]);

  if (!existingExpense) return null;

  const memberIds = existingSplits.length > 0 ? existingSplits.map(s => s.userId) : [user?.id || ''];

  const handleSubmit = async () => {
    if (!user || !description.trim() || !displayValue) {return;}
    const numericAmount = parseFloat(displayValue);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      Alert.alert('Invalid amount');
      return;
    }

    setIsSubmitting(true);
    try {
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

      await editExpense(
        {
          ...existingExpense,
          description: description.trim(),
          amount: numericAmount,
          currency,
          category,
          paidBy,
          splitType,
          updatedAt: new Date().toISOString(),
          historicalExchangeRate: rate,
        },
        splits,
        user.id,
      );

      // Adjust group total spend in base currency (INR)
      const oldAmountInBase = convertSync(existingExpense.amount, existingExpense.currency, 'INR', ratesMap);
      const newAmountInBase = convertSync(numericAmount, currency, 'INR', ratesMap);
      
      const group = await groupRepository.findById(existingExpense.groupId);
      if (group) {
        const adjustedTotal = group.totalSpend - oldAmountInBase + newAmountInBase;
        await updateLastActivity(existingExpense.groupId, adjustedTotal);
      }

      navigation.goBack();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, {backgroundColor: colors.background}]}>
      <CustomToolbar title="Edit Expense" />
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
            {memberIds.map(mid => (
              <View key={mid} style={styles.splitInputRow}>
                <Text style={[styles.splitInputName, {color: colors.text}]}>
                  {getUserName(mid, user?.id, nameMap)}
                </Text>
                <TextInput
                  style={[styles.splitInputField, {backgroundColor: colors.background, borderColor: colors.border, color: colors.text}]}
                  keyboardType="decimal-pad"
                  placeholder="0.00"
                  placeholderTextColor={colors.subText}
                  value={exactAmounts[mid] || ''}
                  onChangeText={val => setExactAmounts(prev => ({...prev, [mid]: val}))}
                />
              </View>
            ))}
          </View>
        )}

        {splitType === 'percentage' && (
          <View style={[styles.listSection, {backgroundColor: colors.card}]}>
            <Text style={[styles.label, {color: colors.text, marginTop: 0}]}>Percentages</Text>
            {memberIds.map(mid => (
              <View key={mid} style={styles.splitInputRow}>
                <Text style={[styles.splitInputName, {color: colors.text}]}>
                  {getUserName(mid, user?.id, nameMap)}
                </Text>
                <TextInput
                  style={[styles.splitInputField, {backgroundColor: colors.background, borderColor: colors.border, color: colors.text}]}
                  keyboardType="decimal-pad"
                  placeholder="0%"
                  placeholderTextColor={colors.subText}
                  value={percentages[mid] || ''}
                  onChangeText={val => setPercentages(prev => ({...prev, [mid]: val}))}
                />
              </View>
            ))}
          </View>
        )}

        <TouchableOpacity
          style={[styles.submitBtn, {backgroundColor: colors.primary}, isSubmitting && styles.submitDisabled]}
          onPress={handleSubmit}
          disabled={isSubmitting}
          activeOpacity={0.8}
        >
          <Text style={styles.submitText}>{isSubmitting ? 'Saving…' : 'Save Changes'}</Text>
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
