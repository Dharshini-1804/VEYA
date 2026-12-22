import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AboutPage from './pages/AboutPage'
import CustomerRegistrationPage from './pages/CustomerRegistrationPage'
import ExploreProductsPage from './pages/ExploreProductsPage'
import FarmerRegistrationPage from './pages/FarmerRegistrationPage'
import HomePage from './pages/HomePage'
import HowItWorksPage from './pages/HowItWorksPage'
import LoginPage from './pages/LoginPage'
import NotFoundPage from './pages/NotFoundPage'
import ProductDetailsPage from './pages/ProductDetailsPage'
import RegisterPage from './pages/RegisterPage'
import DesignSystemPage from './pages/DesignSystemPage'
import CustomerLayout from './layouts/CustomerLayout'
import CustomerDashboardPage from './pages/customer/CustomerDashboardPage'
import CustomerCategoriesPage from './pages/customer/CustomerCategoriesPage'
import NearbyFarmersPage from './pages/customer/NearbyFarmersPage'
import CustomerCatalogPage from './pages/customer/CustomerCatalogPage'
import CustomerProductDetailsPage from './pages/customer/CustomerProductDetailsPage'
import CartPage from './pages/customer/CartPage'
import WishlistPage from './pages/customer/WishlistPage'
import CheckoutPage from './pages/customer/CheckoutPage'
import CustomerOrdersPage from './pages/customer/CustomerOrdersPage'
import OrderTrackingPage from './pages/customer/OrderTrackingPage'
import CustomerProfilePage from './pages/customer/CustomerProfilePage'
import CustomerHelpPage from './pages/customer/CustomerHelpPage'
import FarmerLayout from './layouts/FarmerLayout'
import FarmerDashboardPage from './pages/farmer/FarmerDashboardPage'
import ManageProductsPage from './pages/farmer/ManageProductsPage'
import FarmerProductFormPage from './pages/farmer/FarmerProductFormPage'
import ManageStockPage from './pages/farmer/ManageStockPage'
import ManageOrdersPage from './pages/farmer/ManageOrdersPage'
import SalesAnalyticsPage from './pages/farmer/SalesAnalyticsPage'
import FarmerAssistantPage from './pages/farmer/FarmerAssistantPage'
import FairPricePage from './pages/farmer/FairPricePage'
import DemandForecastPage from './pages/farmer/DemandForecastPage'
import SurplusDetectionPage from './pages/farmer/SurplusDetectionPage'
import FarmerProfilePage from './pages/farmer/FarmerProfilePage'
import FarmerHelpPage from './pages/farmer/FarmerHelpPage'
import AdminLayout from './layouts/AdminLayout'
import AdminDashboardPage from './pages/admin/AdminDashboardPage'
import ManageCustomersPage from './pages/admin/ManageCustomersPage'
import ManageFarmersPage from './pages/admin/ManageFarmersPage'
import AdminManageProductsPage from './pages/admin/ManageProductsPage'
import AdminManageOrdersPage from './pages/admin/ManageOrdersPage'
import AdminReportsPage from './pages/admin/AdminReportsPage'
import { LanguageProvider } from './i18n/LanguageProvider'
import PublicLayout from './layouts/PublicLayout'
import { AuthProvider } from './context/AuthProvider'

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <LanguageProvider>
          <Routes>
          <Route path="/design-system" element={<DesignSystemPage />} />
          <Route element={<PublicLayout />}>
            <Route index element={<HomePage />} />
            <Route path="products" element={<ExploreProductsPage />} />
            <Route path="products/:slug" element={<ProductDetailsPage />} />
            <Route path="how-it-works" element={<HowItWorksPage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
            <Route
              path="register/customer"
              element={<CustomerRegistrationPage />}
            />
            <Route
              path="register/farmer"
              element={<FarmerRegistrationPage />}
            />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
          <Route element={<CustomerLayout />}>
            <Route
              path="customer"
              element={<Navigate replace to="/customer/dashboard" />}
            />
            <Route
              path="customer/dashboard"
              element={<CustomerDashboardPage />}
            />
            <Route path="customer/products" element={<CustomerCatalogPage />} />
            <Route
              path="customer/products/:slug"
              element={<CustomerProductDetailsPage />}
            />
            <Route
              path="customer/categories"
              element={<CustomerCategoriesPage />}
            />
            <Route
              path="customer/farmers"
              element={<NearbyFarmersPage />}
            />
            <Route path="customer/cart" element={<CartPage />} />
            <Route path="customer/wishlist" element={<WishlistPage />} />
            <Route path="customer/checkout" element={<CheckoutPage />} />
            <Route path="customer/orders" element={<CustomerOrdersPage />} />
            <Route
              path="customer/orders/:orderId/tracking"
              element={<OrderTrackingPage />}
            />
            <Route
              path="customer/profile"
              element={<CustomerProfilePage />}
            />
            <Route path="customer/help" element={<CustomerHelpPage />} />
            <Route path="customer/*" element={<NotFoundPage />} />
          </Route>
          <Route element={<FarmerLayout />}>
            <Route
              path="farmer"
              element={<Navigate replace to="/farmer/dashboard" />}
            />
            <Route
              path="farmer/dashboard"
              element={<FarmerDashboardPage />}
            />
            <Route path="farmer/products" element={<ManageProductsPage />} />
            <Route
              path="farmer/products/new"
              element={<FarmerProductFormPage />}
            />
            <Route
              path="farmer/products/:slug/edit"
              element={<FarmerProductFormPage />}
            />
            <Route path="farmer/stock" element={<ManageStockPage />} />
            <Route path="farmer/orders" element={<ManageOrdersPage />} />
            <Route path="farmer/analytics" element={<SalesAnalyticsPage />} />
            <Route path="farmer/assistant" element={<FarmerAssistantPage />} />
            <Route path="farmer/fair-price" element={<FairPricePage />} />
            <Route path="farmer/demand" element={<DemandForecastPage />} />
            <Route path="farmer/surplus" element={<SurplusDetectionPage />} />
            <Route path="farmer/profile" element={<FarmerProfilePage />} />
            <Route path="farmer/help" element={<FarmerHelpPage />} />
            <Route path="farmer/*" element={<NotFoundPage />} />
          </Route>
          <Route element={<AdminLayout />}>
            <Route
              path="admin"
              element={<Navigate replace to="/admin/dashboard" />}
            />
            <Route path="admin/dashboard" element={<AdminDashboardPage />} />
            <Route path="admin/customers" element={<ManageCustomersPage />} />
            <Route path="admin/farmers" element={<ManageFarmersPage />} />
            <Route
              path="admin/products"
              element={<AdminManageProductsPage />}
            />
            <Route path="admin/orders" element={<AdminManageOrdersPage />} />
            <Route path="admin/reports" element={<AdminReportsPage />} />
            <Route path="admin/*" element={<NotFoundPage />} />
          </Route>
          </Routes>
        </LanguageProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
