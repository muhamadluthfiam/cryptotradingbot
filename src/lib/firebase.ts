import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyDERYmGCdP9RgBt0AFhwLKvP_5dPiY36Yk",
  authDomain: "cryptotradingbot-e7171.firebaseapp.com",
  projectId: "cryptotradingbot-e7171",
  storageBucket: "cryptotradingbot-e7171.firebasestorage.app",
  messagingSenderId: "1018150302940",
  appId: "1:1018150302940:web:e44168e93d066035d5f019",
  measurementId: "G-LK33WWG983"
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

// Initialize analytics only in browser environment
export const analytics = typeof window !== 'undefined' ? getAnalytics(app) : null;
