import React, {useState} from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, SafeAreaView, ScrollView,
} from 'react-native';
import {useRoute, useNavigation} from '@react-navigation/native';
import {SettlementRouteProp, GroupsNavProp} from '@/types/navigation';
import {useBalancesStore} from '@/store/balances.store';
import {useAuthStore} from '@/store/auth.store';
import {Currency} from '@/types/models';
import CustomToolbar from '@/components/CustomToolbar';

const CURRENCIES: Currency[] = ['INR', 'USD', 'EUR'];

export default function SettlementScreen() {
  const route = useRoute<SettlementRouteProp>();
  const navigation = useNavigation<GroupsNavProp>();
  const {groupId, fromUserId, toUserId} = route.params;

  const {recordSettlement} = useBalancesStore();
  const {user} = useAuthStore();

  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>(user?.preferredCurrency ?? 'INR');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const from = fromUserId ?? user?.id ?? '';
  const to = toUserId ?? '';

  const handleSettle = async () => {
    if (!user || !amount || !to) {return;}
    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {return;}

    setIsSubmitting(true);
    try {
      await recordSettlement(
        groupId,
        from,
        to,
        numericAmount,
        currency,
        note.trim() || undefined,
        user.id,
      );
      navigation.goBack();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <CustomToolbar title="Record Settlement" />
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.label}>From</Text>
        <Text style={styles.value}>{from === user?.id ? 'You' : from}</Text>

        <Text style={styles.label}>To</Text>
        <Text style={styles.value}>{to === user?.id ? 'You' : to || 'Select member'}</Text>

        <Text style={styles.label}>Amount</Text>
        <TextInput
          style={styles.input}
          placeholder="0.00"
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
        />

        <Text style={styles.label}>Currency</Text>
        <View style={styles.row}>
          {CURRENCIES.map(c => (
            <TouchableOpacity key={c} style={[styles.chip, currency === c && styles.chipActive]} onPress={() => setCurrency(c)}>
              <Text style={[styles.chipText, currency === c && styles.chipTextActive]}>{c}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Note (optional)</Text>
        <TextInput style={styles.input} placeholder="e.g. UPI transfer" value={note} onChangeText={setNote} />

        <TouchableOpacity
          style={[styles.btn, isSubmitting && styles.btnDisabled]}
          onPress={handleSettle}
          disabled={isSubmitting}>
          <Text style={styles.btnText}>{isSubmitting ? 'Saving…' : 'Record Settlement'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: '#fff'},
  container: {padding: 24, paddingBottom: 48},
  label: {fontSize: 13, fontWeight: '600', color: '#666', marginTop: 20, marginBottom: 6},
  value: {fontSize: 17, fontWeight: '700', color: '#1a1a2e'},
  input: {borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: '#333'},
  row: {flexDirection: 'row', gap: 10},
  chip: {paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, borderWidth: 1, borderColor: '#e0e0e0', backgroundColor: '#f9f9f9'},
  chipActive: {borderColor: '#6C5CE7', backgroundColor: '#6C5CE7'},
  chipText: {fontSize: 14, fontWeight: '600', color: '#333'},
  chipTextActive: {color: '#fff'},
  btn: {backgroundColor: '#6C5CE7', paddingVertical: 16, borderRadius: 14, alignItems: 'center', marginTop: 32},
  btnDisabled: {opacity: 0.6},
  btnText: {color: '#fff', fontWeight: '700', fontSize: 16},
});
