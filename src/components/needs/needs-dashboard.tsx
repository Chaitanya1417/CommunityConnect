'use client';

import type { Need } from '@/lib/types';
import type { User } from 'firebase/auth';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MoreHorizontal, Pencil, Trash2, Loader2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useFirestore } from '@/firebase';
import { doc, deleteDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { findOrCreateChat } from '@/lib/chat-actions';

export default function NeedsDashboard({ needs, user }: { needs: Need[]; user: User | null }) {
  const firestore = useFirestore();
  const { toast } = useToast();
  const router = useRouter();

  const [isDeleting, setIsDeleting] = useState(false);
  const [isCreatingChat, setIsCreatingChat] = useState(false);
  const [needToDelete, setNeedToDelete] = useState<Need | null>(null);
  const [needToHelp, setNeedToHelp] = useState<Need | null>(null);


  const confirmDelete = () => {
    if (!firestore || !needToDelete) return;
    
    setIsDeleting(true);
    const needDocRef = doc(firestore, 'needs', needToDelete.id!);

    deleteDoc(needDocRef)
      .then(() => {
        toast({
          title: "Success",
          description: "Need has been deleted.",
        });
      })
      .catch((error) => {
        console.error("Error deleting need:", error);
        toast({
          variant: "destructive",
          title: "Delete failed",
          description: "Could not delete the need.",
        });
        const permissionError = new FirestorePermissionError({
          path: needDocRef.path,
          operation: 'delete'
        });
        errorEmitter.emit('permission-error', permissionError);
      }).finally(() => {
        setIsDeleting(false);
        setNeedToDelete(null);
      });
  };
  
  const handleEdit = (needId: string) => {
    router.push(`/edit-need/${needId}`);
  };

  const handleHelpClick = (need: Need) => {
    if (!user) {
      router.push('/login');
    } else {
      setNeedToHelp(need);
    }
  };

  const handleHelpConfirm = async () => {
    if (!firestore || !user || !needToHelp) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not connect to services.',
      });
      return;
    }
    setIsCreatingChat(true);
    try {
      const chatId = await findOrCreateChat(firestore, user, needToHelp);
      toast({ title: 'Success!', description: 'A chat has been started.' });
      router.push(`/chat/${chatId}`);
    } catch (error) {
      console.error('Error creating chat:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not start a chat.',
      });
    } finally {
      setIsCreatingChat(false);
      setNeedToHelp(null);
    }
  };

  const toDate = (timestamp: any): Date | null => {
    if (!timestamp) return null;
    if (timestamp.toDate) return timestamp.toDate();
    if (typeof timestamp === 'string' || typeof timestamp === 'number') return new Date(timestamp);
    return null;
  }

  return (
    <>
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead className="hidden sm:table-cell">Category</TableHead>
                <TableHead className="hidden md:table-cell">Status</TableHead>
                <TableHead className="hidden md:table-cell">Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {needs.map((need) => {
                const createdAtDate = toDate(need.createdAt);
                const isOwner = user && user.uid === need.userId;
                return (
                  <TableRow key={need.id}>
                    <TableCell className="font-medium">{need.title}</TableCell>
                    <TableCell className="hidden sm:table-cell capitalize">
                      <Badge variant="secondary">{need.category}</Badge>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {need.isEmergency ? (
                        <Badge variant="destructive">Emergency</Badge>
                      ) : (
                        <Badge variant="outline">Standard</Badge>
                      )}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {createdAtDate ? formatDistanceToNow(createdAtDate, { addSuffix: true }) : 'Pending...'}
                    </TableCell>
                    <TableCell className="text-right">
                      {isOwner ? (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <span className="sr-only">Open menu</span>
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onSelect={() => handleEdit(need.id!)}>
                              <Pencil className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onSelect={() => setNeedToDelete(need)}
                              className="text-destructive focus:text-destructive"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ) : (
                        <Button variant="outline" size="sm" onClick={() => handleHelpClick(need)}>
                          Help
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <AlertDialog open={!!needToDelete} onOpenChange={(open) => !open && setNeedToDelete(null)}>
        <AlertDialogContent>
            <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
                This action cannot be undone. This will permanently delete this need.
            </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} disabled={isDeleting}>
              {isDeleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Continue
            </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!needToHelp} onOpenChange={(open) => !open && setNeedToHelp(null)}>
        <AlertDialogContent>
            <AlertDialogHeader>
            <AlertDialogTitle>Start a conversation?</AlertDialogTitle>
            <AlertDialogDescription>
                This will open a direct chat with {needToHelp?.author.name} about their need: "{needToHelp?.title}". They will be notified that you are interested in helping.
            </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleHelpConfirm} disabled={isCreatingChat}>
                {isCreatingChat ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Continue'}
            </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
