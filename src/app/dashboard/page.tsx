'use client';

import NeedsDashboard from '@/components/needs/needs-dashboard';
import { Button } from '@/components/ui/button';
import { useCollection, useUser, useFirestore, useMemoFirebase } from '@/firebase';
import { Need } from '@/lib/types';
import { collection, query, orderBy } from 'firebase/firestore';
import { PlusCircle } from 'lucide-react';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function DashboardPage() {
  const { user, status } = useUser();
  const firestore = useFirestore();

  const needsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    // Fetch all needs, ordered by creation date
    return query(collection(firestore, 'needs'), orderBy('createdAt', 'desc'));
  }, [firestore]);

  const { data: needs, status: needsStatus } = useCollection<Need>(needsQuery);

  if (status === 'loading' || needsStatus === 'loading') {
    return (
      <div className="container mx-auto px-4 md:px-6 py-8">
        <div className="flex items-center justify-between mb-8">
          <div className='space-y-1'>
            <Skeleton className="h-10 w-80" />
            <Skeleton className="h-6 w-96" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
        <Card>
          <CardContent className="p-0">
             <div className='p-6'>
                <Skeleton className='h-96 w-full' />
             </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!user) {
    return (
       <div className="container mx-auto px-4 md:px-6 py-8 text-center">
        <h1 className="text-2xl font-headline mb-4">Please log in</h1>
        <p className="text-muted-foreground mb-8">You need to be logged in to view the needs dashboard.</p>
        <Button asChild>
          <Link href="/login">Login</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 md:px-6 py-8">
      <div className="flex items-center justify-between mb-8">
        <div className='space-y-1'>
          <h1 className="text-3xl font-headline tracking-tight">Community Needs Dashboard</h1>
          <p className="text-muted-foreground">Browse and manage requests from the community. You can edit or delete your own posts.</p>
        </div>
        <Button asChild>
          <Link href="/submit-need">
            <PlusCircle className="mr-2 h-4 w-4" />
            New Need
          </Link>
        </Button>
      </div>
      {needs && needs.length > 0 ? (
        <NeedsDashboard needs={needs} user={user} />
      ) : (
        <Card className="text-center py-16">
          <CardHeader>
            <CardTitle className="text-2xl font-headline">No needs posted yet</CardTitle>
            <CardDescription>Get started by creating the first request for assistance.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link href="/submit-need">
                <PlusCircle className="mr-2 h-4 w-4" />
                Post a New Need
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
