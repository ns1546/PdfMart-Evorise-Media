import { useState, useEffect } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Heart,
  ShoppingCart,
  User,
  Search,
  Settings,
  Package,
  LogOut,
  UserCircle,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { useSettings } from "../context/SettingsContext";
import { useLanguage } from "../context/LanguageContext";
import { resolveImageUrl } from "../utils/imageUrl";

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const { user, isAuthenticated, logout } = useAuth();
  const { getCartItemCount } = useCart();
  const { wishlist } = useWishlist();
  const { settings, customPages } = useSettings();
  const { lang, setLang, toggleLang, t, tr } = useLanguage();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/explore?search=${encodeURIComponent(searchQuery)}`);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/");
    setMenuOpen(false);
  };

  const navItems = settings?.navLinks?.length
    ? settings.navLinks
    : [
        { label: settings?.navHomeText || "Home", path: "/", highlight: "none" },
        { label: settings?.navShopText || "All PDFs", path: "/explore", highlight: "none" },
        { label: settings?.navDealsText || "🔥 Bundle Deals", path: "/explore?sortBy=discount", highlight: "orange" },
        { label: settings?.navBestSellersText || "🏆 Top Rated PDFs", path: "/explore?sortBy=rating", highlight: "amber" },
        { label: settings?.navAboutText || "About", path: "/about", highlight: "none" },
        { label: settings?.navContactText || "Contact", path: "/contact", highlight: "none" },
      ];

  const navbarCustomPages = (customPages || []).filter((p) => p.showInNavbar);

  return (
    <header className="w-full border-b bg-white sticky top-0 z-40 shadow-xs">
      {/* MOBILE HEADER (< lg): BanglaPdfMart-style centered logo row (hides on scroll) + sticky [Menu] [Search] [Cart] bar */}
      <div className="lg:hidden px-3 py-2 space-y-2">
        {!scrolled && (
          <div className="flex items-center justify-center relative pt-0.5">
            <div
              role="group"
              aria-label="Switch Language"
              className="absolute left-0 inline-grid grid-cols-2 items-center p-0.5 rounded-md bg-gray-100 border border-gray-300/80 shadow-xs select-none"
            >
              <span
                aria-hidden="true"
                className="absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-[4px] bg-red-600 shadow-xs transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ transform: lang === "bn" ? "translateX(100%)" : "translateX(0%)" }}
              />
              <button
                type="button"
                onClick={() => setLang("en")}
                aria-label="English"
                aria-pressed={lang === "en"}
                className={`relative z-10 px-1.5 py-0.5 text-[10px] font-bold tracking-tight text-center transition-colors duration-200 ${
                  lang === "en" ? "text-white" : "text-gray-700 hover:text-gray-900"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang("bn")}
                aria-label="Bangla"
                aria-pressed={lang === "bn"}
                className={`relative z-10 px-1.5 py-0.5 text-[10px] font-bold leading-tight text-center transition-colors duration-200 ${
                  lang === "bn" ? "text-white" : "text-gray-700 hover:text-gray-900"
                }`}
              >
                বাং
              </button>
            </div>
            <Link to="/" className="flex items-center gap-2">
              {settings?.storeLogoUrl ? (
                <img
                  src={resolveImageUrl(settings.storeLogoUrl, "/pdfmart-logo.png")}
                  alt={settings?.storeName || "PDFMart"}
                  className="h-9 w-auto object-contain"
                />
              ) : (
                <span className="text-xl font-extrabold tracking-tight text-gray-900">
                  {settings?.storeName || "PDFMart"}
                </span>
              )}
            </Link>
            {user?.role === "admin" && (
              <NavLink
                to="/admin"
                className="absolute right-0 px-2.5 py-1 rounded-full bg-gray-900 text-white text-[10px] font-bold"
              >
                👑 Admin
              </NavLink>
            )}
          </div>
        )}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileNavOpen((o) => !o)}
            className="p-2 rounded-full border border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-800 flex-shrink-0"
            aria-label="Toggle navigation menu"
          >
            {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <form onSubmit={handleSearch} className="relative flex-1 flex items-center">
            <input
              type="text"
              placeholder={lang === "bn" ? "পিডিএফ খুঁজুন..." : "Search PDFs, guides..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-full border-2 border-red-500/80 pl-3.5 pr-[86px] py-1.5 text-sm focus:outline-none focus:border-red-600 bg-white"
            />
            <button
              type="submit"
              className="absolute right-1 top-1 bottom-1 px-3 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1"
            >
              <Search className="h-3.5 w-3.5" />
              <span>{t("search")}</span>
            </button>
          </form>

          <NavLink
            to="/cart"
            data-cart-target="true"
            className="p-2 rounded-full border border-gray-200 bg-gray-50 hover:text-red-600 relative transition-colors flex-shrink-0"
            aria-label="Cart"
          >
            <ShoppingCart className="h-5 w-5" />
            {getCartItemCount() > 0 && (
              <span className="absolute -top-1 -right-1 text-[10px] font-bold bg-red-600 text-white px-1.5 rounded-full min-w-[18px] text-center leading-tight py-0.5">
                {getCartItemCount()}
              </span>
            )}
          </NavLink>
        </div>
      </div>

      {/* DESKTOP HEADER (lg+) */}
      <div className="hidden lg:flex max-w-[1440px] mx-auto px-4 xl:px-6 py-3 items-center justify-between gap-2 xl:gap-4">
        {/* Left - Logo / Store Name */}
        <Link to="/" className="flex items-center gap-2 order-1 flex-shrink-0">
          {settings?.storeLogoUrl ? (
            <img
              src={resolveImageUrl(settings.storeLogoUrl, "/pdfmart-logo.png")}
              alt={settings?.storeName || "PDFMart"}
              className="h-9 xl:h-11 w-auto object-contain"
            />
          ) : (
            <div>
              <span className="text-xl font-bold tracking-tight text-gray-900 block leading-none">
                {settings?.storeName || "PDFMart"}
              </span>
              {settings?.storeDomain && (
                <span className="text-[10px] text-gray-500 font-medium tracking-wide block mt-0.5">
                  {settings.storeDomain}
                </span>
              )}
            </div>
          )}
        </Link>

        {/* Middle - Dynamic Nav Links */}
        <nav className="hidden lg:flex items-center justify-center gap-2 xl:gap-3.5 text-[12px] xl:text-[13px] font-semibold order-2 flex-1 min-w-0 px-2">
          {navItems.map((item, idx) => (
            <NavLink
              key={idx}
              to={item.path || "/"}
              className={
                item.highlight === "orange"
                  ? "text-orange-600 hover:text-orange-700 transition-colors font-bold whitespace-nowrap"
                  : item.highlight === "amber"
                  ? "text-amber-600 hover:text-amber-700 transition-colors font-bold whitespace-nowrap"
                  : "hover:text-red-600 transition-colors whitespace-nowrap"
              }
            >
              {item.label ? tr(item.label).replace("Top Rated PDFs", "Top Rated").replace("Bundle Deals", "Deals") : ""}
            </NavLink>
          ))}
          {navbarCustomPages.map((pg) => (
            <NavLink key={pg._id} to={`/p/${pg.slug}`} className="hover:text-red-600 transition-colors whitespace-nowrap">
              {pg.title === "How Instant PDF Download Works" ? "Guide" : pg.title}
            </NavLink>
          ))}
          <NavLink to="/orders" className="hover:text-red-600 transition-colors flex items-center gap-1 whitespace-nowrap">
            {t("myOrders")}
          </NavLink>
          {user?.role === "admin" && (
            <NavLink
              to="/admin"
              className="px-2.5 py-1 rounded-md bg-gray-900 text-white hover:bg-black transition-all flex items-center gap-1 text-[11px] xl:text-xs font-bold shadow-sm whitespace-nowrap flex-shrink-0"
            >
              Admin
            </NavLink>
          )}
        </nav>

        {/* Right - Search + Icons */}
        <div className="flex items-center gap-2 xl:gap-2.5 relative order-3 flex-shrink-0">
          <button
            type="button"
            onClick={() => setMobileNavOpen((o) => !o)}
            className="lg:hidden p-2 rounded-md border hover:bg-gray-100 text-gray-700 flex-shrink-0"
            aria-label="Toggle navigation menu"
          >
            {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <form onSubmit={handleSearch} className="relative flex-shrink-0">
            <input
              type="text"
              placeholder={lang === "bn" ? "খুঁজুন..." : "Search PDFs..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-32 xl:w-48 rounded-md border px-2.5 pr-7 py-1.5 text-xs xl:text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
            />
            <Search className="absolute right-2 top-2 h-3.5 w-3.5 xl:h-4 xl:w-4 text-gray-500 pointer-events-none" />
          </form>

          <div
            role="group"
            aria-label="Switch Language"
            className="relative inline-grid grid-cols-2 items-center p-0.5 rounded-md bg-gray-100 border border-gray-300/80 shadow-xs flex-shrink-0 select-none"
          >
            <span
              aria-hidden="true"
              className="absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-[4px] bg-red-600 shadow-xs transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ transform: lang === "bn" ? "translateX(100%)" : "translateX(0%)" }}
            />
            <button
              type="button"
              onClick={() => setLang("en")}
              aria-label="English"
              aria-pressed={lang === "en"}
              className={`relative z-10 px-2 py-1 text-[11px] font-bold tracking-tight text-center transition-colors duration-200 ${
                lang === "en" ? "text-white" : "text-gray-700 hover:text-gray-900"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang("bn")}
              aria-label="Bangla"
              aria-pressed={lang === "bn"}
              className={`relative z-10 px-2 py-1 text-[11px] font-bold leading-tight text-center transition-colors duration-200 ${
                lang === "bn" ? "text-white" : "text-gray-700 hover:text-gray-900"
              }`}
            >
              বাং
            </button>
          </div>
          <NavLink to="/wishlist" className="hover:text-red-600 relative transition-colors flex-shrink-0">
            <Heart className="h-5 w-5 sm:h-6 sm:w-6" />
            {wishlist.length > 0 && (
              <span className="absolute -top-1.5 -right-1.5 sm:-top-2 sm:-right-2 text-[10px] sm:text-xs bg-red-600 text-white px-1 sm:px-1.5 rounded-full min-w-[16px] sm:min-w-[20px] text-center">
                {wishlist.length}
              </span>
            )}
          </NavLink>
          <NavLink
            to="/cart"
            data-cart-target="true"
            className="hover:text-red-600 relative transition-colors flex-shrink-0"
          >
            <ShoppingCart className="h-5 w-5 sm:h-6 sm:w-6" />
            {getCartItemCount() > 0 && (
              <span className="absolute -top-1.5 -right-1.5 sm:-top-2 sm:-right-2 text-[10px] sm:text-xs bg-red-600 text-white px-1 sm:px-1.5 rounded-full min-w-[16px] sm:min-w-[20px] text-center">
                {getCartItemCount()}
              </span>
            )}
          </NavLink>

          <div className="relative flex-shrink-0">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="hover:text-red-600 transition-colors flex items-center"
              aria-label="User menu"
            >
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.name}
                  className="h-7 w-7 rounded-full object-cover border border-gray-200"
                />
              ) : (
                <User className="h-5 w-5 sm:h-6 sm:w-6" />
              )}
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-52 bg-white border rounded-xl shadow-lg py-2 z-50">
                {isAuthenticated ? (
                  <>
                    <div className="px-4 py-2 border-b">
                      <p className="text-sm font-semibold truncate">{user?.name}</p>
                      <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                    </div>
                    <NavLink
                      to="/account"
                      className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-gray-100"
                      onClick={() => setMenuOpen(false)}
                    >
                      <UserCircle className="h-4 w-4" /> My Account
                    </NavLink>
                    {user?.role === "admin" && (
                      <NavLink
                        to="/admin"
                        className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-gray-100 font-semibold text-gray-900"
                        onClick={() => setMenuOpen(false)}
                      >
                        <Settings className="h-4 w-4" /> Admin Dashboard
                      </NavLink>
                    )}
                    <NavLink
                      to="/orders"
                      className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-gray-100"
                      onClick={() => setMenuOpen(false)}
                    >
                      <Package className="h-4 w-4" /> My Downloads &amp; Orders
                    </NavLink>
                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 px-4 py-2 text-sm hover:bg-gray-100 text-red-600"
                    >
                      <LogOut className="h-4 w-4" /> Logout
                    </button>
                  </>
                ) : (
                  <>
                    <NavLink
                      to="/login"
                      className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-gray-100"
                      onClick={() => setMenuOpen(false)}
                    >
                      Login
                    </NavLink>
                    <NavLink
                      to="/signup"
                      className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-gray-100"
                      onClick={() => setMenuOpen(false)}
                    >
                      Sign Up
                    </NavLink>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Navigation Drawer */}
      {mobileNavOpen && (
        <div className="lg:hidden border-t bg-white px-4 py-3 space-y-1 shadow-md">
          {navItems.map((item, idx) => (
            <NavLink
              key={idx}
              to={item.path || "/"}
              onClick={() => setMobileNavOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-semibold text-gray-800 hover:bg-gray-100"
            >
              {tr(item.label)}
            </NavLink>
          ))}
          {navbarCustomPages.map((pg) => (
            <NavLink
              key={pg._id}
              to={`/p/${pg.slug}`}
              onClick={() => setMobileNavOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-semibold text-gray-800 hover:bg-gray-100"
            >
              {pg.title}
            </NavLink>
          ))}
          <NavLink
            to="/orders"
            onClick={() => setMobileNavOpen(false)}
            className="block px-3 py-2.5 rounded-lg text-sm font-semibold text-gray-800 hover:bg-gray-100"
          >
            {tr(settings?.navOrdersText || "📥 My Downloads")}
          </NavLink>
          {user?.role === "admin" && (
            <NavLink
              to="/admin"
              onClick={() => setMobileNavOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-bold bg-gray-900 text-white"
            >
              👑 Admin Panel
            </NavLink>
          )}
        </div>
      )}
    </header>
  );
}

export default Navbar;
