import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth, db } from '../firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

export interface AuthUser {
  uid: string;
  email: string;
  name: string;
  role: 'student' | 'driver';
  assignedBusId?: string;
}

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  login: (userData: AuthUser) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  login: async () => {},
  logout: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;

    const restoreSession = async () => {
      try {
        // 1. Check local persistent AsyncStorage first
        const storedUser = await AsyncStorage.getItem('user');
        if (storedUser) {
          const parsedUser = JSON.parse(storedUser);
          if (isMounted) {
            setUser(parsedUser);
            setLoading(false);
          }
          return;
        }

        // 2. Also listen to Firebase Auth in case session exists in Firebase storage
        const unsub = onAuthStateChanged(auth, async (fbUser) => {
          if (!isMounted) return;

          if (fbUser) {
            try {
              const docSnap = await getDoc(doc(db, 'users', fbUser.uid));
              let role: 'student' | 'driver' = 'student';
              let name = fbUser.email?.split('@')[0] || 'User';
              let assignedBusId = undefined;

              if (docSnap.exists()) {
                const data = docSnap.data();
                if (data.role === 'driver') role = 'driver';
                if (data.name) name = data.name;
                if (data.assignedBusId) assignedBusId = data.assignedBusId;
              }

              const restoredUser: AuthUser = {
                uid: fbUser.uid,
                email: fbUser.email || '',
                name,
                role,
                assignedBusId,
              };

              await AsyncStorage.setItem('user', JSON.stringify(restoredUser));
              if (isMounted) {
                setUser(restoredUser);
              }
            } catch (err) {
              console.warn('Failed to fetch user doc during restore:', err);
            }
          } else {
            if (isMounted) {
              setUser(null);
            }
          }

          if (isMounted) {
            setLoading(false);
          }
        });

        return () => unsub();
      } catch (e) {
        console.warn('Error restoring auth session:', e);
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    restoreSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = async (userData: AuthUser) => {
    await AsyncStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.warn('Firebase signout error:', e);
    }
    await AsyncStorage.removeItem('user');
    await AsyncStorage.removeItem('token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
export default AuthContext;
