import React, { createContext, useContext, useEffect, useState } from 'react';
import { User as FirebaseUser, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { doc, onSnapshot, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, googleProvider, UserProfile, OperationType, handleFirestoreError } from './lib/firebase';

interface AuthContextType {
  user: FirebaseUser | null;
  profile: UserProfile | null;
  loading: boolean;
  signIn: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeProfile: (() => void) | undefined;

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      
      if (unsubscribeProfile) {
        unsubscribeProfile();
        unsubscribeProfile = undefined;
      }

      if (user) {
        const userDocRef = doc(db, 'users', user.uid);
        
        unsubscribeProfile = onSnapshot(userDocRef, async (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data() as UserProfile;
            
            // Auto-reset streak if missed a calendar day
            const lastWorkoutDate = data.lastWorkoutDate ? (data.lastWorkoutDate as any).toDate() : null;
            
            if (lastWorkoutDate && data.streakCount > 0) {
              const now = new Date();
              const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
              const lastWorkoutMidnight = new Date(lastWorkoutDate.getFullYear(), lastWorkoutDate.getMonth(), lastWorkoutDate.getDate()).getTime();
              const oneDayMs = 24 * 60 * 60 * 1000;

              // If today is more than 1 day after the last workout day, streak is lost.
              // Example: Last workout Monday. Tuesday is the "grace day". If it's now Wednesday, streak = 0.
              if (todayMidnight > (lastWorkoutMidnight + oneDayMs)) {
                console.log(`[Streak] Resetting streak. Last workout: ${lastWorkoutDate.toDateString()}, Today: ${now.toDateString()}`);
                try {
                  await updateDoc(userDocRef, { 
                    streakCount: 0,
                    updatedAt: serverTimestamp() 
                  });
                  // Sync to leaderboard
                  const lbRef = doc(db, 'leaderboards/global/entries', user.uid);
                  await setDoc(lbRef, { streakCount: 0 }, { merge: true });
                } catch (e) {
                  console.error("Auto streak reset failed:", e);
                }
              }
            }
            
            setProfile(data);
          } else {
            // Create initial profile if it doesn't exist
            const newProfile: UserProfile = {
              uid: user.uid,
              username: user.displayName || 'Athlete',
              email: user.email || '',
              photoURL: user.photoURL || undefined,
              streakCount: 0,
              xp: 0,
              totalRepsWeek: 0,
              totalWorkouts: 0,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            try {
              await setDoc(userDocRef, newProfile);
              // onSnapshot will trigger next with the new data
            } catch (error) {
              console.error("Error creating profile:", error);
            }
          }
          setLoading(false);
        }, (error) => {
          console.error("Profile snapshot error:", error);
          setLoading(false);
        });
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeProfile) unsubscribeProfile();
    };
  }, []);

  const signIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'auth/signin');
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout error", error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, signIn, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
