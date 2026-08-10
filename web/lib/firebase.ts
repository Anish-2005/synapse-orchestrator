"use client";

import { getAnalytics, isSupported } from "firebase/analytics";
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyAaNEI22-KG1ab3SRihPni9yxGxcHCFhGE",
  authDomain: "synapse-8ebfb.firebaseapp.com",
  projectId: "synapse-8ebfb",
  storageBucket: "synapse-8ebfb.firebasestorage.app",
  messagingSenderId: "513443214724",
  appId: "1:513443214724:web:72033cdfbae320513299d1",
  measurementId: "G-6DVLHFSR50",
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

if (typeof window !== "undefined") {
  isSupported().then((ok) => {
    if (ok) getAnalytics(app);
  });
}

export async function getIdToken(): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error("Not signed in");
  return user.getIdToken();
}
