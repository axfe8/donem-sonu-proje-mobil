// Uygulamanin kok duzeni (Root Layout):
// Google fontlarini yukler, saglayicilari (Preferences, Auth, PendingTransaction) sarar ve Stack ekranlarini tanimlar.

import { FiraCode_700Bold } from '@expo-google-fonts/fira-code';
import { Lexend_600SemiBold, Lexend_700Bold } from '@expo-google-fonts/lexend';
import { OpenSans_400Regular, OpenSans_700Bold } from '@expo-google-fonts/open-sans';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { TtsLoadingOverlay } from '@/components/TtsLoadingOverlay';
import { AuthProvider } from '@/context/AuthContext';
import { PendingTransactionProvider } from '@/context/PendingTransactionContext';
import { PreferencesProvider, usePreferences } from '@/context/PreferencesContext';

// Fontlar yuklenene kadar acilis ekranini (splash) tutar.
SplashScreen.preventAutoHideAsync().catch(() => {});

function AppNavigator() {
  const { colors, preferences, ready } = usePreferences();

  if (!ready) {
    return (
      <View style={[styles.loadingBox, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={preferences.darkMode ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}>
        {/* 1. Karsilama ve Baslangic ekrani */}
        <Stack.Screen name="index" />
        {/* 3 sekmeli ana uygulama kabugu (Asistan, Ozet, Onay) */}
        <Stack.Screen name="(tabs)" />
        {/* 5. Gelir Ekleme ekrani */}
        <Stack.Screen name="add-income" />
        {/* Yardim, erisilebilirlik ayarlari ve hibrit hesap yonetimi */}
        <Stack.Screen name="help-settings" />
        {/* Kategori harcama kayitlari detay ve silme ekrani */}
        <Stack.Screen name="category-detail" />
      </Stack>
      {/* Gemini Noral TTS hazirlanirken ekran gecisini engelleyen katman */}
      <TtsLoadingOverlay />
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Lexend_700Bold,
    Lexend_600SemiBold,
    OpenSans_400Regular,
    OpenSans_700Bold,
    FiraCode_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <PreferencesProvider>
        <AuthProvider>
          <PendingTransactionProvider>
            <AppNavigator />
          </PendingTransactionProvider>
        </AuthProvider>
      </PreferencesProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
