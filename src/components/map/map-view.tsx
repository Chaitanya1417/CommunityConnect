'use client';

import type { Need } from '@/lib/types';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import NeedCard from '../needs/need-card';
import L from 'leaflet';
import { useEffect, useState } from 'react';

// It is needed to manually import the marker icons for them to work with Next.js
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png';
import iconUrl from 'leaflet/dist/images/marker-icon.png';
import shadowUrl from 'leaflet/dist/images/marker-shadow.png';

function MapUpdater({ position }: { position: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(position, map.getZoom());
  }, [position, map]);
  return null;
}

export default function MapView({ needs }: { needs: Need[] }) {
  const [position, setPosition] = useState<[number, number] | null>(null);

  useEffect(() => {
    // This is a common workaround for a known issue with Leaflet in Next.js
    // It ensures that the default icon paths are correctly set up on the client.
    // @ts-ignore
    delete L.Icon.Default.prototype._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: iconRetinaUrl.src,
      iconUrl: iconUrl.src,
      shadowUrl: shadowUrl.src,
    });

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setPosition([pos.coords.latitude, pos.coords.longitude]);
        },
        () => {
          // Error or permission denied, default to a fallback location
          console.warn('Could not get user location, defaulting to New York.');
          setPosition([40.7128, -74.0060]);
        }
      );
    } else {
      // Browser doesn't support Geolocation
      console.warn('Geolocation is not supported by this browser, defaulting to New York.');
      setPosition([40.7128, -74.0060]);
    }
  }, []);

  if (!position) {
    return (
      <div className="w-full h-[600px] bg-muted flex items-center justify-center">
        <p className="text-muted-foreground animate-pulse">Getting your location...</p>
      </div>
    );
  }

  return (
    <div className="w-full h-[600px]">
      <MapContainer
        center={position}
        zoom={13}
        scrollWheelZoom={false}
        className="w-full h-full"
      >
        <MapUpdater position={position} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {needs.map((need) => (
          <Marker
            key={need.id}
            position={[need.location.lat, need.location.lng]}
          >
            <Popup minWidth={300}>
              <div className="bg-card text-card-foreground p-1">
                <NeedCard need={need} />
              </div>
            </Popup>
          </Marker>
        ))}
        <Marker position={position}>
          <Popup>You are here</Popup>
        </Marker>
      </MapContainer>
    </div>
  );
}
