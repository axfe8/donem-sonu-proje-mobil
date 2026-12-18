// Aylik Ozet ekraninda bir gelir, harcama veya borc bolumune dokunuldugunda
// o bolume ait kayitlari listeleyen ve silme imkani sunan ortak detay ekrani.

import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/AppHeader';
import { RADIUS, SPACING } from '@/constants/colors';
import { FONT_FAMILY, scaledSize } from '@/constants/typography';
import { usePreferences } from '@/context/PreferencesContext';
import { useDebts } from '@/hooks/useDebts';
import { useFinancialSummary } from '@/hooks/useFinancialSummary';
import { useTransactions } from '@/hooks/useTransactions';
import { Debt, Transaction } from '@/types/finance';
import { formatCurrency, formatTurkishDate } from '@/utils/formatters';

export default function CategoryDetailScreen() {
  const params = useLocalSearchParams<{
    type?: string;
    categoryId?: string;
    categoryLabel?: string;
  }>();
  const { colors, preferences } = usePreferences();
  const { transactions, removeTransaction } = useTransactions();
  const { openDebts, removeDebt } = useDebts();
  const summary = useFinancialSummary(transactions);

  const isIncomeList = params.type === 'income';
  const isDebtList = params.type === 'debt';
  const categoryId = params.categoryId || '';
  const categoryLabel =
    params.categoryLabel ||
    (isDebtList ? 'Borç Kayıtları' : isIncomeList ? 'Gelir Kayıtları' : 'Harcama Kayıtları');

  // Gelir veya harcama kayitlarini filtreler.
  const categoryItems = summary.transactions.filter((tx) => {
    const matchesType = isIncomeList ? tx.type === 'income' : tx.type === 'expense';
    const matchesCategory = categoryId ? tx.categoryId === categoryId : true;
    return matchesType && matchesCategory;
  });

  // Secilen borc kategorisine ait acik borclari filtreler.
  const categoryDebts = openDebts.filter((debt) =>
    categoryId ? debt.categoryId === categoryId : true
  );

  // Tek bir gelir/harcama kaydini kullanici onayi ile siler.
  const handleDeleteTransaction = (item: Transaction) => {
    Alert.alert(
      'Kaydı Sil',
      `"${item.title}" (${formatCurrency(item.amount)}) kaydını silmek istiyor musunuz?`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeTransaction(item.id);
            } catch {
              Alert.alert('Hata', 'Kayıt silinemedi. Lütfen tekrar deneyin.');
            }
          },
        },
      ]
    );
  };

  // Tek bir borc kaydini kullanici onayi ile siler.
  const handleDeleteDebt = (debt: Debt) => {
    Alert.alert(
      'Borcu Sil',
      `"${debt.title}" (Kalan: ${formatCurrency(debt.remainingAmount)}) borcunu silmek istiyor musunuz?`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeDebt(debt.id);
            } catch {
              Alert.alert('Hata', 'Borç kaydı silinemedi. Lütfen tekrar deneyin.');
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <View style={styles.container}>
        <AppHeader title={categoryLabel} mode="back" />

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>
          {isDebtList ? (
            categoryDebts.length === 0 ? (
              <View
                style={[
                  styles.emptyBox,
                  { backgroundColor: colors.surfaceContainerLow, borderColor: colors.outline },
                ]}>
                <Text
                  style={[
                    styles.emptyText,
                    {
                      color: colors.onSurfaceVariant,
                      fontSize: scaledSize(18, preferences.largeText),
                    },
                  ]}>
                  Bu bölümde açık borç kaydı kalmadı.
                </Text>
              </View>
            ) : (
              categoryDebts.map((debt) => (
                <View
                  key={debt.id}
                  style={[
                    styles.itemCard,
                    { backgroundColor: colors.surface, borderColor: colors.warning },
                  ]}>
                  <View style={styles.itemTop}>
                    <View style={styles.itemInfo}>
                      <Text
                        style={[
                          styles.itemTitle,
                          {
                            color: colors.onSurface,
                            fontSize: scaledSize(20, preferences.largeText),
                          },
                        ]}>
                        {debt.title}
                      </Text>
                      <Text
                        style={[
                          styles.dueDateText,
                          {
                            color: colors.warning,
                            fontSize: scaledSize(16, preferences.largeText),
                          },
                        ]}>
                        Son Ödeme: {debt.dueDate ? formatTurkishDate(debt.dueDate) : 'Belirtilmedi'}
                      </Text>
                      <Text
                        style={[
                          styles.itemDate,
                          {
                            color: colors.onSurfaceVariant,
                            fontSize: scaledSize(15, preferences.largeText),
                          },
                        ]}>
                        Toplam Borç: {formatCurrency(debt.totalAmount)}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.itemAmount,
                        {
                          color: colors.warning,
                          fontSize: scaledSize(20, preferences.largeText),
                        },
                      ]}>
                      {formatCurrency(debt.remainingAmount)}
                    </Text>
                  </View>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${debt.title} borcunu sil`}
                    onPress={() => handleDeleteDebt(debt)}
                    style={({ pressed }) => [
                      styles.deleteButton,
                      {
                        backgroundColor: colors.errorContainer,
                        borderColor: colors.error,
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}>
                    <MaterialCommunityIcons
                      name="trash-can-outline"
                      size={20}
                      color={colors.onErrorContainer}
                    />
                    <Text
                      style={[
                        styles.deleteText,
                        {
                          color: colors.onErrorContainer,
                          fontSize: scaledSize(15, preferences.largeText),
                        },
                      ]}>
                      Borcu Sil
                    </Text>
                  </Pressable>
                </View>
              ))
            )
          ) : categoryItems.length === 0 ? (
            <View
              style={[
                styles.emptyBox,
                { backgroundColor: colors.surfaceContainerLow, borderColor: colors.outline },
              ]}>
              <Text
                style={[
                  styles.emptyText,
                  {
                    color: colors.onSurfaceVariant,
                    fontSize: scaledSize(18, preferences.largeText),
                  },
                ]}>
                {isIncomeList
                  ? 'Bu ay için gelir kaydı bulunmuyor.'
                  : 'Bu bölümde harcama kaydı kalmadı.'}
              </Text>
            </View>
          ) : (
            categoryItems.map((item) => (
              <View
                key={item.id}
                style={[
                  styles.itemCard,
                  { backgroundColor: colors.surface, borderColor: colors.outline },
                ]}>
                <View style={styles.itemTop}>
                  <View style={styles.itemInfo}>
                    <Text
                      style={[
                        styles.itemTitle,
                        {
                          color: colors.onSurface,
                          fontSize: scaledSize(20, preferences.largeText),
                        },
                      ]}>
                      {item.title}
                    </Text>
                    <Text
                      style={[
                        styles.itemDate,
                        {
                          color: colors.onSurfaceVariant,
                          fontSize: scaledSize(16, preferences.largeText),
                        },
                      ]}>
                      {formatTurkishDate(item.date)}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.itemAmount,
                      {
                        color: isIncomeList ? colors.success : colors.error,
                        fontSize: scaledSize(20, preferences.largeText),
                      },
                    ]}>
                    {formatCurrency(item.amount)}
                  </Text>
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${item.title} kaydını sil`}
                  onPress={() => handleDeleteTransaction(item)}
                  style={({ pressed }) => [
                    styles.deleteButton,
                    {
                      backgroundColor: colors.errorContainer,
                      borderColor: colors.error,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}>
                  <MaterialCommunityIcons
                    name="trash-can-outline"
                    size={20}
                    color={colors.onErrorContainer}
                  />
                  <Text
                    style={[
                      styles.deleteText,
                      {
                        color: colors.onErrorContainer,
                        fontSize: scaledSize(15, preferences.largeText),
                      },
                    ]}>
                    Kaydı Sil
                  </Text>
                </Pressable>
              </View>
            ))
          )}
        </ScrollView>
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
    gap: SPACING.md,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    gap: SPACING.md,
    paddingBottom: 24,
  },
  emptyBox: {
    padding: 24,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: FONT_FAMILY.openSansRegular,
  },
  itemCard: {
    padding: 18,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    gap: 12,
  },
  itemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  itemInfo: {
    flex: 1,
    gap: 4,
  },
  itemTitle: {
    fontFamily: FONT_FAMILY.lexendSemiBold,
  },
  dueDateText: {
    fontFamily: FONT_FAMILY.openSansBold,
  },
  itemDate: {
    fontFamily: FONT_FAMILY.openSansRegular,
  },
  itemAmount: {
    fontFamily: FONT_FAMILY.firaCodeBold,
    fontVariant: ['tabular-nums'],
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 46,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    paddingHorizontal: 14,
  },
  deleteText: {
    fontFamily: FONT_FAMILY.openSansBold,
  },
});
