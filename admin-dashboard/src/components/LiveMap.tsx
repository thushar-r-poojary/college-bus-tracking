import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';

// Fix Leaflet's default icon path issues in React
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

interface BusLocation {
  busId: string;
  latitude: number;
  longitude: number;
  speed: number;
  timestamp: string;
}

const BoundsAdjuster: React.FC<{ buses: BusLocation[] }> = ({ buses }) => {
  const map = useMap();
  
  useEffect(() => {
    const validBuses = buses.filter(b => b.latitude && b.longitude);
    if (validBuses.length > 0) {
      const bounds = L.latLngBounds(validBuses.map(b => [b.latitude, b.longitude]));
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
    }
  }, [buses, map]);

  return null;
};

const LiveMap: React.FC = () => {
  const [buses, setBuses] = useState<{ [key: string]: BusLocation }>({});
  
  useEffect(() => {
    const busesRef = collection(db, 'buses');
    
    // Listen to real-time updates from Firestore
    const unsubscribe = onSnapshot(busesRef, (snapshot) => {
      snapshot.docChanges().forEach((change) => {
        if (change.type === "added" || change.type === "modified") {
          const data = change.doc.data() as BusLocation;
          setBuses((prevBuses) => ({
            ...prevBuses,
            [data.busId]: data
          }));
        }
      });
    });

    return () => {
      unsubscribe(); // Clean up listener on unmount
    };
  }, []);

  // Center on Mangalore coordinates by default
  const defaultCenter: [number, number] = [12.8732, 74.8458];
  const activeBuses = Object.values(buses).filter(bus => bus.latitude && bus.longitude);
  const mapCenter = activeBuses.length > 0 ? [activeBuses[0].latitude, activeBuses[0].longitude] as [number, number] : defaultCenter;

  return (
    <div style={{ height: '400px', width: '100%', borderRadius: '8px', overflow: 'hidden', zIndex: 1 }}>
      <MapContainer center={mapCenter} zoom={13} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; Google Maps'
          url="https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}"
          subdomains={['mt0', 'mt1', 'mt2', 'mt3']}
          maxZoom={20}
        />
        <BoundsAdjuster buses={activeBuses} />
        
        {activeBuses.map((bus) => (
          <Marker key={bus.busId} position={[bus.latitude, bus.longitude]}>
            <Popup>
              <strong>{bus.busId}</strong><br/>
              Speed: {Math.round(bus.speed * 3.6)} km/h<br/>
              Last updated: {new Date(bus.timestamp).toLocaleTimeString()}
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
};

export default LiveMap;
