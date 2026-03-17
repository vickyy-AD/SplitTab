/**
 * Auth Store – manages current user session
 *
 * Persists to AsyncStorage via a custom session manager.
 */

import {create} from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {User, Currency} from '@/types/models';
import {userRepository} from '@/database/repositories/userRepository';
import {generateId} from '@/utils/id';

const SESSION_KEY = '@splittab/session';

// Hardcoded credentials for mock authentication
const MOCK_CREDENTIALS = {
  email: 'user@splittab.app',
  password: 'password123',
} as const;

interface AuthState {
  user: User | null;
  isOnboarded: boolean;
  isLoading: boolean;
  error: string | null;
}

interface AuthActions {
  /** Restore session from AsyncStorage on app launch */
  loadSession: () => Promise<void>;
  /** Complete onboarding by creating a new user */
  completeOnboarding: (
    displayName: string,
    email: string,
    preferredCurrency: Currency,
    avatarColor: string,
  ) => Promise<void>;
  /** Mock login with hardcoded credentials */
  login: (email: string, password: string) => Promise<boolean>;
  /** Update profile fields */
  updateProfile: (
    patch: Partial<Pick<User, 'displayName' | 'avatarColor' | 'preferredCurrency'>>,
  ) => Promise<void>;
  /** Clear session data and log out */
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState & AuthActions>((set, get) => ({
  user: null,
  isOnboarded: false,
  isLoading: false,
  error: null,

  loadSession: async () => {
    set({isLoading: true, error: null});
    try {
      const raw = await AsyncStorage.getItem(SESSION_KEY);
      if (raw) {
        const {userId} = JSON.parse(raw) as {userId: string};
        const user = await userRepository.findById(userId);
        if (user) {
          set({user, isOnboarded: true});
        }
      }
    } catch (e) {
      console.warn('[AuthStore] Failed to load session:', e);
    } finally {
      set({isLoading: false});
    }
  },

  completeOnboarding: async (displayName, email, preferredCurrency, avatarColor) => {
    set({isLoading: true, error: null});
    try {
      const user: User = {
        id: generateId(),
        displayName,
        email,
        avatarColor,
        preferredCurrency,
        createdAt: new Date().toISOString(),
      };
      await userRepository.upsert(user);
      await AsyncStorage.setItem(SESSION_KEY, JSON.stringify({userId: user.id}));
      set({user, isOnboarded: true});
    } catch (e) {
      set({error: 'Onboarding failed. Please try again.'});
    } finally {
      set({isLoading: false});
    }
  },

  login: async (email, password) => {
    set({isLoading: true, error: null});
    try {
      if (
        email.trim().toLowerCase() !== MOCK_CREDENTIALS.email ||
        password !== MOCK_CREDENTIALS.password
      ) {
        set({error: 'Invalid email or password.', isLoading: false});
        return false;
      }
      // Restore existing user from DB or session is already loaded
      const {user} = get();
      if (!user) {
        set({error: 'Please complete onboarding first.', isLoading: false});
        return false;
      }
      return true;
    } finally {
      set({isLoading: false});
    }
  },

  updateProfile: async patch => {
    const {user} = get();
    if (!user) {return;}
    try {
      await userRepository.update(user.id, patch);
      set({user: {...user, ...patch}});
    } catch (e) {
      set({error: 'Failed to update profile.'});
    }
  },

  logout: async () => {
    await AsyncStorage.removeItem(SESSION_KEY);
    set({user: null, isOnboarded: false, error: null});
  },
}));
