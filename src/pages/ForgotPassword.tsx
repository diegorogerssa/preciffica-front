import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
    Alert,
    Anchor,
    Box,
    Button,
    Center,
    Group,
    Paper,
    Stack,
    Text,
    TextInput,
    ThemeIcon,
    Title,
} from '@mantine/core';
import { AlertCircle, ArrowLeft, CheckCircle2, ChefHat, Mail, Send } from 'lucide-react';
import { api } from '../services/api';

function ForgotPassword() {
    const [email, setEmail] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [sent, setSent] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError(null);

        const trimmed = email.trim();
        if (!trimmed || !trimmed.includes('@')) {
            setError('Informe um endereço de e-mail válido.');
            return;
        }

        setSubmitting(true);
        try {
            await api.forgotPassword(trimmed);
            setSent(true);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Não foi possível enviar o link de recuperação.');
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
                        Recuperar senha
                    </Title>
                    <Text size="sm" c="dimmed" ta="center">
                        Informe o e-mail da sua conta para receber o link de redefinição
                    </Text>
                </Stack>

                <Paper withBorder shadow="sm" radius="lg" p="xl" bg="white">
                    {sent ? (
                        <Stack gap="md" align="center">
                            <ThemeIcon size={56} radius="xl" color="emerald" variant="light">
                                <CheckCircle2 size={30} />
                            </ThemeIcon>
                            <Title order={4} ta="center">
                                Verifique sua caixa de entrada
                            </Title>
                            <Text size="sm" c="dimmed" ta="center">
                                Se o e-mail <strong>{email.trim()}</strong> estiver cadastrado, enviamos um link para redefinir sua senha (válido por 60 minutos). Confira também a pasta de Spam.
                            </Text>
                            <Button
                                component={Link}
                                to="/login"
                                color="emerald"
                                fullWidth
                                leftSection={<ArrowLeft size={16} />}
                                mt="xs"
                            >
                                Voltar para o login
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

                                <Button
                                    type="submit"
                                    color="emerald"
                                    fullWidth
                                    size="md"
                                    loading={submitting}
                                    leftSection={<Send size={16} />}
                                    mt="xs"
                                >
                                    Enviar link de recuperação
                                </Button>

                                <Group justify="center" mt="xs">
                                    <Anchor component={Link} to="/login" size="sm" c="dimmed">
                                        Voltar para o login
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

export default ForgotPassword;
