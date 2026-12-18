// Ekran 2: Sesli Asistan ve Sohbet (Figma node-id: 1:48).
// Kullanici konusarak veya yazarak harcama/gelir soyleyebilir ya da butcesi hakkinda soru sorabilir.

import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { ComponentRef, useEffect, useRef, useState } from 'react';
import {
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
import { ChatBubble } from '@/components/ChatBubble';
import { TactileButton } from '@/components/TactileButton';
import { getCategoryLabel, getDebtCategoryLabel } from '@/constants/categories';
import { RADIUS, SPACING } from '@/constants/colors';
import { FONT_FAMILY, scaledSize } from '@/constants/typography';
import { useAuth } from '@/context/AuthContext';
import { usePendingTransaction } from '@/context/PendingTransactionContext';
import { usePreferences } from '@/context/PreferencesContext';
import { useDebts } from '@/hooks/useDebts';
import { useFinancialSummary } from '@/hooks/useFinancialSummary';
import { useTransactions } from '@/hooks/useTransactions';
import { useVoiceRecorder } from '@/hooks/useVoiceRecorder';
import { addChatMessage, subscribeChatMessages } from '@/services/chatRepository';
import { analyzeTextInput, analyzeVoiceInput } from '@/services/geminiService';
import { speakTurkish, stopSpeaking } from '@/services/speechService';
import { ChatMessage, GeminiAnalysisResult } from '@/types/finance';

// Ilk acilista sohbet bosken gosterilen karsilama balonu.
const INITIAL_WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome-static',
  role: 'assistant',
  text: 'Merhaba! Bugün ne harcadığınızı söyleyebilir veya bütçeniz hakkında soru sorabilirsiniz.',
  createdAt: Date.now(),
};

