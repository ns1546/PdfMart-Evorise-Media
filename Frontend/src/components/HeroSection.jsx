import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, ChevronDown, Sparkles, ArrowRight } from "lucide-react";
import { categoryAPI, bannerAPI } from "../services/api";
import { useLanguage } from "../context/LanguageContext";
import { resolveImageUrl } from "../utils/imageUrl";
import { toast } from "react-toastify";
import { 
  Smartphone, 
  Laptop, 
  Watch, 
  Camera, 
  Headphones, 
  Gamepad2,
  Package,
  Shirt,
  Home,
  Heart,
  Dumbbell,
  Baby,
  ShoppingBag,
  Sparkles as SparklesIcon
} from "lucide-react";

const iconMap = {
  'Phones': Smartphone,
  'Computers': Laptop,
  'SmartWatch': Watch,
  'Camera': Camera,
  'Headphones': Headphones,
  'Gaming': Gamepad2,
  'Woman\'s Fashion': Shirt,
  'Men\'s Fashion': Shirt,
  'Electronics': Smartphone,
  'Home & Lifestyle': Home,
  'Medicine': Heart,
  'Sports & Outdoor': Dumbbell,
  'Baby\'s & Toys': Baby,
  'Groceries & Pets': ShoppingBag,
  'Health & Beauty': SparklesIcon,
};

const DEFAULT_BANNER = {
  title: "Instant Digital PDFs",
  subtitle: "Curated eBooks, study guides & ready-to-use templates",
  tag: "PDFMart",
  imageUrl: "",
  link: "/explore",
  ctaText: "Browse PDFs",
  hideTextOverlay: false,
};

