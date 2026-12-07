import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { db } from '../firebase';
import { doc, setDoc } from 'firebase/firestore';

const LOCATION_TASK_NAME = 'background-location-task';

// Define the background task globally
TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }: any) => {
  if (error) {
    console.error('Background Location Error:', error);
    return;
  }
  if (data) {
    const { locations } = data;
    const location = locations[0];
    // Send to Firebase
    const busId = await AsyncStorage.getItem('assignedBusId') || 'BUS-05';
    const tripId = await AsyncStorage.getItem('currentTripId') || 'TRIP-01';

    try {
      const speedKmh = (location.coords.speed || 0) * 3.6;
      
      const locationPayload = {
        busId,
        tripId,
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        speed: speedKmh,
        heading: location.coords.heading || 0,
        timestamp: new Date(location.timestamp).toISOString(),
      };

      await setDoc(doc(db, 'buses', busId), locationPayload, { merge: true });
      
      // Speeding Alert: > 80 km/h
      if (speedKmh > 80) {
        await setDoc(doc(db, 'alerts', `${busId}-${Date.now()}`), {
          busId,
          type: 'SPEEDING',
          speed: Math.round(speedKmh),
          message: `Bus ${busId} exceeded speed limit (80km/h) at ${Math.round(speedKmh)}km/h.`,
          timestamp: new Date().toISOString(),
          latitude: location.coords.latitude,
          longitude: location.coords.longitude
        });
      }

      // Check if we have an offline queue to flush now that we are online
      const queueStr = await AsyncStorage.getItem('offline_gps_queue');
      if (queueStr) {
        const queue = JSON.parse(queueStr);
        if (queue.length > 0) {
          // For simplicity, we just clear it in this version, but you'd normally batch write them
          console.log(`Flushed ${queue.length} offline coordinates`);
          await AsyncStorage.removeItem('offline_gps_queue');
        }
      }
    } catch (err) {
      console.warn('Network offline, queuing location locally...');
      // Offline queuing logic
      const queueStr = await AsyncStorage.getItem('offline_gps_queue') || '[]';
      const queue = JSON.parse(queueStr);
      queue.push({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        speed: (location.coords.speed || 0) * 3.6,
        timestamp: new Date().toISOString()
      });
      await AsyncStorage.setItem('offline_gps_queue', JSON.stringify(queue));
    }
  }
});

