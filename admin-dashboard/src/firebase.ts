import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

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
export const analytics = getAnalytics(app);

// Initialize Firebase services
export const db = getFirestore(app);
export const auth = getAuth(app);
