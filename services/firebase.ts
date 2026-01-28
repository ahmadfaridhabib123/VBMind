import { initializeApp } from 'firebase/app';
import {
    getAuth,
    GoogleAuthProvider,
    signInWithPopup,
    signOut as firebaseSignOut,
    onAuthStateChanged,
    User
} from 'firebase/auth';
import {
    getFirestore,
    doc,
    setDoc,
    getDoc,
    collection,
    writeBatch,
    Timestamp
} from 'firebase/firestore';

// Firebase configuration - User needs to fill in their own config
const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
    appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

// Check if Firebase is configured
export const isFirebaseConfigured = (): boolean => {
    return !!(firebaseConfig.apiKey && firebaseConfig.projectId);
};

// Initialize Firebase only if configured
let app: ReturnType<typeof initializeApp> | null = null;
let auth: ReturnType<typeof getAuth> | null = null;
let db: ReturnType<typeof getFirestore> | null = null;

if (isFirebaseConfigured()) {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
}

const googleProvider = new GoogleAuthProvider();

// Auth functions
export const signInWithGoogle = async (): Promise<User | null> => {
    if (!auth) {
        console.error('Firebase not configured');
        return null;
    }
    try {
        const result = await signInWithPopup(auth, googleProvider);
        return result.user;
    } catch (error) {
        console.error('Google sign-in error:', error);
        throw error;
    }
};

export const signOut = async (): Promise<void> => {
    if (!auth) return;
    await firebaseSignOut(auth);
};

export const getCurrentUser = (): User | null => {
    return auth?.currentUser || null;
};

export const onAuthChange = (callback: (user: User | null) => void): (() => void) => {
    if (!auth) {
        callback(null);
        return () => { };
    }
    return onAuthStateChanged(auth, callback);
};

// Firestore sync functions
export interface SyncData {
    notes: any[];
    cards: any[];
    stats: any;
    monthlyProgress: any;
    categories: string[];
    tags: string[];
    lastSyncAt: number;
}

export const syncToCloud = async (userId: string, data: SyncData): Promise<void> => {
    if (!db) throw new Error('Firebase not configured');

    const userDocRef = doc(db, 'users', userId);
    await setDoc(userDocRef, {
        ...data,
        lastSyncAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
    }, { merge: true });
};

export const syncFromCloud = async (userId: string): Promise<SyncData | null> => {
    if (!db) throw new Error('Firebase not configured');

    const userDocRef = doc(db, 'users', userId);
    const docSnap = await getDoc(userDocRef);

    if (docSnap.exists()) {
        const data = docSnap.data();
        return {
            notes: data.notes || [],
            cards: data.cards || [],
            stats: data.stats || null,
            monthlyProgress: data.monthlyProgress || null,
            categories: data.categories || [],
            tags: data.tags || [],
            lastSyncAt: data.lastSyncAt?.toMillis?.() || Date.now(),
        };
    }

    return null;
};

export const getLastSyncTime = async (userId: string): Promise<Date | null> => {
    if (!db) return null;

    const userDocRef = doc(db, 'users', userId);
    const docSnap = await getDoc(userDocRef);

    if (docSnap.exists()) {
        const data = docSnap.data();
        return data.lastSyncAt?.toDate?.() || null;
    }

    return null;
};

export { auth, db };
