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
import {useTheme} from '@/theme/ThemeContext';

const CURRENCIES: Currency[] = ['INR', 'USD', 'EUR'];

export default function SettlementScreen() {
  const {colors, isDark} = useTheme();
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
    <SafeAreaView style={[styles.safe, {backgroundColor: colors.background}]}>
      <CustomToolbar title="Record Settlement" />
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Text style={[styles.label, {color: colors.subText}]}>From</Text>
        <Text style={[styles.value, {color: colors.text}]}>{from === user?.id ? 'You' : from}</Text>

        <Text style={[styles.label, {color: colors.subText}]}>To</Text>
        <Text style={[styles.value, {color: colors.text}]}>{to === user?.id ? 'You' : to || 'Select member'}</Text>

        <Text style={[styles.label, {color: colors.text, marginTop: 32}]}>Amount</Text>
        <TextInput
          style={[styles.input, {backgroundColor: colors.card, borderColor: colors.border, color: colors.text}]}
          placeholder="0.00"
          placeholderTextColor={colors.subText}
          value={amount}
          onChangeText={setAmount}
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
              onPress={() => setCurrency(c)}
            >
              <Text style={[styles.chipText, {color: currency === c ? '#FFF' : colors.subText}]}>{c}</Text>
            </TouchableOpacity>
          ))}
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
          style={[styles.btn, {backgroundColor: colors.primary}, isSubmitting && styles.btnDisabled]}
          onPress={handleSettle}
          disabled={isSubmitting}
          activeOpacity={0.8}
        >
          <Text style={styles.btnText}>{isSubmitting ? 'Saving…' : 'Record Settlement'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1},
  container: {padding: 16, paddingBottom: 48},
  label: {fontSize: 14, fontWeight: '800', marginTop: 24, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 1},
  value: {fontSize: 18, fontWeight: '700'},
  input: {
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    fontWeight: '600',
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
});
