import React, {useState} from 'react';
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

const CURRENCIES: Currency[] = ['INR', 'USD', 'EUR'];

export default function ProfileScreen() {
  const {user, updateProfile, logout} = useAuthStore();
  const {groups} = useGroupsStore();
  const {expenses} = useExpensesStore();

  const [name, setName] = useState(user?.displayName ?? '');
  const [currency, setCurrency] = useState<Currency>(user?.preferredCurrency ?? 'INR');
  const [avatarColor, setAvatarColor] = useState<string>(user?.avatarColor ?? AVATAR_COLORS[0]);
  const [isSaving, setIsSaving] = useState(false);

  if (!user) {return null;}

  const activeGroups = groups.filter(g => !g.isArchived).length;
  const getTotalPaid = useExpensesStore(state => state.getTotalPaid);
  const totalPaid = getTotalPaid(user.id);

  const handleSave = async () => {
    setIsSaving(true);
    await updateProfile({displayName: name.trim(), preferredCurrency: currency, avatarColor});
    setIsSaving(false);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Avatar preview */}
        <View style={styles.avatarSection}>
          <Avatar name={name || user.displayName} color={avatarColor} size={80} />
          <Text style={styles.email}>{user.email}</Text>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{activeGroups}</Text>
            <Text style={styles.statLabel}>Active Groups</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{formatCurrency(totalPaid, currency)}</Text>
            <Text style={styles.statLabel}>Total Paid</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{expenses.length}</Text>
            <Text style={styles.statLabel}>Expenses</Text>
          </View>
        </View>

        {/* Edit name */}
        <Text style={styles.label}>Display name</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} />

        {/* Currency */}
        <Text style={styles.label}>Preferred currency</Text>
        <View style={styles.row}>
          {CURRENCIES.map(c => (
            <TouchableOpacity
              key={c}
              style={[styles.chip, currency === c && styles.chipActive]}
              onPress={() => setCurrency(c)}>
              <Text style={[styles.chipText, currency === c && styles.chipTextActive]}>{c}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Avatar color */}
        <Text style={styles.label}>Avatar color</Text>
        <View style={styles.colorGrid}>
          {AVATAR_COLORS.map(c => (
            <TouchableOpacity
              key={c}
              style={[
                styles.colorSwatch,
                {backgroundColor: c},
                avatarColor === c && styles.colorSwatchSelected,
              ]}
              onPress={() => setAvatarColor(c)}
            />
          ))}
        </View>

        <TouchableOpacity
          style={[styles.saveBtn, isSaving && styles.btnDisabled]}
          onPress={handleSave}
          disabled={isSaving}>
          <Text style={styles.saveBtnText}>{isSaving ? 'Saving…' : 'Save Changes'}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: '#f8f8fc'},
  container: {padding: 24, paddingBottom: 48},
  avatarSection: {alignItems: 'center', marginBottom: 24, gap: 8},
  email: {fontSize: 14, color: '#666'},
  statsRow: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    justifyContent: 'space-around',
    marginBottom: 24,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.07,
    shadowRadius: 5,
  },
  statItem: {alignItems: 'center'},
  statValue: {fontSize: 18, fontWeight: '800', color: '#6C5CE7'},
  statLabel: {fontSize: 11, color: '#999', marginTop: 2},
  label: {fontSize: 13, fontWeight: '600', color: '#555', marginTop: 16, marginBottom: 8},
  input: {borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: '#333'},
  row: {flexDirection: 'row', gap: 10},
  chip: {paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, borderWidth: 1, borderColor: '#e0e0e0', backgroundColor: '#f9f9f9'},
  chipActive: {borderColor: '#6C5CE7', backgroundColor: '#6C5CE7'},
  chipText: {fontSize: 14, fontWeight: '600', color: '#333'},
  chipTextActive: {color: '#fff'},
  colorGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 4},
  colorSwatch: {width: 44, height: 44, borderRadius: 22},
  colorSwatchSelected: {borderWidth: 3, borderColor: '#1a1a2e'},
  saveBtn: {backgroundColor: '#6C5CE7', paddingVertical: 16, borderRadius: 14, alignItems: 'center', marginTop: 28},
  btnDisabled: {opacity: 0.6},
  saveBtnText: {color: '#fff', fontWeight: '700', fontSize: 16},
  logoutBtn: {marginTop: 16, paddingVertical: 14, borderRadius: 14, alignItems: 'center', borderWidth: 1, borderColor: '#e0e0e0'},
  logoutText: {color: '#e74c3c', fontWeight: '600', fontSize: 15},
});
