// Tum islemlerden mevcut ayin gelir, gider, kalan ve kategori kirilimini hesaplayan hook.
import { useMemo } from 'react';

import { getCategoryLabel } from '@/constants/categories';
import { CategoryId, CategorySummary, MonthlySummary, Transaction } from '@/types/finance';
import { getCurrentMonthMeta } from '@/utils/formatters';

export function useFinancialSummary(transactions: Transaction[]): MonthlySummary {
  return useMemo(() => {
    const { monthKey, monthLabel, rangeLabel } = getCurrentMonthMeta();

    // Yalnizca icinde bulunulan aya (YYYY-MM) ait kayitlari filtreler.
    const monthTransactions = transactions.filter((tx) => tx.date.startsWith(monthKey));

    let totalIncome = 0;
    let totalExpense = 0;
    const categoryMap = new Map<CategoryId, CategorySummary>();

    for (const tx of monthTransactions) {
      if (tx.type === 'income') {
        totalIncome += tx.amount;
      } else {
        totalExpense += tx.amount;
        const existing = categoryMap.get(tx.categoryId);
        if (existing) {
          existing.totalAmount += tx.amount;
          existing.count += 1;
        } else {
          categoryMap.set(tx.categoryId, {
            categoryId: tx.categoryId,
            categoryLabel: tx.categoryLabel || getCategoryLabel(tx.categoryId),
            totalAmount: tx.amount,
            count: 1,
          });
        }
      }
    }

    // Harcama kategorilerini en yuksek tutardan en dusuge siralar.
    const categoryBreakdown = Array.from(categoryMap.values()).sort(
      (a, b) => b.totalAmount - a.totalAmount
    );

    return {
      monthKey,
      monthLabel,
      rangeLabel,
      totalIncome,
      totalExpense,
      remaining: totalIncome - totalExpense,
      categoryBreakdown,
      transactions: monthTransactions,
    };
  }, [transactions]);
}
