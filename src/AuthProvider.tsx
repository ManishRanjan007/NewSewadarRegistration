import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { AuthContext, DEFAULT_ADMIN, hashPassword, newUser, SESSION_KEY } from './auth';
import { repo } from './data';
import type { User } from './types';

let seeding: Promise<User[]> | undefined;

/** Accounts can only be created by admins, so make sure an admin exists on a fresh device. */
function loadUsers(): Promise<User[]> {
  seeding ??= (async () => {
    if (!(await repo.listUsers()).length) {
      await repo.saveUser(newUser(DEFAULT_ADMIN.username, DEFAULT_ADMIN.displayName, DEFAULT_ADMIN.password, 'admin'));
    }
    return repo.listUsers();
  })().finally(() => (seeding = undefined));
  return seeding;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>();

  useEffect(() => {
    loadUsers().then((users) => {
      const id = Number(localStorage.getItem(SESSION_KEY));
      setUser(users.find((u) => u.id === id && u.active) ?? null);
    });
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const u = await repo.findUser(username);
    if (!u || u.passwordHash !== hashPassword(password, u.salt)) return 'Invalid username or password';
    if (!u.active) return 'This account is disabled. Contact an admin.';
    localStorage.setItem(SESSION_KEY, String(u.id));
    setUser(u);
    return null;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(SESSION_KEY);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isAdmin: user?.role === 'admin', login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
