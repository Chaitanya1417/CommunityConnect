'use client';

import { useState, useEffect, useMemo } from 'react';
import type { CollectionReference, Query, DocumentData } from 'firebase/firestore';
import { onSnapshot, getDocs } from 'firebase/firestore';
import { useFirestore } from '../provider';
import { errorEmitter } from '../error-emitter';
import { FirestorePermissionError } from '../errors';

type CollectionState<T> = {
  data: T[] | null;
  status: 'loading' | 'success' | 'error';
  error: Error | null;
};

// Hook to memoize Firebase queries to prevent re-running effects on every render.
export const useMemoFirebase = <T>(
  factory: () => T,
  deps: React.DependencyList
): T => {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(factory, deps);
};

export function useCollection<T extends DocumentData>(
  query: CollectionReference<T> | Query<T> | null,
  options: { listen?: boolean } = { listen: true }
): CollectionState<T> {
  const firestore = useFirestore();
  const [state, setState] = useState<CollectionState<T>>({
    data: null,
    status: 'loading',
    error: null,
  });

  useEffect(() => {
    if (!query) {
      setState({ data: [], status: 'success', error: null });
      return;
    }
    if (!firestore) {
      setState({ data: null, status: 'loading', error: null });
      return;
    }

    setState((prevState) => (prevState.status === 'loading' ? prevState : { ...prevState, status: 'loading' }));

    if (options.listen) {
      const unsubscribe = onSnapshot(
        query,
        (snapshot) => {
          const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as T));
          setState({ data, status: 'success', error: null });
        },
        async (error) => {
          console.error('onSnapshot error:', error);
          const permissionError = new FirestorePermissionError({
            path: 'path' in query ? query.path : 'unknown',
            operation: 'list',
          });
          errorEmitter.emit('permission-error', permissionError);
          setState({ data: null, status: 'error', error });
        }
      );
      return () => unsubscribe();
    } else {
      getDocs(query)
        .then((snapshot) => {
          const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as T));
          setState({ data, status: 'success', error: null });
        })
        .catch(async (error) => {
          console.error('getDocs error:', error);
           const permissionError = new FirestorePermissionError({
            path: 'path' in query ? query.path : 'unknown',
            operation: 'list',
          });
          errorEmitter.emit('permission-error', permissionError);
          setState({ data: null, status: 'error', error });
        });
    }
  }, [query, firestore, options.listen]);

  return state;
}
