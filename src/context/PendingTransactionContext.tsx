// Sesli asistandan gelen ve kullanici onayini bekleyen taslak islemi paylasan Context.
// Asistan ekrani bir islem algiladiginda taslagi buraya koyar ve Onay ekranina yonlendirir.

import React, { createContext, useContext, useState } from 'react';

import { TransactionDraft } from '@/types/finance';

interface PendingTransactionContextValue {
  pendingDraft: TransactionDraft | null;
  setPendingDraft: (draft: TransactionDraft | null) => void;
  clearPendingDraft: () => void;
}

const PendingTransactionContext = createContext<PendingTransactionContextValue | null>(null);

export function PendingTransactionProvider({ children }: { children: React.ReactNode }) {
  const [pendingDraft, setPendingDraft] = useState<TransactionDraft | null>(null);

  // Onaylanan veya iptal edilen taslagi temizler.
  const clearPendingDraft = () => {
    setPendingDraft(null);
  };

  return (
    <PendingTransactionContext.Provider
      value={{ pendingDraft, setPendingDraft, clearPendingDraft }}>
      {children}
    </PendingTransactionContext.Provider>
  );
}

export function usePendingTransaction(): PendingTransactionContextValue {
  const ctx = useContext(PendingTransactionContext);
  if (!ctx) {
    throw new Error('usePendingTransaction yalnızca PendingTransactionProvider içinde kullanılabilir.');
  }
  return ctx;
}
