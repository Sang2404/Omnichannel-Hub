import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleGuard } from './RoleGuard';
import { MainLayout } from '../../shared/layout/MainLayout';
import { useSelector } from 'react-redux';
import type { RootState } from '../../app/store';

// Lazy-loaded page components for optimal bundle splitting
const LoginPage = React.lazy(() =>
  import('../../features/auth/pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = React.lazy(() =>
  import('../../features/auth/pages/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const DashboardPage = React.lazy(() =>
  import('../../features/dashboard/pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const ProductListPage = React.lazy(() =>
  import('../../features/product/pages/ProductListPage').then((m) => ({ default: m.ProductListPage }))
);
const OrderListPage = React.lazy(() =>
  import('../../features/order/pages/OrderListPage').then((m) => ({ default: m.OrderListPage }))
);
const ChatPage = React.lazy(() =>
  import('../../features/chat/pages/ChatPage').then((m) => ({ default: m.ChatPage }))
);
const CustomerListPage = React.lazy(() =>
  import('../../features/customer/pages/CustomerListPage').then((m) => ({ default: m.CustomerListPage }))
);
const AnalyticsPage = React.lazy(() =>
  import('../../features/analytics/pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);
const PlatformManagementPage = React.lazy(() =>
  import('../../features/admin/pages/PlatformManagementPage').then((m) => ({
    default: m.PlatformManagementPage,
  }))
);

const PageFallback: React.FC = () => (
  <div className="flex h-64 items-center justify-center">
    <div className="h-8 w-8 animate-spin rounded-full border-3 border-indigo-600 border-t-transparent" />
  </div>
);

const DefaultRedirect: React.FC = () => {
  const { user } = useSelector((state: RootState) => state.auth);
  return <Navigate to={user?.role === 'SUPER_ADMIN' ? '/platform' : '/dashboard'} replace />;
};

export const AppRouter: React.FC = () => {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageFallback />}>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Protected App Routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<MainLayout />}>
              {/* Super Admin-only Platform Route */}
              <Route element={<RoleGuard allowedRoles={['SUPER_ADMIN']} />}>
                <Route path="/platform" element={<PlatformManagementPage />} />
              </Route>

              {/* Shop Owner (ADMIN) Analytics Route */}
              <Route element={<RoleGuard allowedRoles={['ADMIN']} />}>
                <Route path="/analytics" element={<AnalyticsPage />} />
              </Route>

              {/* Shop Operational Routes (Shop Owner & Staff only) */}
              <Route element={<RoleGuard allowedRoles={['ADMIN', 'STAFF']} />}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/products" element={<ProductListPage />} />
                <Route path="/orders" element={<OrderListPage />} />
                <Route path="/chat" element={<ChatPage />} />
                <Route path="/customers" element={<CustomerListPage />} />
              </Route>

              {/* Default Catch-all */}
              <Route path="/" element={<DefaultRedirect />} />
              <Route path="*" element={<DefaultRedirect />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
};
