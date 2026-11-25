import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const GOOGLE_AUTH_SCOPES = [
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile'
];

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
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
