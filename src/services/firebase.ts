// Firebase uygulamasini, kimlik dogrulamayi (Auth) ve Cloud Firestore veritabanini baslatan servis.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { Platform } from 'react-native';

// Ortam degiskenlerinden Firebase Web yapilandirmasini okur.
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

// Eksik Firebase ayari varsa gelistiriciyi uyarmak icin kontrol eder.
export function isFirebaseConfigured(): boolean {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
}

// Uygulama daha once baslatildiysa mevcut ornegi kullanir, yoksa yenisini olusturur.
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// React Native tarafinda oturumun uygulama kapansa bile korunmasi icin AsyncStorage kaliciligi ekler.
function createAuthInstance(): FirebaseAuth.Auth {
  if (Platform.OS === 'web') {
    return FirebaseAuth.getAuth(app);
  }

  try {
    // getReactNativePersistence bazi Firebase surumlerinde yalnizca RN paketinden gelir.
    const getRNPersistence = (
      FirebaseAuth as unknown as {
        getReactNativePersistence?: (storage: typeof AsyncStorage) => FirebaseAuth.Persistence;
      }
    ).getReactNativePersistence;

    if (typeof getRNPersistence === 'function') {
      return FirebaseAuth.initializeAuth(app, {
        persistence: getRNPersistence(AsyncStorage),
      });
    }
    return FirebaseAuth.getAuth(app);
  } catch {
    // Hot-reload sirasinda Auth zaten baslatilmissa mevcut ornegi dondurur.
    return FirebaseAuth.getAuth(app);
  }
}

export const auth = createAuthInstance();
export const db = getFirestore(app);
