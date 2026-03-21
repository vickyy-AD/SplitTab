import React, {useState} from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {AuthStackParamList} from '@/types/navigation';
import {useAuthStore} from '@/store/auth.store';
import {useTheme} from '@/theme/ThemeContext';

type Props = {
  navigation: NativeStackNavigationProp<AuthStackParamList, 'Login'>;
};

export default function LoginScreen({}: Props) {
  const {colors, isDark} = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const {login, isLoading, error} = useAuthStore();

  const handleLogin = async () => {
    await login(email.trim(), password);
  };

  return (
    <SafeAreaView style={[styles.safe, {backgroundColor: colors.background}]}>
      <View style={styles.container}>
        <Text style={styles.logo}>💸</Text>
        <Text style={[styles.title, {color: colors.text}]}>Sign in to SplitTab</Text>
        <Text style={[styles.hint, {color: colors.subText}]}>Use: user@splittab.app / password123</Text>

        <View style={styles.inputGroup}>
          <TextInput
            style={[styles.input, {backgroundColor: colors.card, borderColor: colors.border, color: colors.text}]}
            placeholder="Email"
            placeholderTextColor={colors.subText}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />
          <TextInput
            style={[styles.input, {backgroundColor: colors.card, borderColor: colors.border, color: colors.text}]}
            placeholder="Password"
            placeholderTextColor={colors.subText}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
        </View>

        {error ? <Text style={[styles.error, {color: colors.error}]}>{error}</Text> : null}

        <TouchableOpacity
          style={[styles.button, {backgroundColor: colors.primary}, isLoading && styles.buttonDisabled]}
          onPress={handleLogin}
          disabled={isLoading}>
          <Text style={styles.buttonText}>
            {isLoading ? 'Signing in…' : 'Sign In'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1},
  container: {flex: 1, padding: 24, justifyContent: 'center'},
  logo: {fontSize: 80, textAlign: 'center', marginBottom: 24},
  title: {fontSize: 32, fontWeight: '800', textAlign: 'center', marginBottom: 8},
  hint: {fontSize: 14, fontWeight: '600', textAlign: 'center', marginBottom: 40},
  inputGroup: {gap: 12, marginBottom: 20},
  input: {
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    fontWeight: '600',
  },
  error: {fontSize: 14, fontWeight: '600', marginBottom: 20, textAlign: 'center'},
  button: {
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 8,
    elevation: 4,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  buttonDisabled: {opacity: 0.6},
  buttonText: {color: '#fff', fontWeight: '800', fontSize: 16},
});