export default function HeroSection() {
  const [categories, setCategories] = useState([]);
  const [banners, setBanners] = useState([DEFAULT_BANNER]);
  const [activeSlide, setActiveSlide] = useState(0);
  const [mobileCatOpen, setMobileCatOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const { t, tr } = useLanguage();

  useEffect(() => {
    fetchCategories();
    fetchHeroBanners();
  }, []);

  // Auto-advance carousel every 5s if multiple banners exist
  useEffect(() => {
    if (banners.length <= 1) return;
    const interval = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % banners.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [banners.length]);

  const fetchCategories = async () => {
    try {
      const response = await categoryAPI.getCategories();
      setCategories(response.data.categories || []);
    } catch (error) {
      // quiet fail or fallback
    } finally {
      setLoading(false);
    }
  };

  const fetchHeroBanners = async () => {
    try {
      const res = await bannerAPI.getBanners({ type: 'hero' });
      if (res.data?.success && res.data.banners.length > 0) {
        setBanners(res.data.banners);
      }
    } catch (error) {
      // Fallback to default
    }
  };

  const currentBanner = banners[activeSlide] || DEFAULT_BANNER;
  const bannerImage = currentBanner.imageUrl
    ? resolveImageUrl(currentBanner.imageUrl, "")
    : "";

  return (
    <section className="w-full max-w-7xl mx-auto mt-2.5 sm:mt-6 px-0">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-6">
        {/* Left Categories (BanglaPdfMart-style compact Categories card on mobile, Left sidebar on desktop) */}
        <div className="order-2 lg:order-1 lg:col-span-3 bg-white rounded-xl border border-gray-200 p-3 sm:p-4 lg:p-6 shadow-xs">
          {/* Mobile Categories Card Header + Horizontal Scrollable Strip */}
          <div className="lg:hidden">
            <div className="flex items-center justify-between mb-2.5">
              <button
                type="button"
                onClick={() => setMobileCatOpen((prev) => !prev)}
                className="flex items-center gap-1.5 font-bold text-sm text-gray-900"
                aria-expanded={mobileCatOpen}
              >
                <span>{t("categories")}</span>
                <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-600">
                  {categories.length}
                </span>
                <ChevronDown
                  className={`h-4 w-4 text-gray-500 transition-transform duration-200 ${
                    mobileCatOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              <Link
                to="/explore"
                className="text-xs font-semibold text-red-600 flex items-center gap-0.5 hover:underline"
              >
                <span>{t("viewAll")}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {!loading && categories.length > 0 && !mobileCatOpen && (
              <div
                className="flex items-center gap-2 overflow-x-auto pb-1"
                style={{ scrollbarWidth: "none" }}
              >
                {categories.map((cat) => (
                  <Link
                    key={cat._id}
                    to={`/explore?category=${cat.slug}`}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-50 hover:bg-red-50 border border-gray-200 text-xs font-semibold text-gray-800 whitespace-nowrap flex-shrink-0 shadow-2xs"
                  >
                    <span className="w-5 h-5 rounded-md bg-white border border-gray-200 flex items-center justify-center text-xs">
                      {cat.icon && cat.icon !== "Package" ? cat.icon : "📄"}
                    </span>
                    <span>{cat.name}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="hidden lg:flex items-center gap-2 mb-4">
            <Sparkles className="h-5 w-5 text-primary-dark" />
            <h3 className="font-bold text-lg text-gray-800">{t("shopByCategory")}</h3>
          </div>

          <div className={`${mobileCatOpen ? "block mt-3 pt-3 border-t border-gray-100" : "hidden"} lg:block lg:mt-0 lg:pt-0 lg:border-t-0`}>
            {loading ? (
              <div className="space-y-3">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="h-8 bg-neutral animate-pulse rounded" />
                ))}
              </div>
            ) : (
              <ul className="space-y-1.5 sm:space-y-2.5 max-h-[340px] lg:max-h-[390px] overflow-y-auto pr-1">
                {categories.map((category) => {
                  const IconComponent = iconMap[category.name] || Package;
                  const hasEmojiIcon = category.icon && category.icon !== 'Package';
                  return (
                    <li key={category._id}>
                      <Link
                        to={`/explore?category=${category.slug}`}
                        onClick={() => setMobileCatOpen(false)}
                        className="flex justify-between items-center text-gray-700 font-medium py-2 px-3 rounded-lg hover:bg-primary-light hover:text-primary-dark transition-all duration-200 group text-sm sm:text-base"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {hasEmojiIcon ? (
                            <span className="text-base flex-shrink-0">{category.icon}</span>
                          ) : (
                            <IconComponent className="h-3 w-3 sm:h-4 sm:w-4 text-neutral group-hover:text-primary-dark transition-colors flex-shrink-0" />
                          )}
                          <span className="truncate">{category.name}</span>
                        </div>
                        <ChevronRight 
                          size={14}
                          className="h-3 w-3 sm:h-4 sm:w-4 text-neutral group-hover:text-primary-dark transition-colors flex-shrink-0" 
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* Right Hero Banner Slider (Wide compact rounded banner on mobile, full slider on desktop) */}
        <div className="order-1 lg:order-2 lg:col-span-9 relative rounded-xl overflow-hidden shadow-md sm:shadow-lg">
          {currentBanner.hideTextOverlay ? (
            <Link to={currentBanner.link || "/explore"} className="block">
              <div
                className="relative h-[155px] sm:h-[320px] md:h-[420px] lg:h-[500px] bg-cover bg-center bg-gradient-to-br from-slate-900 via-gray-900 to-red-950 transition-all duration-700"
                style={bannerImage ? { backgroundImage: `url('${bannerImage}')` } : undefined}
              />
            </Link>
          ) : (
            <div
              className="relative h-[155px] sm:h-[320px] md:h-[420px] lg:h-[500px] bg-cover bg-center bg-gradient-to-br from-slate-900 via-gray-900 to-red-950 transition-all duration-700"
              style={bannerImage ? { backgroundImage: `url('${bannerImage}')` } : undefined}
            >
              {/* Subtle overlay for text legibility */}
              <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-transparent"></div>

              {/* Clean, minimal content (no cramped text on mobile) */}
              <div className="relative h-full flex items-center p-4 sm:p-8 lg:p-12">
                <div className="text-white max-w-lg">
                  {currentBanner.tag && (
                    <span className="inline-block px-2 py-0.5 rounded bg-red-600/90 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-white mb-1.5 sm:mb-3">
                      {currentBanner.tag}
                    </span>
                  )}
                  <h1 className="text-lg sm:text-3xl md:text-4xl lg:text-5xl font-extrabold mb-1.5 sm:mb-3 leading-tight line-clamp-2">
                    {tr(currentBanner.title)}
                  </h1>
                  {currentBanner.subtitle && (
                    <p className="hidden sm:block text-sm md:text-base lg:text-lg mb-5 text-white/90 leading-relaxed line-clamp-2">
                      {tr(currentBanner.subtitle)}
                    </p>
                  )}
                  <Link
                    to={currentBanner.link || "/explore"}
                    className="inline-flex items-center gap-1.5 bg-white text-gray-900 px-3.5 sm:px-6 py-1.5 sm:py-2.5 rounded-full font-bold text-xs sm:text-sm hover:bg-gray-100 transition shadow-md"
                  >
                    {tr(currentBanner.ctaText || "Browse PDFs")}
                    <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* Carousel Dots */}
          {banners.length > 1 && (
            <div className="absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 flex space-x-2 z-10">
              {banners.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveSlide(idx)}
                  className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full transition-all duration-300 ${
                    activeSlide === idx ? "bg-white w-6 sm:w-8" : "bg-white/50"
                  }`}
                  aria-label={`Go to slide ${idx + 1}`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
