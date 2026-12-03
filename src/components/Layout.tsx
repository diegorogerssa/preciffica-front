import { Outlet, Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Package, ChefHat, ShoppingCart, Users, Settings } from 'lucide-react';

function Layout() {
    const location = useLocation();

    const isActive = (path: string) => location.pathname === path;

    const navItems = [
        { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
        { path: '/orders', icon: ShoppingCart, label: 'Pedidos' },
        { path: '/products', icon: Package, label: 'Ingredientes' },
        { path: '/recipes', icon: ChefHat, label: 'Receitas' },
        { path: '/clients', icon: Users, label: 'Clientes' },
    ];

    return (
        <div className="app-shell">
            <aside className="sidebar">
                <div className="sidebar-header">
                    <div className="sidebar-brand">
                        <ChefHat size={24} />
                        <h1 className="sidebar-title">Preciffica</h1>
                    </div>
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
                    <Link
                        to="/settings"
                        className={`nav-link ${isActive('/settings') ? 'active' : ''}`}
                    >
                        <Settings size={18} />
                        <span>Configurações</span>
                    </Link>

                    <div className="user-profile">
                        <div className="user-avatar">AD</div>
                        <div>
                            <div className="user-name">Admin</div>
                            <div className="user-email">admin@chef.com</div>
                        </div>
                    </div>
                </div>
            </aside>

            <main className="main-content">
                <Outlet />
            </main>
        </div>
    );
}

export default Layout;
