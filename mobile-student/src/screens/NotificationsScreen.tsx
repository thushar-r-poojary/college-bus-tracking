import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import api from '../api/axios';
import { getSocket } from '../services/socket';

interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  type: string;
  createdAt: string;
}

const NotificationsScreen = () => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const res = await api.get('/notifications');
        setNotifications(res.data);
      } catch (err) {
        console.error('Error fetching notifications', err);
      } finally {
        setLoading(false);
      }
    };

    fetchNotifications();

    const socket = getSocket();
    if (socket) {
      socket.on('bus:emergency', (data: any) => {
        const newAlert = {
          _id: Date.now().toString(),
          title: '🚨 EMERGENCY ALERT',
          message: data.message || `Emergency triggered on ${data.busId}`,
          type: 'EMERGENCY',
          createdAt: new Date().toISOString()
        };
        setNotifications((prev) => [newAlert, ...prev]);
      });

      socket.on('bus:status', (data: any) => {
        const newNotification = {
          _id: Date.now().toString(),
          title: data.status === 'STARTED' ? '🚌 Bus Started' : '🛑 Bus Arrived/Ended',
          message: `Trip for ${data.busId} has ${data.status.toLowerCase()}.`,
          type: 'INFO',
          createdAt: new Date().toISOString()
        };
        setNotifications((prev) => [newNotification, ...prev]);
      });
    }

    return () => {
      if (socket) {
        socket.off('bus:emergency');
        socket.off('bus:status');
      }
    };
  }, []);

  const renderItem = ({ item }: { item: NotificationItem }) => (
    <View style={[styles.notificationCard, item.type === 'EMERGENCY' && styles.emergencyCard]}>
      <Text style={styles.notificationTitle}>{item.title}</Text>
      <Text style={styles.notificationText}>{item.message}</Text>
      <Text style={styles.timeText}>{new Date(item.createdAt).toLocaleString()}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Alerts & Notifications</Text>
      
      {loading ? (
        <ActivityIndicator size="large" color="#0066cc" />
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          ListEmptyComponent={<Text style={{textAlign: 'center', marginTop: 20, color: '#666'}}>No recent notifications</Text>}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f5f7fa',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
    marginTop: 40,
  },
  notificationCard: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    borderLeftWidth: 5,
    borderLeftColor: '#0066cc',
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  emergencyCard: {
    borderLeftColor: '#dc3545',
    backgroundColor: '#fff0f0',
  },
  notificationTitle: {
    fontWeight: 'bold',
    fontSize: 16,
    color: '#333',
    marginBottom: 5,
  },
  notificationText: {
    color: '#666',
    marginBottom: 8,
  },
  timeText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'right'
  }
});

export default NotificationsScreen;
