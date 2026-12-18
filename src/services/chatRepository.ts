// Cloud Firestore uzerinde sohbet gecmisini (chatMessages) saklayan ve okuyan servis.
import {
  addDoc,
  collection,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  writeBatch,
} from 'firebase/firestore';

import { db } from '@/services/firebase';
import { ChatMessage } from '@/types/finance';

// Kullanicinin sohbet mesajlari koleksiyon referansini dondurur.
function getChatCollection(uid: string) {
  return collection(db, 'users', uid, 'chatMessages');
}

// Sohbet mesajlarini gercek zamanli olarak dinler (en yeni 50 mesaj).
export function subscribeChatMessages(
  uid: string,
  onUpdate: (messages: ChatMessage[]) => void,
  onError?: (error: Error) => void
): () => void {
  const q = query(getChatCollection(uid), orderBy('createdAt', 'asc'), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const messages: ChatMessage[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          role: data.role === 'user' ? 'user' : 'assistant',
          text: String(data.text || ''),
          createdAt: Number(data.createdAt || Date.now()),
          redirectedToConfirm: Boolean(data.redirectedToConfirm),
        };
      });
      onUpdate(messages);
    },
    (error) => {
      if (onError) {
        onError(error);
      }
    }
  );
}

// Yeni bir kullanici veya asistan mesajini Firestore'a kaydeder.
export async function addChatMessage(
  uid: string,
  message: Omit<ChatMessage, 'id' | 'createdAt'>
): Promise<string> {
  const docRef = await addDoc(getChatCollection(uid), {
    role: message.role,
    text: message.text,
    redirectedToConfirm: Boolean(message.redirectedToConfirm),
    createdAt: Date.now(),
  });
  return docRef.id;
}

// Kullanicinin tum sohbet gecmisini temizler.
export async function clearAllChatMessages(uid: string): Promise<void> {
  const snapshot = await getDocs(getChatCollection(uid));
  if (snapshot.empty) {
    return;
  }

  const batch = writeBatch(db);
  snapshot.docs.forEach((docSnap) => {
    batch.delete(docSnap.ref);
  });
  await batch.commit();
}
