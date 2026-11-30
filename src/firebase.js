// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDr2kZsS_kMqXYVGT4blszCQrFXknkLgYg",
  authDomain: "decemberverse-99f38.firebaseapp.com",
  projectId: "decemberverse-99f38",
  storageBucket: "decemberverse-99f38.firebasestorage.app",
  messagingSenderId: "922747008851",
  appId: "1:922747008851:web:9a25cab41596c21e0393a6",
  measurementId: "G-5Y0P3E1DL9"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
