// Ekran 1: Karsilama ve Baslangic (Figma node-id: 1:2).
// Kullaniciya sifresiz ve ses odakli kullanimi 2 basit adimda tanitir, "Hemen Basla" ile asistana gecer.

import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Redirect, router } from 'expo-router';
import React from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { TactileButton } from '@/components/TactileButton';
import { RADIUS, SPACING } from '@/constants/colors';
import { FONT_FAMILY, scaledSize } from '@/constants/typography';
import { usePreferences } from '@/context/PreferencesContext';

export default function WelcomeScreen() {
  const { colors, preferences, updatePreference } = usePreferences();

  // Karsilama ekrani daha once gecildiyse dogrudan ana ekrana yonlendirir.
  if (preferences.hasCompletedOnboarding) {
    return <Redirect href="/(tabs)" />;
  }

  // "Hemen Basla" butonuna basildiginda karsilamayi tamamlar ve Asistan sekmesine gecer.
  const handleStart = async () => {
    await updatePreference('hasCompletedOnboarding', true);
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Ust marka alani: Akrep logosu + adi + Sifresiz rozeti */}
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <Image
              source={require('@/assets/images/akrep-logo.png')}
              style={styles.logo}
              accessibilityLabel="Akrep logosu"
            />
            <Text
              style={[
                styles.brandName,
                {
                  color: colors.onSurface,
                  fontSize: scaledSize(20, preferences.largeText),
                },
              ]}>
              Akrep
            </Text>
          </View>

          <View
            style={[
              styles.badge,
              {
                backgroundColor: colors.secondaryContainer,
                borderColor: colors.secondary,
              },
            ]}>
            <Text
              style={[
                styles.badgeText,
                {
                  color: colors.onSecondaryContainer,
                  fontSize: scaledSize(15, preferences.largeText),
                },
              ]}>
              Şifresiz
            </Text>
          </View>
        </View>

        {/* Ana baslik ve sade aciklama */}
        <View style={styles.heroSection}>
          <Text
            style={[
              styles.displayTitle,
              {
                color: colors.onSurface,
                fontSize: scaledSize(30, preferences.largeText),
                lineHeight: scaledSize(38, preferences.largeText),
              },
            ]}>
            Hoş Geldiniz,{'\n'}Konuşarak{'\n'}Hesap Tutun
          </Text>
          <Text
            style={[
              styles.bodyText,
              {
                color: colors.onSurfaceVariant,
                fontSize: scaledSize(18, preferences.largeText),
                lineHeight: scaledSize(28, preferences.largeText),
              },
            ]}>
            Üyelik veya şifre gerekmez. Sadece konuşarak harcamalarınızı yazdırabilir, paranızın
            nereye gittiğini kolayca öğrenebilirsiniz.
          </Text>
        </View>

        {/* Nasil calisir: 2 yuksek kontrastli adim karti */}
        <View style={styles.stepsSection}>
          <View
            style={[
              styles.stepCard,
              {
                backgroundColor: colors.surfaceContainerLow,
                borderColor: colors.outline,
              },
            ]}>
            <View style={[styles.stepIconCircle, { backgroundColor: colors.primary }]}>
              <MaterialCommunityIcons name="microphone-outline" size={24} color={colors.onPrimary} />
            </View>
            <View style={styles.stepTextColumn}>
              <Text
                style={[
                  styles.stepTitle,
                  {
                    color: colors.onSurface,
                    fontSize: scaledSize(20, preferences.largeText),
                    lineHeight: scaledSize(28, preferences.largeText),
                  },
                ]}>
                1. Düğmeye Basıp Söyleyin
              </Text>
              <Text
                style={[
                  styles.stepSubtitle,
                  {
                    color: colors.onSurfaceVariant,
                    fontSize: scaledSize(16, preferences.largeText),
                    lineHeight: scaledSize(26, preferences.largeText),
                  },
                ]}>
                {`"Markete 450 lira verdim" demeniz yeterlidir.`}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.stepCard,
              {
                backgroundColor: colors.surfaceContainerLow,
                borderColor: colors.outline,
              },
            ]}>
            <View style={[styles.stepIconCircle, { backgroundColor: colors.secondary }]}>
              <MaterialCommunityIcons
                name="check-circle-outline"
                size={24}
                color={colors.onSecondary}
              />
            </View>
            <View style={styles.stepTextColumn}>
              <Text
                style={[
                  styles.stepTitle,
                  {
                    color: colors.onSurface,
                    fontSize: scaledSize(20, preferences.largeText),
                    lineHeight: scaledSize(28, preferences.largeText),
                  },
                ]}>
                2. Onaylayın ve Takip Edin
              </Text>
              <Text
                style={[
                  styles.stepSubtitle,
                  {
                    color: colors.onSurfaceVariant,
                    fontSize: scaledSize(16, preferences.largeText),
                    lineHeight: scaledSize(26, preferences.largeText),
                  },
                ]}>
                Yazılan tutarı kontrol edip tek dokunuşla kaydedin.
              </Text>
            </View>
          </View>
        </View>

        {/* Gizlilik ve guven kutusu */}
        <View
          style={[
            styles.privacyCard,
            {
              backgroundColor: colors.secondaryContainer,
              borderColor: colors.secondary,
            },
          ]}>
          <MaterialCommunityIcons
            name="shield-check-outline"
            size={24}
            color={colors.onSecondaryContainer}
          />
          <Text
            style={[
              styles.privacyText,
              {
                color: colors.onSecondaryContainer,
                fontSize: scaledSize(16, preferences.largeText),
                lineHeight: scaledSize(26, preferences.largeText),
              },
            ]}>
            Bilgileriniz yalnızca bu telefona özel olarak saklanır. İstediğiniz zaman
            silebilirsiniz.
          </Text>
        </View>

        {/* Alt birincil baslama dugmesi ve yonlendirme metni */}
        <View style={styles.footer}>
          <TactileButton
            label="Hemen Başla"
            iconName="microphone-outline"
            variant="primary"
            minHeight={64}
            onPress={handleStart}
          />
          <Text
            style={[
              styles.footerHint,
              {
                color: colors.onSurfaceVariant,
                fontSize: scaledSize(16, preferences.largeText),
                lineHeight: scaledSize(26, preferences.largeText),
              },
            ]}>
            Devam etmek için yukarıdaki mavi kutuya dokunun.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.page,
    gap: SPACING.lg,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: SPACING.xs,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  logo: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.md,
  },
  brandName: {
    fontFamily: FONT_FAMILY.lexendSemiBold,
  },
  badge: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    borderWidth: 2,
  },
  badgeText: {
    fontFamily: FONT_FAMILY.openSansBold,
  },
  heroSection: {
    gap: SPACING.md,
  },
  displayTitle: {
    fontFamily: FONT_FAMILY.lexendBold,
    letterSpacing: -0.25,
  },
  bodyText: {
    fontFamily: FONT_FAMILY.openSansRegular,
  },
  stepsSection: {
    gap: SPACING.md,
  },
  stepCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
    padding: 18,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
  },
  stepIconCircle: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTextColumn: {
    flex: 1,
    gap: 4,
  },
  stepTitle: {
    fontFamily: FONT_FAMILY.lexendSemiBold,
  },
  stepSubtitle: {
    fontFamily: FONT_FAMILY.openSansRegular,
  },
  privacyCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
    padding: 18,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
  },
  privacyText: {
    flex: 1,
    fontFamily: FONT_FAMILY.openSansRegular,
  },
  footer: {
    gap: SPACING.sm,
  },
  footerHint: {
    fontFamily: FONT_FAMILY.openSansRegular,
  },
});
