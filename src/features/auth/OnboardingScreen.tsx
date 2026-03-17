import React, {useState} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {AuthStackParamList} from '@/types/navigation';
import {Currency} from '@/types/models';
import {AVATAR_COLORS} from '@/constants/avatarColors';
import {useAuthStore} from '@/store/auth.store';

type Props = {
  navigation: NativeStackNavigationProp<AuthStackParamList, 'Onboarding'>;
};

const CURRENCIES: Currency[] = ['INR', 'USD', 'EUR'];

export default function OnboardingScreen({navigation}: Props) {
  const [step, setStep] = useState(0);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [currency, setCurrency] = useState<Currency>('INR');
  const [avatarColor, setAvatarColor] = useState<string>(AVATAR_COLORS[0]);

  const {completeOnboarding, isLoading} = useAuthStore();

  const handleFinish = async () => {
    await completeOnboarding(displayName, email, currency, avatarColor);
    navigation.replace('Login');
  };

  const steps = [
    // Step 0 – Name
    <View key={0} style={styles.stepContainer}>
      <Text style={styles.stepTitle}>What's your name?</Text>
      <TextInput
        style={styles.input}
        placeholder="Display name"
        value={displayName}
        onChangeText={setDisplayName}
        autoFocus
      />
    </View>,

    // Step 1 – Email
    <View key={1} style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Your email address</Text>
      <TextInput
        style={styles.input}
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoFocus
      />
    </View>,

    // Step 2 – Currency
    <View key={2} style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Preferred currency</Text>
      <View style={styles.row}>
        {CURRENCIES.map(c => (
          <TouchableOpacity
            key={c}
            style={[styles.chip, currency === c && styles.chipActive]}
            onPress={() => setCurrency(c)}>
            <Text style={[styles.chipText, currency === c && styles.chipTextActive]}>
              {c}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>,

    // Step 3 – Avatar Color
    <View key={3} style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Pick your avatar color</Text>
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
    </View>,
  ];

  const isLastStep = step === steps.length - 1;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.header}>Welcome to SplitTab 💸</Text>
        <Text style={styles.progress}>Step {step + 1} of {steps.length}</Text>

        {steps[step]}

        <View style={styles.actions}>
          {step > 0 && (
            <TouchableOpacity
              style={[styles.button, styles.buttonSecondary]}
              onPress={() => setStep(s => s - 1)}>
              <Text style={styles.buttonTextSecondary}>Back</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.button, styles.buttonPrimary, isLoading && styles.buttonDisabled]}
            onPress={isLastStep ? handleFinish : () => setStep(s => s + 1)}
            disabled={isLoading}>
            <Text style={styles.buttonText}>
              {isLastStep ? 'Get Started' : 'Continue'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: '#fff'},
  container: {flexGrow: 1, padding: 24, justifyContent: 'center'},
  header: {fontSize: 28, fontWeight: '800', color: '#1a1a2e', marginBottom: 4},
  progress: {fontSize: 13, color: '#999', marginBottom: 32},
  stepContainer: {marginBottom: 32},
  stepTitle: {fontSize: 20, fontWeight: '700', color: '#333', marginBottom: 16},
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
  },
  row: {flexDirection: 'row', gap: 12},
  chip: {
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#f9f9f9',
  },
  chipActive: {borderColor: '#6C5CE7', backgroundColor: '#6C5CE7'},
  chipText: {fontSize: 16, fontWeight: '600', color: '#333'},
  chipTextActive: {color: '#fff'},
  colorGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 12},
  colorSwatch: {width: 48, height: 48, borderRadius: 24},
  colorSwatchSelected: {
    borderWidth: 3,
    borderColor: '#333',
  },
  actions: {flexDirection: 'row', gap: 12, marginTop: 8},
  button: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  buttonPrimary: {backgroundColor: '#6C5CE7'},
  buttonSecondary: {
    backgroundColor: '#f0f0f0',
  },
  buttonDisabled: {opacity: 0.6},
  buttonText: {color: '#fff', fontWeight: '700', fontSize: 16},
  buttonTextSecondary: {color: '#333', fontWeight: '600', fontSize: 16},
});
