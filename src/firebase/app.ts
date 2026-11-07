import AsyncStorage from '@react-native-async-storage/async-storage';
import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import * as firebaseAuthModule from 'firebase/auth';
import { Auth, getAuth, initializeAuth, Persistence } from 'firebase/auth';

/**
 * Configuração do Firebase, lida das variáveis EXPO_PUBLIC_* do .env.
 * Esses valores são públicos por natureza (vão no bundle do app); o que protege
 * os dados são as regras do Firebase e a validação do ID token no backend.
 */
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

/** true quando o .env tem as chaves mínimas para o Firebase funcionar. */
export const isFirebaseConfigured = !!(firebaseConfig.apiKey && firebaseConfig.projectId);

/**
 * `getReactNativePersistence` só existe no build React Native do firebase/auth;
 * os tipos publicados descrevem o build web, então resolvemos em runtime.
 */
const getReactNativePersistence = (
  firebaseAuthModule as unknown as {
    getReactNativePersistence?: (storage: typeof AsyncStorage) => Persistence;
  }
).getReactNativePersistence;

let app: FirebaseApp | undefined;
let auth: Auth | undefined;

/** App do Firebase (undefined quando as chaves não foram configuradas). */
export function firebaseApp(): FirebaseApp | undefined {
  if (!isFirebaseConfigured) return undefined;
  if (!app) {
    app = getApps()[0] ?? initializeApp(firebaseConfig as Required<typeof firebaseConfig>);
  }
  return app;
}

/**
 * Auth do Firebase com persistência em AsyncStorage — sem isso a sessão se
 * perde a cada reload do app no React Native.
 */
export function firebaseAuth(): Auth | undefined {
  const instance = firebaseApp();
  if (!instance) return undefined;
  if (!auth) {
    try {
      auth = getReactNativePersistence
        ? initializeAuth(instance, { persistence: getReactNativePersistence(AsyncStorage) })
        : getAuth(instance);
    } catch {
      // já inicializado (ex.: fast refresh)
      auth = getAuth(instance);
    }
  }
  return auth;
}
