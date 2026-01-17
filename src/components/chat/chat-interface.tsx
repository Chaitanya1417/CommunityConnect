'use client';

import { useDoc, useCollection, useUser, useFirestore, useMemoFirebase } from '@/firebase';
import { doc, collection, addDoc, serverTimestamp, query, orderBy, updateDoc } from 'firebase/firestore';
import { useState, useEffect, useRef } from 'react';
import type { Chat, Message } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Send, Loader2 } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export default function ChatInterface({ chatId }: { chatId: string }) {
  const { user, status: userStatus } = useUser();
  const firestore = useFirestore();
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef<null | HTMLDivElement>(null);

  const chatRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return doc(firestore, 'chats', chatId);
  }, [firestore, chatId]);

  const { data: chat, status: chatStatus } = useDoc<Chat>(chatRef);

  const messagesQuery = useMemoFirebase(() => {
    if (!chatRef) return null;
    return query(collection(chatRef, 'messages'), orderBy('createdAt', 'asc'));
  }, [chatRef]);

  const { data: messages, status: messagesStatus } = useCollection<Message>(messagesQuery);
  
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firestore || !user || !chatRef || newMessage.trim() === '') return;

    const messageData = {
      text: newMessage,
      senderId: user.uid,
      createdAt: serverTimestamp(),
    };
    
    const messagesCollection = collection(chatRef, 'messages');
    addDoc(messagesCollection, messageData).catch(serverError => {
        const permissionError = new FirestorePermissionError({ path: messagesCollection.path, operation: 'create', requestResourceData: messageData });
        errorEmitter.emit('permission-error', permissionError);
    });

    // Also update the last message on the chat document itself
    updateDoc(chatRef, {
        lastMessageText: newMessage,
        lastMessageTimestamp: serverTimestamp()
    }).catch(e => console.error("Failed to update last message", e));


    setNewMessage('');
  };

  if (userStatus === 'loading' || chatStatus === 'loading' || messagesStatus === 'loading') {
    return (
        <Card className="h-full flex flex-col shadow-lg">
            <CardHeader className="flex flex-row items-center gap-4 border-b p-4">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-48" />
                </div>
            </CardHeader>
            <CardContent className="flex-1 p-4 space-y-6">
                <div className="flex justify-start gap-2"><Skeleton className="h-10 w-10 rounded-full" /><Skeleton className="h-10 w-3/5 rounded-lg" /></div>
                <div className="flex justify-end gap-2"><Skeleton className="h-10 w-1/2 rounded-lg" /><Skeleton className="h-10 w-10 rounded-full" /></div>
                <div className="flex justify-start gap-2"><Skeleton className="h-12 w-2/3 rounded-lg" /><Skeleton className="h-12 w-10 rounded-full" /></div>
            </CardContent>
            <CardFooter className="p-4 border-t">
                <div className="w-full flex items-center gap-2">
                    <Skeleton className="h-10 flex-1" />
                    <Skeleton className="h-10 w-10" />
                </div>
            </CardFooter>
        </Card>
    );
  }
  
  if (userStatus === 'unauthenticated' || !user) {
    return <Card className="p-8 text-center">You must be logged in to view this chat. <Button asChild variant="link"><Link href="/login">Login</Link></Button></Card>;
  }

  if (chatStatus === 'success' && chat && !chat.participantIds[user.uid]) {
    return <Card className="p-8 text-center">You do not have permission to view this chat.</Card>;
  }

  if (chatStatus === 'success' && !chat) {
    return <Card className="p-8 text-center">Chat not found.</Card>;
  }
  
  const otherParticipantId = Object.keys(chat?.participantIds || {}).find(id => id !== user.uid);
  const otherParticipantInfo = otherParticipantId ? chat?.participantsInfo[otherParticipantId] : null;

  return (
    <Card className="h-full flex flex-col shadow-lg">
      <CardHeader className="flex flex-row items-center gap-4 border-b p-4">
        {otherParticipantInfo && (
            <Avatar>
                <AvatarImage src={otherParticipantInfo.photoURL} />
                <AvatarFallback>{otherParticipantInfo.name.charAt(0)}</AvatarFallback>
            </Avatar>
        )}
        <div>
            <CardTitle>{otherParticipantInfo?.name || 'User'}</CardTitle>
            {chat && <p className="text-sm text-muted-foreground">
                Regarding: <Link href={`/needs/${chat?.needId}`} className="hover:underline font-semibold">{chat?.needTitle}</Link>
            </p>}
        </div>
      </CardHeader>
      <CardContent className="flex-1 overflow-y-auto p-4 space-y-4 bg-muted/20">
        {messages?.map(message => (
          <div key={message.id} className={`flex items-end gap-2 ${message.senderId === user.uid ? 'justify-end' : 'justify-start'}`}>
            {message.senderId !== user.uid && otherParticipantInfo && (
                <Avatar className="h-8 w-8">
                    <AvatarImage src={otherParticipantInfo.photoURL} alt={otherParticipantInfo.name} />
                    <AvatarFallback>{otherParticipantInfo.name.charAt(0)}</AvatarFallback>
                </Avatar>
            )}
            <div className={`rounded-lg px-4 py-2 max-w-[70%] shadow-sm ${message.senderId === user.uid ? 'bg-primary text-primary-foreground' : 'bg-background'}`}>
              <p className="text-sm">{message.text}</p>
            </div>
             {message.senderId === user.uid && (
                <Avatar className="h-8 w-8">
                    <AvatarImage src={user.photoURL ?? undefined} alt={user.displayName ?? 'you'} />
                    <AvatarFallback>{user.displayName?.charAt(0) ?? user.email?.charAt(0)}</AvatarFallback>
                </Avatar>
            )}
          </div>
        ))}
        <div ref={messagesEndRef} />
      </CardContent>
      <CardFooter className="p-4 border-t bg-background">
        <form onSubmit={handleSendMessage} className="w-full flex items-center gap-2">
            <Input 
                value={newMessage}
                onChange={e => setNewMessage(e.target.value)}
                placeholder="Type a message..."
                autoComplete="off"
            />
            <Button type="submit" size="icon" disabled={!newMessage.trim()}>
                <Send className="h-4 w-4" />
                <span className="sr-only">Send</span>
            </Button>
        </form>
      </CardFooter>
    </Card>
  );
}
