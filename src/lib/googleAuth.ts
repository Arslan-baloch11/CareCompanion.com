import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const GOOGLE_AUTH_SCOPES = [
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile'
];

const env = import.meta.env;
const resolvedFirebaseConfig = {
  ...firebaseConfig,
  ...(env.VITE_FIREBASE_API_KEY ? { apiKey: env.VITE_FIREBASE_API_KEY } : {}),
  ...(env.VITE_FIREBASE_AUTH_DOMAIN ? { authDomain: env.VITE_FIREBASE_AUTH_DOMAIN } : {}),
  ...(env.VITE_FIREBASE_PROJECT_ID ? { projectId: env.VITE_FIREBASE_PROJECT_ID } : {}),
  ...(env.VITE_FIREBASE_APP_ID ? { appId: env.VITE_FIREBASE_APP_ID } : {})
};

export const activeFirebaseProjectId = resolvedFirebaseConfig.projectId;

const app = getApps().length > 0 ? getApp() : initializeApp(resolvedFirebaseConfig);
const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
GOOGLE_AUTH_SCOPES.forEach((scope) => googleProvider.addScope(scope));
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function signInWithGooglePopup(): Promise<{
  idToken: string;
  email: string;
  name: string;
  avatarUrl?: string;
}> {
  const result = await signInWithPopup(auth, googleProvider);
  const idToken = await result.user.getIdToken();

  if (!result.user.email || !idToken) {
    throw new Error('Could not retrieve verified email from Google.');
  }

  return {
    idToken,
    email: result.user.email,
    name: result.user.displayName || result.user.email.split('@')[0],
    avatarUrl: result.user.photoURL || undefined
  };
}

export async function signOutGoogle(): Promise<void> {
  if (auth.currentUser) {
    await signOut(auth);
  }
}

let cachedAvailability: Promise<boolean> | null = null;

export function checkGoogleAuthAvailable(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (cachedAvailability) return cachedAvailability;

  cachedAvailability = fetch(
    `https://www.googleapis.com/identitytoolkit/v3/relyingparty/getProjectConfig?key=${encodeURIComponent(resolvedFirebaseConfig.apiKey)}`
  )
    .then((res) => (res.ok ? res.json() : null))
    .then((data: { authorizedDomains?: string[] } | null) => {
      const host = window.location.hostname.toLowerCase();
      const domains = Array.isArray(data?.authorizedDomains)
        ? data.authorizedDomains.map((d) => d.toLowerCase())
        : [];
      return domains.includes(host);
    })
    .catch(() => false);

  return cachedAvailability;
}

