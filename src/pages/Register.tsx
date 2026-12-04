import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
import { AlertCircle, ChefHat, Lock, Mail, User, UserPlus } from 'lucide-react';
import { useAuth } from '../contexts/authContextDef';

const USERNAME_REGEX = /^[a-zA-Z0-9._-]{3,50}$/;

function Register() {
    const { register } = useAuth();
    const navigate = useNavigate();

    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError(null);

        const trimmedUser = username.trim();
        const trimmedEmail = email.trim();

        if (!USERNAME_REGEX.test(trimmedUser)) {
            setError('Nome de usuário deve ter entre 3 e 50 caracteres (letras, números, ".", "_" ou "-").');
            return;
        }
        if (!trimmedEmail || !trimmedEmail.includes('@')) {
            setError('Informe um endereço de e-mail válido.');
            return;
        }
        if (password.length < 6) {
            setError('A senha deve ter pelo menos 6 caracteres.');
            return;
        }
        if (password !== confirmPassword) {
            setError('As senhas não conferem.');
            return;
        }

        setSubmitting(true);
        try {
            await register(trimmedUser, trimmedEmail, password);
            navigate('/', { replace: true });
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Não foi possível criar a conta.');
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
                        Criar conta no Preciffica
                    </Title>
                    <Text size="sm" c="dimmed" ta="center">
                        Organize seus insumos, receitas, custos e pedidos em um só lugar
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
                                label="Nome de usuário"
                                placeholder="ex: maria_confeitaria"
                                description="3 a 50 caracteres (letras, números, ponto, underline ou hífen)"
                                leftSection={<User size={16} />}
                                value={username}
                                onChange={(e) => setUsername(e.currentTarget.value)}
                                autoComplete="username"
                                required
                                disabled={submitting}
                            />

                            <TextInput
                                label="E-mail"
                                type="email"
                                placeholder="voce@exemplo.com"
                                leftSection={<Mail size={16} />}
                                value={email}
                                onChange={(e) => setEmail(e.currentTarget.value)}
                                autoComplete="email"
                                required
                                disabled={submitting}
                            />

                            <PasswordInput
                                label="Senha"
                                placeholder="Mínimo 6 caracteres"
                                leftSection={<Lock size={16} />}
                                value={password}
                                onChange={(e) => setPassword(e.currentTarget.value)}
                                autoComplete="new-password"
                                required
                                disabled={submitting}
                            />

                            <PasswordInput
                                label="Confirmar senha"
                                placeholder="Repita a senha"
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
                                leftSection={<UserPlus size={17} />}
                                mt="xs"
                            >
                                Criar conta
                            </Button>
                        </Stack>
                    </form>

                    <Divider label="ou" labelPosition="center" my="lg" />

                    <Group justify="center" gap={6}>
                        <Text size="sm" c="dimmed">
                            Já tem uma conta?
                        </Text>
                        <Anchor component={Link} to="/login" size="sm" fw={600} c="emerald.7">
                            Entrar
                        </Anchor>
                    </Group>
                </Paper>
            </Box>
        </Center>
    );
}

export default Register;
