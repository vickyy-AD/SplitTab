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
import {useTheme} from '@/theme/ThemeContext';

type Props = {
  navigation: NativeStackNavigationProp<AuthStackParamList, 'Onboarding'>;
};

const CURRENCIES: Currency[] = ['INR', 'USD', 'EUR'];

export default function OnboardingScreen({navigation}: Props) {
  const {colors, isDark} = useTheme();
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
      <Text style={[styles.stepTitle, {color: colors.text}]}>What's your name?</Text>
      <TextInput
        style={[styles.input, {backgroundColor: colors.card, borderColor: colors.border, color: colors.text}]}
        placeholder="Display name"
        placeholderTextColor={colors.subText}
        value={displayName}
        onChangeText={setDisplayName}
        autoFocus
      />
    </View>,

    // Step 1 – Email
    <View key={1} style={styles.stepContainer}>
      <Text style={[styles.stepTitle, {color: colors.text}]}>Your email address</Text>
      <TextInput
        style={[styles.input, {backgroundColor: colors.card, borderColor: colors.border, color: colors.text}]}
        placeholder="Email"
        placeholderTextColor={colors.subText}
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoFocus
      />
    </View>,

    // Step 2 – Currency
    <View key={2} style={styles.stepContainer}>
      <Text style={[styles.stepTitle, {color: colors.text}]}>Preferred currency</Text>
      <View style={styles.row}>
        {CURRENCIES.map(c => (
          <TouchableOpacity
            key={c}
            style={[
              styles.chip, 
              {backgroundColor: currency === c ? colors.primary : colors.card, borderColor: colors.border}
            ]}
            onPress={() => setCurrency(c)}>
            <Text style={[styles.chipText, {color: currency === c ? '#FFF' : colors.subText}]}>
              {c}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>,

    // Step 3 – Avatar Color
    <View key={3} style={styles.stepContainer}>
      <Text style={[styles.stepTitle, {color: colors.text}]}>Pick your avatar color</Text>
      <View style={styles.colorGrid}>
        {AVATAR_COLORS.map(c => (
          <TouchableOpacity
            key={c}
            style={[
              styles.colorSwatch,
              {backgroundColor: c, borderColor: avatarColor === c ? colors.text : 'transparent'}
            ]}
            onPress={() => setAvatarColor(c)}
          />
        ))}
      </View>
    </View>,
  ];

  const isLastStep = step === steps.length - 1;

  return (
    <SafeAreaView style={[styles.safe, {backgroundColor: colors.background}]}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={[styles.header, {color: colors.text}]}>Welcome to SplitTab 💸</Text>
        <Text style={[styles.progress, {color: colors.subText}]}>Step {step + 1} of {steps.length}</Text>

        {steps[step]}

        <View style={styles.actions}>
          {step > 0 && (
            <TouchableOpacity
              style={[styles.button, {backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1}]}
              onPress={() => setStep(s => s - 1)}>
              <Text style={[styles.buttonTextSecondary, {color: colors.text}]}>Back</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.button, {backgroundColor: colors.primary}, isLoading && styles.buttonDisabled]}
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
  safe: {flex: 1},
  container: {flexGrow: 1, padding: 24, justifyContent: 'center'},
  header: {fontSize: 32, fontWeight: '800', marginBottom: 8},
  progress: {fontSize: 14, fontWeight: '600', marginBottom: 40},
  stepContainer: {marginBottom: 40},
  stepTitle: {fontSize: 22, fontWeight: '800', marginBottom: 20},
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
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 24,
    borderWidth: 1.5,
  },
  chipText: {fontSize: 16, fontWeight: '700'},
  colorGrid: {flexDirection: 'row', flexWrap: 'wrap', gap: 14},
  colorSwatch: {width: 54, height: 54, borderRadius: 27, borderWidth: 3},
  actions: {flexDirection: 'row', gap: 12, marginTop: 16},
  button: {
    flex: 1,
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    elevation: 4,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  buttonDisabled: {opacity: 0.6},
  buttonText: {color: '#fff', fontWeight: '800', fontSize: 16},
  buttonTextSecondary: {fontWeight: '700', fontSize: 16},
});
