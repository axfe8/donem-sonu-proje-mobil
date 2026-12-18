// Ekran 3: Sesli Islem Onayi (Figma node-id: 1:118).
// Sesle veya elle olusturulan taslak islemi veritabanina yazmadan once kullaniciya netce gosterir.

import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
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
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  getCategoryLabel,
} from '@/constants/categories';
import { RADIUS, SPACING } from '@/constants/colors';
import { FONT_FAMILY, scaledSize } from '@/constants/typography';
import { usePendingTransaction } from '@/context/PendingTransactionContext';
import { usePreferences } from '@/context/PreferencesContext';
import { useTransactions } from '@/hooks/useTransactions';
import { speakTurkish } from '@/services/speechService';
import { CategoryId, TransactionType } from '@/types/finance';
import {
  formatCurrency,
  formatTurkishDate,
  getTodayIsoDate,
  parseAmountInput,
} from '@/utils/formatters';

export default function ConfirmTransactionScreen() {
  const { colors, preferences } = usePreferences();
  const { pendingDraft, setPendingDraft, clearPendingDraft } = usePendingTransaction();
  const { saveTransaction } = useTransactions();

  // "Degistir" dugmesine basildiginda acilan sade duzenleme durumu.
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editAmountText, setEditAmountText] = useState('');
  const [editType, setEditType] = useState<TransactionType>('expense');
  const [editCategoryId, setEditCategoryId] = useState<CategoryId>('mutfak');
  const [isSaving, setIsSaving] = useState(false);

  // "Degistir" dugmesine basildiginda aktif taslak degerlerini duzenleme alanlarina yukler.
  const handleToggleEdit = () => {
    if (!isEditing && pendingDraft) {
      setEditTitle(pendingDraft.title);
      setEditAmountText(String(pendingDraft.amount));
      setEditType(pendingDraft.type);
      setEditCategoryId(pendingDraft.categoryId);
    }
    setIsEditing((prev) => !prev);
  };

  // Elle yeni bir harcama kaydi olusturmak icin bos taslak acar.
  const handleStartManualEntry = () => {
    setPendingDraft({
      title: 'Market Alışverişi',
      amount: 0,
      type: 'expense',
      categoryId: 'mutfak',
      categoryLabel: getCategoryLabel('mutfak'),
      date: getTodayIsoDate(),
      spokenText: 'Elle girilen kayıt',
      source: 'manual',
    });
    setEditTitle('Market Alışverişi');
    setEditAmountText('');
    setEditType('expense');
    setEditCategoryId('mutfak');
    setIsEditing(true);
  };

  // Duzenleme yapildiysa degisiklikleri taslaga uygular ve Firestore'a kaydeder.
  const handleConfirmAndSave = async () => {
    if (!pendingDraft) {
      return;
    }

    const finalAmount = isEditing ? parseAmountInput(editAmountText) : pendingDraft.amount;
    const finalTitle = (isEditing ? editTitle : pendingDraft.title).trim();
    const finalType = isEditing ? editType : pendingDraft.type;
    const finalCategoryId = isEditing ? editCategoryId : pendingDraft.categoryId;

    if (!finalTitle) {
      Alert.alert('Eksik Bilgi', 'Lütfen işlem için kısa bir başlık yazın.');
      return;
    }
    if (finalAmount <= 0) {
      Alert.alert('Eksik Bilgi', 'Lütfen sıfırdan büyük bir tutar girin.');
      return;
    }

    try {
      setIsSaving(true);
      await saveTransaction({
        ...pendingDraft,
        title: finalTitle,
        amount: finalAmount,
        type: finalType,
        categoryId: finalCategoryId,
        categoryLabel: getCategoryLabel(finalCategoryId),
      });

      clearPendingDraft();
      setIsEditing(false);

      if (preferences.readAloud) {
        speakTurkish(`${formatCurrency(finalAmount)} tutarındaki kaydınız başarıyla eklendi.`);
      }

      router.replace('/(tabs)/summary');
    } catch {
      Alert.alert('Kayıt Hatası', 'Kayıt eklenemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.');
    } finally {
      setIsSaving(false);
    }
  };

  // Taslagi iptal edip Asistan ekranina doner.
  const handleCancel = () => {
    clearPendingDraft();
    setIsEditing(false);
    router.replace('/(tabs)');
  };

  const categoryOptions = editType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.container}>
        {/* Baglamsal ust baslik: Geri Don + Kaydi Onayla */}
        <AppHeader title="Kaydı Onayla" mode="back" onBackPress={() => router.replace('/(tabs)')} />

        {!pendingDraft ? (
          // Onay bekleyen taslak yoksa sade yonlendirme ekrani
          <View style={styles.emptyWrapper}>
            <View
              style={[
                styles.emptyCard,
                {
                  backgroundColor: colors.surfaceContainerLow,
                  borderColor: colors.outline,
                },
              ]}>
              <MaterialCommunityIcons
                name="check-decagram-outline"
                size={44}
                color={colors.secondary}
              />
              <Text
                style={[
                  styles.emptyTitle,
                  {
                    color: colors.onSurface,
                    fontSize: scaledSize(22, preferences.largeText),
                  },
                ]}>
                Onay Bekleyen Kayıt Yok
              </Text>
              <Text
                style={[
                  styles.emptySubtitle,
                  {
                    color: colors.onSurfaceVariant,
                    fontSize: scaledSize(16, preferences.largeText),
                    lineHeight: scaledSize(26, preferences.largeText),
                  },
                ]}>
                Sesli Asistan ile bir harcama söylediğinizde kontrol etmeniz için buraya gelir.
              </Text>
            </View>

            <TactileButton
              label="Sesle Kayıt Ekle"
              iconName="microphone-outline"
              variant="primary"
              onPress={() => router.replace('/(tabs)')}
            />
            <TactileButton
              label="Elle Gelir veya Harcama Ekle"
              iconName="pencil-outline"
              variant="secondary"
              onPress={handleStartManualEntry}
            />
          </View>
        ) : (
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled">
            {/* Sizin Soylediginiz kutusu */}
            <View style={styles.section}>
              <Text
                style={[
                  styles.smallLabel,
                  {
                    color: colors.onSurfaceVariant,
                    fontSize: scaledSize(15, preferences.largeText),
                  },
                ]}>
                Sizin Söylediğiniz:
              </Text>
              <View
                style={[
                  styles.spokenBox,
                  {
                    backgroundColor: colors.surfaceContainerLow,
                    borderColor: colors.outline,
                  },
                ]}>
                <Text
                  style={[
                    styles.spokenText,
                    {
                      color: colors.onSurface,
                      fontSize: scaledSize(18, preferences.largeText),
                      lineHeight: scaledSize(28, preferences.largeText),
                    },
                  ]}>
                  {`"${pendingDraft.spokenText}"`}
                </Text>
              </View>
            </View>

            {/* Ana islem onay / duzenleme karti */}
            <View
              style={[
                styles.confirmCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.primary,
                },
              ]}>
              {!isEditing ? (
                <>
                  {/* Salt okunur ozet gorunumu (Figma 1:118 ile birebir) */}
                  <View
                    style={[
                      styles.cardHeader,
                      { borderBottomColor: colors.outlineVariant },
                    ]}>
                    <View style={styles.cardHeaderLeft}>
                      <Text
                        style={[
                          styles.smallLabel,
                          {
                            color: colors.onSurfaceVariant,
                            fontSize: scaledSize(15, preferences.largeText),
                          },
                        ]}>
                        İşlem Türü
                      </Text>
                      <Text
                        style={[
                          styles.cardTitle,
                          {
                            color: colors.onSurface,
                            fontSize: scaledSize(24, preferences.largeText),
                            lineHeight: scaledSize(32, preferences.largeText),
                          },
                        ]}>
                        {pendingDraft.title}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.typePill,
                        pendingDraft.type === 'income'
                          ? {
                              backgroundColor: colors.successContainer,
                              borderColor: colors.success,
                            }
                          : {
                              backgroundColor: colors.errorContainer,
                              borderColor: colors.error,
                            },
                      ]}>
                      <Text
                        style={[
                          styles.typePillText,
                          {
                            color:
                              pendingDraft.type === 'income'
                                ? colors.onSuccessContainer
                                : colors.onErrorContainer,
                            fontSize: scaledSize(15, preferences.largeText),
                          },
                        ]}>
                        {pendingDraft.type === 'income' ? 'Gelir' : 'Harcama'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.detailRows}>
                    <View style={styles.detailRow}>
                      <Text
                        style={[
                          styles.detailKey,
                          {
                            color: colors.onSurfaceVariant,
                            fontSize: scaledSize(18, preferences.largeText),
                          },
                        ]}>
                        Tutar:
                      </Text>
                      <Text
                        style={[
                          styles.amountValue,
                          {
                            color: colors.onSurface,
                            fontSize: scaledSize(22, preferences.largeText),
                          },
                        ]}>
                        {formatCurrency(pendingDraft.amount)}
                      </Text>
                    </View>

                    <View style={styles.detailRow}>
                      <Text
                        style={[
                          styles.detailKey,
                          {
                            color: colors.onSurfaceVariant,
                            fontSize: scaledSize(18, preferences.largeText),
                          },
                        ]}>
                        Tarih:
                      </Text>
                      <Text
                        style={[
                          styles.detailValue,
                          {
                            color: colors.onSurface,
                            fontSize: scaledSize(18, preferences.largeText),
                          },
                        ]}>
                        {formatTurkishDate(pendingDraft.date)}
                      </Text>
                    </View>

                    <View style={styles.detailRow}>
                      <Text
                        style={[
                          styles.detailKey,
                          {
                            color: colors.onSurfaceVariant,
                            fontSize: scaledSize(18, preferences.largeText),
                          },
                        ]}>
                        Bölüm:
                      </Text>
                      <Text
                        style={[
                          styles.detailValue,
                          {
                            color: colors.onSurface,
                            fontSize: scaledSize(18, preferences.largeText),
                          },
                        ]}>
                        {pendingDraft.categoryLabel}
                      </Text>
                    </View>
                  </View>
                </>
              ) : (
                // "Degistir" modu: kullanici baslik, tutar, tur ve bolumu duzenleyebilir
                <View style={styles.editForm}>
                  <Text
                    style={[
                      styles.editHeading,
                      {
                        color: colors.onSurface,
                        fontSize: scaledSize(20, preferences.largeText),
                      },
                    ]}>
                    Bilgileri Düzenleyin
                  </Text>

                  <View style={styles.typeToggleRow}>
                    {(['expense', 'income'] as TransactionType[]).map((itemType) => {
                      const selected = editType === itemType;
                      return (
                        <Pressable
                          key={itemType}
                          onPress={() => {
                            setEditType(itemType);
                            setEditCategoryId(itemType === 'income' ? 'emekli' : 'mutfak');
                          }}
                          style={[
                            styles.chipButton,
                            {
                              flex: 1,
                              backgroundColor: selected ? colors.primary : colors.surface,
                              borderColor: selected ? colors.primary : colors.outline,
                            },
                          ]}>
                          <Text
                            style={[
                              styles.chipText,
                              {
                                color: selected ? colors.onPrimary : colors.onSurface,
                                fontSize: scaledSize(16, preferences.largeText),
                              },
                            ]}>
                            {itemType === 'income' ? 'Gelir' : 'Harcama'}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  <View style={styles.fieldGroup}>
                    <Text style={[styles.smallLabel, { color: colors.onSurfaceVariant }]}>
                      Açıklama
                    </Text>
                    <TextInput
                      value={editTitle}
                      onChangeText={setEditTitle}
                      placeholder="Örn: Market Alışverişi"
                      placeholderTextColor={colors.onSurfaceVariant}
                      style={[
                        styles.inputBox,
                        {
                          backgroundColor: colors.surfaceContainerLow,
                          borderColor: colors.outline,
                          color: colors.onSurface,
                          fontSize: scaledSize(18, preferences.largeText),
                        },
                      ]}
                    />
                  </View>

                  <View style={styles.fieldGroup}>
                    <Text style={[styles.smallLabel, { color: colors.onSurfaceVariant }]}>
                      Tutar (TL)
                    </Text>
                    <TextInput
                      value={editAmountText}
                      onChangeText={setEditAmountText}
                      keyboardType="decimal-pad"
                      placeholder="450"
                      placeholderTextColor={colors.onSurfaceVariant}
                      style={[
                        styles.inputBox,
                        styles.amountInput,
                        {
                          backgroundColor: colors.surfaceContainerLow,
                          borderColor: colors.outline,
                          color: colors.onSurface,
                          fontSize: scaledSize(22, preferences.largeText),
                        },
                      ]}
                    />
                  </View>

                  <View style={styles.fieldGroup}>
                    <Text style={[styles.smallLabel, { color: colors.onSurfaceVariant }]}>
                      Bölüm Seçin
                    </Text>
                    <View style={styles.categoryWrap}>
                      {categoryOptions.map((cat) => {
                        const selected = editCategoryId === cat.id;
                        return (
                          <Pressable
                            key={cat.id}
                            onPress={() => setEditCategoryId(cat.id)}
                            style={[
                              styles.chipButton,
                              {
                                backgroundColor: selected ? colors.primary : colors.surface,
                                borderColor: selected ? colors.primary : colors.outline,
                              },
                            ]}>
                            <Text
                              style={[
                                styles.chipText,
                                {
                                  color: selected ? colors.onPrimary : colors.onSurface,
                                  fontSize: scaledSize(15, preferences.largeText),
                                },
                              ]}>
                              {cat.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                </View>
              )}
            </View>

            {/* Alt aksiyon butonlari: Onayla ve Kaydet + Degistir / Iptal Et */}
            <View style={styles.footerActions}>
              <TactileButton
                label="Onayla ve Kaydet"
                iconName="check-circle-outline"
                variant="primary"
                minHeight={64}
                loading={isSaving}
                onPress={handleConfirmAndSave}
              />

              <View style={styles.secondaryRow}>
                <TactileButton
                  label={isEditing ? 'Özeti Gör' : 'Değiştir'}
                  iconName="pencil-outline"
                  variant="secondary"
                  minHeight={56}
                  style={styles.halfButton}
                  onPress={handleToggleEdit}
                />
                <TactileButton
                  label="İptal Et"
                  iconName="undo"
                  variant="danger"
                  minHeight={56}
                  style={styles.halfButton}
                  onPress={handleCancel}
                />
              </View>
            </View>
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: SPACING.page,
    paddingTop: SPACING.sm,
    gap: SPACING.lg,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    gap: SPACING.lg,
    paddingBottom: 24,
  },
  section: {
    gap: 6,
  },
  smallLabel: {
    fontFamily: FONT_FAMILY.openSansBold,
  },
  spokenBox: {
    padding: 18,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
  },
  spokenText: {
    fontFamily: FONT_FAMILY.openSansRegular,
  },
  confirmCard: {
    padding: 24,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    gap: SPACING.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    paddingBottom: 12,
    borderBottomWidth: 2,
  },
  cardHeaderLeft: {
    flex: 1,
    gap: 4,
  },
  cardTitle: {
    fontFamily: FONT_FAMILY.lexendBold,
  },
  typePill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    borderWidth: 2,
  },
  typePillText: {
    fontFamily: FONT_FAMILY.openSansBold,
  },
  detailRows: {
    gap: 10,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  detailKey: {
    fontFamily: FONT_FAMILY.openSansRegular,
  },
  detailValue: {
    fontFamily: FONT_FAMILY.openSansRegular,
    textAlign: 'right',
    flexShrink: 1,
  },
  amountValue: {
    fontFamily: FONT_FAMILY.firaCodeBold,
    fontVariant: ['tabular-nums'],
  },
  editForm: {
    gap: SPACING.md,
  },
  editHeading: {
    fontFamily: FONT_FAMILY.lexendSemiBold,
  },
  typeToggleRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  fieldGroup: {
    gap: 6,
  },
  inputBox: {
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    fontFamily: FONT_FAMILY.openSansRegular,
  },
  amountInput: {
    fontFamily: FONT_FAMILY.firaCodeBold,
    fontVariant: ['tabular-nums'],
  },
  categoryWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  chipButton: {
    minHeight: 46,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    fontFamily: FONT_FAMILY.openSansBold,
  },
  footerActions: {
    gap: SPACING.md,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  halfButton: {
    flex: 1,
  },
  emptyWrapper: {
    flex: 1,
    justifyContent: 'center',
    gap: SPACING.md,
    paddingBottom: 24,
  },
  emptyCard: {
    padding: 24,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    alignItems: 'center',
    gap: SPACING.sm,
  },
  emptyTitle: {
    fontFamily: FONT_FAMILY.lexendBold,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontFamily: FONT_FAMILY.openSansRegular,
    textAlign: 'center',
  },
});
