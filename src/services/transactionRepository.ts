// Cloud Firestore uzerinde gelir ve gider (transactions) CRUD islemlerini yonetir.
// Tum veriler users/{uid}/transactions koleksiyonu altinda saklanir.

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';

import { db } from '@/services/firebase';
import { Transaction, TransactionDraft } from '@/types/finance';

// Kullanicinin islemler koleksiyon referansini dondurur.
function getTransactionsCollection(uid: string) {
  return collection(db, 'users', uid, 'transactions');
}

// Kullanicinin tum islemlerini gercek zamanli (canli) olarak dinler.
export function subscribeTransactions(
  uid: string,
  onUpdate: (items: Transaction[]) => void,
  onError?: (error: Error) => void
): () => void {
  const q = query(getTransactionsCollection(uid), orderBy('createdAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Transaction[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          title: String(data.title || 'İşlem'),
          amount: Number(data.amount || 0),
          type: data.type === 'income' ? 'income' : 'expense',
          categoryId: data.categoryId || 'diger',
          categoryLabel: String(data.categoryLabel || 'Diğer Harcamalar'),
          date: String(data.date || ''),
          spokenText: data.spokenText ? String(data.spokenText) : undefined,
          source: data.source || 'manual',
          createdAt: Number(data.createdAt || Date.now()),
        };
      });
      onUpdate(items);
    },
    (error) => {
      if (onError) {
        onError(error);
      }
    }
  );
}

// Yeni bir gelir veya gider kaydini Firestore'a ekler.
export async function addTransaction(uid: string, draft: TransactionDraft): Promise<string> {
  const docRef = await addDoc(getTransactionsCollection(uid), {
    title: draft.title.trim(),
    amount: draft.amount,
    type: draft.type,
    categoryId: draft.categoryId,
    categoryLabel: draft.categoryLabel,
    date: draft.date,
    spokenText: draft.spokenText || '',
    source: draft.source,
    createdAt: Date.now(),
  });
  return docRef.id;
}

// Var olan bir gelir veya gider kaydini gunceller.
export async function updateTransaction(
  uid: string,
  transactionId: string,
  updates: Partial<Omit<Transaction, 'id' | 'createdAt'>>
): Promise<void> {
  const docRef = doc(db, 'users', uid, 'transactions', transactionId);
  await updateDoc(docRef, updates);
}

// Secilen tek bir kaydi Firestore'dan siler.
export async function deleteTransaction(uid: string, transactionId: string): Promise<void> {
  const docRef = doc(db, 'users', uid, 'transactions', transactionId);
  await deleteDoc(docRef);
}

// Kullanicinin tum gelir ve gider kayitlarini toplu olarak siler ("Verilerimi Sil" ozelligi).
export async function clearAllTransactions(uid: string): Promise<void> {
  const snapshot = await getDocs(getTransactionsCollection(uid));
  if (snapshot.empty) {
    return;
  }

  const batch = writeBatch(db);
  snapshot.docs.forEach((docSnap) => {
    batch.delete(docSnap.ref);
  });
  await batch.commit();
}
