// Kullanicinin erisilebilirlik ve gorunum tercihlerini (tema, buyuk yazi, sesli okuma, karsilama)
// AsyncStorage uzerinde kalici olarak saklayan Context.

import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';

import { AkrepColorPalette, DARK_COLORS, LIGHT_COLORS } from '@/constants/colors';
import { UserPreferences } from '@/types/finance';

const STORAGE_KEY = 'akrep_user_preferences_v1';

const DEFAULT_PREFERENCES: UserPreferences = {
  darkMode: true, // Varsayilan olarak koyu tema acik
  largeText: true, // Varsayilan olarak buyuk yazi modu acik
  readAloud: true, // Varsayilan olarak sesli okuma acik
  hasCompletedOnboarding: false,
};

interface PreferencesContextValue {
  preferences: UserPreferences;
  colors: AkrepColorPalette;
  ready: boolean;
  updatePreference: <K extends keyof UserPreferences>(
    key: K,
    value: UserPreferences[K]
  ) => Promise<void>;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

// Tema ve erisilebilirlik ayarlarini tum uygulamaya dagitan saglayici.
export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [ready, setReady] = useState(false);

  // Uygulama acilirken telefondaki kayitli tercihleri okur.
  useEffect(() => {
    async function loadPreferences() {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<UserPreferences>;
          setPreferences({ ...DEFAULT_PREFERENCES, ...parsed });
        }
      } catch {
        // Okuma basarisizsa varsayilan tercihlerle devam edilir.
      } finally {
        setReady(true);
      }
    }
    loadPreferences();
  }, []);

  // Tek bir tercihi gunceller ve telefona kaydeder.
  const updatePreference = async <K extends keyof UserPreferences>(
    key: K,
    value: UserPreferences[K]
  ) => {
    const next = { ...preferences, [key]: value };
    setPreferences(next);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Depolama hatasi arayuzu kilitlememelidir.
    }
  };

  const colors = preferences.darkMode ? DARK_COLORS : LIGHT_COLORS;

  return (
    <PreferencesContext.Provider value={{ preferences, colors, ready, updatePreference }}>
      {children}
    </PreferencesContext.Provider>
  );
}

// Bilesenlerden aktif renk paletine ve kullanici tercihlerine erisim saglar.
export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error('usePreferences yalnızca PreferencesProvider içinde kullanılabilir.');
  }
  return ctx;
}
