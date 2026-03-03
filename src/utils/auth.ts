import { clearAuthToken, getAuthToken, request, setAuthToken } from './backend';

export interface AuthUser {
  id: string;
  email: string;
  name?: string;
}

interface LoginResponse {
  token: string;
  user: AuthUser;
}

export const auth = {
  signIn: async (email: string, password: string): Promise<{ user: AuthUser; token: string } | null> => {
    try {
      const data = await request<LoginResponse>('/auth/login', {
        method: 'POST',
        body: { email, password },
        token: null,
      });

      setAuthToken(data.token);
      return {
        user: data.user,
        token: data.token,
      };
    } catch (error) {
      console.error('Sign in failed:', error);
      throw error;
    }
  },

  signOut: async (): Promise<void> => {
    try {
      await request<void>('/auth/logout', { method: 'POST' });
    } catch {
      // ignore network/logout failures and clear token locally
    } finally {
      clearAuthToken();
    }
  },

  getSession: async (): Promise<AuthUser | null> => {
    try {
      const token = getAuthToken();
      if (!token) return null;
      return await request<AuthUser>('/auth/session');
    } catch (error) {
      console.error('Get session error:', error);
      clearAuthToken();
      return null;
    }
  },

  isAuthenticated: async (): Promise<boolean> => {
    const user = await auth.getSession();
    return !!user;
  },
};
