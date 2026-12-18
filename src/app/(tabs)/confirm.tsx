// Ekran 3: Sesli Islem Onayi (Figma node-id: 1:118).
// Gelir/gider kaydi, yeni borc ekleme ve mevcut borctan odeme dusme islemlerini onaylatir.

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
  DEBT_CATEGORIES,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  getCategoryLabel,
  getDebtCategoryLabel,
} from '@/constants/categories';
import { RADIUS, SPACING } from '@/constants/colors';
import { FONT_FAMILY, scaledSize } from '@/constants/typography';
import { usePendingTransaction } from '@/context/PendingTransactionContext';
import { usePreferences } from '@/context/PreferencesContext';
import { useDebts } from '@/hooks/useDebts';
import { useTransactions } from '@/hooks/useTransactions';
import { speakTurkish } from '@/services/speechService';
import { CategoryId, DebtCategoryId, TransactionType } from '@/types/finance';
import {
  formatCurrency,
  formatTurkishDate,
  getTodayIsoDate,
  parseAmountInput,
} from '@/utils/formatters';

export default function ConfirmTransactionScreen() {
  const { colors, preferences } = usePreferences();
  const { pendingAction, setPendingDraft, clearPendingAction } = usePendingTransaction();
  const { saveTransaction } = useTransactions();
  const { openDebts, createDebt, payDebt } = useDebts();

  // "Degistir" dugmesine basildiginda acilan duzenleme alanlari.
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editAmountText, setEditAmountText] = useState('');
  const [editType, setEditType] = useState<TransactionType>('expense');
  const [editCategoryId, setEditCategoryId] = useState<CategoryId>('mutfak');
  const [editDebtCategoryId, setEditDebtCategoryId] = useState<DebtCategoryId>('kredi_karti');
  const [editDueDate, setEditDueDate] = useState('');

  // Borc odemesi ekraninda kullanicinin sectigi borc kimligi (null ise otomatik esleseni kullanir).
  const [pickedDebtId, setPickedDebtId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Borc odemesinde aktif secili borcu belirler.
  const activeSelectedDebtId =
    pendingAction?.kind === 'debt_payment'
      ? pickedDebtId ?? pendingAction.matchedDebtId
      : null;
  const selectedDebt = openDebts.find((d) => d.id === activeSelectedDebtId) || null;

  // "Degistir" dugmesine basildiginda mevcut taslak bilgilerini duzenleme kutularina yukler.
  const handleToggleEdit = () => {
    if (!isEditing && pendingAction) {
      if (pendingAction.kind === 'transaction') {
        setEditTitle(pendingAction.draft.title);
        setEditAmountText(String(pendingAction.draft.amount));
        setEditType(pendingAction.draft.type);
        setEditCategoryId(pendingAction.draft.categoryId);
      } else if (pendingAction.kind === 'debt_add') {
        setEditTitle(pendingAction.title);
        setEditAmountText(String(pendingAction.amount));
        setEditDebtCategoryId(pendingAction.categoryId);
        setEditDueDate(pendingAction.dueDate);
      } else if (pendingAction.kind === 'debt_payment') {
        setEditAmountText(String(pendingAction.amount));
      }
    }
    setIsEditing((prev) => !prev);
  };

  // Elle yeni bir gelir veya harcama kaydi olusturmak icin bos taslak acar.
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

  // Onaylanan taslagi turune gore Firestore'a kaydeder.
  const handleConfirmAndSave = async () => {
    if (!pendingAction) {
      return;
    }

    try {
      setIsSaving(true);

      // 1. Normal gelir veya harcama kaydi
      if (pendingAction.kind === 'transaction') {
        const draft = pendingAction.draft;
        const finalAmount = isEditing ? parseAmountInput(editAmountText) : draft.amount;
        const finalTitle = (isEditing ? editTitle : draft.title).trim();
        const finalType = isEditing ? editType : draft.type;
        const finalCategoryId = isEditing ? editCategoryId : draft.categoryId;

        if (!finalTitle) {
          Alert.alert('Eksik Bilgi', 'Lütfen işlem için kısa bir başlık yazın.');
          return;
        }
        if (finalAmount <= 0) {
          Alert.alert('Eksik Bilgi', 'Lütfen sıfırdan büyük bir tutar girin.');
          return;
        }

        await saveTransaction({
          ...draft,
          title: finalTitle,
          amount: finalAmount,
          type: finalType,
          categoryId: finalCategoryId,
          categoryLabel: getCategoryLabel(finalCategoryId),
        });

        if (preferences.readAloud) {
          speakTurkish(`${formatCurrency(finalAmount)} tutarındaki kaydınız başarıyla eklendi.`);
        }
      }

      // 2. Yeni borc ekleme kaydi (kategori ve son odeme tarihi dahil)
      if (pendingAction.kind === 'debt_add') {
        const finalTitle = (isEditing ? editTitle : pendingAction.title).trim();
        const finalAmount = isEditing ? parseAmountInput(editAmountText) : pendingAction.amount;
        const finalDebtCat = isEditing ? editDebtCategoryId : pendingAction.categoryId;
        const finalDueDate = (isEditing ? editDueDate : pendingAction.dueDate).trim();

        if (!finalTitle) {
          Alert.alert('Eksik Bilgi', 'Lütfen borç için bir ad yazın.');
          return;
        }
        if (finalAmount <= 0) {
          Alert.alert('Eksik Bilgi', 'Lütfen sıfırdan büyük bir borç tutarı girin.');
          return;
        }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(finalDueDate)) {
          Alert.alert('Eksik Bilgi', 'Son ödeme tarihi YYYY-AA-GG biçiminde olmalıdır (Örn: 2026-12-25).');
          return;
        }

        await createDebt({
          title: finalTitle,
          categoryId: finalDebtCat,
          categoryLabel: getDebtCategoryLabel(finalDebtCat),
          totalAmount: finalAmount,
          dueDate: finalDueDate,
          date: pendingAction.date,
        });

        if (preferences.readAloud) {
          speakTurkish(`${formatCurrency(finalAmount)} tutarındaki ${finalTitle} borcunuz kaydedildi.`);
        }
      }

      // 3. Mevcut borctan odeme dusme + ayni zamanda bu ayin giderlerine ekleme
      if (pendingAction.kind === 'debt_payment') {
        if (!selectedDebt) {
          Alert.alert('Borç Seçin', 'Lütfen önce hangi borcu ödediğinizi listeden seçin.');
          return;
        }

        const finalAmount = isEditing ? parseAmountInput(editAmountText) : pendingAction.amount;
        if (finalAmount <= 0) {
          Alert.alert('Eksik Bilgi', 'Lütfen sıfırdan büyük bir ödeme tutarı girin.');
          return;
        }

        const nextRemaining = await payDebt(
          selectedDebt.id,
          finalAmount,
          selectedDebt.remainingAmount
        );

        // Kullanici tercihi geregi borc odemesi ayni zamanda aylik giderlere de yazilir.
        await saveTransaction({
          title: `${selectedDebt.title} Borç Ödemesi`,
          amount: finalAmount,
          type: 'expense',
          categoryId: 'borc_odeme',
          categoryLabel: getCategoryLabel('borc_odeme'),
          date: pendingAction.date,
          spokenText: pendingAction.spokenText,
          source: 'voice',
        });

        if (preferences.readAloud) {
          if (nextRemaining === 0) {
            speakTurkish(
              `${selectedDebt.title} borcunuzun tamamı ödendi ve harcamalarınıza eklendi.`
            );
          } else {
            speakTurkish(
              `${formatCurrency(finalAmount)} borç ödemeniz kaydedildi. Kalan ${selectedDebt.title} borcunuz ${formatCurrency(nextRemaining)}.`
            );
          }
        }
      }

      clearPendingAction();
      setPickedDebtId(null);
      setIsEditing(false);
      router.replace('/(tabs)/summary');
    } catch {
      Alert.alert(
        'Kayıt Hatası',
        'Kayıt eklenemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  // Taslagi iptal edip Asistan ekranina doner.
  const handleCancel = () => {
    clearPendingAction();
    setPickedDebtId(null);
    setIsEditing(false);
    router.replace('/(tabs)');
  };

  const categoryOptions = editType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const spokenText =
    pendingAction?.kind === 'transaction'
      ? pendingAction.draft.spokenText
      : pendingAction?.spokenText || '';

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.container}>
        {/* Baglamsal ust baslik: Geri Don + Kaydi Onayla */}
        <AppHeader title="Kaydı Onayla" mode="back" onBackPress={() => router.replace('/(tabs)')} />

        {!pendingAction ? (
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
                Sesli Asistan ile harcama, gelir veya borç söylediğinizde kontrol etmeniz için
                buraya gelir.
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
                  {`"${spokenText}"`}
                </Text>
              </View>
            </View>

            {/* Ana onay / duzenleme karti */}
            <View
              style={[
                styles.confirmCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.primary,
                },
              ]}>
              {/* DURUM 1: NORMAL GELIR / HARCAMA */}
              {pendingAction.kind === 'transaction' && !isEditing && (
                <>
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
                        {pendingAction.draft.title}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.typePill,
                        pendingAction.draft.type === 'income'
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
                              pendingAction.draft.type === 'income'
                                ? colors.onSuccessContainer
                                : colors.onErrorContainer,
                            fontSize: scaledSize(15, preferences.largeText),
                          },
                        ]}>
                        {pendingAction.draft.type === 'income' ? 'Gelir' : 'Harcama'}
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
                        {formatCurrency(pendingAction.draft.amount)}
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
                        {formatTurkishDate(pendingAction.draft.date)}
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
                        {pendingAction.draft.categoryLabel}
                      </Text>
                    </View>
                  </View>
                </>
              )}

              {/* DURUM 1 DUZENLEME MODU */}
              {pendingAction.kind === 'transaction' && isEditing && (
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

              {/* DURUM 2: YENI BORC EKLEME */}
              {pendingAction.kind === 'debt_add' && !isEditing && (
                <>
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
                        Borç Adı
                      </Text>
                      <Text
                        style={[
                          styles.cardTitle,
                          {
                            color: colors.onSurface,
                            fontSize: scaledSize(24, preferences.largeText),
                          },
                        ]}>
                        {pendingAction.title}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.typePill,
                        {
                          backgroundColor: colors.warningContainer,
                          borderColor: colors.warning,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.typePillText,
                          {
                            color: colors.onWarningContainer,
                            fontSize: scaledSize(15, preferences.largeText),
                          },
                        ]}>
                        Yeni Borç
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
                        Toplam Borç:
                      </Text>
                      <Text
                        style={[
                          styles.amountValue,
                          {
                            color: colors.onSurface,
                            fontSize: scaledSize(22, preferences.largeText),
                          },
                        ]}>
                        {formatCurrency(pendingAction.amount)}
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
                        Son Ödeme:
                      </Text>
                      <Text
                        style={[
                          styles.detailValue,
                          {
                            color: colors.warning,
                            fontFamily: FONT_FAMILY.openSansBold,
                            fontSize: scaledSize(18, preferences.largeText),
                          },
                        ]}>
                        {formatTurkishDate(pendingAction.dueDate)}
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
                        {pendingAction.categoryLabel}
                      </Text>
                    </View>
                  </View>
                </>
              )}

              {/* DURUM 2 DUZENLEME MODU */}
              {pendingAction.kind === 'debt_add' && isEditing && (
                <View style={styles.editForm}>
                  <Text
                    style={[
                      styles.editHeading,
                      {
                        color: colors.onSurface,
                        fontSize: scaledSize(20, preferences.largeText),
                      },
                    ]}>
                    Borç Bilgilerini Düzenleyin
                  </Text>
                  <View style={styles.fieldGroup}>
                    <Text style={[styles.smallLabel, { color: colors.onSurfaceVariant }]}>
                      Borç Adı
                    </Text>
                    <TextInput
                      value={editTitle}
                      onChangeText={setEditTitle}
                      placeholder="Örn: Ziraat Kredi Kartı"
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
                      Toplam Borç Tutarı (TL)
                    </Text>
                    <TextInput
                      value={editAmountText}
                      onChangeText={setEditAmountText}
                      keyboardType="decimal-pad"
                      placeholder="30000"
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
                      Son Ödeme Tarihi (YYYY-AA-GG)
                    </Text>
                    <TextInput
                      value={editDueDate}
                      onChangeText={setEditDueDate}
                      placeholder="2026-12-25"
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
                      Borç Bölümü Seçin
                    </Text>
                    <View style={styles.categoryWrap}>
                      {DEBT_CATEGORIES.map((cat) => {
                        const selected = editDebtCategoryId === cat.id;
                        return (
                          <Pressable
                            key={cat.id}
                            onPress={() => setEditDebtCategoryId(cat.id)}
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

              {/* DURUM 3: BORC ODEMESI (Tek veya birden fazla borc secimi destekli) */}
              {pendingAction.kind === 'debt_payment' && (
                <View style={styles.editForm}>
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
                        Borç Ödemesi
                      </Text>
                      <Text
                        style={[
                          styles.amountValue,
                          {
                            color: colors.onSurface,
                            fontSize: scaledSize(24, preferences.largeText),
                          },
                        ]}>
                        {formatCurrency(
                          isEditing
                            ? parseAmountInput(editAmountText) || pendingAction.amount
                            : pendingAction.amount
                        )}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.typePill,
                        {
                          backgroundColor: colors.secondaryContainer,
                          borderColor: colors.secondary,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.typePillText,
                          {
                            color: colors.onSecondaryContainer,
                            fontSize: scaledSize(15, preferences.largeText),
                          },
                        ]}>
                        Ödeme
                      </Text>
                    </View>
                  </View>

                  {isEditing && (
                    <View style={styles.fieldGroup}>
                      <Text style={[styles.smallLabel, { color: colors.onSurfaceVariant }]}>
                        Ödenen Tutar (TL)
                      </Text>
                      <TextInput
                        value={editAmountText}
                        onChangeText={setEditAmountText}
                        keyboardType="decimal-pad"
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
                  )}

                  {/* Acik borclar arasindan secim (belirsizse zorunlu, otomatik secildiyse degistirilebilir) */}
                  <View style={styles.fieldGroup}>
                    <Text
                      style={[
                        styles.smallLabel,
                        {
                          color: colors.onSurface,
                          fontSize: scaledSize(16, preferences.largeText),
                        },
                      ]}>
                      {openDebts.length > 1
                        ? 'Hangi borcunuzdan düşülsün? (Seçin):'
                        : 'Düşülecek Borç:'}
                    </Text>

                    {openDebts.map((debt) => {
                      const isSelected = selectedDebt?.id === debt.id;
                      const payAmt = isEditing
                        ? parseAmountInput(editAmountText) || pendingAction.amount
                        : pendingAction.amount;
                      const previewRemaining = Math.max(0, debt.remainingAmount - payAmt);

                      return (
                        <Pressable
                          key={debt.id}
                          accessibilityRole="radio"
                          accessibilityState={{ checked: isSelected }}
                          onPress={() => setPickedDebtId(debt.id)}
                          style={[
                            styles.debtChoiceCard,
                            {
                              backgroundColor: isSelected
                                ? colors.primary
                                : colors.surfaceContainerLow,
                              borderColor: isSelected ? colors.primary : colors.outline,
                            },
                          ]}>
                          <View style={styles.debtChoiceTop}>
                            <Text
                              style={[
                                styles.debtChoiceTitle,
                                {
                                  color: isSelected ? colors.onPrimary : colors.onSurface,
                                  fontSize: scaledSize(18, preferences.largeText),
                                },
                              ]}>
                              {debt.title}
                            </Text>
                            <MaterialCommunityIcons
                              name={isSelected ? 'check-circle' : 'circle-outline'}
                              size={24}
                              color={isSelected ? colors.onPrimary : colors.outline}
                            />
                          </View>
                          <Text
                            style={[
                              styles.debtChoiceMeta,
                              {
                                color: isSelected ? colors.onPrimary : colors.onSurfaceVariant,
                                fontSize: scaledSize(15, preferences.largeText),
                              },
                            ]}>
                            Mevcut Kalan: {formatCurrency(debt.remainingAmount)}
                            {isSelected
                              ? `  →  Ödeme Sonrası: ${formatCurrency(previewRemaining)}`
                              : ''}
                            {debt.dueDate ? `\nSon Ödeme: ${formatTurkishDate(debt.dueDate)}` : ''}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  <Text
                    style={[
                      styles.infoHint,
                      {
                        color: colors.onSurfaceVariant,
                        fontSize: scaledSize(15, preferences.largeText),
                      },
                    ]}>
                    Bu tutar hem seçtiğiniz borçtan düşülür hem de bu ayki harcamalarınıza (Borç
                    Ödemesi) eklenir.
                  </Text>
                </View>
              )}
            </View>

            {/* Alt aksiyon butonlari */}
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
    gap: 8,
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
  debtChoiceCard: {
    padding: 16,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    gap: 6,
  },
  debtChoiceTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  debtChoiceTitle: {
    fontFamily: FONT_FAMILY.lexendSemiBold,
    flex: 1,
  },
  debtChoiceMeta: {
    fontFamily: FONT_FAMILY.openSansRegular,
    fontVariant: ['tabular-nums'],
  },
  infoHint: {
    fontFamily: FONT_FAMILY.openSansRegular,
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
