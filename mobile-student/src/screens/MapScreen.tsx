import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import OSMMap from '../components/OSMMap';
import * as Location from 'expo-location';
import { db } from '../firebase';
import { doc, onSnapshot } from 'firebase/firestore';
import { 
  NITTE_ROUTE_STOPS, 
  getNextStop 
} from '../constants/routeData';

const MapScreen = () => {
  const [busLocation, setBusLocation] = useState({
    latitude: 12.8732, // Default Start: Mangalore Pumpwell
    longitude: 74.8458,
  });
  const [busSpeed, setBusSpeed] = useState(0);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [nextStopName, setNextStopName] = useState('Pumpwell');
  const [locationStatus, setLocationStatus] = useState<string>('Locating you...');

  // 1. Get Student's Live Location
  useEffect(() => {
    let locationSubscription: any = null;

    const setupUserLocation = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setLocationStatus('GPS permission denied');
          return;
        }

        const currentPos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (currentPos) {
          setUserLocation({
            latitude: currentPos.coords.latitude,
            longitude: currentPos.coords.longitude,
          });
          setLocationStatus('GPS active');
        }

        // Watch user position for live updates
        locationSubscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            timeInterval: 10000,
            distanceInterval: 10,
          },
          (loc) => {
            setUserLocation({
              latitude: loc.coords.latitude,
              longitude: loc.coords.longitude,
            });
          }
        );
      } catch (err) {
        console.warn('Location error:', err);
        setLocationStatus('GPS unavailable');
      }
    };

    setupUserLocation();

    return () => {
      if (locationSubscription) {
        locationSubscription.remove();
      }
    };
  }, []);

  // 2. Listen to Live Bus Location from Firebase Firestore
  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, 'buses', 'BUS-05'), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.latitude && data.longitude) {
          setBusLocation({
            latitude: data.latitude,
            longitude: data.longitude,
          });
          setBusSpeed(data.speed || 0);
        }
      }
    });

    return () => unsubscribe();
  }, []);

  // 3. Compute Next Stop
  useEffect(() => {
    const nextStop = getNextStop(busLocation.latitude, busLocation.longitude);
    setNextStopName(nextStop.name);
  }, [busLocation]);

  return (
    <View style={styles.container}>
      <OSMMap 
        busLocation={busLocation}
        userLocation={userLocation}
        stops={NITTE_ROUTE_STOPS}
        busId="BUS-05"
        zoom={13}
      />

      {/* Floating Info Overlay */}
      <View style={styles.overlay}>
        <View style={styles.headerRow}>
          <Text style={styles.badgeText}>🚌 BUS-05 • NITTE ROUTE</Text>
          {busSpeed > 0 ? (
            <Text style={styles.speedText}>🟢 {Math.round(busSpeed)} km/h</Text>
          ) : (
            <Text style={styles.speedIdleText}>⚪ Idle</Text>
          )}
        </View>

        <View style={styles.divider} />

        <View style={styles.stopRow}>
          <Text style={styles.stopLabel}>Next Stop:</Text>
          <Text style={styles.stopValue}>{nextStopName}</Text>
        </View>

        <View style={styles.stopRow}>
          <Text style={styles.stopLabel}>Destination:</Text>
          <Text style={styles.destValue}>🎓 NMAMIT College, Nitte</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#F8FAFC' 
  },
  overlay: { 
    position: 'absolute', 
    bottom: 24, 
    alignSelf: 'center', 
    backgroundColor: '#ffffff', 
    padding: 18, 
    borderRadius: 20, 
    shadowColor: '#1e293b', 
    shadowOffset: { width: 0, height: 6 }, 
    shadowOpacity: 0.15, 
    shadowRadius: 12, 
    elevation: 8, 
    width: '92%',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#2563eb',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  speedText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#16a34a',
  },
  speedIdleText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
  },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 10,
  },
  stopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  stopLabel: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
  },
  stopValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  destValue: {
    fontSize: 13,
    fontWeight: '800',
    color: '#dc2626',
  },
});

export default MapScreen;
