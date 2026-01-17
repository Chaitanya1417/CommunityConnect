'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUser, useFirestore } from '@/firebase';
import { findOrCreateChat } from '@/lib/chat-actions';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Loader2, MessageSquare } from 'lucide-react';
import type { Need } from '@/lib/types';

export default function HelpButton({ need }: { need: Need }) {
  const { user, status } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  if (status === 'loading') {
    return (
      <Button className="w-full" disabled>
        Loading...
      </Button>
    );
  }

  if (status === 'unauthenticated') {
    return (
      <Button className="w-full" onClick={() => router.push('/login')}>
        <MessageSquare className="mr-2 h-4 w-4" /> Log in to help
      </Button>
    );
  }

  if (!user || user.uid === need.userId) {
    return (
      <Button className="w-full" disabled>
        This is your need
      </Button>
    );
  }

  const handleInterest = async () => {
    if (!firestore || !user) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not connect to services.',
      });
      return;
    }
    setIsLoading(true);
    try {
      const chatId = await findOrCreateChat(firestore, user, need);
      toast({ title: 'Success!', description: 'A chat has been started.' });
      router.push(`/chat/${chatId}`);
    } catch (error) {
      console.error('Error creating chat:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not start a chat.',
      });
      setIsLoading(false);
    }
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button className="w-full bg-primary text-primary-foreground hover:bg-primary/90">
          <MessageSquare className="mr-2 h-4 w-4" /> I'm interested
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Start a conversation?</AlertDialogTitle>
          <AlertDialogDescription>
            This will open a direct chat with {need.author.name} about their
            need: "{need.title}". They will be notified that you are interested
            in helping.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleInterest} disabled={isLoading}>
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              'Continue'
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
