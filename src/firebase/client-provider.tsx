'use client';

import { useEffect, useState } from 'react';
import { initializeFirebase, FirebaseProvider } from './index';
import type { FirebaseApp } from 'firebase/app';
import type { Auth } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';
import { FirebaseErrorListener } from '@/components/FirebaseErrorListener';

type FirebaseInstances = {
  firebaseApp: FirebaseApp | null;
  auth: Auth | null;
  firestore: Firestore | null;
};

export function FirebaseClientProvider({ children }: { children: React.ReactNode }) {
  const [instances, setInstances] = useState<FirebaseInstances>({
    firebaseApp: null,
    auth: null,
    firestore: null,
  });

  useEffect(() => {
    // Initialize Firebase on the client
    const { firebaseApp, auth, firestore } = initializeFirebase();
    setInstances({ firebaseApp, auth, firestore });
  }, []);

  return (
    <FirebaseProvider
      firebaseApp={instances.firebaseApp}
      auth={instances.auth}
      firestore={instances.firestore}
    >
      <FirebaseErrorListener />
      {children}
    </FirebaseProvider>
  );
}
