import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
// @ts-ignore
import { initializeAuth, getReactNativePersistence } from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyALyi_eyktbldjpzmNeSURRDAdP61xNsuU",
  authDomain: "college-bus-tracking-5c2fc.firebaseapp.com",
  projectId: "college-bus-tracking-5c2fc",
  storageBucket: "college-bus-tracking-5c2fc.firebasestorage.app",
  messagingSenderId: "18582755557",
  appId: "1:18582755557:web:fc43d7e521e02bb8201c0c",
  measurementId: "G-8MQ9YMXG46"
};

// Initialize Firebase
export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});
