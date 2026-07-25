import { Routes, Route } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AuthContext } from '@/hooks/useAuth'
import { useAuthState } from '@/hooks/useAuth'
import { CartProvider } from '@/hooks/useCart'
import { AnalyticsProvider } from '@/providers/AnalyticsProvider'
import Layout from '@/components/layout/Layout'
import HomePage from '@/pages/public/HomePage'
import ProductsPage from '@/pages/public/ProductsPage'
import AboutPage from '@/pages/public/AboutPage'
import ContactPage from '@/pages/public/ContactPage'
import FAQsPage from '@/pages/public/FAQsPage'
// import CartPage from '@/pages/public/CartPage'
import AuthPage from '@/pages/auth/AuthPage'
import AccountPage from '@/pages/auth/AccountPage'
import CheckoutPage from '@/pages/auth/CheckoutPage'
import PrivacyPage from '@/pages/public/PrivacyPage'
import RefundPage from '@/pages/public/RefundPage'
import TermsPage from '@/pages/public/TermsPage'
import PulasaPage from '@/pages/public/PulasaPage'
import AdminDashboard from '@/pages/admin/AdminDashboard'
import AdminUsers from '@/pages/admin/AdminUsers'
import AdminSettings from '@/pages/admin/AdminSettings'
import ResetPasswordPage from '@/pages/auth/ResetPasswordPage'
import AdminOrders from '@/pages/admin/AdminOrders'
import AdminDelivery from '@/pages/admin/AdminDelivery'
import AdminCustomers from '@/pages/admin/AdminCustomers'
import AdminNewOrder from '@/pages/admin/AdminNewOrder'
import AdminProducts from '@/pages/admin/AdminProducts'
import AdminPins from '@/pages/admin/AdminPins'
import AdminAgents from '@/pages/admin/AdminAgents'
import AdminLayout from '@/components/admin/AdminLayout'
import AdminOrderClicks from '@/pages/admin/AdminOrderClicks'
import AnalyticsOverview from '@/pages/admin/analytics/AnalyticsOverview'
import AnalyticsPages from '@/pages/admin/analytics/AnalyticsPages'
import AnalyticsJourneys from '@/pages/admin/analytics/AnalyticsJourneys'
import AnalyticsFunnel from '@/pages/admin/analytics/AnalyticsFunnel'

export default function App() {
  const authState = useAuthState()

  return (
    <AnalyticsProvider>
    <AuthContext.Provider value={authState}>
      <CartProvider>
      <Toaster position="bottom-left" richColors />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="products" element={<ProductsPage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="contact" element={<ContactPage />} />
          <Route path="faqs" element={<FAQsPage />} />
          {/* <Route path="cart" element={<CartPage />} /> */}
          <Route path="auth" element={<AuthPage />} />
          <Route path="auth/reset-password" element={<ResetPasswordPage />} />
          <Route path="account" element={<AccountPage />} />
          <Route path="checkout" element={<CheckoutPage />} />
          <Route path="privacy" element={<PrivacyPage />} />
          <Route path="refund" element={<RefundPage />} />
          <Route path="terms" element={<TermsPage />} />
          <Route path="pulasa" element={<PulasaPage />} />
          <Route path="admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="delivery" element={<AdminDelivery />} />
            <Route path="customers" element={<AdminCustomers />} />
            <Route path="new-order" element={<AdminNewOrder />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="pins" element={<AdminPins />} />
            <Route path="agents" element={<AdminAgents />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="clicks" element={<AdminOrderClicks />} />
            <Route path="analytics" element={<AnalyticsOverview />} />
            <Route path="analytics/pages" element={<AnalyticsPages />} />
            <Route path="analytics/journeys" element={<AnalyticsJourneys />} />
            <Route path="analytics/funnel" element={<AnalyticsFunnel />} />
            <Route path="settings" element={<AdminSettings />} />
          </Route>
        </Route>
      </Routes>
      </CartProvider>
    </AuthContext.Provider>
    </AnalyticsProvider>
  )
}
