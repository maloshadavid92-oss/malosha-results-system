'use client';

import {
  FirebaseApp,
} from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getDatabase, Database } from 'firebase/database';
import { createContext, useContext } from 'react';

import { app } from './config';

export function initializeFirebase() {
  const database = getDatabase(app);
  const auth = getAuth(app);
  return { firebaseApp: app, database, auth };
}

type FirebaseContextType = {
  firebaseApp: FirebaseApp | null;
  database: Database | null;
  auth: Auth | null;
};

const FirebaseContext = createContext<FirebaseContextType>({
  firebaseApp: null,
  database: null,
  auth: null,
});

export const FirebaseProvider = FirebaseContext.Provider;

export const useFirebase = () => useContext(FirebaseContext);

export const useFirebaseApp = () => {
  const context = useContext(FirebaseContext);
  if (!context.firebaseApp) {
    throw new Error('useFirebaseApp must be used within a FirebaseProvider');
  }
  return context.firebaseApp;
};

export const useDatabase = () => {
  const context = useContext(FirebaseContext);
  if (!context.database) {
    throw new Error('useDatabase must be used within a FirebaseProvider');
  }
  return context.database;
};

export const useAuth = () => {
  const context = useContext(FirebaseContext);
  if (!context.auth) {
    throw new Error('useAuth must be used within a FirebaseProvider');
  }
  return context.auth;
};

export { FirebaseClientProvider } from './client-provider';
export { useList } from './database/use-collection';
export { useObject } from './database/use-doc';
export { useUser } from './auth/use-user';
export { useUserProfile } from './auth/use-user-profile';
