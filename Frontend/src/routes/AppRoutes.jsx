import { useEffect, lazy, Suspense } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { trackFunnelStep, sendPageExitBeacon, reportSiteError } from "../services/funnelTracker";

// Eager load Home, Cart, Checkout, and MyOrders for instant 0ms navigation
import Home from "../pages/Home";
import Cart from "../pages/Cart";
import CheckoutPage from "../pages/CheckoutPage";
import MyOrders from "../pages/MyOrders";
const About = lazy(() => import("../pages/About"));
const Contact = lazy(() => import("../pages/Contact"));
const Signup = lazy(() => import("../pages/Signup"));
const Login = lazy(() => import("../pages/Login"));
const ForgotPassword = lazy(() => import("../pages/ForgotPassword"));
const Account = lazy(() => import("../pages/Account"));
const CmsInfoPage = lazy(() => import("../pages/CmsInfoPage"));
const CustomPageView = lazy(() => import("../pages/CustomPageView"));
const MobileAppComingSoon = lazy(() => import("../pages/MobileAppComingSoon"));
const Wishlist = lazy(() => import("../pages/Wishlist"));
const Product = lazy(() => import("../pages/Product"));
const ProductDetailPage = lazy(() => import("../pages/ProductDetailPage"));
const OrderDetailPage = lazy(() => import("../pages/OrderDetailPage"));
const Explore = lazy(() => import("../pages/Explore"));
const AdminDashboard = lazy(() => import("../pages/AdminDashboard"));

import DiscountBar from "../components/DiscountBar";
import ScrollToTop from "../components/ScrollToTop";

// Components
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import MobileBottomNav from "../components/MobileBottomNav";
import StickyCartBar from "../components/StickyCartBar";
import TrackingScripts from "../components/TrackingScripts";

const basename = typeof window !== 'undefined' && window.location.pathname.startsWith('/theme2') ? '/theme2' : '';

function AppRoutes() {
  useEffect(() => {
    trackFunnelStep("visit", { lastSection: "page_load", lastAction: "opened_site" });

    const onPageHide = () => sendPageExitBeacon();
    const onGlobalError = (ev) => {
      if (ev?.message) {
        reportSiteError({
          errorMessage: ev.message,
          httpStatus: 0,
          apiEndpoint: window.location.pathname,
          lastSection: "ui_runtime",
          lastAction: "uncaught_error",
        });
      }
    };
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("error", onGlobalError);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("error", onGlobalError);
    };
  }, []);

  return (
    <Router basename={basename}>
      <ScrollToTop />
      <TrackingScripts />
      <DiscountBar />
      <Navbar />
      <Suspense
        fallback={
          <div className="min-h-[60vh] flex items-center justify-center bg-[#fafafa]">
            <div className="animate-spin rounded-full h-9 w-9 border-b-2 border-red-600" />
          </div>
        }
      >
        <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/account" element={<Account />} />
        <Route path="/wishlist" element={<Wishlist />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/products" element={<Product />} />
        <Route path="/explore" element={<Explore />} />
        <Route path="/shop" element={<Explore />} />
        <Route path="/product/:id" element={<ProductDetailPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/orders" element={<MyOrders />} />
        <Route path="/orders/:id" element={<OrderDetailPage />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/privacy" element={<CmsInfoPage pageKey="privacyPolicyContent" title="Privacy Policy" />} />
        <Route path="/terms" element={<CmsInfoPage pageKey="termsOfUseContent" title="Terms Of Use" />} />
        <Route path="/faq" element={<CmsInfoPage pageKey="faqContent" title="Frequently Asked Questions" />} />
        <Route path="/p/:slug" element={<CustomPageView />} />
        <Route path="/mobile-app" element={<MobileAppComingSoon />} />
        <Route path="*" element={<Home />} />
      </Routes>
      </Suspense>
      <div className="pb-28 lg:pb-16">
        <Footer />
      </div>
      <StickyCartBar />
      <MobileBottomNav />
    </Router>
  );
}

export default AppRoutes;
