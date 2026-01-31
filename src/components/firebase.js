import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage"; // <-- Add this

const firebaseConfig = {
  apiKey: "AIzaSyDm53y0uB6wQ2mWKNl4a3xItmY2xxFsWLU",
  authDomain: "signup-2a72c.firebaseapp.com",
  projectId: "signup-2a72c",
  storageBucket: "signup-2a72c.appspot.com", // <-- corrected format
  messagingSenderId: "334280265195",
  appId: "1:334280265195:web:5728825641feaf10651dae",
  measurementId: "G-BC769KL8MX"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

// Exports
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app); // <-- Export storage
