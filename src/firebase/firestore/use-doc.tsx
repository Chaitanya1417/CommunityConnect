'use client';

import { useState, useEffect } from 'react';
import type { DocumentReference, DocumentData } from 'firebase/firestore';
import { onSnapshot, getDoc } from 'firebase/firestore';
import { useFirestore } from '../provider';
import { errorEmitter } from '../error-emitter';
import { FirestorePermissionError } from '../errors';

type DocState<T> = {
  data: T | null;
  status: 'loading' | 'success' | 'error';
  error: Error | null;
};

export function useDoc<T extends DocumentData>(
  ref: DocumentReference<T> | null,
  options: { listen?: boolean } = { listen: true }
): DocState<T> {
  const firestore = useFirestore();
  const [state, setState] = useState<DocState<T>>({
    data: null,
    status: 'loading',
    error: null,
  });

  useEffect(() => {
    if (!ref) {
      setState({ data: null, status: 'success', error: null });
      return;
    }
    if (!firestore) {
      setState({ data: null, status: 'loading', error: null });
      return;
    }

    setState((prevState) => (prevState.status === 'loading' ? prevState : { ...prevState, status: 'loading' }));

    if (options.listen) {
      const unsubscribe = onSnapshot(
        ref,
        (doc) => {
          if (doc.exists()) {
            setState({ data: { id: doc.id, ...doc.data() } as T, status: 'success', error: null });
          } else {
             setState({ data: null, status: 'success', error: null });
          }
        },
        async (error) => {
          console.error('onSnapshot error:', error);
          const permissionError = new FirestorePermissionError({
            path: ref.path,
            operation: 'get',
          });
          errorEmitter.emit('permission-error', permissionError);
          setState({ data: null, status: 'error', error });
        }
      );
      return () => unsubscribe();
    } else {
      getDoc(ref)
        .then((doc) => {
          if (doc.exists()) {
             setState({ data: { id: doc.id, ...doc.data() } as T, status: 'success', error: null });
          } else {
             setState({ data: null, status: 'success', error: null });
          }
        })
        .catch(async (error) => {
          console.error('getDoc error:', error);
           const permissionError = new FirestorePermissionError({
            path: ref.path,
            operation: 'get',
          });
          errorEmitter.emit('permission-error', permissionError);
          setState({ data: null, status: 'error', error });
        });
    }
  }, [ref, firestore, options.listen]);

  return state;
}
