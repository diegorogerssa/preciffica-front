import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
    Alert,
    Anchor,
    Box,
    Button,
    Center,
    Divider,
    Group,
    Paper,
    PasswordInput,
    Stack,
    Text,
    TextInput,
    ThemeIcon,
    Title,
} from '@mantine/core';
import { AlertCircle, ChefHat, Lock, LogIn, User } from 'lucide-react';
import { useAuth } from '../contexts/authContextDef';

function Login() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/';

    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!identifier.trim() || !password) {
            setError('Informe seu usuário ou e-mail e sua senha.');
            return;
        }

        setSubmitting(true);
        try {
            await login(identifier.trim(), password);
            navigate(from, { replace: true });
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Não foi possível fazer login.');
        } finally {
            setSubmitting(false);
        }
    };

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
                    <Text size="sm" c="dimmed" ta="center">
                        Entre na sua conta para gerenciar receitas e pedidos
                    </Text>
                </Stack>

                <Paper withBorder shadow="sm" radius="lg" p="xl" bg="white">
                    <form onSubmit={handleSubmit}>
                        <Stack gap="md">
                            {error && (
                                <Alert color="red" icon={<AlertCircle size={16} />} variant="light">
                                    {error}
                                </Alert>
                            )}

                            <TextInput
                                label="Usuário ou e-mail"
                                placeholder="seu_usuario ou voce@exemplo.com"
                                leftSection={<User size={16} />}
                                value={identifier}
                                onChange={(e) => setIdentifier(e.currentTarget.value)}
                                autoComplete="username"
                                required
                                disabled={submitting}
                            />

                            <PasswordInput
                                label="Senha"
                                placeholder="Sua senha"
                                leftSection={<Lock size={16} />}
                                value={password}
                                onChange={(e) => setPassword(e.currentTarget.value)}
                                autoComplete="current-password"
                                required
                                disabled={submitting}
                            />

                            <Group justify="flex-end" mt={-6}>
                                <Anchor component={Link} to="/forgot-password" size="xs" c="emerald.7" fw={500}>
                                    Esqueci minha senha
                                </Anchor>
                            </Group>

                            <Button
                                type="submit"
                                color="emerald"
                                fullWidth
                                size="md"
                                loading={submitting}
                                leftSection={<LogIn size={17} />}
                                mt="xs"
                            >
                                Entrar
                            </Button>
                        </Stack>
                    </form>

                    {/* Estrutura preparada para futuros provedores sociais (Google / Facebook) */}
                    <Divider label="ou" labelPosition="center" my="lg" />

                    <Group justify="center" gap={6}>
                        <Text size="sm" c="dimmed">
                            Ainda não tem conta?
                        </Text>
                        <Anchor component={Link} to="/register" size="sm" fw={600} c="emerald.7">
                            Criar conta
                        </Anchor>
                    </Group>
                </Paper>
            </Box>
        </Center>
    );
}

export default Login;
