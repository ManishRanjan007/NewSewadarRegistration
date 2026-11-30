import { sha256 } from 'js-sha256';
import { createContext, useContext } from 'react';
import type { Role, User } from './types';

export const SESSION_KEY = 'newSewadarRegistration.userId';

// Demo-only, client-side auth. Real security must be enforced by the server API after the demo.
export function hashPassword(password: string, salt: string): string {
  let h = `${salt}:${password}`;
  for (let i = 0; i < 1000; i++) h = sha256(h);
  return h;
}

export function newUser(username: string, displayName: string, password: string, role: Role): User {
  const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
  return { username, displayName, role, salt, passwordHash: hashPassword(password, salt), active: true, createdAt: new Date().toISOString() };
}

// Temporary demo account, created only when there are no users. Remove before going live.
export const DEFAULT_ADMIN = { username: 'admin', password: 'admin', displayName: 'Administrator' };

export interface AuthState {
  /** undefined while loading */
  user: User | null | undefined;
  isAdmin: boolean;
  login(username: string, password: string): Promise<string | null>;
  logout(): void;
}

export const AuthContext = createContext<AuthState | null>(null);

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

/** The signed-in user. Only use below the login gate. */
export function useCurrentUser(): User {
  const { user } = useAuth();
  if (!user) throw new Error('Not signed in');
  return user;
}
