// Ekranlarin ust kisminda yer alan paylasilan baslik cubugu.
// Iki mod destekler: Ana sekmeler icin "Logo + Baslik + Yardim", alt ekranlar icin "Geri Don + Baslik".

import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { RADIUS, SPACING } from '@/constants/colors';
import { FONT_FAMILY, scaledSize } from '@/constants/typography';
import { usePreferences } from '@/context/PreferencesContext';

interface AppHeaderProps {
  title: string;
  mode?: 'root' | 'back';
  onBackPress?: () => void;
}

export function AppHeader({ title, mode = 'root', onBackPress }: AppHeaderProps) {
  const { colors, preferences } = usePreferences();

  // Geri donme eylemi tanimlanmadiysa varsayilan olarak onceki ekrana doner.
  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  if (mode === 'back') {
    return (
      <View style={[styles.container, { borderBottomColor: colors.outlineVariant }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Geri Dön"
          onPress={handleBack}
          style={({ pressed }) => [
            styles.backButton,
            {
              backgroundColor: colors.surface,
              borderColor: colors.primary,
              opacity: pressed ? 0.85 : 1,
            },
          ]}>
          <MaterialCommunityIcons name="arrow-left" size={22} color={colors.primary} />
          <Text
            style={[
              styles.buttonText,
              {
                color: colors.primary,
                fontSize: scaledSize(15, preferences.largeText),
              },
            ]}>
            Geri Dön
          </Text>
        </Pressable>

        <Text
          numberOfLines={2}
          style={[
            styles.title,
            {
              color: colors.onSurface,
              fontSize: scaledSize(19, preferences.largeText),
              lineHeight: scaledSize(24, preferences.largeText),
            },
          ]}>
          {title}
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { borderBottomColor: colors.outlineVariant }]}>
      <View style={styles.brandRow}>
        <Image
          source={require('@/assets/images/akrep-logo.png')}
          style={styles.logo}
          accessibilityLabel="Akrep logosu"
        />
        <Text
          numberOfLines={2}
          style={[
            styles.title,
            {
              color: colors.onSurface,
              fontSize: scaledSize(19, preferences.largeText),
              lineHeight: scaledSize(24, preferences.largeText),
            },
          ]}>
          {title}
        </Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Yardım ve Ayarlar"
        onPress={() => router.push('/help-settings')}
        style={({ pressed }) => [
          styles.helpButton,
          {
            backgroundColor: colors.surface,
            borderColor: colors.primary,
            opacity: pressed ? 0.85 : 1,
          },
        ]}>
        <MaterialCommunityIcons name="help-circle-outline" size={22} color={colors.primary} />
        <Text
          style={[
            styles.buttonText,
            {
              color: colors.primary,
              fontSize: scaledSize(15, preferences.largeText),
            },
          ]}>
          Yardım
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 2,
    gap: SPACING.sm,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flex: 1,
  },
  logo: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
  },
  title: {
    fontFamily: FONT_FAMILY.lexendSemiBold,
    flexShrink: 1,
  },
  helpButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 2,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  buttonText: {
    fontFamily: FONT_FAMILY.openSansBold,
  },
});
