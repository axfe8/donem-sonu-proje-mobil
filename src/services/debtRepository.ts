// Cloud Firestore uzerinde kullanicinin borc kayitlarini (users/{uid}/debts) yoneten servis.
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
import { Debt } from '@/types/finance';

// Kullanicinin borclar koleksiyon referansini dondurur.
function getDebtsCollection(uid: string) {
  return collection(db, 'users', uid, 'debts');
}

// Kullanicinin tum borclarini gercek zamanli olarak dinler.
export function subscribeDebts(
  uid: string,
  onUpdate: (items: Debt[]) => void,
  onError?: (error: Error) => void
): () => void {
  const q = query(getDebtsCollection(uid), orderBy('createdAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Debt[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const total = Number(data.totalAmount || 0);
        return {
          id: docSnap.id,
          title: String(data.title || 'Borç'),
          totalAmount: total,
          remainingAmount: Number(data.remainingAmount ?? total),
          date: String(data.date || ''),
          createdAt: Number(data.createdAt || Date.now()),
          updatedAt: Number(data.updatedAt || Date.now()),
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

// Yeni bir borc kaydi ekler (baslangicta kalan borc toplam borca esittir).
export async function addDebt(
  uid: string,
  payload: { title: string; totalAmount: number; date: string }
): Promise<string> {
  const now = Date.now();
  const docRef = await addDoc(getDebtsCollection(uid), {
    title: payload.title.trim(),
    totalAmount: payload.totalAmount,
    remainingAmount: payload.totalAmount,
    date: payload.date,
    createdAt: now,
    updatedAt: now,
  });
  return docRef.id;
}

// Secilen borctan yapilan odeme tutarini duser (sifirin altina inmez).
export async function recordDebtPayment(
  uid: string,
  debtId: string,
  paymentAmount: number,
  currentRemaining: number
): Promise<number> {
  const nextRemaining = Math.max(0, Number((currentRemaining - paymentAmount).toFixed(2)));
  const docRef = doc(db, 'users', uid, 'debts', debtId);
  await updateDoc(docRef, {
    remainingAmount: nextRemaining,
    updatedAt: Date.now(),
  });
  return nextRemaining;
}

// Tek bir borc kaydini siler.
export async function deleteDebt(uid: string, debtId: string): Promise<void> {
  const docRef = doc(db, 'users', uid, 'debts', debtId);
  await deleteDoc(docRef);
}

// Kullanicinin tum borc kayitlarini toplu olarak siler.
export async function clearAllDebts(uid: string): Promise<void> {
  const snapshot = await getDocs(getDebtsCollection(uid));
  if (snapshot.empty) {
    return;
  }

  const batch = writeBatch(db);
  snapshot.docs.forEach((docSnap) => {
    batch.delete(docSnap.ref);
  });
  await batch.commit();
}
