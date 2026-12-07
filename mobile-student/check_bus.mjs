import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyALyi_eyktbldjpzmNeSURRDAdP61xNsuU",
  authDomain: "college-bus-tracking-5c2fc.firebaseapp.com",
  projectId: "college-bus-tracking-5c2fc",
  storageBucket: "college-bus-tracking-5c2fc.firebasestorage.app",
  messagingSenderId: "18582755557",
  appId: "1:18582755557:web:fc43d7e521e02bb8201c0c"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function check() {
  const snap = await getDoc(doc(db, 'buses', 'BUS-05'));
  if (snap.exists()) {
    console.log('BUS-05 data:', JSON.stringify(snap.data(), null, 2));
  } else {
    console.log('BUS-05 does not exist in Firestore!');
  }
}

check().catch(console.error);