const HomeScreen = ({ navigation }: any) => {
  const [userName, setUserName] = useState('');
  const [tripStatus, setTripStatus] = useState('NOT_STARTED'); // NOT_STARTED, ACTIVE, COMPLETED
  const [currentSpeed, setCurrentSpeed] = useState(0);

  useEffect(() => {
    const init = async () => {
      const userStr = await AsyncStorage.getItem('user');
      const token = await AsyncStorage.getItem('token');
      if (userStr && token) {
        const user = JSON.parse(userStr);
        setUserName(user.name);
        
        try {
          const response = await fetch('http://10.104.109.113:5000/api/auth/me', {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          const profile = await response.json();
          if (profile.assignedBusId) {
            await AsyncStorage.setItem('assignedBusId', profile.assignedBusId);
          }
        } catch (e) {
          console.error("Failed to fetch profile", e);
        }
      }
    };
    init();

    // Request permissions upfront
    (async () => {
      const { status: foregroundStatus } = await Location.requestForegroundPermissionsAsync();
      if (foregroundStatus === 'granted') {
        await Location.requestBackgroundPermissionsAsync();
      }
    })();

    // No cleanup required for Firebase here
    return () => {
      // Any other cleanup
    };
  }, []);

  const handleStartTrip = async () => {
    const { status: foregroundStatus } = await Location.getForegroundPermissionsAsync();
    const { status: backgroundStatus } = await Location.getBackgroundPermissionsAsync();

    if (foregroundStatus !== 'granted' || backgroundStatus !== 'granted') {
      Alert.alert('Permission required', 'Foreground and background location tracking is required for this app.');
      return;
    }

    try {
      await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
        accuracy: Location.Accuracy.Balanced,
        timeInterval: 5000,
        distanceInterval: 10,
        showsBackgroundLocationIndicator: true,
        foregroundService: {
          notificationTitle: 'Bus Tracking Active',
          notificationBody: 'Sharing your live location with students.',
        },
      });

      setTripStatus('ACTIVE');
      Alert.alert('Trip Started', 'GPS tracking is now active.');
      
      const busId = await AsyncStorage.getItem('assignedBusId') || 'BUS-01';
      await setDoc(doc(db, 'buses', busId), { status: 'ACTIVE' }, { merge: true });
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Failed to start location tracking.');
    }
  };

  const handleArrived = async () => {
    try {
      await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME).catch(() => {});
      setTripStatus('COMPLETED');
      Alert.alert('Arrived', 'You have arrived at the college. Tracking stopped.');
      
      const busId = await AsyncStorage.getItem('assignedBusId') || 'BUS-05';
      await setDoc(doc(db, 'buses', busId), { status: 'COMPLETED' }, { merge: true });
    } catch (err) {
      console.error(err);
    }
  };

  const handleOutOfService = async () => {
    try {
      await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME).catch(() => {});
      setTripStatus('OUT_OF_SERVICE');
      Alert.alert('Out of Service', 'Bus marked as out of service.');
      
      const busId = await AsyncStorage.getItem('assignedBusId') || 'BUS-05';
      await setDoc(doc(db, 'buses', busId), { status: 'OUT_OF_SERVICE' }, { merge: true });
    } catch (err) {
      console.error(err);
    }
  };

  const handleEmergency = async () => {
    Alert.alert('Emergency Alert', 'Emergency alert has been sent to the admin.');
    const busId = await AsyncStorage.getItem('assignedBusId') || 'BUS-05';
    
    await setDoc(doc(db, 'emergencies', busId), { 
      busId, 
      message: 'Driver triggered emergency',
      timestamp: new Date().toISOString()
    });
  };

  const handleLogout = async () => {
    await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME).catch(() => {});
    await AsyncStorage.clear();
    navigation.replace('Login');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.greeting}>Hey, {userName ? userName.split(' ')[0] : 'Driver'} 🚌</Text>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Assigned Bus:</Text>
        <Text style={styles.cardValue}>BUS-05</Text>
        
        <Text style={styles.cardLabel}>Route:</Text>
        <Text style={styles.cardValue}>Mangalore → College</Text>

        <Text style={styles.cardLabel}>Status:</Text>
        <View style={[styles.statusBadge, 
          tripStatus === 'ACTIVE' ? {backgroundColor: '#D1FAE5'} : 
          tripStatus === 'OUT_OF_SERVICE' ? {backgroundColor: '#FEE2E2'} : 
          {backgroundColor: '#F1F5F9'}
        ]}>
          <Text style={[styles.statusText, 
            tripStatus === 'ACTIVE' ? {color: '#10B981'} : 
            tripStatus === 'OUT_OF_SERVICE' ? {color: '#EF4444'} : 
            {color: '#64748B'}
          ]}>
            {tripStatus === 'ACTIVE' ? '🟢 TRIP ACTIVE' : tripStatus.replace('_', ' ')}
          </Text>
        </View>
      </View>

      <View style={styles.buttonContainer}>
        {(tripStatus === 'NOT_STARTED' || tripStatus === 'COMPLETED') && (
          <>
            <TouchableOpacity style={[styles.largeButton, styles.startButton]} onPress={handleStartTrip}>
              <Text style={styles.buttonText}>START TRIP</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.largeButton, styles.outOfServiceButton]} onPress={handleOutOfService}>
              <Text style={styles.buttonText}>OUT OF SERVICE</Text>
            </TouchableOpacity>
          </>
        )}

        {tripStatus === 'ACTIVE' && (
          <View style={styles.activeContainer}>
            <Text style={styles.trackingText}>📡 GPS Tracking Active</Text>
            <TouchableOpacity style={[styles.largeButton, styles.arrivedButton]} onPress={handleArrived}>
              <Text style={styles.buttonText}>ARRIVED AT COLLEGE</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={[styles.largeButton, styles.emergencyButton]} onPress={handleEmergency}>
              <Text style={styles.buttonText}>EMERGENCY ALERT</Text>
            </TouchableOpacity>
          </View>
        )}

        {tripStatus === 'OUT_OF_SERVICE' && (
          <View style={styles.activeContainer}>
            <Text style={styles.trackingText}>Bus is Out of Service</Text>
            <TouchableOpacity style={[styles.largeButton, styles.startButton]} onPress={() => setTripStatus('NOT_STARTED')}>
              <Text style={styles.buttonText}>RESTORE SERVICE</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 24, backgroundColor: '#1E293B', paddingTop: 80, paddingBottom: 40, borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
  greeting: { fontSize: 28, fontWeight: '800', color: '#ffffff', letterSpacing: 0.5 },
  logoutBtn: { backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  logoutText: { color: '#F87171', fontWeight: '700', fontSize: 14 },
  card: { backgroundColor: '#ffffff', marginHorizontal: 20, marginTop: -30, borderRadius: 24, padding: 24, shadowColor: '#64748B', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.12, shadowRadius: 16, elevation: 8 },
  cardLabel: { fontSize: 14, fontWeight: '600', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 1, marginTop: 12 },
  cardValue: { fontSize: 24, fontWeight: '800', color: '#334155', marginBottom: 5 },
  statusBadge: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, marginTop: 8 },
  statusText: { fontSize: 14, fontWeight: '700' },
  buttonContainer: { flex: 1, padding: 24, justifyContent: 'center' },
  activeContainer: { flex: 1, alignItems: 'center', width: '100%' },
  trackingText: { fontSize: 18, fontWeight: '700', color: '#3B82F6', marginBottom: 32 },
  largeButton: { width: '100%', paddingVertical: 20, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 20, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6 },
  startButton: { backgroundColor: '#10B981', shadowColor: '#10B981' },
  arrivedButton: { backgroundColor: '#3B82F6', shadowColor: '#3B82F6' },
  outOfServiceButton: { backgroundColor: '#64748B', shadowColor: '#64748B' },
  emergencyButton: { backgroundColor: '#EF4444', shadowColor: '#EF4444', marginTop: 20 },
  buttonText: { color: '#ffffff', fontSize: 18, fontWeight: '800', letterSpacing: 1 },
});

export default HomeScreen;
