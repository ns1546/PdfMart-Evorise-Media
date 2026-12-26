import { useState } from "react";
import { Link } from "react-router-dom";
import { FaFacebookF, FaInstagram, FaYoutube, FaWhatsapp, FaLinkedinIn } from "react-icons/fa";
import { useSettings } from "../context/SettingsContext";
import { useLanguage } from "../context/LanguageContext";
import { contactAPI } from "../services/api";
import { toast } from "react-toastify";

function Footer() {
  const { settings, customPages } = useSettings();
  const { tr } = useLanguage();
  const [subEmail, setSubEmail] = useState("");
  const [subscribing, setSubscribing] = useState(false);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!subEmail.trim()) return;
    setSubscribing(true);
    try {
      const res = await contactAPI.subscribe(subEmail.trim());
      toast.success(res.data?.message || "Subscribed! Check your inbox for offers.");
      setSubEmail("");
    } catch (err) {
      toast.error(err.response?.data?.message || "Subscription failed");
    } finally {
      setSubscribing(false);
    }
  };

  const quickLinks = settings?.footerQuickLinks?.length
    ? settings.footerQuickLinks
    : [
        { label: "Privacy Policy", path: "/privacy" },
        { label: "Terms Of Use", path: "/terms" },
        { label: "FAQ", path: "/faq" },
        { label: "About EvoRise", path: "/about" },
        { label: "Contact Us", path: "/contact" },
      ];

  const footerCustomPages = (customPages || []).filter((p) => p.showInFooter);

  return (
    <footer className="bg-black text-white mt-12">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 sm:py-10 grid grid-cols-1 md:grid-cols-5 gap-7 sm:gap-8">
        {/* Column 1: Store Brand & Concern Info */}
        <div>
          <h3 className="text-xl font-semibold mb-2">{settings?.storeName || "PDFMart"}</h3>
          {settings?.concernBadgeText && (
            <p className="text-xs text-gray-400 mb-3 leading-relaxed">
              {settings.concernBadgeText}
            </p>
          )}
          <div className="mb-2 font-medium text-sm">
            {tr(settings?.footerSubscribeTitle || "Subscribe")}
          </div>
          <div className="text-xs mb-3 text-gray-300">
            {tr(settings?.footerSubscribeText || "Get exclusive PDF bundle offers & updates")}
          </div>
          <form onSubmit={handleSubscribe} className="flex items-center">
            <input
              type="email"
              value={subEmail}
              onChange={(e) => setSubEmail(e.target.value)}
              placeholder={tr(settings?.footerSubscribePlaceholder || "Enter your email")}
              className="w-full px-3 py-2 rounded-l-md bg-transparent border border-gray-400 text-white placeholder-gray-400 focus:outline-none text-sm"
            />
            <button
              type="submit"
              disabled={subscribing}
              className="bg-transparent border border-gray-400 border-l-0 px-3 py-2 rounded-r-md flex items-center hover:bg-gray-900"
              aria-label="Subscribe"
            >
              <svg width="20" height="20" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 11h12M13 7l4 4-4 4" />
              </svg>
            </button>
          </form>
        </div>

        {/* Column 2: Support (evorisemedia.com real contact details) */}
        <div>
          <h3 className="text-xl font-semibold mb-4">{tr(settings?.footerSupportTitle || "Support")}</h3>
          <div className="text-sm mb-2 text-gray-300">{settings?.storeAddress}</div>
          <div className="text-sm mb-2 text-gray-300">
            <a href={`mailto:${settings?.storeEmail}`} className="hover:text-red-400">
              {settings?.storeEmail}
            </a>
          </div>
          <div className="text-sm text-gray-300 mb-2">
            <a href={`tel:${settings?.storePhone}`} className="hover:text-red-400">
              {settings?.storePhone}
            </a>
          </div>
          {settings?.storeWhatsapp && (
            <a
              href={settings.storeWhatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-green-400 hover:text-green-300 mt-1"
            >
              <FaWhatsapp size={15} /> {tr("WhatsApp Support")}
            </a>
          )}
        </div>

        {/* Column 3 & 4: Side-by-side 2-column grid on mobile, separate columns on desktop */}
        <div className="grid grid-cols-2 gap-6 md:contents border-t border-gray-800 pt-6 md:border-t-0 md:pt-0">
          {/* Column 3: Account */}
          <div>
            <h3 className="text-base sm:text-xl font-semibold mb-3 sm:mb-4">{tr(settings?.footerAccountTitle || "Account")}</h3>
            <ul className="space-y-2 text-xs sm:text-sm text-gray-300">
              <li><Link to="/account" className="hover:text-red-500">{tr("My Account")}</Link></li>
              <li><Link to="/orders" className="hover:text-red-500">{tr("My Downloads")}</Link></li>
              <li><Link to="/login" className="hover:text-red-500">{tr("Login / Register")}</Link></li>
              <li><Link to="/cart" className="hover:text-red-500">{tr("Cart")}</Link></li>
              <li><Link to="/wishlist" className="hover:text-red-500">{tr("Wishlist")}</Link></li>
              <li><Link to="/explore" className="hover:text-red-500">{tr("All PDFs")}</Link></li>
              <li><Link to="/admin" className="hover:text-red-500">{tr("Admin Panel")}</Link></li>
            </ul>
          </div>

          {/* Column 4: Dynamic Quick Links + Custom Pages */}
          <div>
            <h3 className="text-base sm:text-xl font-semibold mb-3 sm:mb-4">{tr(settings?.footerQuickLinkTitle || "Quick Links")}</h3>
            <ul className="space-y-2 text-xs sm:text-sm text-gray-300">
              {quickLinks.map((ql, idx) => (
                <li key={idx}>
                  <Link to={ql.path || "/"} className="hover:text-red-500">
                    {tr(ql.label)}
                  </Link>
                </li>
              ))}
              {footerCustomPages.map((pg) => (
                <li key={pg._id}>
                  <Link to={`/p/${pg.slug}`} className="hover:text-red-500">
                    {pg.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Column 5: Connect & Social Media */}
        <div>
          <h3 className="text-xl font-semibold mb-4">{tr(settings?.footerAppTitle || "Connect With Us")}</h3>
          <div className="text-sm mb-3 text-gray-300">
            {tr(settings?.footerAppSubtitle || "Scan QR or message us on WhatsApp")}
          </div>
          <div className="flex items-center gap-3 mb-4">
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=70x70&data=${encodeURIComponent(
                settings?.storeWhatsapp || "https://pdfmart.evorisemedia.com"
              )}`}
              alt="QR Code"
              className="w-16 h-16 bg-white p-1 rounded"
            />
            <div className="text-xs text-gray-300 space-y-1.5">
              <Link
                to="/mobile-app"
                className="block px-3 py-1.5 rounded bg-red-600 hover:bg-red-700 font-semibold text-white text-center"
              >
                📱 Download App
              </Link>
              <a
                href={settings?.footerPlayStoreUrl || "https://evorisemedia.com"}
                target="_blank"
                rel="noopener noreferrer"
                className="block px-3 py-1.5 rounded bg-gray-800 hover:bg-gray-700 font-semibold text-white text-center"
              >
                EvoRise Media ↗
              </a>
              <a
                href={settings?.storeWhatsapp || "https://wa.me/8801607084155"}
                target="_blank"
                rel="noopener noreferrer"
                className="block px-3 py-1.5 rounded bg-green-700 hover:bg-green-600 font-semibold text-white text-center"
              >
                WhatsApp Chat ↗
              </a>
            </div>
          </div>
          <div className="flex gap-4 mt-2">
            {settings?.socialFacebook && (
              <a href={settings.socialFacebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="hover:text-red-500">
                <FaFacebookF size={18} />
              </a>
            )}
            {settings?.socialInstagram && (
              <a href={settings.socialInstagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="hover:text-red-500">
                <FaInstagram size={18} />
              </a>
            )}
            {settings?.socialYoutube && (
              <a href={settings.socialYoutube} target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="hover:text-red-500">
                <FaYoutube size={18} />
              </a>
            )}
            {settings?.socialLinkedin && (
              <a href={settings.socialLinkedin} target="_blank" rel="noopener noreferrer" aria-label="EvoRise Media" className="hover:text-red-500">
                <FaLinkedinIn size={18} />
              </a>
            )}
            {settings?.storeWhatsapp && (
              <a href={settings.storeWhatsapp} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="hover:text-green-400">
                <FaWhatsapp size={18} />
              </a>
            )}
          </div>
        </div>
      </div>
      <div className="border-t border-gray-800 py-5 px-4 text-center text-xs sm:text-sm text-gray-400 flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-3">
        <span>{settings?.copyrightText}</span>
        {settings?.developerName && (
          <>
            <span className="hidden sm:inline text-gray-600">|</span>
            <span className="text-gray-300">
              Mother Company: <span className="text-red-500 font-semibold">{settings.developerName}</span>
            </span>
          </>
        )}
      </div>
    </footer>
  );
}

export default Footer;
