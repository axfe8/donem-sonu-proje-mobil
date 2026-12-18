// Ekran 5: Gelir Ekleme (Figma node-id: 1:274).
// Kullanici aylik gelirini sesle soyleyebilir veya 2 adimda (Gelir Turu + Tutar) elle girebilir.

import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/AppHeader';
import { TactileButton } from '@/components/TactileButton';
import { INCOME_KIND_TO_CATEGORY } from '@/constants/categories';
import { RADIUS, SPACING } from '@/constants/colors';
import { FONT_FAMILY, scaledSize } from '@/constants/typography';
import { usePreferences } from '@/context/PreferencesContext';
import { useFinancialSummary } from '@/hooks/useFinancialSummary';
import { useTransactions } from '@/hooks/useTransactions';
import { useVoiceRecorder } from '@/hooks/useVoiceRecorder';
import { analyzeVoiceInput } from '@/services/geminiService';
import { speakTurkishInstant } from '@/services/speechService';
import { IncomeKind } from '@/types/finance';
import { formatCurrency, getTodayIsoDate, parseAmountInput } from '@/utils/formatters';

const INCOME_KINDS: IncomeKind[] = ['Emekli', 'Maaş', 'Ek Gelir'];

export default function AddIncomeScreen() {
  const { colors, preferences } = usePreferences();
  const { transactions, saveTransaction } = useTransactions();
  const summary = useFinancialSummary(transactions);
  const { isRecording, recordError, startRecording, stopRecording, clearRecordError } =
    useVoiceRecorder();

  const [selectedKind, setSelectedKind] = useState<IncomeKind>('Emekli');
  const [amountText, setAmountText] = useState('');
  const [isAnalyzingVoice, setIsAnalyzingVoice] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);

  // "Sesle Soyle" kisayol dugmesiyle gelir bilgisini mikrofondan alip formu doldurur.
  const handleVoiceIncome = async () => {
    clearRecordError();
    setVoiceFeedback(null);

    if (!isRecording) {
      await startRecording();
      return;
    }

    const audio = await stopRecording();
    if (!audio) {
      return;
    }

    try {
      setIsAnalyzingVoice(true);
      const result = await analyzeVoiceInput(audio.base64, audio.mimeType, summary, []);

      if (result.transaction && result.transaction.amount > 0) {
        setAmountText(String(result.transaction.amount));

        // Modelin anladigi kategoriye gore 3 secenekten uygun olani isaretler.
        if (result.transaction.categoryId === 'emekli') {
          setSelectedKind('Emekli');
        } else if (result.transaction.categoryId === 'maas') {
          setSelectedKind('Maaş');
        } else {
          setSelectedKind('Ek Gelir');
        }
        setVoiceFeedback(`"${result.transcript}" anlaşıldı. Tutarı kontrol edip kaydedin.`);
      } else {
        setVoiceFeedback('Tutarı net duyamadım. Lütfen tekrar söyleyin veya aşağıya yazın.');
      }
    } catch {
      setVoiceFeedback('Sesiniz işlenirken bir sorun oluştu. Tutarı elle girebilirsiniz.');
    } finally {
      setIsAnalyzingVoice(false);
    }
  };

  // Secilen gelir turu ve tutari Firestore'a kaydeder.
  const handleSaveIncome = async () => {
    const amount = parseAmountInput(amountText);
    if (amount <= 0) {
      Alert.alert('Eksik Bilgi', 'Lütfen geçerli bir gelir tutarı girin.');
      return;
    }

    try {
      setIsSaving(true);
      const categoryId = INCOME_KIND_TO_CATEGORY[selectedKind];
      await saveTransaction({
        title: `${selectedKind} Geliri`,
        amount,
        type: 'income',
        categoryId,
        categoryLabel: selectedKind,
        date: getTodayIsoDate(),
        spokenText: voiceFeedback || `${selectedKind}: ${amount} TL`,
        source: voiceFeedback ? 'voice' : 'manual',
      });

      if (preferences.readAloud) {
        speakTurkishInstant(`${formatCurrency(amount)} tutarındaki geliriniz kaydedildi.`);
      }

      router.back();
    } catch {
      Alert.alert('Kayıt Hatası', 'Gelir kaydedilemedi. Lütfen tekrar deneyin.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.container}>
          {/* Baglamsal ust baslik: Geri Don + Gelir Ekle */}
          <AppHeader title="Gelir Ekle" mode="back" />

          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled">
            {/* Sade aciklama metni */}
            <Text
              style={[
                styles.description,
                {
                  color: colors.onSurface,
                  fontSize: scaledSize(18, preferences.largeText),
                  lineHeight: scaledSize(28, preferences.largeText),
                },
              ]}>
              Aylık gelirinizi girin. Böylece ne kadar harcadığınızı ve elinizde ne kadar
              kaldığını kolayca ölçebiliriz.
            </Text>

            {/* Sesle gelir ekleme kisayolu */}
            <TactileButton
              label={
                isRecording
                  ? 'Dinliyorum... Bitirmek İçin Dokunun'
                  : isAnalyzingVoice
                    ? 'Sesiniz Anlaşılıyor...'
                    : 'Sesle Söyle (Örn: Maaşım 18.500 TL)'
              }
              iconName={isRecording ? 'stop-circle-outline' : 'microphone-outline'}
              variant={isRecording ? 'danger' : 'teal'}
              minHeight={64}
              loading={isAnalyzingVoice}
              onPress={handleVoiceIncome}
            />

            {(recordError || voiceFeedback) && (
              <Text
                style={[
                  styles.feedbackText,
                  {
                    color: recordError ? colors.error : colors.secondary,
                    fontSize: scaledSize(15, preferences.largeText),
                  },
                ]}>
                {recordError || voiceFeedback}
              </Text>
            )}

            {/* Gelir bilgileri form karti */}
            <View
              style={[
                styles.formCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.primary,
                },
              ]}>
              {/* 1. Gelir Turunu Secin */}
              <View style={styles.formSection}>
                <Text
                  style={[
                    styles.stepLabel,
                    {
                      color: colors.onSurface,
                      fontSize: scaledSize(20, preferences.largeText),
                    },
                  ]}>
                  1. Gelir Türünü Seçin
                </Text>

                <View style={styles.kindRow}>
                  {INCOME_KINDS.map((kind) => {
                    const isSelected = selectedKind === kind;
                    return (
                      <Pressable
                        key={kind}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isSelected }}
                        onPress={() => setSelectedKind(kind)}
                        style={[
                          styles.kindButton,
                          {
                            backgroundColor: isSelected ? colors.primary : colors.surface,
                            borderColor: isSelected ? colors.primary : colors.outline,
                          },
                        ]}>
                        <Text
                          style={[
                            styles.kindText,
                            {
                              color: isSelected ? colors.onPrimary : colors.onSurface,
                              fontSize: scaledSize(15, preferences.largeText),
                            },
                          ]}>
                          {kind}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* 2. Aylik Tutar (TL) */}
              <View style={styles.formSection}>
                <Text
                  style={[
                    styles.stepLabel,
                    {
                      color: colors.onSurface,
                      fontSize: scaledSize(20, preferences.largeText),
                    },
                  ]}>
                  2. Aylık Tutar (TL)
                </Text>

                <View
                  style={[
                    styles.amountBox,
                    {
                      backgroundColor: colors.surfaceContainerLow,
                      borderColor: colors.outline,
                    },
                  ]}>
                  <TextInput
                    value={amountText}
                    onChangeText={setAmountText}
                    keyboardType="decimal-pad"
                    placeholder="18500"
                    placeholderTextColor={colors.onSurfaceVariant}
                    style={[
                      styles.amountInput,
                      {
                        color: colors.onSurface,
                        fontSize: scaledSize(22, preferences.largeText),
                      },
                    ]}
                  />
                  <Text
                    style={[
                      styles.currencySuffix,
                      {
                        color: colors.onSurfaceVariant,
                        fontSize: scaledSize(20, preferences.largeText),
                      },
                    ]}>
                    TL
                  </Text>
                </View>
              </View>
            </View>
          </ScrollView>

          {/* Alt birincil kaydetme dugmesi */}
          <View style={styles.footer}>
            <TactileButton
              label="Geliri Kaydet"
              iconName="check-circle-outline"
              variant="primary"
              minHeight={64}
              loading={isSaving}
              onPress={handleSaveIncome}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: SPACING.page,
    paddingTop: SPACING.sm,
    paddingBottom: 16,
    gap: SPACING.lg,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    gap: SPACING.lg,
    paddingBottom: 16,
  },
  description: {
    fontFamily: FONT_FAMILY.openSansRegular,
  },
  feedbackText: {
    fontFamily: FONT_FAMILY.openSansBold,
  },
  formCard: {
    padding: 24,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    gap: SPACING.md,
  },
  formSection: {
    gap: SPACING.sm,
  },
  stepLabel: {
    fontFamily: FONT_FAMILY.lexendSemiBold,
  },
  kindRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  kindButton: {
    flex: 1,
    minHeight: 52,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    paddingVertical: 12,
  },
  kindText: {
    fontFamily: FONT_FAMILY.openSansBold,
    textAlign: 'center',
  },
  amountBox: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 64,
    paddingHorizontal: 18,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    gap: SPACING.sm,
  },
  amountInput: {
    flex: 1,
    fontFamily: FONT_FAMILY.firaCodeBold,
    paddingVertical: 12,
  },
  currencySuffix: {
    fontFamily: FONT_FAMILY.lexendSemiBold,
  },
  footer: {
    paddingTop: SPACING.xs,
  },
});
