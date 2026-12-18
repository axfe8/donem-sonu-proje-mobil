// Sesli asistandan gelen ve kullanici onayini bekleyen taslagi (gelir/gider, borc ekleme veya borc odeme)
// uygulama genelinde paylasan Context.

import React, { createContext, useContext, useState } from 'react';

import { PendingAction, TransactionDraft } from '@/types/finance';

interface PendingTransactionContextValue {
  pendingAction: PendingAction | null;
  pendingDraft: TransactionDraft | null;
  setPendingAction: (action: PendingAction | null) => void;
  setPendingDraft: (draft: TransactionDraft | null) => void;
  clearPendingAction: () => void;
}

const PendingTransactionContext = createContext<PendingTransactionContextValue | null>(null);

export function PendingTransactionProvider({ children }: { children: React.ReactNode }) {
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  // Geriye donuk uyumluluk icin dogrudan islem taslagi atama yardimcisi.
  const setPendingDraft = (draft: TransactionDraft | null) => {
    setPendingAction(draft ? { kind: 'transaction', draft } : null);
  };

  const clearPendingAction = () => {
    setPendingAction(null);
  };

  const pendingDraft = pendingAction?.kind === 'transaction' ? pendingAction.draft : null;

  return (
    <PendingTransactionContext.Provider
      value={{
        pendingAction,
        pendingDraft,
        setPendingAction,
        setPendingDraft,
        clearPendingAction,
      }}>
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
