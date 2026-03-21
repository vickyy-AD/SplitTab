import React, {useState} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
} from 'react-native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {RootStackParamList} from '@/types/navigation';
import {useGroupsStore} from '@/store/groups.store';
import {useAuthStore} from '@/store/auth.store';
import {CONTACTS} from '@/constants/contacts';
import Avatar from '@/components/Avatar';
import CustomToolbar from '@/components/CustomToolbar';
import {useTheme} from '@/theme/ThemeContext';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'CreateGroup'>;
};

const ICONS = ['💰', '✈️', '🏠', '🎉', '🍕', '🎮', '🚗', '🌴'];

export default function CreateGroupScreen({navigation}: Props) {
  const {colors, isDark} = useTheme();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState(ICONS[0]);
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);

  const {createGroup} = useGroupsStore();
  const {user} = useAuthStore();

  const toggleMember = (id: string) => {
    setSelectedMemberIds(prev =>
      prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id],
    );
  };

  const handleCreate = async () => {
    if (!user || !name.trim()) {return;}
    const memberIds = [user.id, ...selectedMemberIds];
    const group = await createGroup(name.trim(), icon, description.trim() || undefined, user.id, memberIds);
    navigation.replace('GroupDetail', {groupId: group.id});
  };

  return (
    <SafeAreaView style={[styles.safe, {backgroundColor: colors.background}]}>
      <CustomToolbar title="New Group" />
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        
        <Text style={[styles.label, {color: colors.text}]}>Icon</Text>
        <View style={styles.iconRow}>
          {ICONS.map(i => (
            <TouchableOpacity
              key={i}
              style={[
                styles.iconOption, 
                {backgroundColor: icon === i ? colors.primary : colors.card, borderColor: colors.border}
              ]}
              onPress={() => setIcon(i)}
            >
              <Text style={styles.iconText}>{i}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={[styles.label, {color: colors.text}]}>Group name *</Text>
        <TextInput
          style={[styles.input, {backgroundColor: colors.card, borderColor: colors.border, color: colors.text}]}
          placeholder="e.g. Goa Trip 2025"
          placeholderTextColor={colors.subText}
          value={name}
          onChangeText={setName}
        />

        <Text style={[styles.label, {color: colors.text}]}>Description (optional)</Text>
        <TextInput
          style={[styles.input, styles.multiline, {backgroundColor: colors.card, borderColor: colors.border, color: colors.text}]}
          placeholder="What's this group for?"
          placeholderTextColor={colors.subText}
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={3}
        />

        <Text style={[styles.label, {color: colors.text}]}>Add members</Text>
        {CONTACTS.map(contact => {
          const selected = selectedMemberIds.includes(contact.id);
          return (
            <TouchableOpacity
              key={contact.id}
              style={[
                styles.memberRow, 
                {backgroundColor: colors.card, borderColor: selected ? colors.primary : 'transparent'}
              ]}
              onPress={() => toggleMember(contact.id)}
              activeOpacity={0.7}
            >
              <Avatar name={contact.displayName} color={contact.avatarColor} size={44} />
              <View style={styles.memberInfo}>
                <Text style={[styles.memberName, {color: colors.text}]}>{contact.displayName}</Text>
                <Text style={[styles.memberEmail, {color: colors.subText}]}>{contact.email}</Text>
              </View>
              {selected && <View style={[styles.checkCircle, {backgroundColor: colors.primary}]}>
                <Text style={styles.checkmark}>✓</Text>
              </View>}
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity
          style={[styles.createButton, {backgroundColor: colors.primary}, !name.trim() && styles.buttonDisabled]}
          onPress={handleCreate}
          disabled={!name.trim()}
          activeOpacity={0.8}
        >
          <Text style={styles.createButtonText}>Create Group</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1},
  container: {padding: 16, paddingBottom: 40},
  label: {fontSize: 14, fontWeight: '800', marginTop: 20, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 1},
  input: {
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    fontWeight: '600',
  },
  multiline: {height: 100, textAlignVertical: 'top'},
  iconRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 8},
  iconOption: {
    width: 52,
    height: 52,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {fontSize: 26},
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 18,
    marginBottom: 12,
    borderWidth: 2,
  },
  memberInfo: {flex: 1, marginLeft: 16},
  memberName: {fontSize: 16, fontWeight: '700'},
  memberEmail: {fontSize: 12, marginTop: 2},
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmark: {color: '#fff', fontWeight: '900', fontSize: 14},
  createButton: {
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 32,
    elevation: 4,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  buttonDisabled: {opacity: 0.5},
  createButtonText: {color: '#fff', fontWeight: '800', fontSize: 16},
});
