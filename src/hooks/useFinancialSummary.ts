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
    const incomeMap = new Map<CategoryId, CategorySummary>();
    const expenseMap = new Map<CategoryId, CategorySummary>();

    for (const tx of monthTransactions) {
      if (tx.type === 'income') {
        totalIncome += tx.amount;
        const existingIncome = incomeMap.get(tx.categoryId);
        if (existingIncome) {
          existingIncome.totalAmount += tx.amount;
          existingIncome.count += 1;
        } else {
          incomeMap.set(tx.categoryId, {
            categoryId: tx.categoryId,
            categoryLabel: tx.categoryLabel || getCategoryLabel(tx.categoryId),
            totalAmount: tx.amount,
            count: 1,
          });
        }
      } else {
        totalExpense += tx.amount;
        const existingExpense = expenseMap.get(tx.categoryId);
        if (existingExpense) {
          existingExpense.totalAmount += tx.amount;
          existingExpense.count += 1;
        } else {
          expenseMap.set(tx.categoryId, {
            categoryId: tx.categoryId,
            categoryLabel: tx.categoryLabel || getCategoryLabel(tx.categoryId),
            totalAmount: tx.amount,
            count: 1,
          });
        }
      }
    }

    // Gelir ve harcama kategorilerini en yuksek tutardan en dusuge siralar.
    const incomeBreakdown = Array.from(incomeMap.values()).sort(
      (a, b) => b.totalAmount - a.totalAmount
    );
    const categoryBreakdown = Array.from(expenseMap.values()).sort(
      (a, b) => b.totalAmount - a.totalAmount
    );

    return {
      monthKey,
      monthLabel,
      rangeLabel,
      totalIncome,
      totalExpense,
      remaining: totalIncome - totalExpense,
      incomeBreakdown,
      categoryBreakdown,
      transactions: monthTransactions,
    };
  }, [transactions]);
}
