import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  ActivityIndicator, 
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth, db } from '../firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';

import { useAuth } from '../context/AuthContext';

const LoginScreen = ({ navigation }: any) => {
  const { login } = useAuth();
  const [selectedRole, setSelectedRole] = useState<'student' | 'driver'>('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const routeUserByRole = async (uid: string, userEmail: string, forcedRole?: 'student' | 'driver') => {
    try {
      const userDoc = await getDoc(doc(db, 'users', uid));
      let role: 'student' | 'driver' = forcedRole || selectedRole;
      let name = userEmail.split('@')[0];
      let assignedBusId = undefined;

      if (userDoc.exists()) {
        const data = userDoc.data();
        if (data.role === 'driver') role = 'driver';
        else if (data.role === 'student') role = 'student';
        if (data.name) name = data.name;
        if (data.assignedBusId) assignedBusId = data.assignedBusId;
      } else {
        // Save initial user doc if missing
        await setDoc(doc(db, 'users', uid), {
          uid,
          email: userEmail,
          role,
          name,
          createdAt: new Date().toISOString()
        }, { merge: true });
      }

      await login({
        uid,
        email: userEmail,
        name,
        role,
        assignedBusId,
      });
    } catch (err: any) {
      console.warn('Error saving user session:', err);
      await login({
        uid,
        email: userEmail,
        name: userEmail.split('@')[0],
        role: selectedRole,
      });
    }
  };

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Missing Fields', 'Please enter both your email address and password.');
      return;
    }

    const trimmedEmail = email.trim();
    setLoading(true);

    try {
      const userCredential = await signInWithEmailAndPassword(auth, trimmedEmail, password);
      await routeUserByRole(userCredential.user.uid, userCredential.user.email || trimmedEmail);
    } catch (error: any) {
      Alert.alert('Login Failed', error.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  // Quick 1-tap demo logins for viva / testing
  const handleQuickDemoLogin = async (role: 'student' | 'driver') => {
    const demoEmail = role === 'driver' ? 'driver.nitte@college.edu' : 'student.nitte@college.edu';
    const demoPass = 'nitte123';

    setLoading(true);
    try {
      let uid = '';
      try {
        const cred = await signInWithEmailAndPassword(auth, demoEmail, demoPass);
        uid = cred.user.uid;
      } catch (e) {
        // If demo user doesn't exist yet, auto-create it
        const cred = await createUserWithEmailAndPassword(auth, demoEmail, demoPass);
        uid = cred.user.uid;
      }

      await setDoc(doc(db, 'users', uid), {
        uid,
        email: demoEmail,
        name: role === 'driver' ? 'Ravi Kumar (Driver)' : 'Student User',
        role,
        assignedBusId: 'BUS-05',
        updatedAt: new Date().toISOString()
      }, { merge: true });

      await routeUserByRole(uid, demoEmail, role);
    } catch (err: any) {
      Alert.alert('Demo Login Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Branding */}
        <View style={styles.brandContainer}>
          <Text style={styles.collegeBadge}>NMAMIT NITTE</Text>
          <Text style={styles.title}>Campus Bus Tracker</Text>
          <Text style={styles.subtitle}>Unified Student & Driver Portal</Text>
        </View>

        {/* Role Selector Tabs */}
        <View style={styles.roleTabsContainer}>
          <TouchableOpacity 
            style={[styles.roleTab, selectedRole === 'student' && styles.roleTabActive]}
            onPress={() => setSelectedRole('student')}
          >
            <Text style={[styles.roleTabText, selectedRole === 'student' && styles.roleTabTextActive]}>
              🎓 Student
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.roleTab, selectedRole === 'driver' && styles.roleTabActive]}
            onPress={() => setSelectedRole('driver')}
          >
            <Text style={[styles.roleTabText, selectedRole === 'driver' && styles.roleTabTextActive]}>
              🚌 Driver
            </Text>
          </TouchableOpacity>
        </View>

        {/* Form */}
        <View style={styles.card}>
          <Text style={styles.cardHeader}>
            {selectedRole === 'driver' ? 'Driver Login' : 'Student Login'}
          </Text>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Email Address</Text>
            <TextInput
              style={styles.input}
              placeholder={selectedRole === 'driver' ? 'driver@college.edu' : 'student@college.edu'}
              placeholderTextColor="#94A3B8"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.passwordContainer}>
              <TextInput
                style={styles.passwordInput}
                placeholder="••••••••"
                placeholderTextColor="#94A3B8"
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
                <Text style={styles.eyeText}>{showPassword ? 'Hide' : 'Show'}</Text>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity 
            style={styles.loginButton} 
            onPress={handleLogin} 
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.loginButtonText}>
                LOGIN AS {selectedRole.toUpperCase()}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.linkButton} 
            onPress={() => navigation.navigate('Signup')}
          >
            <Text style={styles.linkText}>
              Don't have an account? <Text style={styles.linkTextBold}>Create Account</Text>
            </Text>
          </TouchableOpacity>
        </View>

        {/* Fast 1-Tap Demo Access */}
        <View style={styles.demoSection}>
          <Text style={styles.demoSectionTitle}>⚡ Quick 1-Tap Demo Logins</Text>
          <View style={styles.demoButtonsRow}>
            <TouchableOpacity 
              style={[styles.demoBtn, styles.demoBtnStudent]} 
              onPress={() => handleQuickDemoLogin('student')}
              disabled={loading}
            >
              <Text style={styles.demoBtnText}>🎓 Demo Student</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.demoBtn, styles.demoBtnDriver]} 
              onPress={() => handleQuickDemoLogin('driver')}
              disabled={loading}
            >
              <Text style={styles.demoBtnText}>🚌 Demo Driver</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  scrollContent: {
    padding: 24,
    paddingTop: 65,
    paddingBottom: 40,
  },
  brandContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  collegeBadge: {
    fontSize: 12,
    fontWeight: '800',
    color: '#38BDF8',
    letterSpacing: 2,
    marginBottom: 6,
  },
  title: {
    fontSize: 30,
    fontWeight: '900',
    color: '#F8FAFC',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: '#94A3B8',
    marginTop: 4,
  },
  roleTabsContainer: {
    flexDirection: 'row',
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 5,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  roleTab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 12,
  },
  roleTabActive: {
    backgroundColor: '#2563EB',
  },
  roleTabText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#94A3B8',
  },
  roleTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  card: {
    backgroundColor: '#1E293B',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: '#334155',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  cardHeader: {
    fontSize: 18,
    fontWeight: '800',
    color: '#F1F5F9',
    marginBottom: 20,
  },
  inputContainer: {
    marginBottom: 18,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94A3B8',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#334155',
    padding: 16,
    borderRadius: 14,
    fontSize: 15,
    color: '#F8FAFC',
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 14,
  },
  passwordInput: {
    flex: 1,
    padding: 16,
    fontSize: 15,
    color: '#F8FAFC',
  },
  eyeIcon: {
    padding: 16,
  },
  eyeText: {
    color: '#38BDF8',
    fontWeight: '700',
    fontSize: 13,
  },
  loginButton: {
    backgroundColor: '#2563EB',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 10,
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 6,
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  linkButton: {
    alignItems: 'center',
    marginTop: 18,
  },
  linkText: {
    color: '#94A3B8',
    fontSize: 14,
  },
  linkTextBold: {
    color: '#38BDF8',
    fontWeight: '700',
  },
  demoSection: {
    marginTop: 24,
    backgroundColor: '#1E293B',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#334155',
  },
  demoSectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#94A3B8',
    marginBottom: 12,
    textAlign: 'center',
  },
  demoButtonsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  demoBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoBtnStudent: {
    backgroundColor: '#1E3A8A',
    borderWidth: 1,
    borderColor: '#3B82F6',
  },
  demoBtnDriver: {
    backgroundColor: '#064E3B',
    borderWidth: 1,
    borderColor: '#10B981',
  },
  demoBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
});

export default LoginScreen;
