import { useState, useEffect } from "react";
import { NavLink, Link, useLocation } from "react-router-dom";
import { Home, LayoutGrid, Download, MessageCircle, User, X, ChevronRight } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import { useLanguage } from "../context/LanguageContext";
import { categoryAPI } from "../services/api";

export default function MobileBottomNav() {
  const { isAuthenticated } = useAuth();
  const { settings } = useSettings();
  const { t } = useLanguage();
  const location = useLocation();
  const [catDrawerOpen, setCatDrawerOpen] = useState(false);
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    categoryAPI
      .getCategories()
      .then((res) => setCategories(res.data?.categories || []))
      .catch(() => {});
  }, []);

  // Hide bottom app nav inside Admin Command Center
  if (location.pathname.startsWith("/admin")) {
    return null;
  }

  const whatsappUrl = settings?.storeWhatsapp || "https://wa.me/8801607084155";

  return (
    <>
      {/* Slide-up Categories Sheet */}
      {catDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex flex-col justify-end bg-black/50 backdrop-blur-xs">
          <div
            className="flex-1"
            onClick={() => setCatDrawerOpen(false)}
            aria-hidden="true"
          />
          <div className="bg-white rounded-t-2xl p-4 pb-8 max-h-[75vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between border-b pb-3 mb-3">
              <h3 className="font-bold text-base text-gray-900 flex items-center gap-2">
                <LayoutGrid className="w-4 h-4 text-red-600" />
                Browse PDF Categories ({categories.length})
              </h3>
              <button
                type="button"
                onClick={() => setCatDrawerOpen(false)}
                className="p-1.5 rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200"
                aria-label="Close categories"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Link
                to="/explore"
                onClick={() => setCatDrawerOpen(false)}
                className="col-span-2 flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-red-600 text-white font-semibold text-sm"
              >
                <span>All PDFs &amp; Bundles</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
              {categories.map((cat) => (
                <Link
                  key={cat._id}
                  to={`/explore?category=${cat.slug}`}
                  onClick={() => setCatDrawerOpen(false)}
                  className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 hover:bg-red-50 hover:border-red-200 text-xs font-semibold text-gray-800"
                >
                  <span className="truncate">
                    {cat.icon && cat.icon !== "Package" ? `${cat.icon} ` : ""}
                    {cat.name}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Fixed App-Style Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 shadow-[0_-2px_10px_rgba(0,0,0,0.06)] lg:hidden"
      >
        <div className="grid grid-cols-5 h-[58px] items-center text-[11px] font-semibold">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 h-full ${
                isActive ? "text-red-600" : "text-gray-600"
              }`
            }
          >
            <Home className="w-5 h-5" />
            <span>{t("home")}</span>
          </NavLink>

          <button
            type="button"
            onClick={() => setCatDrawerOpen(true)}
            className={`flex flex-col items-center justify-center gap-0.5 h-full ${
              catDrawerOpen || location.pathname === "/explore" ? "text-red-600" : "text-gray-600"
            }`}
          >
            <LayoutGrid className="w-5 h-5" />
            <span>{t("categories")}</span>
          </button>

          <NavLink
            to="/orders"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 h-full ${
                isActive ? "text-red-600" : "text-gray-600"
              }`
            }
          >
            <Download className="w-5 h-5" />
            <span>{settings?.storeMode === "physical" ? t("orders") : t("downloads")}</span>
          </NavLink>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center justify-center gap-0.5 h-full text-green-600"
          >
            <MessageCircle className="w-5 h-5" />
            <span>{t("chat")}</span>
          </a>

          <NavLink
            to={isAuthenticated ? "/account" : "/login"}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 h-full ${
                isActive ? "text-red-600" : "text-gray-600"
              }`
            }
          >
            <User className="w-5 h-5" />
            <span>{isAuthenticated ? t("profile") : t("account")}</span>
          </NavLink>
        </div>
      </nav>
    </>
  );
}
