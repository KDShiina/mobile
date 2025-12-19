import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getAuth, initializeAuth, getReactNativePersistence } from 'firebase/auth';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: "AIzaSyApE4WDpCqQdWChTklk02sU8gFvOEDwegQ",
  authDomain: "apartment-management-sys-fc8fb.firebaseapp.com",
  projectId: "apartment-management-sys-fc8fb",
  // Nếu sau này dùng Firebase Storage SDK, bucket thường là *.appspot.com
  storageBucket: "apartment-management-sys-fc8fb.appspot.com",
  messagingSenderId: "282432545095",
  appId: "1:282432545095:web:d17e831042cca1ba3bac62",
  measurementId: "G-WEVFXS6G20",
};

// Khởi tạo Firebase
const app = initializeApp(firebaseConfig);

// Khởi tạo Firebase Auth với AsyncStorage persistence
const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(ReactNativeAsyncStorage),
});

// Khởi tạo Firestore và Storage
const db = getFirestore(app);
const storage = getStorage(app);

export { db, storage, auth };

