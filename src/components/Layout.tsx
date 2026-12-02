import { Outlet, Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Package, ChefHat, ShoppingCart, Users, Settings } from 'lucide-react';

function Layout() {
    const location = useLocation();

    const isActive = (path: string) => location.pathname === path;

    const navItems = [
        { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
        { path: '/products', icon: Package, label: 'Ingredientes' },
        { path: '/recipes', icon: ChefHat, label: 'Receitas' },
        { path: '/orders', icon: ShoppingCart, label: 'Pedidos' },
        { path: '/clients', icon: Users, label: 'Clientes' },
        { path: '/settings', icon: Settings, label: 'Configurações' },
    ];

    return (
        <div className="app-shell">
            {/* Sidebar */}
            <aside className="sidebar">
                {/* Logo */}
                <div className="sidebar-header">
                    <h1 className="sidebar-title">Preciffica</h1>
                    <p className="sidebar-subtitle">Gestão Inteligente</p>
                </div>

                {/* Navigation */}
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
                                        <Icon size={20} />
                                        <span>{item.label}</span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </nav>

                {/* User Info */}
                <div className="p-4 border-t border-emerald-500">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center">
                            <span className="text-lg font-bold">U</span>
                        </div>
                        <div>
                            <p className="font-medium">Usuário</p>
                            <p className="text-emerald-100 text-sm">Admin</p>
                        </div>
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-auto">
                <div className="p-8">
                    <Outlet />
                </div>
            </main>
        </div>
    );
}

export default Layout;
