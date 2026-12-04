import { useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { ActionIcon, Drawer } from '@mantine/core';
import {
    LayoutDashboard, Package, ChefHat, ShoppingCart, Users, Settings, Menu
} from 'lucide-react';
import { InstallAppButton, IosInstallBanner } from './InstallAppPrompt';

function Layout() {
    const location = useLocation();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const isActive = (path: string) => location.pathname === path;

    const navItems = [
        { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
        { path: '/orders', icon: ShoppingCart, label: 'Pedidos' },
        { path: '/products', icon: Package, label: 'Ingredientes' },
        { path: '/recipes', icon: ChefHat, label: 'Receitas' },
        { path: '/clients', icon: Users, label: 'Clientes' },
    ];

    const renderNavContent = (onNavigate?: () => void) => (
        <>
            <nav className="sidebar-nav">
                <ul className="nav-list">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        const active = isActive(item.path);

                        return (
                            <li key={item.path}>
                                <Link
                                    to={item.path}
                                    className={`nav-link ${active ? 'active' : ''}`}
                                    onClick={onNavigate}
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
                <InstallAppButton onInstalled={onNavigate} />
                <Link
                    to="/settings"
                    className={`nav-link ${isActive('/settings') ? 'active' : ''}`}
                    onClick={onNavigate}
                >
                    <Settings size={18} />
                    <span>Configurações</span>
                </Link>
            </div>
        </>
    );

    return (
        <div className="app-shell">
            {/* Mobile top bar */}
            <header className="mobile-header">
                <div className="sidebar-brand">
                    <ChefHat size={22} />
                    <span className="sidebar-title">Preciffica</span>
                </div>
                <ActionIcon
                    variant="subtle"
                    color="gray"
                    size="lg"
                    aria-label="Abrir menu"
                    onClick={() => setMobileMenuOpen(true)}
                >
                    <Menu size={22} />
                </ActionIcon>
            </header>

            <Drawer
                opened={mobileMenuOpen}
                onClose={() => setMobileMenuOpen(false)}
                title="Preciffica"
                size="xs"
                padding="md"
            >
                <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100dvh - 80px)' }}>
                    {renderNavContent(() => setMobileMenuOpen(false))}
                </div>
            </Drawer>

            {/* Desktop sidebar */}
            <aside className="sidebar">
                <div className="sidebar-header">
                    <div className="sidebar-brand">
                        <ChefHat size={24} />
                        <h1 className="sidebar-title">Preciffica</h1>
                    </div>
                    <p className="sidebar-subtitle">GESTÃO DE RECEITAS</p>
                </div>

                {renderNavContent()}
            </aside>

            <main className="main-content">
                <IosInstallBanner />
                <Outlet />
            </main>
        </div>
    );
}

export default Layout;
