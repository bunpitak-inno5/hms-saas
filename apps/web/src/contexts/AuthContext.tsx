import React, { createContext, useState, useEffect, ReactNode } from 'react';
import authService from '@/features/auth/Services/authService';
import { tokenStorage } from '../utils/tokenStorage';
import type { User, LoginRequest } from '../../../../packages/shared/src/types/auth.types';

interface AuthContextType {
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    login: (credentials: LoginRequest) => Promise<void>;
    logout: () => void;
    refreshUser: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
    children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    // Initialize auth state on mount
    useEffect(() => {
        const initAuth = () => {
            const storedUser = tokenStorage.getUser();
            const hasToken = tokenStorage.getAccessToken();

            if (storedUser && hasToken) {
                setUser(storedUser);
            }
            setIsLoading(false);
        };

        initAuth();
    }, []);

    const login = async (credentials: LoginRequest): Promise<void> => {
        try {
            await authService.login(credentials.email, credentials.password);
            setUser(authService.user);
        } catch (error) {
            // Clear any partial auth state
            tokenStorage.clearAll();
            setUser(null);
            throw error;
        }
    };

    const logout = (): void => {
        authService.logout();
        setUser(null);
    };

    const refreshUser = (): void => {
        const storedUser = tokenStorage.getUser();
        setUser(storedUser);
    };

    const value: AuthContextType = {
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        refreshUser,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};


