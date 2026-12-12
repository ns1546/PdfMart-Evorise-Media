import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getStorage } from 'firebase/storage';
import { getFirestore } from 'firebase/firestore';
import { getAnalytics, isSupported } from 'firebase/analytics';

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyB6RsVBALDbUOqEw8OW-KWB6ejfS8S5RAs",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "pdf-website-evorise.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "pdf-website-evorise",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "pdf-website-evorise.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "1017653323336",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:1017653323336:web:430a1152c27f74da161a7d",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-52ET9G2204",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const storage = getStorage(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

let analytics = null;
if (typeof window !== 'undefined') {
  isSupported()
    .then((supported) => {
      if (supported) {
        analytics = getAnalytics(app);
      }
    })
    .catch(() => {});
}

export { app, auth, storage, db, googleProvider, analytics };
