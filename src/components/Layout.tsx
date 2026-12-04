import { Outlet, Link, useLocation } from 'react-router-dom';
import { ActionIcon } from '@mantine/core';
import {
    LayoutDashboard, Package, ChefHat, ShoppingCart, Users, Settings
} from 'lucide-react';
import { InstallAppButton, IosInstallBanner } from './InstallAppPrompt';

function Layout() {
    const location = useLocation();

    const isActive = (path: string) => location.pathname === path;

    const navItems = [
        { path: '/', icon: LayoutDashboard, label: 'Dashboard', shortLabel: 'Início' },
        { path: '/orders', icon: ShoppingCart, label: 'Pedidos', shortLabel: 'Pedidos' },
        { path: '/recipes', icon: ChefHat, label: 'Receitas', shortLabel: 'Receitas' },
        { path: '/products', icon: Package, label: 'Ingredientes', shortLabel: 'Insumos' },
        { path: '/clients', icon: Users, label: 'Clientes', shortLabel: 'Clientes' },
    ];

    return (
        <div className="app-shell">
            {/* Mobile top bar */}
            <header className="mobile-header">
                <Link to="/" className="sidebar-brand sidebar-brand-link">
                    <ChefHat size={22} />
                    <span className="sidebar-title">Preciffica</span>
                </Link>
                <div className="mobile-header-actions">
                    <InstallAppButton compact />
                    <ActionIcon
                        component={Link}
                        to="/settings"
                        variant={isActive('/settings') ? 'light' : 'subtle'}
                        color={isActive('/settings') ? 'emerald' : 'gray'}
                        size="lg"
                        aria-label="Configurações"
                    >
                        <Settings size={20} />
                    </ActionIcon>
                </div>
            </header>

            {/* Desktop sidebar */}
            <aside className="sidebar">
                <div className="sidebar-header">
                    <Link to="/" className="sidebar-brand sidebar-brand-link">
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
                        className={`nav-link ${isActive('/settings') ? 'active' : ''}`}
                    >
                        <Settings size={18} />
                        <span>Configurações</span>
                    </Link>
                </div>
            </aside>

            <main className="main-content">
                <IosInstallBanner />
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
                            className={`mobile-bottom-nav-item ${active ? 'active' : ''}`}
                        >
                            <Icon size={20} />
                            <span>{item.shortLabel}</span>
                        </Link>
                    );
                })}
            </nav>
        </div>
    );
}

export default Layout;
