// Uygulama genelinde Firebase oturum durumunu yoneten Context.
// Acilista otomatik anonim oturum acar; kullanici isterse e-posta ile yedekleme yapabilir.

import { onAuthStateChanged, User } from 'firebase/auth';
import React, { createContext, useContext, useEffect, useState } from 'react';

import {
  ensureAnonymousSession,
  getTurkishAuthError,
  linkAccountWithEmail,
  signInWithEmail,
  signOutAndRestartAnonymous,
} from '@/services/authService';
import { auth, isFirebaseConfigured } from '@/services/firebase';

interface AuthContextValue {
  user: User | null;
  uid: string | null;
  isAnonymous: boolean;
  email: string | null;
  loading: boolean;
  error: string | null;
  linkEmailAccount: (email: string, password: string) => Promise<void>;
  loginWithEmailAccount: (email: string, password: string) => Promise<void>;
  logoutToAnonymous: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// Tum ekranlari saran kimlik dogrulama saglayici bileseni.
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const configured = isFirebaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(configured);
  const [error, setError] = useState<string | null>(
    configured ? null : 'Firebase yapılandırması eksik. Lütfen .env dosyasını kontrol edin.'
  );

  useEffect(() => {
    if (!configured) {
      return;
    }

    // Oturum degisikliklerini dinler; oturum yoksa otomatik anonim giris yapar.
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        setError(null);
        setLoading(false);
        return;
      }

      try {
        const anonymousUser = await ensureAnonymousSession();
        setUser(anonymousUser);
        setError(null);
      } catch (err) {
        setError(getTurkishAuthError(err));
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, [configured]);

  // Anonim hesabi e-posta ve sifreye baglar.
  const linkEmailAccount = async (email: string, password: string) => {
    const updatedUser = await linkAccountWithEmail(email, password);
    setUser(updatedUser);
  };

  // Mevcut e-posta ve sifre hesabiyla giris yapar.
  const loginWithEmailAccount = async (email: string, password: string) => {
    const signedUser = await signInWithEmail(email, password);
    setUser(signedUser);
  };

  // Hesaptan cikis yapip temiz bir anonim oturuma doner.
  const logoutToAnonymous = async () => {
    const anonymousUser = await signOutAndRestartAnonymous();
    setUser(anonymousUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        uid: user?.uid ?? null,
        isAnonymous: user ? user.isAnonymous : true,
        email: user?.email ?? null,
        loading,
        error,
        linkEmailAccount,
        loginWithEmailAccount,
        logoutToAnonymous,
      }}>
      {children}
    </AuthContext.Provider>
  );
}

// Bilesenlerden oturum bilgisine kolay erisim saglayan hook.
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth yalnızca AuthProvider içinde kullanılabilir.');
  }
  return ctx;
}
