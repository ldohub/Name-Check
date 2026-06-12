import React, { createContext, useContext, useEffect, useState } from "react";
import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
  onAuthStateChanged,
} from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db, handleFirestoreError, OperationType } from "../firebase";
import { UserProfile, UserRole } from "../types";

interface AuthContextType {
  user: FirebaseUser | null;
  userProfile: UserProfile | null;
  loading: boolean;
  error: string | null;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const clearError = () => setError(null);

  const handleUserProfileSync = async (firebaseUser: FirebaseUser) => {
    const trimmedEmail = (firebaseUser.email || "").trim().toLowerCase();
    const domain = trimmedEmail.split("@")[1] || "";
    
    let role: UserRole = "blocked";
    if (trimmedEmail.endsWith("@bu.ac.th")) {
      role = "teacher";
    } else if (trimmedEmail.endsWith("@bumail.net")) {
      role = "student";
    }

    const userDocRef = doc(db, "users", firebaseUser.uid);
    try {
      const userDocSnap = await getDoc(userDocRef);
      let profileData: UserProfile;
      const isSessionUpdated = sessionStorage.getItem(`login_session_${firebaseUser.uid}`);

      if (userDocSnap.exists()) {
        const existingData = userDocSnap.data() as UserProfile;
        
        // If profile was not updated in this browser session, update lastLoginAt to reflect active session
        if (!isSessionUpdated) {
          const updatePayload: UserProfile = {
            uid: firebaseUser.uid,
            email: trimmedEmail,
            displayName: firebaseUser.displayName || "Unknown User",
            photoURL: firebaseUser.photoURL || null,
            role,
            domain,
            isActive: true,
            createdAt: existingData.createdAt, // Retain original creation time
            lastLoginAt: serverTimestamp() as any, // Cast to any to bypass local compile Type constraints
          };
          
          await setDoc(userDocRef, updatePayload);
          
          profileData = {
            ...updatePayload,
            createdAt: existingData.createdAt,
            lastLoginAt: new Date(), // Set local timestamp immediately for smoother UI reactivity
          };
          sessionStorage.setItem(`login_session_${firebaseUser.uid}`, "true");
        } else {
          profileData = existingData;
        }
      } else {
        // Create new user profile in Firestore
        const newPayload: UserProfile = {
          uid: firebaseUser.uid,
          email: trimmedEmail,
          displayName: firebaseUser.displayName || "Unknown User",
          photoURL: firebaseUser.photoURL || null,
          role,
          domain,
          isActive: true,
          createdAt: serverTimestamp() as any,
          lastLoginAt: serverTimestamp() as any,
        };

        await setDoc(userDocRef, newPayload);
        
        profileData = {
          ...newPayload,
          createdAt: new Date(),
          lastLoginAt: new Date(),
        };
        sessionStorage.setItem(`login_session_${firebaseUser.uid}`, "true");
      }

      setUserProfile(profileData);
    } catch (err: any) {
      console.error("Firestore user profile sync rejected: ", err);
      // Fallback local representation if writes fail due to database lock or temporary latency,
      // ensuring the user is still correctly directed depending on email domain validation
      const localFallback: UserProfile = {
        uid: firebaseUser.uid,
        email: trimmedEmail,
        displayName: firebaseUser.displayName || "Unknown User",
        photoURL: firebaseUser.photoURL || null,
        role,
        domain,
        isActive: true,
        createdAt: new Date(),
        lastLoginAt: new Date(),
      };
      setUserProfile(localFallback);
      
      // Still log failure using custom FireStore diagnostics helper
      try {
        handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}`);
      } catch (logErr) {
        // Suppress final error bubbling to keep the user from black-screening,
        // so they can safely see the fallback dashboard or access-denied state as requested
      }
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true);
      if (firebaseUser) {
        setUser(firebaseUser);
        try {
          await handleUserProfileSync(firebaseUser);
        } catch (err: any) {
          setError("ระบบไม่สามารถเชื่อมต่อข้อมูลโปรไฟล์ของคุณได้");
          setUserProfile(null);
        }
      } else {
        setUser(null);
        setUserProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const loginWithGoogle = async () => {
    setError(null);
    setLoading(true);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({
      prompt: "select_account",
    });

    try {
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      console.error("Google Authentication error: ", err);
      if (err.code !== "auth/popup-closed-by-user") {
        setError(err.message || "เข้าสู่ระบบล้มเหลว กรุณาลองใหม่อีกครั้ง");
      }
      setLoading(false);
    }
  };

  const logout = async () => {
    setError(null);
    setLoading(true);
    try {
      if (user) {
        sessionStorage.removeItem(`login_session_${user.uid}`);
      }
      await signOut(auth);
      setUser(null);
      setUserProfile(null);
    } catch (err: any) {
      console.error("Google sign out error: ", err);
      setError("ออกจากระบบล้มเหลว");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        loading,
        error,
        loginWithGoogle,
        logout,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
