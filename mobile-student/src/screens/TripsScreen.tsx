import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const TripsScreen = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Trip History</Text>
      <Text style={styles.subtitle}>Your recent trips will appear here.</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f5f7fa',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginTop: 10,
  },
});

export default TripsScreen;
