import React, { useEffect, useState, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Alert, 
  ScrollView,
  Switch
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { db, auth } from '../firebase';
import { doc, setDoc, onSnapshot } from 'firebase/firestore';
import GoogleMap from '../components/GoogleMap';
import { NITTE_ROUTE_STOPS, getNextStop } from '../constants/routeData';
import { NITTE_ROAD_POLYLINE } from '../constants/roadGeometry';
import { useAuth } from '../context/AuthContext';

const BUS_ID = 'BUS-05';

const DriverHomeScreen = ({ navigation }: any) => {
  const { user, logout } = useAuth();
  const [userName, setUserName] = useState(user?.name || 'Driver');
  const [tripStatus, setTripStatus] = useState<'NOT_STARTED' | 'ACTIVE' | 'COMPLETED' | 'OUT_OF_SERVICE'>('NOT_STARTED');
  const [currentSpeed, setCurrentSpeed] = useState(0);
  const [currentLocation, setCurrentLocation] = useState({
    latitude: 12.8732, // Start: Mangalore Pumpwell
    longitude: 74.8458,
  });
  const [lastBroadcastTime, setLastBroadcastTime] = useState<string>('Never');
  const [isSimulating, setIsSimulating] = useState(false);
  const [nextStopName, setNextStopName] = useState('Pumpwell');

  const locationSubRef = useRef<Location.LocationSubscription | null>(null);
  const simulationIntervalRef = useRef<any>(null);
  const simStepRef = useRef<number>(0);

  useEffect(() => {
    // Load logged in driver info
    const loadDriverData = async () => {
      try {
        const userStr = await AsyncStorage.getItem('user');
        if (userStr) {
          const user = JSON.parse(userStr);
          setUserName(user.name || user.email?.split('@')[0] || 'Driver');
        }
      } catch (e) {
        console.warn('Error loading driver info:', e);
      }
    };
    loadDriverData();

    // Listen to live bus document in Firestore
    const unsub = onSnapshot(doc(db, 'buses', BUS_ID), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.status) {
          setTripStatus(data.status);
        }
        if (data.speed !== undefined) {
          setCurrentSpeed(Math.round(data.speed));
        }
        if (data.latitude && data.longitude) {
          setCurrentLocation({ latitude: data.latitude, longitude: data.longitude });
          const stop = getNextStop(data.latitude, data.longitude);
          setNextStopName(stop.name);
        }
      }
    });

    return () => {
      unsub();
      stopTracking();
      stopSimulation();
    };
  }, []);

  const stopTracking = () => {
    if (locationSubRef.current) {
      locationSubRef.current.remove();
      locationSubRef.current = null;
    }
  };

  const stopSimulation = () => {
    if (simulationIntervalRef.current) {
      clearInterval(simulationIntervalRef.current);
      simulationIntervalRef.current = null;
    }
    setIsSimulating(false);
  };

  // 1. Broadcast location to Firebase
  const broadcastLocation = async (lat: number, lng: number, speedKmh: number = 38, heading: number = 0) => {
    try {
      const now = new Date();
      await setDoc(doc(db, 'buses', BUS_ID), {
        busId: BUS_ID,
        routeId: 'ROUTE-01',
        routeName: 'Mangalore to NMAMIT Nitte',
        latitude: lat,
        longitude: lng,
        speed: speedKmh,
        heading: heading,
        status: 'ACTIVE',
        lastUpdated: now.toISOString(),
      }, { merge: true });

      setCurrentLocation({ latitude: lat, longitude: lng });
      setCurrentSpeed(Math.round(speedKmh));
      setLastBroadcastTime(now.toLocaleTimeString());
      
      const stop = getNextStop(lat, lng);
      setNextStopName(stop.name);
    } catch (err) {
      console.warn('Failed to broadcast to Firestore:', err);
    }
  };

  // 2. Start Trip with real Phone GPS
  const handleStartTrip = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'GPS permission is required to broadcast the bus location.');
        return;
      }

      setTripStatus('ACTIVE');
      stopSimulation();

      // Get initial position
      const initial = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      if (initial) {
        const speed = (initial.coords.speed || 0) * 3.6;
        await broadcastLocation(initial.coords.latitude, initial.coords.longitude, speed, initial.coords.heading || 0);
      }

      // Start live watch
      locationSubRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 4000,
          distanceInterval: 10,
        },
        async (loc) => {
          const speed = (loc.coords.speed || 0) * 3.6;
          await broadcastLocation(loc.coords.latitude, loc.coords.longitude, speed, loc.coords.heading || 0);
        }
      );

      Alert.alert('Trip Started 🟢', `Live tracking active for ${BUS_ID}. Location is now visible to all students!`);
    } catch (err: any) {
      console.error('Start trip error:', err);
      Alert.alert('Error', err.message || 'Could not start GPS tracking');
    }
  };

  // 3. Test Simulation along NMAMIT road waypoints (ideal for indoor testing/demo)
  const toggleSimulation = () => {
    if (isSimulating) {
      stopSimulation();
      Alert.alert('Simulation Paused', 'Bus simulated movement stopped.');
    } else {
      stopTracking();
      setIsSimulating(true);
      setTripStatus('ACTIVE');

      simulationIntervalRef.current = setInterval(async () => {
        if (simStepRef.current >= NITTE_ROAD_POLYLINE.length) {
          simStepRef.current = 0; // Loop back
        }
        const point = NITTE_ROAD_POLYLINE[simStepRef.current];
        if (point) {
          const [lat, lng] = point;
          await broadcastLocation(lat, lng, 42, 45);
        }
        // Advance 4 waypoints each tick for smooth realistic highway bus speed
        simStepRef.current += 4;
      }, 2000);

      Alert.alert('Simulation Active ▶️', 'Simulating bus driving along Mangalore -> NMAMIT highway. Open the student app on any phone to see live road movement!');
    }
  };

  // 4. Mark Arrived
  const handleArrived = async () => {
    stopTracking();
    stopSimulation();
    setTripStatus('COMPLETED');
    setCurrentSpeed(0);

    try {
      await setDoc(doc(db, 'buses', BUS_ID), {
        status: 'COMPLETED',
        speed: 0,
        lastUpdated: new Date().toISOString(),
      }, { merge: true });
      Alert.alert('Arrived at College 🎓', 'Bus marked as arrived at NMAMIT Campus. Tracking concluded.');
    } catch (e) {
      console.warn('Error marking arrived:', e);
    }
  };

  // 5. Mark Out of Service
  const handleOutOfService = async () => {
    stopTracking();
    stopSimulation();
    setTripStatus('OUT_OF_SERVICE');
    setCurrentSpeed(0);

    try {
      await setDoc(doc(db, 'buses', BUS_ID), {
        status: 'OUT_OF_SERVICE',
        speed: 0,
        lastUpdated: new Date().toISOString(),
      }, { merge: true });
      Alert.alert('Out of Service 🔴', 'Bus has been marked out of service.');
    } catch (e) {
      console.warn('Error marking out of service:', e);
    }
  };

  // 6. Emergency Alert
  const handleEmergency = () => {
    Alert.alert(
      '🚨 Send Emergency Alert',
      'Are you sure you want to broadcast an emergency alert to the college administration?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'SEND SOS', 
          style: 'destructive',
          onPress: async () => {
            try {
              const alertDoc = `${BUS_ID}-SOS-${Date.now()}`;
              await setDoc(doc(db, 'emergencies', alertDoc), {
                busId: BUS_ID,
                message: `Driver triggered emergency SOS for ${BUS_ID}`,
                latitude: currentLocation.latitude,
                longitude: currentLocation.longitude,
                timestamp: new Date().toISOString()
              });
              Alert.alert('SOS Sent', 'Emergency broadcast sent to college admin dashboard.');
            } catch (err: any) {
              Alert.alert('SOS Failed', err.message);
            }
          }
        }
      ]
    );
  };

  // 7. Logout
  const handleLogout = async () => {
    stopTracking();
    stopSimulation();
    await logout();
  };

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.roleBadge}>DRIVER CONSOLE</Text>
          <Text style={styles.greeting}>Hey, {userName.split(' ')[0]} 🚌</Text>
          <Text style={styles.subtitle}>NMAMIT Shuttle Tracking</Text>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Status Card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.cardLabel}>Assigned Bus</Text>
            <Text style={styles.busIdText}>{BUS_ID}</Text>
          </View>
          <View style={[
            styles.statusPill, 
            tripStatus === 'ACTIVE' ? styles.statusActive : 
            tripStatus === 'COMPLETED' ? styles.statusCompleted : 
            tripStatus === 'OUT_OF_SERVICE' ? styles.statusOutOfService : 
            styles.statusIdle
          ]}>
            <Text style={[
              styles.statusPillText,
              tripStatus === 'ACTIVE' ? styles.statusActiveText : 
              tripStatus === 'COMPLETED' ? styles.statusCompletedText : 
              tripStatus === 'OUT_OF_SERVICE' ? styles.statusOutOfServiceText : 
              styles.statusIdleText
            ]}>
              {tripStatus === 'ACTIVE' ? '🟢 TRIP ACTIVE' :
               tripStatus === 'COMPLETED' ? '🎓 ARRIVED' :
               tripStatus === 'OUT_OF_SERVICE' ? '🔴 OUT OF SERVICE' : '⚪ IDLE'}
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <Text style={styles.infoKey}>Route:</Text>
          <Text style={styles.infoVal}>Mangalore ➔ NMAMIT Nitte</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoKey}>Next Stop:</Text>
          <Text style={styles.infoValHighlight}>{nextStopName}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoKey}>Current Speed:</Text>
          <Text style={styles.speedVal}>
            {tripStatus === 'ACTIVE' ? `${currentSpeed} km/h` : '0 km/h (Stationary)'}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoKey}>Last Broadcast:</Text>
          <Text style={styles.infoValSmall}>{lastBroadcastTime}</Text>
        </View>
      </View>

      {/* Embedded Live Google Map */}
      <View style={styles.mapCard}>
        <Text style={styles.mapTitle}>Route & Live Bus Position (Google Map)</Text>
        <View style={styles.mapContainer}>
          <GoogleMap 
            busLocation={currentLocation}
            stops={NITTE_ROUTE_STOPS}
            busId={BUS_ID}
            zoom={12}
          />
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.controlsSection}>
        {tripStatus !== 'ACTIVE' ? (
          <TouchableOpacity style={[styles.mainButton, styles.startButton]} onPress={handleStartTrip}>
            <Text style={styles.mainButtonText}>▶️ START LIVE TRIP (GPS)</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.activeButtonStack}>
            <TouchableOpacity style={[styles.mainButton, styles.arrivedButton]} onPress={handleArrived}>
              <Text style={styles.mainButtonText}>🎓 ARRIVED AT NMAMIT</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.secondaryButton, styles.pauseButton]} onPress={handleOutOfService}>
              <Text style={styles.secondaryButtonText}>STOP / OUT OF SERVICE</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Demo Simulation Mode Toggle */}
        <TouchableOpacity 
          style={[styles.simButton, isSimulating ? styles.simButtonActive : null]} 
          onPress={toggleSimulation}
        >
          <Text style={styles.simButtonText}>
            {isSimulating ? '⏸️ Stop Route Simulation' : '🚀 Test Route Simulation (Demo)'}
          </Text>
        </TouchableOpacity>

        {/* Emergency SOS Button */}
        <TouchableOpacity style={styles.emergencyButton} onPress={handleEmergency}>
          <Text style={styles.emergencyText}>🚨 SEND EMERGENCY SOS</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 65,
    paddingBottom: 25,
    backgroundColor: '#1E293B',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  roleBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: '#38BDF8',
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  greeting: {
    fontSize: 26,
    fontWeight: '900',
    color: '#F8FAFC',
  },
  subtitle: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 2,
  },
  logoutBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  logoutText: {
    color: '#F87171',
    fontWeight: '700',
    fontSize: 13,
  },
  card: {
    backgroundColor: '#1E293B',
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  busIdText: {
    fontSize: 28,
    fontWeight: '900',
    color: '#38BDF8',
    marginTop: 2,
  },
  statusPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
  },
  statusActive: { backgroundColor: 'rgba(16, 185, 129, 0.2)' },
  statusCompleted: { backgroundColor: 'rgba(56, 189, 248, 0.2)' },
  statusOutOfService: { backgroundColor: 'rgba(239, 68, 68, 0.2)' },
  statusIdle: { backgroundColor: 'rgba(148, 163, 184, 0.2)' },
  statusPillText: { fontSize: 12, fontWeight: '800' },
  statusActiveText: { color: '#34D399' },
  statusCompletedText: { color: '#38BDF8' },
  statusOutOfServiceText: { color: '#F87171' },
  statusIdleText: { color: '#CBD5E1' },
  divider: {
    height: 1,
    backgroundColor: '#334155',
    marginVertical: 14,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  infoKey: {
    fontSize: 14,
    color: '#94A3B8',
    fontWeight: '500',
  },
  infoVal: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F1F5F9',
  },
  infoValHighlight: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FBBF24',
  },
  speedVal: {
    fontSize: 15,
    fontWeight: '800',
    color: '#34D399',
  },
  infoValSmall: {
    fontSize: 13,
    color: '#64748B',
  },
  mapCard: {
    backgroundColor: '#1E293B',
    marginHorizontal: 20,
    marginTop: 18,
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: '#334155',
  },
  mapTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#CBD5E1',
    marginBottom: 10,
    marginLeft: 4,
  },
  mapContainer: {
    height: 220,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#334155',
  },
  controlsSection: {
    padding: 20,
    paddingBottom: 40,
  },
  mainButton: {
    width: '100%',
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    elevation: 4,
  },
  startButton: {
    backgroundColor: '#059669',
  },
  arrivedButton: {
    backgroundColor: '#0284C7',
  },
  mainButtonText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  activeButtonStack: {
    width: '100%',
  },
  secondaryButton: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#334155',
    marginBottom: 12,
  },
  secondaryButtonText: {
    color: '#CBD5E1',
    fontSize: 14,
    fontWeight: '700',
  },
  pauseButton: {
    backgroundColor: '#475569',
  },
  simButton: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1E293B',
    borderWidth: 1.5,
    borderColor: '#4F46E5',
    marginBottom: 14,
  },
  simButtonActive: {
    backgroundColor: '#312E81',
    borderColor: '#818CF8',
  },
  simButtonText: {
    color: '#A5B4FC',
    fontSize: 14,
    fontWeight: '800',
  },
  emergencyButton: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: '#EF4444',
  },
  emergencyText: {
    color: '#F87171',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});

export default DriverHomeScreen;
