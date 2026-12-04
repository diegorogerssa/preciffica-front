import { useState, useEffect } from 'react';
import { Button, Card, Group, Stack, Text, ActionIcon, Modal, Box } from '@mantine/core';
import { Download, Share, PlusSquare, X, Smartphone } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const IOS_DISMISSED_KEY = 'preciffica_ios_install_dismissed';

function isIosDevice(): boolean {
    if (typeof window === 'undefined') return false;
    const ua = window.navigator.userAgent.toLowerCase();
    return /iphone|ipad|ipod/.test(ua);
}

function isRunningStandalone(): boolean {
    if (typeof window === 'undefined') return false;
    return (
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as Navigator & { standalone?: boolean }).standalone === true
    );
}

export function InstallAppButton({
    onInstalled,
    compact = false,
}: {
    onInstalled?: () => void;
    compact?: boolean;
}) {
    const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
    const [iosModalOpen, setIosModalOpen] = useState(false);
    const [isStandalone, setIsStandalone] = useState(isRunningStandalone);
    const [isIos] = useState(isIosDevice);

    useEffect(() => {
        const handleBeforeInstall = (e: Event) => {
            e.preventDefault();
            setDeferredPrompt(e as BeforeInstallPromptEvent);
        };

        const handleAppInstalled = () => {
            setDeferredPrompt(null);
            setIsStandalone(true);
            onInstalled?.();
        };

        window.addEventListener('beforeinstallprompt', handleBeforeInstall);
        window.addEventListener('appinstalled', handleAppInstalled);

        return () => {
            window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
            window.removeEventListener('appinstalled', handleAppInstalled);
        };
    }, [onInstalled]);

    if (isStandalone) return null;
    if (!deferredPrompt && !isIos) return null;

    const handleClick = async () => {
        if (deferredPrompt) {
            await deferredPrompt.prompt();
            const choice = await deferredPrompt.userChoice;
            if (choice.outcome === 'accepted') {
                setDeferredPrompt(null);
                onInstalled?.();
            }
        } else if (isIos) {
            setIosModalOpen(true);
        }
    };

    return (
        <>
            {compact ? (
                <ActionIcon
                    variant="light"
                    color="emerald"
                    size="lg"
                    aria-label="Instalar App"
                    onClick={handleClick}
                >
                    <Download size={18} />
                </ActionIcon>
            ) : (
                <Button
                    variant="light"
                    color="emerald"
                    fullWidth
                    size="xs"
                    leftSection={<Download size={15} />}
                    onClick={handleClick}
                >
                    Instalar App
                </Button>
            )}

            <Modal
                opened={iosModalOpen}
                onClose={() => setIosModalOpen(false)}
                title="Instalar no iPhone / iPad"
                centered
                size="sm"
            >
                <Stack gap="md">
                    <Text size="sm" c="dimmed">
                        Adicione o <strong>Preciffica</strong> à sua Tela de Início para usar em tela cheia como um aplicativo:
                    </Text>
                    <Stack gap="sm">
                        <Group gap="sm" wrap="nowrap" align="flex-start">
                            <Box
                                style={{
                                    width: 30,
                                    height: 30,
                                    borderRadius: 8,
                                    backgroundColor: '#ecfdf5',
                                    color: '#059669',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0,
                                }}
                            >
                                <Share size={15} />
                            </Box>
                            <Text size="sm">
                                1. No Safari, toque no botão <strong>Compartilhar</strong> na barra inferior.
                            </Text>
                        </Group>
                        <Group gap="sm" wrap="nowrap" align="flex-start">
                            <Box
                                style={{
                                    width: 30,
                                    height: 30,
                                    borderRadius: 8,
                                    backgroundColor: '#ecfdf5',
                                    color: '#059669',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    flexShrink: 0,
                                }}
                            >
                                <PlusSquare size={15} />
                            </Box>
                            <Text size="sm">
                                2. Role e toque em <strong>Adicionar à Tela de Início</strong>.
                            </Text>
                        </Group>
                    </Stack>
                    <Button fullWidth onClick={() => setIosModalOpen(false)}>
                        Entendi
                    </Button>
                </Stack>
            </Modal>
        </>
    );
}

export function IosInstallBanner() {
    const [visible, setVisible] = useState(() => {
        if (typeof window === 'undefined') return false;
        if (!isIosDevice() || isRunningStandalone()) return false;
        return localStorage.getItem(IOS_DISMISSED_KEY) !== '1';
    });

    if (!visible) return null;

    const handleDismiss = () => {
        localStorage.setItem(IOS_DISMISSED_KEY, '1');
        setVisible(false);
    };

    return (
        <Card
            withBorder
            radius="md"
            p="sm"
            mb="md"
            style={{ backgroundColor: '#ecfdf5', borderColor: '#a7f3d0' }}
        >
            <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
                <Group gap="sm" align="flex-start" wrap="nowrap">
                    <Smartphone size={18} color="#059669" style={{ marginTop: 2, flexShrink: 0 }} />
                    <Box>
                        <Text size="xs" fw={700} c="emerald.9">
                            Instale o Preciffica no seu iPhone
                        </Text>
                        <Text size="xs" c="emerald.8">
                            Toque em <strong>Compartilhar</strong> e depois em <strong>Adicionar à Tela de Início</strong> para abrir em tela cheia.
                        </Text>
                    </Box>
                </Group>
                <ActionIcon
                    variant="subtle"
                    color="emerald"
                    size="sm"
                    aria-label="Fechar aviso"
                    onClick={handleDismiss}
                >
                    <X size={14} />
                </ActionIcon>
            </Group>
        </Card>
    );
}
