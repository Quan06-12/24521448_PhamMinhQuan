import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';

// Firebase v10+ modular SDK (slide 7): tree-shakeable named imports only,
// no firebase/compat and no namespaced firebase.auth().
// VITE_* values are public by design; real protection is the server-side ID token check.
const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

// Lets the UI show a clear message instead of crashing when .env.local is empty.
export const firebaseReady = Boolean(config.apiKey && config.authDomain && config.projectId);

const app: FirebaseApp | null = firebaseReady ? initializeApp(config) : null;

// One shared Auth instance for the whole app (null until .env.local is filled in).
export const auth: Auth | null = app ? getAuth(app) : null;

// Returns a fresh ID token for "Authorization: Bearer ..." headers, or null when signed out.
export async function getIdToken(): Promise<string | null> {
  const user = auth?.currentUser;
  return user ? user.getIdToken() : null;
}