// Firebase core
import { initializeApp } from "firebase/app";

// Firebase services you actually use
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

// OPTIONAL: Analytics (safe to keep)
import { getAnalytics } from "firebase/analytics";

// Your Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCEwpHbwR6HAMaZaTt7bJafFzbt83WwQ3g",
  authDomain: "agristoremanagement.firebaseapp.com",
  projectId: "agristoremanagement",
  storageBucket: "agristoremanagement.firebasestorage.app",
  messagingSenderId: "800118476614",
  appId: "1:800118476614:web:b718f7cc0876ed6f409f47",
  measurementId: "G-KDFEVFTJ2B"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize services
export const db = getFirestore(app);   // ✅ REQUIRED
export const auth = getAuth(app);       // ✅ REQUIRED (later)
export const analytics = getAnalytics(app); // optional
