import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Stack, Loader, Text } from '@mantine/core';
import type { ReactNode } from 'react';
import { useAuth } from '../contexts/authContextDef';

export function ProtectedRoute({ children }: { children?: ReactNode }) {
    const { isAuthenticated, loading } = useAuth();
    const location = useLocation();

    if (loading) {
        return (
            <Stack align="center" justify="center" style={{ minHeight: '100dvh' }} gap="xs">
                <Loader color="emerald" size="md" />
                <Text size="sm" c="dimmed">Verificando sessão...</Text>
            </Stack>
        );
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    return <>{children ?? <Outlet />}</>;
}

export function PublicOnlyRoute({ children }: { children?: ReactNode }) {
    const { isAuthenticated, loading } = useAuth();

    if (loading) {
        return (
            <Stack align="center" justify="center" style={{ minHeight: '100dvh' }} gap="xs">
                <Loader color="emerald" size="md" />
                <Text size="sm" c="dimmed">Carregando...</Text>
            </Stack>
        );
    }

    if (isAuthenticated) {
        return <Navigate to="/" replace />;
    }

    return <>{children ?? <Outlet />}</>;
}
