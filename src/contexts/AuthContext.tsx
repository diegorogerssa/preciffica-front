import { useState, useEffect, useCallback, type ReactNode } from 'react';
import { notifications } from '@mantine/notifications';
import {
    api,
    type AuthUser,
    getStoredAccessToken,
    getStoredRefreshToken,
    setStoredTokens,
    clearStoredTokens,
    AUTH_EXPIRED_EVENT,
} from '../services/api';
import { AuthContext } from './authContextDef';

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;

        const bootstrap = async () => {
            const access = getStoredAccessToken();
            const refresh = getStoredRefreshToken();

            if (!access && !refresh) {
                if (active) setLoading(false);
                return;
            }

            try {
                const res = await api.getMe();
                if (active && res.isSuccess && res.data) {
                    setUser(res.data);
                } else if (active) {
                    clearStoredTokens();
                    setUser(null);
                }
            } catch {
                if (active) {
                    clearStoredTokens();
                    setUser(null);
                }
            } finally {
                if (active) setLoading(false);
            }
        };

        bootstrap();

        const handleExpired = () => {
            setUser(null);
            notifications.show({
                title: 'Sessão expirada',
                message: 'Sua sessão expirou. Faça login novamente.',
                color: 'yellow',
            });
        };

        window.addEventListener(AUTH_EXPIRED_EVENT, handleExpired);
        return () => {
            active = false;
            window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpired);
        };
    }, []);

    const login = useCallback(async (identifier: string, password: string) => {
        const res = await api.login({ identifier, password });
        if (res.isSuccess && res.data) {
            setStoredTokens(res.data.accessToken, res.data.refreshToken);
            setUser(res.data.user);
        }
    }, []);

    const register = useCallback(async (username: string, email: string, password: string) => {
        const res = await api.register({ username, email, password });
        if (res.isSuccess && res.data) {
            setStoredTokens(res.data.accessToken, res.data.refreshToken);
            setUser(res.data.user);
        }
    }, []);

    const logout = useCallback(async () => {
        const refresh = getStoredRefreshToken();
        try {
            if (refresh) {
                await api.logout(refresh);
            }
        } catch {
            // Ignore network errors during logout
        } finally {
            clearStoredTokens();
            setUser(null);
        }
    }, []);

    const refreshUser = useCallback(async () => {
        try {
            const res = await api.getMe();
            if (res.isSuccess && res.data) {
                setUser(res.data);
            }
        } catch {
            // Keep existing session state on transient network failure
        }
    }, []);

    const updateUserState = useCallback((updated: AuthUser) => {
        setUser(updated);
    }, []);

    return (
        <AuthContext.Provider
            value={{
                user,
                isAuthenticated: !!user,
                loading,
                login,
                register,
                logout,
                refreshUser,
                updateUserState,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}
