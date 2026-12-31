import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Basic guard to make misconfig obvious during dev
for (const [key, value] of Object.entries(firebaseConfig)) {
  if (!value) {
    // eslint-disable-next-line no-console
    console.warn(`[firebase] Missing env var for ${key}`);
  }
}

const app = initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(app);