export default function AssistantScreen() {
  const { uid, error: authError } = useAuth();
  const { colors, preferences } = usePreferences();
  const { setPendingAction, setPendingDraft } = usePendingTransaction();
  const { transactions } = useTransactions();
  const { openDebts } = useDebts();
  const summary = useFinancialSummary(transactions);
  const { isRecording, recordError, startRecording, stopRecording, clearRecordError } =
    useVoiceRecorder();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [typedText, setTypedText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  // Firestore'daki sohbet gecmisini canli olarak dinler.
  useEffect(() => {
    if (!uid) {
      return;
    }
    const unsubscribe = subscribeChatMessages(uid, (items) => {
      setMessages(items);
    });
    return unsubscribe;
  }, [uid]);

  // Yeni mesaj geldiginde sohbet alanini en alta kaydirir.
  useEffect(() => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [messages.length, isProcessing]);

  // Gemini analiz sonucunu isler: islemse Onay ekranina goturur, soruysa yaniti yazar ve okur.
  const handleAnalysisResult = async (
    result: GeminiAnalysisResult,
    source: 'voice' | 'manual'
  ) => {
    if (!uid) {
      return;
    }

    if (result.intent === 'transaction' && result.transaction) {
      // Kullanici soyledigini sohbete "onay ekranina yonlendirildi" notuyla kaydeder.
      await addChatMessage(uid, {
        role: 'user',
        text: result.transcript,
        redirectedToConfirm: true,
      });

      // Onay ekranina taslak kaydi aktarir.
      setPendingDraft({
        title: result.transaction.title,
        amount: result.transaction.amount,
        type: result.transaction.type,
        categoryId: result.transaction.categoryId,
        categoryLabel: getCategoryLabel(result.transaction.categoryId),
        date: result.transaction.date,
        spokenText: result.transcript,
        source,
      });

      if (preferences.readAloud) {
        speakTurkish('Sesiniz anlaşıldı. Şimdi onay ekranından kontrol edip kaydedebilirsiniz.');
      }

      router.push('/(tabs)/confirm');
      return;
    }

    // Yeni borc kaydi algilandiysa onay ekranina borc taslagi gonderir.
    if (result.intent === 'debt_add' && result.debtAdd) {
      await addChatMessage(uid, {
        role: 'user',
        text: result.transcript,
        redirectedToConfirm: true,
      });

      setPendingAction({
        kind: 'debt_add',
        title: result.debtAdd.title,
        categoryId: result.debtAdd.categoryId,
        categoryLabel: getDebtCategoryLabel(result.debtAdd.categoryId),
        amount: result.debtAdd.amount,
        dueDate: result.debtAdd.dueDate,
        date: result.debtAdd.date,
        spokenText: result.transcript,
      });

      if (preferences.readAloud) {
        speakTurkish('Borç bilginiz anlaşıldı. Şimdi onay ekranından kontrol edip kaydedebilirsiniz.');
      }

      router.push('/(tabs)/confirm');
      return;
    }

    // Mevcut bir borca odeme algilandiysa onay ekranina gonderir (belirsizse secim yaptirir).
    if (result.intent === 'debt_payment' && result.debtPayment) {
      if (openDebts.length === 0) {
        const noDebtReply = `Kayıtlı bir borcunuz görünmüyor. Bu ${result.debtPayment.amount.toLocaleString('tr-TR')} TL ödemeyi ne için yaptınız? (Örneğin kira, fatura veya market mi?)`;
        await addChatMessage(uid, { role: 'user', text: result.transcript });
        await addChatMessage(uid, { role: 'assistant', text: noDebtReply });
        if (preferences.readAloud) {
          speakTurkish(noDebtReply);
        }
        return;
      }

      // Eslestirilen borc ID'si gercekten acik borclarda var mi kontrol eder.
      const validMatched = openDebts.find((d) => d.id === result.debtPayment?.matchedDebtId);
      const isAmbiguous =
        result.debtPayment.isAmbiguous || (!validMatched && openDebts.length > 1);
      const resolvedDebtId = validMatched
        ? validMatched.id
        : openDebts.length === 1
          ? openDebts[0].id
          : null;

      await addChatMessage(uid, {
        role: 'user',
        text: result.transcript,
        redirectedToConfirm: true,
      });

      setPendingAction({
        kind: 'debt_payment',
        amount: result.debtPayment.amount,
        matchedDebtId: isAmbiguous ? null : resolvedDebtId,
        isAmbiguous,
        debtQuery: result.debtPayment.debtQuery,
        date: result.debtPayment.date,
        spokenText: result.transcript,
      });

      if (preferences.readAloud) {
        if (isAmbiguous) {
          speakTurkish(
            'Birden fazla borcunuz var, onay ekranından hangisini ödediğinizi seçip kaydedebilirsiniz.'
          );
        } else {
          speakTurkish('Borç ödemeniz anlaşıldı. Şimdi onay ekranından kontrol edip kaydedebilirsiniz.');
        }
      }

      router.push('/(tabs)/confirm');
      return;
    }

    // Soru veya genel sohbet ise kullanici ve asistan mesajlarini sohbete ekler.
    await addChatMessage(uid, { role: 'user', text: result.transcript });
    await addChatMessage(uid, { role: 'assistant', text: result.replyText });

    if (preferences.readAloud) {
      speakTurkish(result.replyText);
    }
  };

  // Buyuk mikrofon dugmesine basildiginda kaydi baslatir veya durdurup Gemini'ye gonderir.
  const handleVoiceButtonPress = async () => {
    stopSpeaking();
    clearRecordError();
    setStatusNote(null);

    if (!isRecording) {
      await startRecording();
      return;
    }

    const audio = await stopRecording();
    if (!audio) {
      return;
    }

    try {
      setIsProcessing(true);
      const result = await analyzeVoiceInput(
        audio.base64,
        audio.mimeType,
        summary,
        transactions,
        openDebts,
        messages
      );
      await handleAnalysisResult(result, 'voice');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Sesiniz işlenirken bir sorun oluştu.';
      setStatusNote(msg);
    } finally {
      setIsProcessing(false);
    }
  };

  // Klavyeden yazilan veya hizli soru dugmesinden secilen metni Gemini'ye gonderir.
  const handleSendText = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || isProcessing) {
      return;
    }

    stopSpeaking();
    setTypedText('');
    setStatusNote(null);

    try {
      setIsProcessing(true);
      const result = await analyzeTextInput(clean, summary, transactions, openDebts, messages);
      await handleAnalysisResult(result, 'manual');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Mesajınız işlenirken bir sorun oluştu.';
      setStatusNote(msg);
    } finally {
      setIsProcessing(false);
    }
  };

  // Ekranda gosterilecek mesaj listesi (her zaman en ustte sicak karsilama mesaji yer alir).
  const displayMessages =
    messages.length > 0 ? messages : [INITIAL_WELCOME_MESSAGE];

  // Mikrofon durum aciklamasini belirler.
  const voiceStatusText = isRecording
    ? 'Durum: Sizi dinliyorum... Konuşmanız bitince kırmızı düğmeye dokunun.'
    : isProcessing
      ? 'Durum: Sesiniz yazıya dökülüyor, lütfen birkaç saniye bekleyin...'
      : 'Durum: Dinlemeye hazır. Yukarıdaki mavi düğmeye dokunun.';

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.container}>
          {/* Paylasilan ust baslik: Akrep logosu + Akrep Sesli Asistan + Yardim */}
          <AppHeader title="Akrep Sesli Asistan" mode="root" />

          {/* Kaydirilabilir sohbet ve hizli soru alani */}
          <ScrollView
            ref={scrollRef}
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled">
            {/* Oturum veya kayit hatasi varsa yuksek kontrastli uyari gosterir */}
            {(authError || recordError || statusNote) && (
              <View
                style={[
                  styles.errorBanner,
                  {
                    backgroundColor: colors.errorContainer,
                    borderColor: colors.error,
                  },
                ]}>
                <MaterialCommunityIcons
                  name="alert-circle-outline"
                  size={24}
                  color={colors.onErrorContainer}
                />
                <Text
                  style={[
                    styles.errorText,
                    {
                      color: colors.onErrorContainer,
                      fontSize: scaledSize(16, preferences.largeText),
                    },
                  ]}>
                  {authError || recordError || statusNote}
                </Text>
              </View>
            )}

            {/* Sohbet balonlari */}
            {displayMessages.map((msg) => (
              <ChatBubble key={msg.id} message={msg} />
            ))}

            {/* Dokunarak Hemen Sorun: Figma'daki 2 hizli erisim karti */}
            <View style={styles.quickSection}>
              <Text
                style={[
                  styles.sectionTitle,
                  {
                    color: colors.onSurface,
                    fontSize: scaledSize(20, preferences.largeText),
                  },
                ]}>
                Dokunarak Hemen Sorun:
              </Text>

              <Pressable
                accessibilityRole="button"
                disabled={isProcessing}
                onPress={() => handleSendText('Bu ay toplam ne kadar harcadım?')}
                style={({ pressed }) => [
                  styles.quickCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.outline,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}>
                <Text
                  style={[
                    styles.quickCardText,
                    {
                      color: colors.onSurface,
                      fontSize: scaledSize(18, preferences.largeText),
                    },
                  ]}>
                  Bu ay toplam ne kadar harcadım?
                </Text>
                <MaterialCommunityIcons name="arrow-right" size={24} color={colors.primary} />
              </Pressable>

              <Pressable
                accessibilityRole="button"
                disabled={isProcessing}
                onPress={() => handleSendText('Bu ay ne kadar param kaldı?')}
                style={({ pressed }) => [
                  styles.quickCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.outline,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}>
                <Text
                  style={[
                    styles.quickCardText,
                    {
                      color: colors.onSurface,
                      fontSize: scaledSize(18, preferences.largeText),
                    },
                  ]}>
                  Bu ay ne kadar param kaldı?
                </Text>
                <MaterialCommunityIcons name="arrow-right" size={24} color={colors.primary} />
              </Pressable>
            </View>
          </ScrollView>

          {/* Alt sesli ve metinli giris alani */}
          <View style={[styles.dock, { borderTopColor: colors.outlineVariant }]}>
            {/* Yazarak soru sormak isteyenler icin sade metin kutusu */}
            <View style={styles.textInputRow}>
              <TextInput
                value={typedText}
                onChangeText={setTypedText}
                placeholder="İsterseniz buraya yazın..."
                placeholderTextColor={colors.onSurfaceVariant}
                editable={!isProcessing && !isRecording}
                returnKeyType="send"
                onSubmitEditing={() => handleSendText(typedText)}
                style={[
                  styles.textInput,
                  {
                    backgroundColor: colors.surfaceContainerLow,
                    borderColor: colors.outline,
                    color: colors.onSurface,
                    fontSize: scaledSize(16, preferences.largeText),
                  },
                ]}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Mesajı Gönder"
                disabled={!typedText.trim() || isProcessing || isRecording}
                onPress={() => handleSendText(typedText)}
                style={({ pressed }) => [
                  styles.sendButton,
                  {
                    backgroundColor: colors.secondary,
                    borderColor: colors.secondary,
                    opacity: !typedText.trim() || isProcessing ? 0.45 : pressed ? 0.85 : 1,
                  },
                ]}>
                <MaterialCommunityIcons name="send" size={22} color={colors.onSecondary} />
              </Pressable>
            </View>

            {/* Ana sesli konusma dugmesi */}
            <TactileButton
              label={
                isRecording
                  ? 'Dinliyorum... Bitirmek İçin Dokunun'
                  : isProcessing
                    ? 'Sesiniz Yazıya Dökülüyor...'
                    : 'Konuşmak İçin Dokunun'
              }
              iconName={isRecording ? 'stop-circle-outline' : 'microphone-outline'}
              variant={isRecording ? 'danger' : 'primary'}
              minHeight={68}
              loading={isProcessing}
              onPress={handleVoiceButtonPress}
            />

            <Text
              style={[
                styles.statusText,
                {
                  color: colors.onSurfaceVariant,
                  fontSize: scaledSize(15, preferences.largeText),
                  lineHeight: scaledSize(22, preferences.largeText),
                },
              ]}>
              {voiceStatusText}
            </Text>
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
    gap: SPACING.md,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    gap: SPACING.md,
    paddingBottom: SPACING.md,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    padding: 14,
    borderRadius: RADIUS.md,
    borderWidth: 2,
  },
  errorText: {
    flex: 1,
    fontFamily: FONT_FAMILY.openSansBold,
  },
  quickSection: {
    gap: SPACING.sm,
    paddingTop: SPACING.xs,
  },
  sectionTitle: {
    fontFamily: FONT_FAMILY.lexendSemiBold,
  },
  quickCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    padding: 18,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  quickCardText: {
    flex: 1,
    fontFamily: FONT_FAMILY.openSansBold,
    lineHeight: 24,
  },
  dock: {
    borderTopWidth: 2,
    paddingTop: 10,
    gap: SPACING.sm,
  },
  textInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  textInput: {
    flex: 1,
    minHeight: 50,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    fontFamily: FONT_FAMILY.openSansRegular,
  },
  sendButton: {
    width: 52,
    height: 50,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusText: {
    fontFamily: FONT_FAMILY.openSansRegular,
  },
});
