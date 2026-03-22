import React, {useState, useEffect} from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useAuthStore} from '@/store/auth.store';
import {useGroupsStore} from '@/store/groups.store';
import {useExpensesStore} from '@/store/expenses.store';
import {Currency} from '@/types/models';
import {AVATAR_COLORS} from '@/constants/avatarColors';
import Avatar from '@/components/Avatar';
import {formatCurrency} from '@/utils/currency';
import {useTheme} from '@/theme/ThemeContext';
import {exchangeRateRepository} from '@/database/repositories/exchangeRateRepository';
import {convertAmount as convertSync} from '@/utils/currencyConverter';

const CURRENCIES: Currency[] = ['INR', 'USD', 'EUR'];

export default function ProfileScreen() {
  const {colors, isDark} = useTheme();
  const {user, updateProfile, logout} = useAuthStore();
  const {groups} = useGroupsStore();
  const {expenses} = useExpensesStore();

  const [name, setName] = useState(user?.displayName ?? '');
  const [currency, setCurrency] = useState<Currency>(user?.preferredCurrency ?? 'INR');
  const [avatarColor, setAvatarColor] = useState<string>(user?.avatarColor ?? AVATAR_COLORS[0]);
  const [isSaving, setIsSaving] = useState(false);
  const [ratesMap, setRatesMap] = useState<Record<string, number>>({});

  useEffect(() => {
    exchangeRateRepository.getAllLatest().then(setRatesMap);
  }, []);

  if (!user) {return null;}

  const activeGroups = groups.filter(g => !g.isArchived).length;
  const totalPaidConverted = expenses
    .filter(e => e.paidBy === user.id)
    .reduce((sum, e) => sum + convertSync(e.amount, e.currency as any, currency, ratesMap), 0);

  const handleSave = async () => {
    setIsSaving(true);
    await updateProfile({displayName: name.trim(), preferredCurrency: currency, avatarColor});
    setIsSaving(false);
  };

  return (
    <SafeAreaView style={[styles.safe, {backgroundColor: colors.background}]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Avatar preview */}
        <View style={styles.avatarSection}>
          <Avatar name={name || user.displayName} color={avatarColor} size={100} />
          <Text style={[styles.email, {color: colors.subText}]}>{user.email}</Text>
        </View>

        {/* Stats */}
        <View style={[styles.statsRow, {backgroundColor: colors.card, shadowColor: colors.shadow, shadowOpacity: isDark ? 0.3 : 0.08}]}>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, {color: colors.primary}]}>{activeGroups}</Text>
            <Text style={[styles.statLabel, {color: colors.subText}]}>Groups</Text>
          </View>
          <View style={[styles.statDivider, {backgroundColor: colors.border}]} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, {color: colors.primary}]}>{formatCurrency(totalPaidConverted, currency)}</Text>
            <Text style={[styles.statLabel, {color: colors.subText}]}>Paid</Text>
          </View>
          <View style={[styles.statDivider, {backgroundColor: colors.border}]} />
          <View style={styles.statItem}>
            <Text style={[styles.statValue, {color: colors.primary}]}>{expenses.length}</Text>
            <Text style={[styles.statLabel, {color: colors.subText}]}>Expenses</Text>
          </View>
        </View>

        {/* Edit name */}
        <Text style={[styles.label, {color: colors.text}]}>Display name</Text>
        <TextInput 
          style={[styles.input, {backgroundColor: colors.card, borderColor: colors.border, color: colors.text}]} 
          value={name} 
          onChangeText={setName} 
          placeholderTextColor={colors.subText}
        />

        {/* Currency */}
        <Text style={[styles.label, {color: colors.text}]}>Preferred currency</Text>
        <View style={styles.row}>
          {CURRENCIES.map(c => (
            <TouchableOpacity
              key={c}
              style={[
                styles.chip, 
                {backgroundColor: currency === c ? colors.primary : colors.card, borderColor: colors.border}
              ]}
              onPress={() => setCurrency(c)}>
              <Text style={[styles.chipText, {color: currency === c ? '#FFF' : colors.subText}]}>{c}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Avatar color */}
        <Text style={[styles.label, {color: colors.text}]}>Avatar color</Text>
        <View style={styles.colorGrid}>
          {AVATAR_COLORS.map(c => (
            <TouchableOpacity
              key={c}
              style={[
                styles.colorSwatch,
                {backgroundColor: c, borderColor: avatarColor === c ? (isDark ? '#FFF' : '#000') : 'transparent'},
              ]}
              onPress={() => setAvatarColor(c)}
            />
          ))}
        </View>

        <TouchableOpacity
          style={[styles.saveBtn, {backgroundColor: colors.primary}, isSaving && styles.btnDisabled]}
          onPress={handleSave}
          disabled={isSaving}
          activeOpacity={0.8}
        >
          <Text style={styles.saveBtnText}>{isSaving ? 'Saving…' : 'Save Changes'}</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.logoutBtn, {borderColor: colors.error}]} 
          onPress={logout}
          activeOpacity={0.7}
        >
          <Text style={[styles.logoutText, {color: colors.error}]}>Log Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1},
  container: {padding: 20, paddingBottom: 48},
  avatarSection: {alignItems: 'center', marginBottom: 32, gap: 12},
  email: {fontSize: 15, fontWeight: '500'},
  statsRow: {
    flexDirection: 'row',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 32,
    elevation: 4,
    shadowOffset: {width: 0, height: 4},
    shadowRadius: 10,
  },
  statItem: {flex: 1, alignItems: 'center'},
  statDivider: {width: 1, height: 30},
  statValue: {fontSize: 20, fontWeight: '900'},
  statLabel: {fontSize: 12, fontWeight: '700', marginTop: 4, textTransform: 'uppercase', letterSpacing: 0.5},
  label: {fontSize: 14, fontWeight: '800', marginTop: 24, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 1},
  input: {
    borderWidth: 1.5, 
    borderRadius: 14, 
    paddingHorizontal: 16, 
    paddingVertical: 14, 
    fontSize: 16, 
    fontWeight: '600',
  },
  row: {flexDirection: 'row', gap: 12},
  chip: {
    paddingHorizontal: 20, 
    paddingVertical: 12, 
    borderRadius: 25, 
    borderWidth: 1.5,
  },
  chipText: {fontSize: 14, fontWeight: '700'},
  colorGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginTop: 4},
  colorSwatch: {width: 48, height: 48, borderRadius: 24, borderWidth: 3},
  saveBtn: {
    paddingVertical: 18, 
    borderRadius: 16, 
    alignItems: 'center', 
    marginTop: 40,
    elevation: 4,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  btnDisabled: {opacity: 0.6},
  saveBtnText: {color: '#fff', fontWeight: '800', fontSize: 16},
  logoutBtn: {
    marginTop: 16, 
    paddingVertical: 16, 
    borderRadius: 16, 
    alignItems: 'center', 
    borderWidth: 2,
  },
  logoutText: {fontWeight: '800', fontSize: 16},
});
