import { useCallback, useEffect, useState } from 'react';
import {
    Badge,
    Box,
    Button,
    Group,
    Paper,
    Portal,
    Progress,
    Stack,
    Text,
    ThemeIcon,
    Title,
    UnstyledButton,
} from '@mantine/core';
import {
    ArrowLeft,
    ArrowRight,
    Check,
    ChefHat,
    FileSpreadsheet,
    HelpCircle,
    LayoutDashboard,
    Package,
    Settings,
    ShoppingCart,
    Sparkles,
    Store,
    Users,
    X,
} from 'lucide-react';
import { useAuth } from '../contexts/authContextDef';
import { api } from '../services/api';
import { TOUR_START_EVENT } from '../utils/onboardingTour';

interface TourStepConfig {
    id: string;
    targetSelector?: string;
    title: string;
    description: string;
    tip?: string;
    icon: typeof ChefHat;
}

const TOUR_STEPS: TourStepConfig[] = [
    {
        id: 'welcome',
        title: 'Bem-vindo ao Preciffica!',
        description:
            'Preparamos um tour rápido e prático para você dominar o sistema em menos de 1 minuto. O fluxo ideal segue a ordem: Ingredientes → Receitas → Pedidos → Vitrine.',
        tip: 'Você pode pular agora e rever este guia a qualquer momento.',
        icon: Sparkles,
    },
    {
        id: 'dashboard',
        targetSelector: '[data-tour="nav-dashboard"]',
        title: 'Dashboard Financeiro',
        description:
            'Aqui você acompanha faturamento, lucro líquido, divisão Empresa vs. Salário, evolução das vendas e suas receitas mais pedidas.',
        icon: LayoutDashboard,
    },
    {
        id: 'products',
        targetSelector: '[data-tour="nav-products"]',
        title: '1º Passo: Ingredientes & Embalagens',
        description:
            'Cadastre farinha, leite condensado, ovos, caixas e insumos em gramas (g), mililitros (ml) ou unidades (un) — com histórico automático de variação de preços.',
        tip: 'Itens em "un" como ovos podem ter peso unitário (ex.: 55 g) para calcular o preço por Kg certinho!',
        icon: Package,
    },
    {
        id: 'recipes',
        targetSelector: '[data-tour="nav-recipes"]',
        title: '2º Passo: Receitas & Fichas Técnicas',
        description:
            'Monte suas receitas com fotos, margem de lucro, taxas de cartão/iFood e rendimento. O preço sugerido e o lucro real são calculados na hora — e você pode ativar/ocultar da vitrine com 1 clique.',
        icon: ChefHat,
    },
    {
        id: 'orders',
        targetSelector: '[data-tour="nav-orders"]',
        title: '3º Passo: Pedidos & Produção',
        description:
            'Registre encomendas com múltiplos itens, controle status (Pendente, Concluído, Cancelado), filtre por período e imprima fichas claras para a produção.',
        icon: ShoppingCart,
    },
    {
        id: 'clients',
        targetSelector: '[data-tour="nav-clients"]',
        title: 'Clientes',
        description:
            'Salve os contatos dos seus clientes, consulte rapidamente tudo o que cada um já comprou e agilize novos pedidos.',
        icon: Users,
    },
    {
        id: 'vitrine',
        targetSelector: '[data-tour="nav-vitrine"]',
        title: 'Vitrine Online (Cardápio Digital)',
        description:
            'Personalize sua loja pública com logo, cores, banner, categorias e receba pedidos organizados dos seus clientes diretamente no seu WhatsApp.',
        icon: Store,
    },
    {
        id: 'settings',
        targetSelector: '[data-tour="nav-settings"]',
        title: 'Configurações & Planilhas (.xlsx)',
        description:
            'Defina a divisão padrão Empresa/Salário, valores iniciais de receitas e importe suas receitas antigas direto do Excel (.xlsx) usando o assistente de importação!',
        icon: FileSpreadsheet,
    },
    {
        id: 'finish',
        targetSelector: '[data-tour="help-tour-trigger"]',
        title: 'Tudo pronto para começar!',
        description:
            'Sempre que quiser rever este passo a passo, basta clicar no botão discreto "?" no menu (ou em Configurações → Rever guia de boas-vindas). Boas vendas!',
        icon: HelpCircle,
    },
];

interface HighlightRect {
    top: number;
    left: number;
    width: number;
    height: number;
}

function findVisibleTarget(selector?: string): HTMLElement | null {
    if (!selector) return null;
    const candidates = Array.from(document.querySelectorAll<HTMLElement>(selector));
    for (const el of candidates) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
            return el;
        }
    }
    return null;
}

