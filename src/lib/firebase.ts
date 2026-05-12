import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut, User as FirebaseUser } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer, collection, query, where, getDocs, setDoc, updateDoc, onSnapshot, serverTimestamp, orderBy, limit, addDoc } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Error handler as per integration guidelines
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Connection check
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if(error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration.");
    }
  }
}
testConnection();

// Types derived from blueprint
export interface UserProfile {
  uid: string;
  username: string;
  email: string;
  photoURL?: string;
  streakCount: number;
  xp: number;
  lastWorkoutDate?: any;
  totalRepsWeek: number;
  totalWorkouts: number;
  createdAt: any;
  updatedAt: any;
}

export interface WorkoutSet {
  reps: number;
  weight?: number;
  duration?: number;
  rpe?: number;
}

export interface Exercise {
  name: string;
  sets: WorkoutSet[];
}

export interface WorkoutRecord {
  id?: string;
  userId: string;
  timestamp: any;
  exercises: Exercise[];
  notes?: string;
}

export interface PersonalRecord {
  userId: string;
  exerciseName: string;
  value: number;
  unit: string;
  date: any;
  workoutId: string;
}

export interface LeaderboardEntry {
  userId: string;
  username: string;
  photoURL?: string;
  streakCount: number;
  totalRepsWeek: number;
  xp: number;
  topExercise?: string;
  topValue?: number;
}
