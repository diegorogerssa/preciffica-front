import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
    Box,
    Button,
    Center,
    Loader,
    Paper,
    Stack,
    Text,
    ThemeIcon,
    Title,
} from '@mantine/core';
import { AlertCircle, CheckCircle2, ChefHat } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../contexts/authContextDef';

function VerifyEmail() {
    const [searchParams] = useSearchParams();
    const { isAuthenticated, refreshUser } = useAuth();
    const token = searchParams.get('token') || '';

    const [status, setStatus] = useState<'loading' | 'success' | 'error'>(token ? 'loading' : 'error');
    const [message, setMessage] = useState(
        token ? 'Validando seu link de confirmação...' : 'Link de verificação inválido ou incompleto.'
    );

    useEffect(() => {
        if (!token) return;
        let active = true;

        const verify = async () => {
            try {
                const res = await api.verifyEmail(token);
                if (!active) return;
                if (res.isSuccess) {
                    setStatus('success');
                    setMessage(res.message || 'Seu e-mail foi confirmado com sucesso!');
                    if (isAuthenticated) {
                        await refreshUser();
                    }
                } else {
                    setStatus('error');
                    setMessage(res.message || 'Link inválido ou expirado.');
                }
            } catch (err) {
                if (!active) return;
                setStatus('error');
                setMessage(err instanceof Error ? err.message : 'Link inválido ou expirado.');
            }
        };

        verify();
        return () => {
            active = false;
        };
    }, [token, isAuthenticated, refreshUser]);

    return (
        <Center mih="100dvh" p="md" bg="gray.0">
            <Box w="100%" maw={420}>
                <Stack align="center" gap={6} mb="lg">
                    <ThemeIcon size={52} radius="xl" color="emerald" variant="light">
                        <ChefHat size={28} />
                    </ThemeIcon>
                    <Title order={2} ta="center">
                        Preciffica
                    </Title>
                </Stack>

                <Paper withBorder shadow="sm" radius="lg" p="xl" bg="white">
                    <Stack align="center" gap="md">
                        {status === 'loading' && (
                            <>
                                <Loader color="emerald" size="md" />
                                <Text size="sm" c="dimmed" ta="center">
                                    {message}
                                </Text>
                            </>
                        )}

                        {status === 'success' && (
                            <>
                                <ThemeIcon size={56} radius="xl" color="emerald" variant="light">
                                    <CheckCircle2 size={30} />
                                </ThemeIcon>
                                <Title order={4} ta="center">
                                    E-mail confirmado!
                                </Title>
                                <Text size="sm" c="dimmed" ta="center">
                                    {message}
                                </Text>
                                <Button
                                    component={Link}
                                    to={isAuthenticated ? '/' : '/login'}
                                    color="emerald"
                                    fullWidth
                                    mt="xs"
                                >
                                    {isAuthenticated ? 'Voltar para o aplicativo' : 'Fazer login'}
                                </Button>
                            </>
                        )}

                        {status === 'error' && (
                            <>
                                <ThemeIcon size={56} radius="xl" color="red" variant="light">
                                    <AlertCircle size={30} />
                                </ThemeIcon>
                                <Title order={4} ta="center">
                                    Link inválido ou expirado
                                </Title>
                                <Text size="sm" c="dimmed" ta="center">
                                    {message}
                                </Text>
                                <Button
                                    component={Link}
                                    to={isAuthenticated ? '/' : '/login'}
                                    color="emerald"
                                    variant="light"
                                    fullWidth
                                    mt="xs"
                                >
                                    {isAuthenticated ? 'Ir para o app e reenviar e-mail' : 'Ir para o login'}
                                </Button>
                            </>
                        )}
                    </Stack>
                </Paper>
            </Box>
        </Center>
    );
}

export default VerifyEmail;
