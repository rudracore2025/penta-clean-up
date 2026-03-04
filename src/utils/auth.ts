import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  User,
} from 'firebase/auth';
import { firebaseAuth } from './firebase';

export interface AuthUser {
  id: string;
  email: string;
  name?: string;
}

function mapUser(user: User): AuthUser {
  return {
    id: user.uid,
    email: user.email || '',
    name: user.displayName || undefined,
  };
}

export const auth = {
  signIn: async (email: string, password: string): Promise<{ user: AuthUser; token: string } | null> => {
    try {
      const credential = await signInWithEmailAndPassword(firebaseAuth, email, password);
      const token = await credential.user.getIdToken();
      return {
        user: mapUser(credential.user),
        token,
      };
    } catch (error) {
      console.error('Sign in failed:', error);
      throw error;
    }
  },

  signOut: async (): Promise<void> => {
    await firebaseSignOut(firebaseAuth);
  },

  getSession: async (): Promise<AuthUser | null> => {
    const existingUser = firebaseAuth.currentUser;
    if (existingUser) return mapUser(existingUser);

    return new Promise<AuthUser | null>((resolve) => {
      const unsubscribe = onAuthStateChanged(firebaseAuth, (user) => {
        unsubscribe();
        resolve(user ? mapUser(user) : null);
      });
    });
  },

  isAuthenticated: async (): Promise<boolean> => {
    const user = await auth.getSession();
    return !!user;
  },
};
