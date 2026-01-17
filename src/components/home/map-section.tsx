'use client';

import dynamic from 'next/dynamic';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import type { Need } from '@/lib/types';

const MapView = dynamic(() => import('@/components/map/map-view'), {
  ssr: false,
  loading: () => <div className="w-full h-[600px] bg-muted animate-pulse rounded-lg" />,
});

export default function MapSection() {
    const firestore = useFirestore();
    const needsCollection = useMemoFirebase(() => {
        if (!firestore) return null;
        return collection(firestore, 'needs');
    }, [firestore]);
    const { data: needs, status } = useCollection<Need>(needsCollection);

    return (
        <section id="needs-map" className="w-full py-16 md:py-24 bg-background">
            <div className="container mx-auto px-4 md:px-6">
                <div className="text-center space-y-4 mb-12">
                    <h2 className="text-3xl md:text-4xl font-headline tracking-tight">Nearby Needs</h2>
                    <p className="text-muted-foreground max-w-3xl mx-auto">
                    Use the interactive map to discover urgent and ongoing needs from individuals and NGOs in your area. Click on a marker to learn more and find out how you can help.
                    </p>
                </div>
                <div className="rounded-xl overflow-hidden border shadow-lg">
                    {status === 'loading' && <div className="w-full h-[600px] bg-muted animate-pulse rounded-lg" />}
                    {status === 'success' && <MapView needs={needs || []} />}
                    {status === 'error' && <div className="w-full h-[600px] bg-muted flex items-center justify-center"><p className='text-destructive'>Could not load map needs.</p></div>}
                </div>
            </div>
      </section>
    );
}
