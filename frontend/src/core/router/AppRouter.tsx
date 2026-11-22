import React, { Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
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
const SettlementReconciliationPage = React.lazy(() =>
  import('../../features/analytics/pages/SettlementReconciliationPage').then((m) => ({
    default: m.SettlementReconciliationPage,
  }))
);
const CustomerChatSimulatorPage = React.lazy(() =>
  import('../../features/chat/pages/CustomerChatSimulatorPage').then((m) => ({
    default: m.CustomerChatSimulatorPage,
  }))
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

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard': 'Tổng quan vận hành | OmniHub',
  '/chat': 'Hội thoại Messenger & Chốt đơn | OmniHub',
  '/orders': 'Quản lý đơn hàng đa kênh | OmniHub',
  '/products': 'Quản lý kho & Sản phẩm | OmniHub',
  '/customers': 'Danh sách khách hàng | OmniHub',
  '/analytics': 'Báo cáo & Phân tích BI | OmniHub',
  '/reconciliation': 'Đối soát & Quyết toán sàn | OmniHub',
  '/platform': 'Quản trị hệ thống SaaS | OmniHub',
  '/login': 'Đăng nhập vận hành | OmniHub',
  '/register': 'Đăng ký gian hàng mới | OmniHub',
  '/demo-customer-chat': 'Mô phỏng trải nghiệm khách hàng | OmniHub',
};

const DocumentTitleHandler: React.FC = () => {
  const location = useLocation();

  useEffect(() => {
    const title = ROUTE_TITLES[location.pathname] || 'OmniHub | Nền Tảng Quản Lý Bán Hàng Đa Kênh';
    document.title = title;
  }, [location.pathname]);

  return null;
};

export const AppRouter: React.FC = () => {
  return (
    <BrowserRouter>
      <DocumentTitleHandler />
      <Suspense fallback={<PageFallback />}>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/demo-customer-chat" element={<CustomerChatSimulatorPage />} />

          {/* Protected App Routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<MainLayout />}>
              {/* Super Admin-only Platform Route */}
              <Route element={<RoleGuard allowedRoles={['SUPER_ADMIN']} />}>
                <Route path="/platform" element={<PlatformManagementPage />} />
              </Route>

              {/* Shop Owner (ADMIN) Analytics & Financial Reconciliation Routes */}
              <Route element={<RoleGuard allowedRoles={['ADMIN']} />}>
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/reconciliation" element={<SettlementReconciliationPage />} />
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
