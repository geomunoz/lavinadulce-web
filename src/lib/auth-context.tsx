import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, driveAuthProvider, googleAuthProvider } from './firebase';

// In-memory cache only for Workspace OAuth access tokens (never localStorage/sessionStorage)
let cachedDriveAccessToken: string | null = null;

interface AdminIdentity {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  role: string;
}

interface AuthContextValue {
  firebaseUser: User | null;
  adminUser: AdminIdentity | null;
  loading: boolean;
  authError: string | null;
  driveAccessToken: string | null;
  signInWithGoogle: () => Promise<boolean>;
  connectGoogleDrive: () => Promise<string | null>;
  clearDriveToken: () => void;
  logout: () => Promise<void>;
  adminFetch: (input: string, init?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [adminUser, setAdminUser] = useState<AdminIdentity | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [driveAccessToken, setDriveAccessToken] = useState<string | null>(cachedDriveAccessToken);

  const verifyWithServer = useCallback(async (user: User): Promise<boolean> => {
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/admin/me', {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setAdminUser(null);
        cachedDriveAccessToken = null;
        setDriveAccessToken(null);
        setAuthError(
          data.error || 'Tu cuenta de Google no está autorizada para administrar este sitio.'
        );
        return false;
      }

      const identity = (await res.json()) as AdminIdentity;
      setAdminUser(identity);
      setAuthError(null);
      return true;
    } catch {
      setAdminUser(null);
      cachedDriveAccessToken = null;
      setDriveAccessToken(null);
      setAuthError('No se pudo verificar la sesión administrativa con el servidor.');
      return false;
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await verifyWithServer(user);
      } else {
        cachedDriveAccessToken = null;
        setDriveAccessToken(null);
        setAdminUser(null);
        setAuthError(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [verifyWithServer]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const oauthCred = GoogleAuthProvider.credentialFromResult(cred);
      if (oauthCred?.accessToken) {
        cachedDriveAccessToken = oauthCred.accessToken;
        setDriveAccessToken(oauthCred.accessToken);
      }
      setFirebaseUser(cred.user);
      const ok = await verifyWithServer(cred.user);
      setLoading(false);
      return ok;
    } catch (err) {
      setLoading(false);
      setAuthError(
        err instanceof Error ? err.message : 'No se pudo completar el inicio de sesión con Google.'
      );
      return false;
    }
  }, [verifyWithServer]);

  const connectGoogleDrive = useCallback(async (): Promise<string | null> => {
    const cred = await signInWithPopup(auth, driveAuthProvider);
    const oauthCred = GoogleAuthProvider.credentialFromResult(cred);
    if (!oauthCred?.accessToken) {
      throw new Error('No se recibió el permiso de acceso para Google Drive.');
    }
    setFirebaseUser(cred.user);
    const ok = await verifyWithServer(cred.user);
    if (!ok) {
      cachedDriveAccessToken = null;
      setDriveAccessToken(null);
      throw new Error('Tu cuenta de Google no está autorizada para administrar este sitio.');
    }
    cachedDriveAccessToken = oauthCred.accessToken;
    setDriveAccessToken(oauthCred.accessToken);
    return oauthCred.accessToken;
  }, [verifyWithServer]);

  const clearDriveToken = useCallback(() => {
    cachedDriveAccessToken = null;
    setDriveAccessToken(null);
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    cachedDriveAccessToken = null;
    setDriveAccessToken(null);
    setAdminUser(null);
    setFirebaseUser(null);
    setAuthError(null);
  }, []);

  const adminFetch = useCallback(async (input: string, init: RequestInit = {}) => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('Sesión expirada. Inicia sesión nuevamente.');
    }
    const token = await currentUser.getIdToken();
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${token}`);
    return fetch(input, { ...init, headers });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        adminUser,
        loading,
        authError,
        driveAccessToken,
        signInWithGoogle,
        connectGoogleDrive,
        clearDriveToken,
        logout,
        adminFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider.');
  }
  return ctx;
}
