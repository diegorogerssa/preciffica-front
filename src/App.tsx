import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { UnsavedChangesProvider } from './contexts/UnsavedChangesContext';
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import CashFlow from './pages/CashFlow';
import Products from './pages/Products';
import Recipes from './pages/Recipes';
import Orders from './pages/Orders';
import Clients from './pages/Clients';
import Storefront from './pages/Storefront';
import Settings from './pages/Settings';
import ImportSpreadsheet from './pages/ImportSpreadsheet';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import VerifyEmail from './pages/VerifyEmail';
import PublicCatalog from './pages/PublicCatalog';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <UnsavedChangesProvider>
        <Routes>
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/cardapio/:username" element={<PublicCatalog />} />

          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<Layout />}>
              <Route index element={<Dashboard />} />
              <Route path="cash-flow" element={<CashFlow />} />
              <Route path="products" element={<Products />} />
              <Route path="recipes" element={<Recipes />} />
              <Route path="orders" element={<Orders />} />
              <Route path="clients" element={<Clients />} />
              <Route path="vitrine" element={<Storefront />} />
              <Route path="settings" element={<Settings />} />
              <Route path="import" element={<ImportSpreadsheet />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </UnsavedChangesProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
