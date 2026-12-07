import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions } from 'react-native';
import OSMMap from '../components/OSMMap';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import * as Location from 'expo-location';
import { db } from '../firebase';
import { doc, onSnapshot } from 'firebase/firestore';
import { 
  NITTE_ROUTE_STOPS, 
  getNextStop 
} from '../constants/routeData';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const HomeScreen = ({ navigation }: any) => {
  const [userName, setUserName] = useState('');
  const [busLocation, setBusLocation] = useState({ latitude: 12.8732, longitude: 74.8458 });
  const [busSpeed, setBusSpeed] = useState(0);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [nextStopName, setNextStopName] = useState('Pumpwell');

  useEffect(() => {
    const fetchUser = async () => {
      const userStr = await AsyncStorage.getItem('user');
      if (userStr) {
        const user = JSON.parse(userStr);
        setUserName(user.name);
      }
    };
    fetchUser();

    // 1. Request user GPS location
    let locationSub: any = null;
    const requestLocation = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          if (loc) {
            setUserLocation({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });
          }
          locationSub = await Location.watchPositionAsync(
            { accuracy: Location.Accuracy.Balanced, timeInterval: 10000, distanceInterval: 10 },
            (l) => setUserLocation({ latitude: l.coords.latitude, longitude: l.coords.longitude })
          );
        }
      } catch (e) {
        console.warn('GPS location error:', e);
      }
    };
    requestLocation();

    // 2. Listen to live bus location from Firebase
    const unsubscribeBus = onSnapshot(doc(db, 'buses', 'BUS-05'), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.latitude && data.longitude) {
          setBusLocation({ latitude: data.latitude, longitude: data.longitude });
          setBusSpeed(data.speed || 0);
        }
      }
    });

    return () => {
      if (locationSub) locationSub.remove();
      unsubscribeBus();
    };
  }, []);

  // 3. Compute Next Stop
  useEffect(() => {
    const nextStop = getNextStop(busLocation.latitude, busLocation.longitude);
    setNextStopName(nextStop.name);
  }, [busLocation]);

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.greeting}>Hey, {userName ? userName.split(' ')[0] : 'Student'} 👋</Text>
        <Text style={styles.subtitle}>NITTE NMAMIT Campus Shuttle</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Your Bus</Text>
        <Text style={styles.busNumber}>BUS-05</Text>
        <Text style={styles.status}>🟢 ON ROUTE</Text>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Next Stop:</Text>
          <Text style={styles.infoValue}>{nextStopName}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Destination:</Text>
          <Text style={styles.destValue}>🎓 NMAMIT College, Nitte</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Driver:</Text>
          <Text style={styles.infoValue}>Ravi Kumar</Text>
        </View>

        <View style={styles.mapContainer}>
          <OSMMap 
            busLocation={busLocation}
            userLocation={userLocation}
            stops={NITTE_ROUTE_STOPS}
            busId="BUS-05"
            zoom={13}
          />
        </View>

        <TouchableOpacity 
          style={styles.trackButton} 
          onPress={() => navigation.navigate('Map')}
        >
          <Text style={styles.trackButtonText}>View Full Map & Stops</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    padding: 24,
    backgroundColor: '#3B82F6',
    paddingTop: 80,
    paddingBottom: 40,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  greeting: {
    fontSize: 28,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 16,
    color: '#E0F2FE',
    marginTop: 8,
    fontWeight: '500',
  },
  card: {
    backgroundColor: '#ffffff',
    marginHorizontal: 20,
    marginTop: -30,
    borderRadius: 24,
    padding: 24,
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  busNumber: {
    fontSize: 42,
    fontWeight: '900',
    color: '#1E293B',
    marginVertical: 4,
  },
  status: {
    fontSize: 14,
    color: '#10B981',
    fontWeight: '700',
    marginBottom: 24,
    backgroundColor: '#D1FAE5',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    overflow: 'hidden',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  infoLabel: {
    color: '#64748B',
    fontSize: 15,
    fontWeight: '500',
  },
  infoValue: {
    fontWeight: '700',
    color: '#334155',
    fontSize: 16,
  },
  destValue: {
    fontWeight: '800',
    color: '#dc2626',
    fontSize: 15,
  },
  trackButton: {
    backgroundColor: '#3B82F6',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 20,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  trackButtonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 18,
    letterSpacing: 0.5,
  },
  mapContainer: {
    height: 180,
    marginTop: 24,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  map: {
    width: '100%',
    height: '100%',
  },
});

export default HomeScreen;
