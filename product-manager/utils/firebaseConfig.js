import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyByHRcBmPbCljRGCNFHawzOiOV51PVnqeg",
  authDomain: "shiftflow-38e85.firebaseapp.com",
  projectId: "shiftflow-38e85",
  storageBucket: "shiftflow-38e85.firebasestorage.app",
  messagingSenderId: "212777526556",
  appId: "1:212777526556:web:0da6cb5f37435bba7046d9",
  measurementId: "G-FRRZN6X50M"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export { app, auth, db };
