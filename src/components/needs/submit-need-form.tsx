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
import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { useFirestore, useUser } from '@/firebase';
import Link from 'next/link';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { autoCategorizeRequest } from '@/ai/flows/auto-categorize-requests';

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

export default function SubmitNeedForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCategorizing, setIsCategorizing] = useState(false);
  const { toast } = useToast();
  const router = useRouter();
  const { user, status } = useUser();
  const firestore = useFirestore();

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

  const handleAutoCategorize = async () => {
    const title = form.getValues('title');
    const description = form.getValues('description');

    if (!title && description.length < 10) {
      toast({
        variant: 'destructive',
        title: 'Not enough information',
        description: 'Please provide a title or a longer description before using AI categorization.',
      });
      return;
    }

    const requestText = `Title: ${title}\nDescription: ${description}`;

    setIsCategorizing(true);
    try {
      const result = await autoCategorizeRequest({ requestText });
      if (result) {
        form.setValue('category', result.category);
        if (result.category !== 'other') {
          toast({
            title: 'AI Suggestion',
            description: `We've categorized this as "${result.category}" with ${Math.round(result.confidence * 100)}% confidence.`,
          });
        } else {
           toast({
            title: 'AI Suggestion',
            description: `We couldn't determine a specific category. Please select one manually.`,
          });
        }
      }
    } catch (e) {
      toast({
        variant: 'destructive',
        title: 'AI Failed',
        description: 'Could not categorize the request automatically.',
      });
    } finally {
      setIsCategorizing(false);
    }
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (status !== 'authenticated' || !user || !firestore) {
      toast({
        variant: 'destructive',
        title: 'Authentication Error',
        description: 'You must be logged in to post a need.',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const locationCoords = await getCoordsFromAddress(values.location);
      const needsCollection = collection(firestore, 'needs');
      const newNeedData = {
        title: values.title,
        description: values.description,
        category: values.category,
        isEmergency: values.isEmergency,
        createdAt: serverTimestamp(),
        userId: user.uid,
        author: {
          id: user.uid,
          name: user.displayName || user.email!,
          photoURL: user.photoURL || '',
        },
        location: {
          address: values.location,
          ...locationCoords,
        },
      };

      addDoc(needsCollection, newNeedData).catch(async (serverError) => {
        const permissionError = new FirestorePermissionError({
          path: needsCollection.path,
          operation: 'create',
          requestResourceData: newNeedData,
        });
        errorEmitter.emit('permission-error', permissionError);
      });

      toast({
        title: 'Success!',
        description: 'Your need has been posted.',
      });
      router.push('/dashboard');
    } catch (error) {
      console.error('Error submitting need:', error);
      toast({
        variant: 'destructive',
        title: 'Submission Failed',
        description: 'There was a problem posting your need. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  if (status === 'loading') {
    return (
      <Card className="shadow-lg">
        <CardContent className="p-6 md:p-8">
          <div className="flex justify-center items-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (status === 'unauthenticated') {
    return (
      <Card className="shadow-lg">
        <CardContent className="p-6 md:p-8 text-center">
          <h2 className="text-xl font-semibold mb-4">Please Log In</h2>
          <p className="text-muted-foreground mb-6">You need to be logged in to submit a new need.</p>
          <Button asChild>
            <Link href="/login">Log In</Link>
          </Button>
        </CardContent>
      </Card>
    );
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

            <div className="space-y-2">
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
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAutoCategorize}
                disabled={isCategorizing}
              >
                {isCategorizing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Auto-categorize with AI
              </Button>
            </div>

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

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isSubmitting ? 'Posting...' : 'Post Need'}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
