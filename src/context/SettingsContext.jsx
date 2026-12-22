import { createContext, useCallback, useContext, useMemo } from 'react';
import { useAuth } from './AuthContext';
import {
  INITIAL_PREFERENCES,
  INITIAL_USER_PROFILE,
} from '../data/mockFinancialData';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { CURRENCY_CONFIGS } from '../utils/formatters';

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const { user } = useAuth();
  const storageScope = user?.id || 'guest';
  const [userProfile, setUserProfile] = useLocalStorage(
    `finwise_profile_v1:${storageScope}`,
    INITIAL_USER_PROFILE,
  );
  const [preferences, setPreferences] = useLocalStorage(
    `finwise_preferences_v1:${storageScope}`,
    INITIAL_PREFERENCES,
  );

  const updateProfile = useCallback(
    (updates) => {
      setUserProfile((prev) => ({ ...prev, ...updates }));
    },
    [setUserProfile],
  );

  const updatePreferences = useCallback(
    (updates) => {
      setPreferences((prev) => {
        const nextCurrency = 'INR';
        const currencyMeta = CURRENCY_CONFIGS[nextCurrency] || CURRENCY_CONFIGS.INR;
        return {
          ...prev,
          ...updates,
          currency: 'INR',
          locale: currencyMeta.locale,
          notifications: updates.notifications
            ? { ...prev.notifications, ...updates.notifications }
            : prev.notifications,
        };
      });
    },
    [setPreferences],
  );

  const resetSettings = useCallback(() => {
    setUserProfile(INITIAL_USER_PROFILE);
    setPreferences(INITIAL_PREFERENCES);
  }, [setUserProfile, setPreferences]);

  const value = useMemo(
    () => ({
      userProfile,
      preferences,
      updateProfile,
      updatePreferences,
      resetSettings,
    }),
    [userProfile, preferences, updateProfile, updatePreferences, resetSettings],
  );

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used inside SettingsProvider');
  }
  return ctx;
}
