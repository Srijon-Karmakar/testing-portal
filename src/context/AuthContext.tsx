import React, { createContext, useContext, useState, useCallback } from 'react';

// ─── Types ────────────────────────────────────────────────────────────────────
export type Role = 'admin' | 'student';

export interface StoredUser {
    id: string;
    name: string;
    email: string;
    passwordHash: string; // simple base64 "hash" for demo
    role: Role;
    createdAt: string;
}

export interface AuthUser {
    id: string;
    name: string;
    email: string;
    role: Role;
}

interface AuthResult {
    success: boolean;
    error?: string;
}

interface AuthContextValue {
    user: AuthUser | null;
    isAuthenticated: boolean;
    login: (email: string, password: string, role: Role) => AuthResult;
    signup: (name: string, email: string, password: string, role: Role) => AuthResult;
    logout: () => void;
}

// ─── Storage keys ─────────────────────────────────────────────────────────────
const USERS_KEY = 'etester-users';
const SESSION_KEY = 'etester-session';

// ─── Helpers ──────────────────────────────────────────────────────────────────
const encode = (str: string) => btoa(str);          // trivial "hash" – fine for demo
const getUsers = (): StoredUser[] => {
    try { return JSON.parse(localStorage.getItem(USERS_KEY) ?? '[]'); }
    catch { return []; }
};
const saveUsers = (users: StoredUser[]) =>
    localStorage.setItem(USERS_KEY, JSON.stringify(users));

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

// ─── Seed a default admin so the app works out-of-the-box ────────────────────
const seedAdmin = () => {
    const users = getUsers();
    if (users.some(u => u.role === 'admin')) return;
    const admin: StoredUser = {
        id: uid(), name: 'Admin', email: 'admin@etester.com',
        passwordHash: encode('admin123'), role: 'admin', createdAt: new Date().toISOString(),
    };
    saveUsers([...users, admin]);
};
seedAdmin();

// ─── Context ──────────────────────────────────────────────────────────────────
const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<AuthUser | null>(() => {
        try { return JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null'); }
        catch { return null; }
    });

    const login = useCallback((email: string, password: string, role: Role): AuthResult => {
        const users = getUsers();
        const found = users.find(
            u => u.email.toLowerCase() === email.toLowerCase() &&
                u.passwordHash === encode(password) &&
                u.role === role,
        );
        if (!found) return { success: false, error: 'Invalid email, password or role.' };
        const session: AuthUser = { id: found.id, name: found.name, email: found.email, role: found.role };
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
        setUser(session);
        return { success: true };
    }, []);

    const signup = useCallback((name: string, email: string, password: string, role: Role): AuthResult => {
        const users = getUsers();
        if (users.some(u => u.email.toLowerCase() === email.toLowerCase() && u.role === role))
            return { success: false, error: 'An account with this email already exists for this role.' };
        if (password.length < 6)
            return { success: false, error: 'Password must be at least 6 characters.' };
        const newUser: StoredUser = {
            id: uid(), name: name.trim(), email: email.trim().toLowerCase(),
            passwordHash: encode(password), role, createdAt: new Date().toISOString(),
        };
        saveUsers([...users, newUser]);
        const session: AuthUser = { id: newUser.id, name: newUser.name, email: newUser.email, role };
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
        setUser(session);
        return { success: true };
    }, []);

    const logout = useCallback(() => {
        localStorage.removeItem(SESSION_KEY);
        setUser(null);
    }, []);

    return (
        <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, signup, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used within AuthProvider');
    return ctx;
};
