// Firestore'daki borc kayitlarini dinleyen ve borc ekleme/odeme/silme aksiyonlari sunan hook.
import { useEffect, useState } from 'react';

import { useAuth } from '@/context/AuthContext';
import {
  addDebt,
  clearAllDebts,
  deleteDebt,
  recordDebtPayment,
  subscribeDebts,
} from '@/services/debtRepository';
import { Debt, DebtCategoryId } from '@/types/finance';

export function useDebts() {
  const { uid } = useAuth();
  const [items, setItems] = useState<Debt[]>([]);

  // Kullanici kimligi hazir oldugunda borc listesini canli dinler.
  useEffect(() => {
    if (!uid) {
      return;
    }
    const unsubscribe = subscribeDebts(uid, (nextItems) => {
      setItems(nextItems);
    });
    return unsubscribe;
  }, [uid]);

  const debts = uid ? items : [];
  // Henuz kapanmamis (kalan tutari 0'dan buyuk) aktif borclar.
  const openDebts = debts.filter((d) => d.remainingAmount > 0);

  const createDebt = async (payload: {
    title: string;
    categoryId: DebtCategoryId;
    categoryLabel: string;
    totalAmount: number;
    dueDate: string;
    date: string;
  }) => {
    if (!uid) {
      throw new Error('Oturum henüz hazır değil.');
    }
    return addDebt(uid, payload);
  };

  const payDebt = async (debtId: string, paymentAmount: number, currentRemaining: number) => {
    if (!uid) {
      throw new Error('Oturum henüz hazır değil.');
    }
    return recordDebtPayment(uid, debtId, paymentAmount, currentRemaining);
  };

  const removeDebt = async (debtId: string) => {
    if (!uid) {
      throw new Error('Oturum henüz hazır değil.');
    }
    await deleteDebt(uid, debtId);
  };

  const wipeAllDebts = async () => {
    if (!uid) {
      throw new Error('Oturum henüz hazır değil.');
    }
    await clearAllDebts(uid);
  };

  return {
    debts,
    openDebts,
    createDebt,
    payDebt,
    removeDebt,
    wipeAllDebts,
  };
}
