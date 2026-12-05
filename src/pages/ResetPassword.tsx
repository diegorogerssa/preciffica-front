import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
    Alert,
    Anchor,
    Box,
    Button,
    Center,
    Group,
    Paper,
    PasswordInput,
    Stack,
    Text,
    ThemeIcon,
    Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { AlertCircle, ChefHat, KeyRound, Lock } from 'lucide-react';
import { api } from '../services/api';

function ResetPassword() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const token = searchParams.get('token') || '';

    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!token) {
            setError('Link de recuperação inválido. Solicite um novo link.');
            return;
        }
        if (newPassword.length < 6) {
            setError('A nova senha deve ter pelo menos 6 caracteres.');
            return;
        }
        if (newPassword !== confirmPassword) {
            setError('As senhas não conferem.');
            return;
        }

        setSubmitting(true);
        try {
            const res = await api.resetPassword(token, newPassword);
            if (res.isSuccess) {
                notifications.show({
                    title: 'Senha redefinida',
                    message: 'Sua senha foi atualizada! Faça login com sua nova senha.',
                    color: 'emerald',
                });
                navigate('/login', { replace: true });
            } else {
                setError(res.message || 'Não foi possível redefinir a senha.');
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Link inválido ou expirado.');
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
                        Nova senha
                    </Title>
                    <Text size="sm" c="dimmed" ta="center">
                        Escolha uma nova senha para acessar sua conta
                    </Text>
                </Stack>

                <Paper withBorder shadow="sm" radius="lg" p="xl" bg="white">
                    {!token ? (
                        <Stack gap="md" align="center">
                            <Alert color="red" icon={<AlertCircle size={16} />} variant="light" w="100%">
                                Link de recuperação inválido ou incompleto.
                            </Alert>
                            <Button component={Link} to="/forgot-password" color="emerald" fullWidth>
                                Solicitar novo link
                            </Button>
                        </Stack>
                    ) : (
                        <form onSubmit={handleSubmit}>
                            <Stack gap="md">
                                {error && (
                                    <Alert color="red" icon={<AlertCircle size={16} />} variant="light">
                                        {error}
                                    </Alert>
                                )}

                                <PasswordInput
                                    label="Nova senha"
                                    placeholder="Mínimo 6 caracteres"
                                    leftSection={<Lock size={16} />}
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.currentTarget.value)}
                                    autoComplete="new-password"
                                    required
                                    disabled={submitting}
                                />

                                <PasswordInput
                                    label="Confirmar nova senha"
                                    placeholder="Repita a nova senha"
                                    leftSection={<Lock size={16} />}
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.currentTarget.value)}
                                    autoComplete="new-password"
                                    required
                                    disabled={submitting}
                                />

                                <Button
                                    type="submit"
                                    color="emerald"
                                    fullWidth
                                    size="md"
                                    loading={submitting}
                                    leftSection={<KeyRound size={16} />}
                                    mt="xs"
                                >
                                    Salvar nova senha
                                </Button>

                                <Group justify="center" mt="xs">
                                    <Anchor component={Link} to="/forgot-password" size="xs" c="dimmed">
                                        Link expirado? Solicitar outro
                                    </Anchor>
                                </Group>
                            </Stack>
                        </form>
                    )}
                </Paper>
            </Box>
        </Center>
    );
}

export default ResetPassword;
