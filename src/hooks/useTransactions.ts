// Firestore'daki gelir ve gider kayitlarini dinleyen ve CRUD aksiyonlari sunan ozel hook.
import { useEffect, useState } from 'react';

import { useAuth } from '@/context/AuthContext';
import {
  addTransaction,
  clearAllTransactions,
  deleteTransaction,
  subscribeTransactions,
  updateTransaction,
} from '@/services/transactionRepository';
import { Transaction, TransactionDraft } from '@/types/finance';

export function useTransactions() {
  const { uid } = useAuth();
  const [items, setItems] = useState<Transaction[]>([]);
  const [loadedUid, setLoadedUid] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Kullanici kimligi (uid) hazir oldugunda islemleri canli olarak dinler.
  useEffect(() => {
    if (!uid) {
      return;
    }

    const unsubscribe = subscribeTransactions(
      uid,
      (nextItems) => {
        setItems(nextItems);
        setError(null);
        setLoadedUid(uid);
      },
      () => {
        setError('Kayıtlar yüklenirken bir sorun oluştu.');
        setLoadedUid(uid);
      }
    );

    return unsubscribe;
  }, [uid]);

  const transactions = uid ? items : [];
  const loading = Boolean(uid) && loadedUid !== uid;

  // Yeni bir gelir veya gider ekler.
  const saveTransaction = async (draft: TransactionDraft) => {
    if (!uid) {
      throw new Error('Oturum henüz hazır değil.');
    }
    return addTransaction(uid, draft);
  };

  // Mevcut bir kaydi gunceller.
  const editTransaction = async (
    id: string,
    updates: Partial<Omit<Transaction, 'id' | 'createdAt'>>
  ) => {
    if (!uid) {
      throw new Error('Oturum henüz hazır değil.');
    }
    await updateTransaction(uid, id, updates);
  };

  // Tek bir kaydi siler.
  const removeTransaction = async (id: string) => {
    if (!uid) {
      throw new Error('Oturum henüz hazır değil.');
    }
    await deleteTransaction(uid, id);
  };

  // Kullanicinin tum gelir ve gider kayitlarini temizler.
  const wipeAllTransactions = async () => {
    if (!uid) {
      throw new Error('Oturum henüz hazır değil.');
    }
    await clearAllTransactions(uid);
  };

  return {
    transactions,
    loading,
    error,
    saveTransaction,
    editTransaction,
    removeTransaction,
    wipeAllTransactions,
  };
}
