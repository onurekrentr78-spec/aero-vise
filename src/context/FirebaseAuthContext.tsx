import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase';

interface FirebaseAuthContextValue {
  user: User | null;
  isAuthReady: boolean;
  authBusy: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextValue | null>(null);

async function syncUserProfileDocument(user: User): Promise<void> {
  if (!user.uid || !user.email || !user.emailVerified) return;
  try {
    const profileRef = doc(db, 'users', user.uid);
    const existing = await getDoc(profileRef);
    const displayName = (user.displayName || user.email.split('@')[0] || 'AeroVise User').slice(0, 120);
    const basePayload: Record<string, unknown> = {
      uid: user.uid,
      displayName,
      email: user.email.slice(0, 254),
      updatedAt: serverTimestamp(),
    };
    if (user.photoURL && user.photoURL.length <= 500) {
      basePayload.photoURL = user.photoURL;
    }

    if (existing.exists()) {
      const existingData = existing.data();
      await setDoc(profileRef, {
        ...basePayload,
        createdAt: existingData.createdAt ?? serverTimestamp(),
      });
    } else {
      await setDoc(profileRef, {
        ...basePayload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    console.warn('User profile sync skipped:', err);
  }
}

export function FirebaseAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setIsAuthReady(true);
      if (nextUser) {
        void syncUserProfileDocument(nextUser);
      }
    });
    return () => unsubscribe();
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      if (credential.user) {
        void syncUserProfileDocument(credential.user);
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError(null);
      } else {
        setAuthError(
          err instanceof Error ? err.message : 'Google oturum açma tamamlanamadı.'
        );
      }
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signOut(auth);
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Çıkış yapılamadı.');
    } finally {
      setAuthBusy(false);
    }
  }, []);

  return (
    <FirebaseAuthContext.Provider
      value={{
        user,
        isAuthReady,
        authBusy,
        authError,
        signInWithGoogle,
        signOutUser,
      }}
    >
      {children}
    </FirebaseAuthContext.Provider>
  );
}

export function useFirebaseAuth(): FirebaseAuthContextValue {
  const ctx = useContext(FirebaseAuthContext);
  if (!ctx) {
    throw new Error('useFirebaseAuth must be used inside FirebaseAuthProvider');
  }
  return ctx;
}
