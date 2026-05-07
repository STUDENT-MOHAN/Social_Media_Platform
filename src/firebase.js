import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
// import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyAmLtD63JqtXpC1ykcsmvYLyNY25gQZr44",
  authDomain: "mediax-7be70.firebaseapp.com",
  projectId: "mediax-7be70",
  storageBucket: "mediax-7be70.firebasestorage.app",
  messagingSenderId: "828070516607",
  appId: "1:828070516607:web:8ff3eabfec430b35c76c4a",
  measurementId: "G-XHHK99XMQB"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
// const analytics = getAnalytics(app); // Optional for now

export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
