import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './components/Toast';
import { CartDrawer, CartProvider } from './context/CartContext';
import { BuilderPage } from './pages/BuilderPage';
import { DashboardPage } from './pages/DashboardPage';
import { OrdersPage } from './pages/OrdersPage';
import { PolicyPage } from './pages/PolicyPage';
import { ProductsPage } from './pages/ProductsPage';
import { PublicFunnelPage } from './pages/PublicFunnelPage';
import { StoreModePage } from './pages/StoreModePage';
import { captureAttribution } from './utils/attribution';
import { retryPendingSheetSyncs } from './utils/orderSync';

export function App() {
  useEffect(() => {
    captureAttribution();
    const retry = () => {
      retryPendingSheetSyncs().catch(() => {});
    };
    retry();
    window.addEventListener('online', retry);
    document.addEventListener('visibilitychange', retry);
    return () => {
      window.removeEventListener('online', retry);
      document.removeEventListener('visibilitychange', retry);
    };
  }, []);

  return (
    <ToastProvider>
      <CartProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <Routes>
            <Route path="/" element={<StoreModePage />} />
            <Route path="/store" element={<StoreModePage />} />
            <Route path="/admin" element={<DashboardPage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/builder" element={<BuilderPage />} />
            <Route path="/builder/:id" element={<BuilderPage />} />
            <Route path="/funnel/:slug" element={<PublicFunnelPage />} />
            <Route path="/privacy" element={<PolicyPage type="privacy" />} />
            <Route path="/shipping" element={<PolicyPage type="shipping" />} />
            <Route path="/returns" element={<PolicyPage type="returns" />} />
            <Route path="/contact" element={<PolicyPage type="contact" />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <CartDrawer />
        </BrowserRouter>
      </CartProvider>
    </ToastProvider>
  );
}

export default App;
