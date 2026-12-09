import { useEffect, useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { ActionIcon, Alert, Box, Button, Divider, Group, Text, Tooltip, useMantineColorScheme } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
    LayoutDashboard, Package, ChefHat, ShoppingCart, Users, Settings, LogOut, Mail, Store, HelpCircle, Wallet, Sun, Moon
} from 'lucide-react';
import { InstallAppButton, IosInstallBanner } from './InstallAppPrompt';
import { OnboardingTour } from './OnboardingTour';
import { startOnboardingTour } from '../utils/onboardingTour';
import { useAuth } from '../contexts/authContextDef';
import { useUnsavedChanges } from '../contexts/unsavedChangesDef';
import { api } from '../services/api';

function Layout() {
    const location = useLocation();
    const navigate = useNavigate();
    const { user, logout } = useAuth();
    const { confirmNavigation } = useUnsavedChanges();
    const { colorScheme, toggleColorScheme } = useMantineColorScheme();
    const [resendingEmail, setResendingEmail] = useState(false);
    const [resendCooldown, setResendCooldown] = useState(0);

    useEffect(() => {
        if (resendCooldown <= 0) return;
        const timer = window.setInterval(() => {
            setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
        }, 1000);
        return () => window.clearInterval(timer);
    }, [resendCooldown]);

    const handleResendVerification = async () => {
        setResendingEmail(true);
        try {
            const res = await api.resendVerification();
            if (res.isSuccess) {
                setResendCooldown(60);
                notifications.show({
                    title: 'E-mail enviado',
                    message: res.message || 'Enviamos um novo link de confirmação para o seu e-mail.',
                    color: 'emerald',
                });
            } else {
                notifications.show({
                    title: 'Atenção',
                    message: res.message || 'Não foi possível reenviar o e-mail.',
                    color: 'yellow',
                });
            }
        } catch (err) {
            notifications.show({
                title: 'Erro',
                message: err instanceof Error ? err.message : 'Erro ao reenviar e-mail de confirmação.',
                color: 'red',
            });
        } finally {
            setResendingEmail(false);
        }
    };

    const isActive = (path: string) => location.pathname === path;

    const handleNavClick = (e: React.MouseEvent, path: string) => {
        if (location.pathname === path) return;
        e.preventDefault();
        confirmNavigation(() => navigate(path));
    };

    const handleLogout = async () => {
        confirmNavigation(async () => {
            await logout();
            navigate('/login', { replace: true });
        });
    };

    const navItems = [
        { path: '/', icon: LayoutDashboard, label: 'Dashboard', shortLabel: 'Início', tourId: 'nav-dashboard' },
        { path: '/orders', icon: ShoppingCart, label: 'Pedidos', shortLabel: 'Pedidos', tourId: 'nav-orders' },
        { path: '/cash-flow', icon: Wallet, label: 'Fluxo de Caixa', shortLabel: 'Caixa', tourId: 'nav-cash-flow' },
        { path: '/recipes', icon: ChefHat, label: 'Receitas', shortLabel: 'Receitas', tourId: 'nav-recipes' },
        { path: '/products', icon: Package, label: 'Ingredientes', shortLabel: 'Insumos', tourId: 'nav-products' },
        { path: '/clients', icon: Users, label: 'Clientes', shortLabel: 'Clientes', tourId: 'nav-clients' },
        { path: '/vitrine', icon: Store, label: 'Vitrine', shortLabel: 'Vitrine', tourId: 'nav-vitrine' },
    ];

    return (
        <div className="app-shell">
            {/* Mobile top bar */}
            <header className="mobile-header">
                <Link to="/" onClick={(e) => handleNavClick(e, '/')} className="sidebar-brand sidebar-brand-link">
                    <ChefHat size={22} />
                    <span className="sidebar-title">Preciffica</span>
                </Link>
                <div className="mobile-header-actions">
                    <InstallAppButton compact />
                    <Tooltip label={colorScheme === 'dark' ? 'Tema claro' : 'Tema escuro'}>
                        <ActionIcon
                            variant="subtle"
                            color="gray"
                            size="lg"
                            aria-label="Alternar tema"
                            onClick={() => toggleColorScheme()}
                        >
                            {colorScheme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
                        </ActionIcon>
                    </Tooltip>
                    <Tooltip label="Guia do sistema">
                        <ActionIcon
                            variant="subtle"
                            color="gray"
                            size="lg"
                            aria-label="Guia do sistema"
                            data-tour="help-tour-trigger"
                            onClick={startOnboardingTour}
                        >
                            <HelpCircle size={19} />
                        </ActionIcon>
                    </Tooltip>
                    <ActionIcon
                        component={Link}
                        to="/settings"
                        onClick={(e: React.MouseEvent) => handleNavClick(e, '/settings')}
                        data-tour="nav-settings"
                        variant={isActive('/settings') ? 'light' : 'subtle'}
                        color={isActive('/settings') ? 'emerald' : 'gray'}
                        size="lg"
                        aria-label="Configurações"
                    >
                        <Settings size={20} />
                    </ActionIcon>
                    <Tooltip label={user ? `Sair (@${user.username})` : 'Sair'}>
                        <ActionIcon
                            variant="subtle"
                            color="red"
                            size="lg"
                            aria-label="Sair"
                            onClick={handleLogout}
                        >
                            <LogOut size={19} />
                        </ActionIcon>
                    </Tooltip>
                </div>
            </header>

            {/* Desktop sidebar */}
            <aside className="sidebar">
                <div className="sidebar-header">
                    <Link to="/" onClick={(e) => handleNavClick(e, '/')} className="sidebar-brand sidebar-brand-link">
                        <ChefHat size={24} />
                        <h1 className="sidebar-title">Preciffica</h1>
                    </Link>
                    <p className="sidebar-subtitle">GESTÃO DE RECEITAS</p>
                </div>

                <nav className="sidebar-nav">
                    <ul className="nav-list">
                        {navItems.map((item) => {
                            const Icon = item.icon;
                            const active = isActive(item.path);

                            return (
                                <li key={item.path}>
                                    <Link
                                        to={item.path}
                                        onClick={(e) => handleNavClick(e, item.path)}
                                        data-tour={item.tourId}
                                        className={`nav-link ${active ? 'active' : ''}`}
                                    >
                                        <Icon size={18} />
                                        <span>{item.label}</span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </nav>

                <div className="sidebar-footer">
                    <InstallAppButton />
                    <Link
                        to="/settings"
                        onClick={(e) => handleNavClick(e, '/settings')}
                        data-tour="nav-settings"
                        className={`nav-link ${isActive('/settings') ? 'active' : ''}`}
                    >
                        <Settings size={18} />
                        <span>Configurações</span>
                    </Link>

                    {user && (
                        <>
                            <Divider my="xs" />
                            <Box px={6} py={4}>
                                <Group justify="space-between" wrap="nowrap" gap="xs">
                                    <Box style={{ minWidth: 0 }}>
                                        <Text size="xs" fw={700} truncate>
                                            @{user.username}
                                        </Text>
                                        <Text size="xs" c="dimmed" truncate>
                                            {user.email}
                                        </Text>
                                    </Box>
                                    <Group gap={4} wrap="nowrap">
                                        <Tooltip label={colorScheme === 'dark' ? 'Tema claro' : 'Tema escuro'}>
                                            <ActionIcon
                                                variant="subtle"
                                                color="gray"
                                                size="sm"
                                                radius="xl"
                                                aria-label="Alternar tema"
                                                onClick={() => toggleColorScheme()}
                                            >
                                                {colorScheme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
                                            </ActionIcon>
                                        </Tooltip>
                                        <Tooltip label="Guia do sistema">
                                            <ActionIcon
                                                variant="subtle"
                                                color="gray"
                                                size="sm"
                                                radius="xl"
                                                aria-label="Rever guia do sistema"
                                                data-tour="help-tour-trigger"
                                                onClick={startOnboardingTour}
                                            >
                                                <HelpCircle size={15} />
                                            </ActionIcon>
                                        </Tooltip>
                                    </Group>
                                </Group>
                                <Button
                                    variant="subtle"
                                    color="red"
                                    size="xs"
                                    fullWidth
                                    justify="flex-start"
                                    leftSection={<LogOut size={15} />}
                                    mt={6}
                                    onClick={handleLogout}
                                >
                                    Sair
                                </Button>
                            </Box>
                        </>
                    )}
                </div>
            </aside>

            <main className="main-content">
                <IosInstallBanner />
                {user && user.emailVerified === false && (
                    <Alert
                        color="yellow"
                        variant="light"
                        radius="md"
                        mb="md"
                        icon={<Mail size={18} />}
                    >
                        <Group justify="space-between" align="center" wrap="wrap" gap="xs">
                            <Text size="xs">
                                Confirme seu e-mail (<strong>{user.email}</strong>) para proteger sua conta e liberar a Vitrine Online.
                            </Text>
                            <Button
                                size="compact-xs"
                                variant="light"
                                color="yellow"
                                loading={resendingEmail}
                                disabled={resendCooldown > 0}
                                onClick={handleResendVerification}
                            >
                                {resendCooldown > 0 ? `Reenviar em ${resendCooldown}s` : 'Reenviar e-mail'}
                            </Button>
                        </Group>
                    </Alert>
                )}
                <Outlet />
            </main>

            {/* Mobile fixed Bottom Navigation Bar */}
            <nav className="mobile-bottom-nav" aria-label="Navegação principal">
                {navItems.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.path);
                    return (
                        <Link
                            key={item.path}
                            to={item.path}
                            onClick={(e) => handleNavClick(e, item.path)}
                            data-tour={item.tourId}
                            className={`mobile-bottom-nav-item ${active ? 'active' : ''}`}
                        >
                            <Icon size={20} />
                            <span>{item.shortLabel}</span>
                        </Link>
                    );
                })}
            </nav>

            <OnboardingTour />
        </div>
    );
}

export default Layout;
