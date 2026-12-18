// Ekran 4: Aylik Ozet ve Analiz (Figma node-id: 1:176).
// Sira: Donem -> 3 salt okunur ozet karti (Gelir, Gider, Kalan) -> Nereden Geldi? -> Nereye Harcandi? -> Asistan Ozeti -> Sesle Soru Sor.

import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/AppHeader';
import { TactileButton } from '@/components/TactileButton';
import { getDebtCategoryLabel } from '@/constants/categories';
import { RADIUS, SPACING } from '@/constants/colors';
import { FONT_FAMILY, scaledSize } from '@/constants/typography';
import { usePreferences } from '@/context/PreferencesContext';
import { useDebts } from '@/hooks/useDebts';
import { useFinancialSummary } from '@/hooks/useFinancialSummary';
import { useTransactions } from '@/hooks/useTransactions';
import { generateMonthlyInsight } from '@/services/geminiService';
import { DebtCategoryId } from '@/types/finance';
import { formatCurrency } from '@/utils/formatters';

export default function SummaryScreen() {
  const { colors, preferences } = usePreferences();
  const { transactions, loading } = useTransactions();
  const { openDebts } = useDebts();
  const summary = useFinancialSummary(transactions);

  // Acik borclari "Nereden Geldi?" ve "Nereye Harcandi?" ile ayni sekilde kategoriye gore gruplar.
  const debtBreakdown = useMemo(() => {
    const map = new Map<
      DebtCategoryId,
      { categoryId: DebtCategoryId; categoryLabel: string; totalRemaining: number; count: number }
    >();

    for (const debt of openDebts) {
      const existing = map.get(debt.categoryId);
      if (existing) {
        existing.totalRemaining += debt.remainingAmount;
        existing.count += 1;
      } else {
        map.set(debt.categoryId, {
          categoryId: debt.categoryId,
          categoryLabel: debt.categoryLabel || getDebtCategoryLabel(debt.categoryId),
          totalRemaining: debt.remainingAmount,
          count: 1,
        });
      }
    }

    return Array.from(map.values()).sort((a, b) => b.totalRemaining - a.totalRemaining);
  }, [openDebts]);

  const [insightText, setInsightText] = useState(
    'Bu ay için henüz kayıt yok. Sesli Asistan ile harcamalarınızı veya gelirinizi kolayca ekleyebilirsiniz.'
  );
  const [insightLoading, setInsightLoading] = useState(false);

  // Islem toplamlari degistiginde Gemini'den guncel sade Turkce aylik ozet alir.
  useEffect(() => {
    let active = true;

    async function loadInsight() {
      if (summary.totalIncome === 0 && summary.totalExpense === 0 && openDebts.length === 0) {
        setInsightText(
          'Bu ay için henüz kayıt yok. Sesli Asistan ile harcamalarınızı veya gelirinizi kolayca ekleyebilirsiniz.'
        );
        return;
      }

      try {
        setInsightLoading(true);
        const text = await generateMonthlyInsight(summary, openDebts);
        if (active) {
          setInsightText(text);
        }
      } catch {
        // Yapay zeka baglantisi gecici olarak basarisizsa yerel basit ozet gosterir.
        if (active) {
          const topCategory = summary.categoryBreakdown[0]?.categoryLabel;
          setInsightText(
            topCategory
              ? `Bu ay en çok ${topCategory} bölümüne harcama yaptınız. Kalan tutarınız ${formatCurrency(summary.remaining)}.`
              : `Bu ay toplam ${formatCurrency(summary.totalIncome)} gelir ve ${formatCurrency(summary.totalExpense)} gider kaydettiniz.`
          );
        }
      } finally {
        if (active) {
          setInsightLoading(false);
        }
      }
    }

    loadInsight();
    return () => {
      active = false;
    };
  }, [summary, openDebts]);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <View style={styles.container}>
        {/* Paylasilan ust baslik: Akrep logosu + Aylik Ozet + Yardim */}
        <AppHeader title="Aylık Özet" mode="root" />

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>
          {/* Donem basligi: Aralik 2026 | 1-19 Aralik */}
          <View style={styles.periodRow}>
            <Text
              style={[
                styles.periodTitle,
                {
                  color: colors.onSurface,
                  fontSize: scaledSize(24, preferences.largeText),
                },
              ]}>
              {summary.monthLabel}
            </Text>
            <Text
              style={[
                styles.periodRange,
                {
                  color: colors.onSurfaceVariant,
                  fontSize: scaledSize(15, preferences.largeText),
                },
              ]}>
              {summary.rangeLabel}
            </Text>
          </View>

          {loading ? (
            <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
          ) : (
            <>
              {/* 1. 3 Salt Okunur Yuksek Kontrastli Ozet Karti: Gelir, Gider, Kalan */}
              <View style={styles.metricsStack}>
                {/* Toplam Gelir */}
                <View
                  style={[
                    styles.metricCardRow,
                    {
                      backgroundColor: colors.successContainer,
                      borderColor: colors.success,
                    },
                  ]}>
                  <View style={styles.metricLabelGroup}>
                    <MaterialCommunityIcons
                      name="arrow-down"
                      size={24}
                      color={colors.onSuccessContainer}
                    />
                    <Text
                      style={[
                        styles.metricTitle,
                        {
                          color: colors.onSuccessContainer,
                          fontSize: scaledSize(20, preferences.largeText),
                        },
                      ]}>
                      Toplam{'\n'}Gelir
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.metricAmount,
                      {
                        color: colors.onSuccessContainer,
                        fontSize: scaledSize(22, preferences.largeText),
                      },
                    ]}>
                    {formatCurrency(summary.totalIncome)}
                  </Text>
                </View>

                {/* Toplam Gider */}
                <View
                  style={[
                    styles.metricCardRow,
                    {
                      backgroundColor: colors.errorContainer,
                      borderColor: colors.error,
                    },
                  ]}>
                  <View style={styles.metricLabelGroup}>
                    <MaterialCommunityIcons
                      name="arrow-up"
                      size={24}
                      color={colors.onErrorContainer}
                    />
                    <Text
                      style={[
                        styles.metricTitle,
                        {
                          color: colors.onErrorContainer,
                          fontSize: scaledSize(20, preferences.largeText),
                        },
                      ]}>
                      Toplam{'\n'}Gider
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.metricAmount,
                      {
                        color: colors.onErrorContainer,
                        fontSize: scaledSize(22, preferences.largeText),
                      },
                    ]}>
                    {formatCurrency(summary.totalExpense)}
                  </Text>
                </View>

                {/* Kalan */}
                <View
                  style={[
                    styles.metricCardRow,
                    {
                      backgroundColor: colors.surfaceContainerLow,
                      borderColor: colors.primary,
                    },
                  ]}>
                  <View style={styles.metricLabelGroup}>
                    <MaterialCommunityIcons
                      name="piggy-bank-outline"
                      size={24}
                      color={colors.primary}
                    />
                    <Text
                      style={[
                        styles.metricTitle,
                        {
                          color: colors.onSurface,
                          fontSize: scaledSize(20, preferences.largeText),
                        },
                      ]}>
                      Kalan
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.metricAmount,
                      {
                        color: colors.primary,
                        fontSize: scaledSize(22, preferences.largeText),
                      },
                    ]}>
                    {formatCurrency(summary.remaining)}
                  </Text>
                </View>
              </View>

              {/* 2. Nereden Geldi? (Gelir kategorileri listesi) */}
              <View style={styles.breakdownSection}>
                <Text
                  style={[
                    styles.sectionHeading,
                    {
                      color: colors.onSurface,
                      fontSize: scaledSize(20, preferences.largeText),
                    },
                  ]}>
                  Nereden Geldi?
                </Text>

                {summary.incomeBreakdown.length === 0 ? (
                  <View
                    style={[
                      styles.emptyCategoryBox,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.outline,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.emptyCategoryText,
                        {
                          color: colors.onSurfaceVariant,
                          fontSize: scaledSize(16, preferences.largeText),
                        },
                      ]}>
                      Bu ay henüz gelir kaydınız bulunmuyor.
                    </Text>
                  </View>
                ) : (
                  summary.incomeBreakdown.map((item) => (
                    <Pressable
                      key={item.categoryId}
                      accessibilityRole="button"
                      accessibilityLabel={`${item.categoryLabel} gelir kayıtlarını gör`}
                      onPress={() =>
                        router.push({
                          pathname: '/category-detail',
                          params: {
                            type: 'income',
                            categoryId: item.categoryId,
                            categoryLabel: item.categoryLabel,
                          },
                        })
                      }
                      style={({ pressed }) => [
                        styles.categoryRow,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.success,
                          opacity: pressed ? 0.85 : 1,
                        },
                      ]}>
                      <View style={styles.categoryLeft}>
                        <Text
                          style={[
                            styles.categoryTitle,
                            {
                              color: colors.onSurface,
                              fontSize: scaledSize(20, preferences.largeText),
                            },
                          ]}>
                          {item.categoryLabel}
                        </Text>
                        <Text
                          style={[
                            styles.categoryCount,
                            {
                              color: colors.onSurfaceVariant,
                              fontSize: scaledSize(16, preferences.largeText),
                            },
                          ]}>
                          {item.count} gelir kaydı
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.categoryAmount,
                          {
                            color: colors.success,
                            fontSize: scaledSize(22, preferences.largeText),
                          },
                        ]}>
                        {formatCurrency(item.totalAmount)}
                      </Text>
                    </Pressable>
                  ))
                )}
              </View>

              {/* 3. Nereye Harcandi? (Harcama kategorileri listesi) */}
              <View style={styles.breakdownSection}>
                <Text
                  style={[
                    styles.sectionHeading,
                    {
                      color: colors.onSurface,
                      fontSize: scaledSize(20, preferences.largeText),
                    },
                  ]}>
                  Nereye Harcandı?
                </Text>

                {summary.categoryBreakdown.length === 0 ? (
                  <View
                    style={[
                      styles.emptyCategoryBox,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.outline,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.emptyCategoryText,
                        {
                          color: colors.onSurfaceVariant,
                          fontSize: scaledSize(16, preferences.largeText),
                        },
                      ]}>
                      Bu ay henüz harcama kaydınız bulunmuyor.
                    </Text>
                  </View>
                ) : (
                  summary.categoryBreakdown.map((item) => (
                    <Pressable
                      key={item.categoryId}
                      accessibilityRole="button"
                      accessibilityLabel={`${item.categoryLabel} harcama kayıtlarını gör`}
                      onPress={() =>
                        router.push({
                          pathname: '/category-detail',
                          params: {
                            type: 'expense',
                            categoryId: item.categoryId,
                            categoryLabel: item.categoryLabel,
                          },
                        })
                      }
                      style={({ pressed }) => [
                        styles.categoryRow,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.outline,
                          opacity: pressed ? 0.85 : 1,
                        },
                      ]}>
                      <View style={styles.categoryLeft}>
                        <Text
                          style={[
                            styles.categoryTitle,
                            {
                              color: colors.onSurface,
                              fontSize: scaledSize(20, preferences.largeText),
                            },
                          ]}>
                          {item.categoryLabel}
                        </Text>
                        <Text
                          style={[
                            styles.categoryCount,
                            {
                              color: colors.onSurfaceVariant,
                              fontSize: scaledSize(16, preferences.largeText),
                            },
                          ]}>
                          {item.count} harcama kaydı
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.categoryAmount,
                          {
                            color: colors.onSurface,
                            fontSize: scaledSize(22, preferences.largeText),
                          },
                        ]}>
                        {formatCurrency(item.totalAmount)}
                      </Text>
                    </Pressable>
                  ))
                )}
              </View>

              {/* 4. Borclarim (kategori bazli gruplanmis, dokunulunca borc detay ve son odeme tarihleri acilir) */}
              <View style={styles.breakdownSection}>
                <Text
                  style={[
                    styles.sectionHeading,
                    {
                      color: colors.onSurface,
                      fontSize: scaledSize(20, preferences.largeText),
                    },
                  ]}>
                  Borçlarım
                </Text>

                {debtBreakdown.length === 0 ? (
                  <View
                    style={[
                      styles.emptyCategoryBox,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.outline,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.emptyCategoryText,
                        {
                          color: colors.onSurfaceVariant,
                          fontSize: scaledSize(16, preferences.largeText),
                        },
                      ]}>
                      Açık borç kaydınız bulunmuyor.
                    </Text>
                  </View>
                ) : (
                  debtBreakdown.map((item) => (
                    <Pressable
                      key={item.categoryId}
                      accessibilityRole="button"
                      accessibilityLabel={`${item.categoryLabel} borç kayıtlarını gör`}
                      onPress={() =>
                        router.push({
                          pathname: '/category-detail',
                          params: {
                            type: 'debt',
                            categoryId: item.categoryId,
                            categoryLabel: item.categoryLabel,
                          },
                        })
                      }
                      style={({ pressed }) => [
                        styles.categoryRow,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.warning,
                          opacity: pressed ? 0.85 : 1,
                        },
                      ]}>
                      <View style={styles.categoryLeft}>
                        <Text
                          style={[
                            styles.categoryTitle,
                            {
                              color: colors.onSurface,
                              fontSize: scaledSize(20, preferences.largeText),
                            },
                          ]}>
                          {item.categoryLabel}
                        </Text>
                        <Text
                          style={[
                            styles.categoryCount,
                            {
                              color: colors.onSurfaceVariant,
                              fontSize: scaledSize(16, preferences.largeText),
                            },
                          ]}>
                          {item.count} borç kaydı
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.categoryAmount,
                          {
                            color: colors.warning,
                            fontSize: scaledSize(22, preferences.largeText),
                          },
                        ]}>
                        {formatCurrency(item.totalRemaining)}
                      </Text>
                    </Pressable>
                  ))
                )}
              </View>

              {/* 5. Asistan Ozeti karti (en altta, Sesle Soru Sor dugmesinin hemen ustunde) */}
              <View
                style={[
                  styles.insightCard,
                  {
                    backgroundColor: colors.surfaceContainerLow,
                    borderColor: colors.outline,
                  },
                ]}>
                <View style={styles.insightHeader}>
                  <MaterialCommunityIcons
                    name="lightbulb-outline"
                    size={24}
                    color={colors.secondary}
                  />
                  <Text
                    style={[
                      styles.sectionHeading,
                      {
                        color: colors.onSurface,
                        fontSize: scaledSize(20, preferences.largeText),
                      },
                    ]}>
                    Asistan Özeti
                  </Text>
                </View>
                {insightLoading ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <Text
                    style={[
                      styles.insightText,
                      {
                        color: colors.onSurface,
                        fontSize: scaledSize(18, preferences.largeText),
                        lineHeight: scaledSize(28, preferences.largeText),
                      },
                    ]}>
                    {insightText}
                  </Text>
                )}
              </View>
            </>
          )}

          {/* Alt hizli erisim butonu: Sesle Soru Sor */}
          <View style={[styles.bottomCta, { borderTopColor: colors.outlineVariant }]}>
            <TactileButton
              label="Sesle Soru Sor"
              iconName="microphone-outline"
              variant="primary"
              minHeight={60}
              onPress={() => router.replace('/(tabs)')}
            />
          </View>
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
  periodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  periodTitle: {
    fontFamily: FONT_FAMILY.lexendBold,
  },
  periodRange: {
    fontFamily: FONT_FAMILY.openSansBold,
  },
  loader: {
    marginVertical: 32,
  },
  metricsStack: {
    gap: 10,
  },
  metricCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 18,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    gap: SPACING.sm,
  },
  metricLabelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  metricTitle: {
    fontFamily: FONT_FAMILY.lexendSemiBold,
    lineHeight: 26,
  },
  metricAmount: {
    fontFamily: FONT_FAMILY.firaCodeBold,
    fontVariant: ['tabular-nums'],
    textAlign: 'right',
    flexShrink: 1,
  },
  insightCard: {
    padding: 18,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    gap: 6,
  },
  insightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionHeading: {
    fontFamily: FONT_FAMILY.lexendSemiBold,
  },
  insightText: {
    fontFamily: FONT_FAMILY.openSansRegular,
  },
  breakdownSection: {
    gap: 10,
  },
  emptyCategoryBox: {
    padding: 18,
    borderRadius: RADIUS.md,
    borderWidth: 2,
  },
  emptyCategoryText: {
    fontFamily: FONT_FAMILY.openSansRegular,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 18,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    gap: SPACING.sm,
  },
  categoryLeft: {
    flex: 1,
    gap: 4,
  },
  categoryTitle: {
    fontFamily: FONT_FAMILY.lexendSemiBold,
  },
  categoryCount: {
    fontFamily: FONT_FAMILY.openSansRegular,
  },
  categoryAmount: {
    fontFamily: FONT_FAMILY.firaCodeBold,
    fontVariant: ['tabular-nums'],
    textAlign: 'right',
  },
  bottomCta: {
    borderTopWidth: 2,
    paddingTop: 14,
  },
});
