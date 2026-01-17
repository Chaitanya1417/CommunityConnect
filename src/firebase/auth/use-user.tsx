'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../provider';
import type { User } from 'firebase/auth';

type UserState = {
  user: User | null;
  status: 'loading' | 'authenticated' | 'unauthenticated';
};

export function useUser(): UserState {
  const auth = useAuth();
  const [userState, setUserState] = useState<UserState>({
    user: null,
    status: 'loading',
  });

  useEffect(() => {
    if (!auth) {
      // If auth is not initialized yet, status is loading.
      setUserState({ user: null, status: 'loading' });
      return;
    }

    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (user) {
        setUserState({ user, status: 'authenticated' });
      } else {
        setUserState({ user: null, status: 'unauthenticated' });
      }
    });

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, [auth]);

  return userState;
}
