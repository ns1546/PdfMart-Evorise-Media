import { useEffect } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { trackFunnelStep } from "../services/funnelTracker";

// Pages
import Home from "../pages/Home";
import About from "../pages/About";
import Contact from "../pages/Contact";
import Signup from "../pages/Signup";
import Login from "../pages/Login";
import ForgotPassword from "../pages/ForgotPassword";
import Account from "../pages/Account";
import CmsInfoPage from "../pages/CmsInfoPage";
import CustomPageView from "../pages/CustomPageView";
import MobileAppComingSoon from "../pages/MobileAppComingSoon";
import Wishlist from "../pages/Wishlist";
import Cart from "../pages/Cart";
import Product from "../pages/Product";
import ProductDetailPage from "../pages/ProductDetailPage";
import Explore from "../pages/Explore";
import AdminDashboard from "../pages/AdminDashboard";
import MyOrders from "../pages/MyOrders";
import DiscountBar from "../components/DiscountBar";
import ScrollToTop from "../components/ScrollToTop";
import CheckoutPage from "../pages/CheckoutPage";

// Components
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import MobileBottomNav from "../components/MobileBottomNav";
import StickyCartBar from "../components/StickyCartBar";
import TrackingScripts from "../components/TrackingScripts";

const basename = typeof window !== 'undefined' && window.location.pathname.startsWith('/theme2') ? '/theme2' : '';

function AppRoutes() {
  useEffect(() => {
    trackFunnelStep("visit");
  }, []);

  return (
    <Router basename={basename}>
      <ScrollToTop />
      <TrackingScripts />
      <DiscountBar />
      <Navbar />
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
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/privacy" element={<CmsInfoPage pageKey="privacyPolicyContent" title="Privacy Policy" />} />
        <Route path="/terms" element={<CmsInfoPage pageKey="termsOfUseContent" title="Terms Of Use" />} />
        <Route path="/faq" element={<CmsInfoPage pageKey="faqContent" title="Frequently Asked Questions" />} />
        <Route path="/p/:slug" element={<CustomPageView />} />
        <Route path="/mobile-app" element={<MobileAppComingSoon />} />
        <Route path="*" element={<Home />} />
      </Routes>
      <div className="pb-28 lg:pb-16">
        <Footer />
      </div>
      <StickyCartBar />
      <MobileBottomNav />
    </Router>
  );
}

export default AppRoutes;
