'use client';
import {
  collection,
  query,
  where,
  getDocs,
  addDoc,
  serverTimestamp,
  type Firestore,
  updateDoc,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import type { Need } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

// This function will find an existing chat or create a new one.
export async function findOrCreateChat(
  firestore: Firestore,
  currentUser: User,
  need: Need
): Promise<string> {
  const chatsRef = collection(firestore, 'chats');

  // Query to find if a chat already exists for this need between these two users.
  const q = query(
    chatsRef,
    where('needId', '==', need.id),
    where(`participantIds.${currentUser.uid}`, '==', true),
    where(`participantIds.${need.userId}`, '==', true)
  );

  try {
    const querySnapshot = await getDocs(q);

    if (!querySnapshot.empty) {
      // Chat already exists, return its ID.
      return querySnapshot.docs[0].id;
    }

    // If no chat exists, create a new one.
    const newChatData = {
      needId: need.id,
      needTitle: need.title,
      participantIds: {
        [currentUser.uid]: true,
        [need.userId]: true,
      },
      participantsInfo: {
        [currentUser.uid]: {
          name: currentUser.displayName || currentUser.email!,
          photoURL: currentUser.photoURL || '',
        },
        [need.userId]: {
          name: need.author.name,
          photoURL: need.author.photoURL || '',
        },
      },
      createdAt: serverTimestamp(),
      lastMessageTimestamp: serverTimestamp(),
      lastMessageText: `Chat about "${need.title}" started.`,
    };

    const docRef = await addDoc(chatsRef, newChatData);

    // Create a notification for the person who posted the need.
    const notificationsRef = collection(firestore, 'notifications');
    const notificationData = {
        userId: need.userId, // The user who created the need
        message: `${currentUser.displayName || currentUser.email} is interested in helping with: "${need.title}"`,
        link: `/chat/${docRef.id}`,
        isRead: false,
        createdAt: serverTimestamp()
    };
    addDoc(notificationsRef, notificationData).catch(e => console.error("Failed to create notification", e));

    return docRef.id;

  } catch (serverError: any) {
    const permissionError = new FirestorePermissionError({
      path: chatsRef.path,
      operation: 'list', // or 'create' depending on where it failed
    });
    errorEmitter.emit('permission-error', permissionError);
    throw serverError; // Re-throw the error to be caught by the calling component
  }
}
