import React, {useState} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  FlatList,
} from 'react-native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {RootStackParamList} from '@/types/navigation';
import {useGroupsStore} from '@/store/groups.store';
import {useAuthStore} from '@/store/auth.store';
import {CONTACTS} from '@/constants/contacts';
import Avatar from '@/components/Avatar';
import CustomToolbar from '@/components/CustomToolbar';

type Props = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'CreateGroup'>;
};

const ICONS = ['💰', '✈️', '🏠', '🎉', '🍕', '🎮', '🚗', '🌴'];

export default function CreateGroupScreen({navigation}: Props) {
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
    <SafeAreaView style={styles.safe}>
      <CustomToolbar title="New Group" />
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {/* Icon picker */}
        <Text style={styles.label}>Icon</Text>
        <View style={styles.iconRow}>
          {ICONS.map(i => (
            <TouchableOpacity
              key={i}
              style={[styles.iconOption, icon === i && styles.iconSelected]}
              onPress={() => setIcon(i)}>
              <Text style={styles.iconText}>{i}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Group name *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Goa Trip 2025"
          value={name}
          onChangeText={setName}
        />

        <Text style={styles.label}>Description (optional)</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="What's this group for?"
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={3}
        />

        <Text style={styles.label}>Add members</Text>
        {CONTACTS.map(contact => {
          const selected = selectedMemberIds.includes(contact.id);
          return (
            <TouchableOpacity
              key={contact.id}
              style={[styles.memberRow, selected && styles.memberRowSelected]}
              onPress={() => toggleMember(contact.id)}>
              <Avatar name={contact.displayName} color={contact.avatarColor} size={40} />
              <View style={styles.memberInfo}>
                <Text style={styles.memberName}>{contact.displayName}</Text>
                <Text style={styles.memberEmail}>{contact.email}</Text>
              </View>
              {selected && <Text style={styles.checkmark}>✓</Text>}
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity
          style={[styles.createButton, !name.trim() && styles.buttonDisabled]}
          onPress={handleCreate}
          disabled={!name.trim()}>
          <Text style={styles.createButtonText}>Create Group</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: '#fff'},
  container: {padding: 20, paddingBottom: 40},
  label: {fontSize: 14, fontWeight: '600', color: '#666', marginBottom: 8, marginTop: 16},
  input: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
  },
  multiline: {height: 80, textAlignVertical: 'top'},
  iconRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8},
  iconOption: {
    width: 48,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f9f9f9',
  },
  iconSelected: {borderColor: '#6C5CE7', backgroundColor: '#f0edff'},
  iconText: {fontSize: 24},
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: '#f9f9f9',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  memberRowSelected: {borderColor: '#6C5CE7', backgroundColor: '#f0edff'},
  memberInfo: {flex: 1, marginLeft: 12},
  memberName: {fontSize: 15, fontWeight: '600', color: '#1a1a2e'},
  memberEmail: {fontSize: 12, color: '#999'},
  checkmark: {color: '#6C5CE7', fontWeight: '800', fontSize: 18},
  createButton: {
    backgroundColor: '#6C5CE7',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 28,
  },
  buttonDisabled: {opacity: 0.5},
  createButtonText: {color: '#fff', fontWeight: '700', fontSize: 16},
});