export function OnboardingTour() {
    const { user, updateUserState } = useAuth();
    const [open, setOpen] = useState(false);
    const [stepIdx, setStepIdx] = useState(0);
    const [targetRect, setTargetRect] = useState<HighlightRect | null>(null);
    const [viewport, setViewport] = useState({
        width: typeof window !== 'undefined' ? window.innerWidth : 1280,
        height: typeof window !== 'undefined' ? window.innerHeight : 720,
    });

    const getStorageKey = (userId: number) => `preciffica_onboarding_done_${userId}`;

    // Auto-start once for new users who haven't completed/skipped the tour yet
    useEffect(() => {
        if (!user) return;
        const localDone = window.localStorage.getItem(getStorageKey(user.id)) === '1';
        if (user.onboardingCompleted === false && !localDone) {
            const timer = window.setTimeout(() => {
                setStepIdx(0);
                setOpen(true);
            }, 450);
            return () => window.clearTimeout(timer);
        }
    }, [user]);

    // Manual trigger listener
    useEffect(() => {
        const onManualStart = () => {
            setStepIdx(0);
            setOpen(true);
        };
        window.addEventListener(TOUR_START_EVENT, onManualStart);
        return () => window.removeEventListener(TOUR_START_EVENT, onManualStart);
    }, []);

    const currentStep = TOUR_STEPS[stepIdx] || TOUR_STEPS[0];

    const measureTarget = useCallback(() => {
        setViewport({ width: window.innerWidth, height: window.innerHeight });
        if (!open) {
            setTargetRect(null);
            return;
        }
        const el = findVisibleTarget(currentStep.targetSelector);
        if (!el) {
            setTargetRect(null);
            return;
        }
        const rect = el.getBoundingClientRect();
        const pad = 6;
        setTargetRect({
            top: Math.max(4, rect.top - pad),
            left: Math.max(4, rect.left - pad),
            width: rect.width + pad * 2,
            height: rect.height + pad * 2,
        });
    }, [open, currentStep.targetSelector]);

    useEffect(() => {
        if (!open) return;
        const el = findVisibleTarget(currentStep.targetSelector);
        if (el) {
            el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
        }
        const raf = window.requestAnimationFrame(measureTarget);
        const timer = window.setTimeout(measureTarget, 80);
        window.addEventListener('resize', measureTarget);
        window.addEventListener('scroll', measureTarget, true);
        return () => {
            window.cancelAnimationFrame(raf);
            window.clearTimeout(timer);
            window.removeEventListener('resize', measureTarget);
            window.removeEventListener('scroll', measureTarget, true);
        };
    }, [open, stepIdx, currentStep.targetSelector, measureTarget]);

    const finishTour = useCallback(async () => {
        setOpen(false);
        if (!user) return;
        window.localStorage.setItem(getStorageKey(user.id), '1');
        if (user.onboardingCompleted !== true) {
            try {
                const res = await api.updateOnboardingStatus(true);
                if (res.isSuccess && res.data) {
                    updateUserState(res.data);
                }
            } catch {
                // Local flag prevents immediate re-open even if offline
            }
        }
    }, [user, updateUserState]);

    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                finishTour();
            } else if (e.key === 'ArrowRight') {
                if (stepIdx < TOUR_STEPS.length - 1) setStepIdx((i) => i + 1);
                else finishTour();
            } else if (e.key === 'ArrowLeft' && stepIdx > 0) {
                setStepIdx((i) => i - 1);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [open, stepIdx, finishTour]);

    if (!open) return null;

    const StepIcon = currentStep.icon || Settings;
    const isLast = stepIdx === TOUR_STEPS.length - 1;
    const isMobile = viewport.width < 640;
    const cardWidth = Math.min(390, viewport.width - 24);
    const estimatedCardHeight = 290;

    let cardTop: number | undefined = Math.max(16, (viewport.height - estimatedCardHeight) / 2);
    let cardBottom: number | undefined;
    let cardMaxHeight: number | undefined = viewport.height - 32;
    let cardLeft = Math.max(12, (viewport.width - cardWidth) / 2);

    if (targetRect) {
        if (isMobile) {
            // Place cleanly above bottom nav (using bottom anchor so taller steps never overlap) or below top header
            const targetCenterY = targetRect.top + targetRect.height / 2;
            if (targetCenterY > viewport.height * 0.55) {
                cardTop = undefined;
                cardBottom = Math.max(16, viewport.height - targetRect.top + 14);
                cardMaxHeight = Math.max(180, targetRect.top - 26);
            } else {
                cardTop = Math.min(viewport.height - estimatedCardHeight - 16, targetRect.top + targetRect.height + 14);
                cardMaxHeight = Math.max(180, viewport.height - cardTop - 16);
            }
            cardLeft = Math.max(12, (viewport.width - cardWidth) / 2);
        } else {
            const spaceRight = viewport.width - (targetRect.left + targetRect.width);
            if (spaceRight >= cardWidth + 28) {
                cardLeft = targetRect.left + targetRect.width + 16;
                cardTop = Math.min(
                    Math.max(16, targetRect.top - 12),
                    viewport.height - estimatedCardHeight - 16
                );
            } else {
                const spaceBelow = viewport.height - (targetRect.top + targetRect.height);
                cardLeft = Math.min(
                    Math.max(12, targetRect.left),
                    viewport.width - cardWidth - 12
                );
                cardTop =
                    spaceBelow >= estimatedCardHeight + 24
                        ? targetRect.top + targetRect.height + 14
                        : Math.max(16, targetRect.top - estimatedCardHeight - 14);
            }
        }
    }

    const maskId = 'preciffica-tour-spotlight-mask';

    return (
        <Portal>
            <Box
                style={{
                    position: 'fixed',
                    inset: 0,
                    zIndex: 450,
                    pointerEvents: 'auto',
                }}
                aria-modal="true"
                role="dialog"
                aria-label={currentStep.title}
            >
                {/* Backdrop with spotlight hole */}
                <svg
                    width={viewport.width}
                    height={viewport.height}
                    style={{
                        position: 'fixed',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                        display: 'block',
                    }}
                    onClick={finishTour}
                >
                    <defs>
                        <mask id={maskId}>
                            <rect x="0" y="0" width={viewport.width} height={viewport.height} fill="white" />
                            {targetRect && (
                                <rect
                                    x={targetRect.left}
                                    y={targetRect.top}
                                    width={targetRect.width}
                                    height={targetRect.height}
                                    rx={12}
                                    ry={12}
                                    fill="black"
                                />
                            )}
                        </mask>
                    </defs>
                    <rect
                        x="0"
                        y="0"
                        width={viewport.width}
                        height={viewport.height}
                        fill="rgba(15, 23, 42, 0.62)"
                        mask={`url(#${maskId})`}
                    />
                </svg>

                {/* Highlight ring around target element */}
                {targetRect && (
                    <Box
                        style={{
                            position: 'fixed',
                            top: targetRect.top,
                            left: targetRect.left,
                            width: targetRect.width,
                            height: targetRect.height,
                            borderRadius: 12,
                            border: '2px solid #10b981',
                            boxShadow: '0 0 0 4px rgba(16, 185, 129, 0.28)',
                            pointerEvents: 'none',
                            transition: 'all 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                        }}
                    />
                )}

                {/* Guided tooltip card */}
                <Paper
                    shadow="xl"
                    radius="lg"
                    p="lg"
                    onClick={(e) => e.stopPropagation()}
                    style={{
                        position: 'fixed',
                        top: cardTop,
                        bottom: cardBottom,
                        left: cardLeft,
                        width: cardWidth,
                        maxHeight: cardMaxHeight,
                        overflowY: 'auto',
                        zIndex: 460,
                        border: '1px solid #d1fae5',
                        backgroundColor: '#ffffff',
                        transition: 'top 220ms cubic-bezier(0.22, 1, 0.36, 1), left 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                >
                    <Stack gap="sm">
                        <Group justify="space-between" align="flex-start" wrap="nowrap">
                            <Group gap="xs" wrap="nowrap" style={{ minWidth: 0 }}>
                                <ThemeIcon size={36} radius="md" color="emerald" variant="light">
                                    <StepIcon size={19} />
                                </ThemeIcon>
                                <Box style={{ minWidth: 0 }}>
                                    <Badge size="xs" color="emerald" variant="light" mb={3}>
                                        Passo {stepIdx + 1} de {TOUR_STEPS.length}
                                    </Badge>
                                    <Title order={5} fz={16} lh={1.25} c="#0f172a">
                                        {currentStep.title}
                                    </Title>
                                </Box>
                            </Group>
                            <UnstyledButton
                                type="button"
                                aria-label="Pular guia"
                                onClick={finishTour}
                                style={{ color: '#64748b', padding: 4 }}
                            >
                                <X size={16} />
                            </UnstyledButton>
                        </Group>

                        <Progress
                            value={((stepIdx + 1) / TOUR_STEPS.length) * 100}
                            color="emerald"
                            size="xs"
                            radius="xl"
                        />

                        <Text size="sm" c="#334155" lh={1.55}>
                            {currentStep.description}
                        </Text>

                        {currentStep.tip && (
                            <Box
                                p="xs"
                                style={{
                                    borderRadius: 8,
                                    backgroundColor: '#ecfdf5',
                                    border: '1px solid #a7f3d0',
                                }}
                            >
                                <Text size="xs" c="#065f46" fw={500}>
                                    Dica: {currentStep.tip}
                                </Text>
                            </Box>
                        )}

                        <Group justify="space-between" align="center" mt="xs" wrap="nowrap">
                            <Button
                                size="xs"
                                variant="subtle"
                                color="gray"
                                onClick={finishTour}
                            >
                                Pular
                            </Button>

                            <Group gap="xs" wrap="nowrap">
                                {stepIdx > 0 && (
                                    <Button
                                        size="xs"
                                        variant="default"
                                        leftSection={<ArrowLeft size={13} />}
                                        onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                                    >
                                        Voltar
                                    </Button>
                                )}
                                <Button
                                    size="xs"
                                    color="emerald"
                                    rightSection={isLast ? <Check size={13} /> : <ArrowRight size={13} />}
                                    onClick={() => {
                                        if (isLast) finishTour();
                                        else setStepIdx((i) => i + 1);
                                    }}
                                >
                                    {isLast ? 'Concluir' : 'Próximo'}
                                </Button>
                            </Group>
                        </Group>
                    </Stack>
                </Paper>
            </Box>
        </Portal>
    );
}
