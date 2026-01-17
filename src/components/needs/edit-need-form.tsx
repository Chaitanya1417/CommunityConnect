'use client';

import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent } from '@/components/ui/card';
import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { useFirestore, useDoc, useUser, useMemoFirebase } from '@/firebase';
import Link from 'next/link';
import { doc, updateDoc } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { Need } from '@/lib/types';
import { Skeleton } from '../ui/skeleton';

const formSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters long.'),
  description: z.string().min(20, 'Description must be at least 20 characters long.').max(500),
  category: z.enum(['food', 'blood', 'volunteers', 'other']),
  location: z.string().min(5, 'Please provide an address or location.'),
  isEmergency: z.boolean().default(false),
});

// A mock function to get coordinates for an address.
async function getCoordsFromAddress(address: string): Promise<{ lat: number; lng: number }> {
  console.log(`Geocoding address: ${address}`);
  let hash = 0;
  for (let i = 0; i < address.length; i++) {
    const char = address.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0; // Convert to 32bit integer
  }
  const baseLat = 40.7128;
  const baseLng = -74.0060;
  const latOffset = (hash % 10000) / 100000;
  const lngOffset = ((hash / 10000) % 10000) / 100000;
  return {
    lat: baseLat + latOffset,
    lng: baseLng + lngOffset,
  };
}

export default function EditNeedForm({ needId }: { needId: string }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const router = useRouter();
  const { user, status: userStatus } = useUser();
  const firestore = useFirestore();

  const needRef = useMemoFirebase(() => {
    if (!firestore || !needId) return null;
    return doc(firestore, 'needs', needId);
  }, [firestore, needId]);
  
  const { data: need, status: needStatus } = useDoc<Need>(needRef);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: '',
      description: '',
      location: '',
      isEmergency: false,
      category: 'other',
    },
  });
  
  useEffect(() => {
    if (need) {
      form.reset({
        title: need.title,
        description: need.description,
        category: need.category,
        location: need.location.address,
        isEmergency: need.isEmergency,
      });
    }
  }, [need, form]);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (userStatus !== 'authenticated' || !user || !firestore || !needRef) {
      toast({
        variant: 'destructive',
        title: 'Authentication Error',
        description: 'You must be logged in to edit a need.',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const locationCoords = await getCoordsFromAddress(values.location);
      
      const updatedNeedData = {
        title: values.title,
        description: values.description,
        category: values.category,
        isEmergency: values.isEmergency,
        location: {
          address: values.location,
          ...locationCoords,
        },
      };

      updateDoc(needRef, updatedNeedData).catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
          path: needRef.path,
          operation: 'update',
          requestResourceData: updatedNeedData,
        });
        errorEmitter.emit('permission-error', permissionError);
      });

      toast({
        title: 'Success!',
        description: 'Your need has been updated.',
      });
      router.push('/dashboard');
    } catch (error) {
      console.error('Error updating need:', error);
      toast({
        variant: 'destructive',
        title: 'Update Failed',
        description: 'There was a problem updating your need. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  if (userStatus === 'loading' || needStatus === 'loading') {
    return (
      <Card className="shadow-lg">
        <CardContent className="p-6 md:p-8 space-y-8">
            <Skeleton className="h-10 w-1/2" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (userStatus === 'unauthenticated') {
    return (
      <Card className="shadow-lg">
        <CardContent className="p-6 md:p-8 text-center">
          <h2 className="text-xl font-semibold mb-4">Please Log In</h2>
          <p className="text-muted-foreground mb-6">You need to be logged in to edit this need.</p>
          <Button asChild>
            <Link href="/login">Log In</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }
  
  if (needStatus === 'success' && !need) {
      return (
         <Card className="shadow-lg">
            <CardContent className="p-6 md:p-8 text-center">
                <h2 className="text-xl font-semibold mb-4">Need not found</h2>
                <p className="text-muted-foreground mb-6">The need you are trying to edit does not exist.</p>
                 <Button asChild>
                    <Link href="/dashboard">Go to Dashboard</Link>
                </Button>
            </CardContent>
        </Card>
      )
  }

  if (need && user && need.userId !== user.uid) {
    return (
        <Card className="shadow-lg">
            <CardContent className="p-6 md:p-8 text-center">
                <h2 className="text-xl font-semibold mb-4">Permission Denied</h2>
                <p className="text-muted-foreground mb-6">You do not have permission to edit this need.</p>
                <Button asChild>
                    <Link href="/dashboard">Go to Dashboard</Link>
                </Button>
            </CardContent>
        </Card>
    )
  }

  return (
    <Card className="shadow-lg">
      <CardContent className="p-6 md:p-8">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Need Title</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Canned food for weekend drive" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Describe the need in detail. What is required? Who will it help?"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a category for your need" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="food">Food</SelectItem>
                      <SelectItem value="blood">Blood</SelectItem>
                      <SelectItem value="volunteers">Volunteers</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="location"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Location</FormLabel>
                  <FormControl>
                    <Input placeholder="123 Main St, Anytown, USA" {...field} />
                  </FormControl>
                  <FormDescription>
                    Provide a specific address for pickups or service delivery.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="isEmergency"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel>Emergency Request</FormLabel>
                    <FormDescription>
                      Mark this if the need is urgent and requires immediate attention.
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )}
            />

            <Button type="submit" className="w-full" disabled={isSubmitting || needStatus !== 'success'}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isSubmitting ? 'Saving...' : 'Save Changes'}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
