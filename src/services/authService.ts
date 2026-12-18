// Hibrit Firebase kimlik dogrulama servisi:
// 1. Ilk acilista kullaniciya sifre sormadan otomatik anonim oturum acar.
// 2. Isteyen kullanici Yardim ve Ayarlar ekranindan hesabini e-posta ve sifreye baglayabilir.
// 3. Baska cihazdan mevcut e-posta/sifre hesabiyla giris yapilabilir.

import {
  EmailAuthProvider,
  User,
  linkWithCredential,
  signInAnonymously,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';

import { auth } from '@/services/firebase';

// Oturum yoksa arka planda cihaz icin anonim kullanici olusturur.
export async function ensureAnonymousSession(): Promise<User> {
  if (auth.currentUser) {
    return auth.currentUser;
  }
  const result = await signInAnonymously(auth);
  return result.user;
}

// Mevcut anonim hesabi e-posta ve sifre ile kalici yedekli hesaba donusturur.
export async function linkAccountWithEmail(email: string, password: string): Promise<User> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Aktif oturum bulunamadı.');
  }

  const credential = EmailAuthProvider.credential(email.trim(), password);
  const result = await linkWithCredential(user, credential);
  return result.user;
}

// Daha once yedeklenmis bir e-posta ve sifre hesabina giris yapar.
export async function signInWithEmail(email: string, password: string): Promise<User> {
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  return result.user;
}

// Mevcut oturumdan cikip yeni anonim oturuma gecer.
export async function signOutAndRestartAnonymous(): Promise<User> {
  await signOut(auth);
  const result = await signInAnonymously(auth);
  return result.user;
}

// Firebase Auth hata kodlarini sade Turkce mesajlara cevirir.
export function getTurkishAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code || '';

  switch (code) {
    case 'auth/invalid-email':
      return 'E-posta adresi geçersiz görünüyor. Lütfen kontrol edin.';
    case 'auth/weak-password':
      return 'Şifre en az 6 karakter olmalıdır.';
    case 'auth/email-already-in-use':
    case 'auth/credential-already-in-use':
      return 'Bu e-posta adresi zaten başka bir hesapta kayıtlı.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'E-posta veya şifre hatalı. Lütfen tekrar deneyin.';
    case 'auth/network-request-failed':
      return 'İnternet bağlantısı kurulamadı. Bağlantınızı kontrol edin.';
    default:
      return 'İşlem sırasında bir sorun oluştu. Lütfen tekrar deneyin.';
  }
}
