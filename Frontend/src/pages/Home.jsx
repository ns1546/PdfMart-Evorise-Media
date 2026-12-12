import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import DiscountBar from "../components/DiscountBar";
import CountdownTimer from "../components/CountdownTimer";
import CategoryCard from "../components/CategoryCard";
import PromoBanner from "../components/PromoBanner";
import ProductCard from "../components/ProductCard";
import HeroSection from "../components/HeroSection";
import SectionHeaderBlock from "../components/SectionHeaderBlock";
import { MdLocalShipping, MdHeadsetMic, MdCheckCircle, MdBolt, MdDescription } from "react-icons/md";
import { ChevronDown } from "lucide-react";
import { productAPI, categoryAPI, bannerAPI } from "../services/api";
import { useSettings } from "../context/SettingsContext";
import { useLanguage } from "../context/LanguageContext";
import { resolveImageUrl } from "../utils/imageUrl";
import { toast } from "react-toastify";

const HOME_CACHE_KEY = "pdfmart_home_cache_v1";

function readHomeCache() {
  try {
    const raw = localStorage.getItem(HOME_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function Home() {
  const { settings } = useSettings();
  const { t, tr } = useLanguage();
  const initialCache = readHomeCache();
  const [categories, setCategories] = useState(initialCache?.categories || []);
  const [flashDeals, setFlashDeals] = useState(initialCache?.flashDeals || []);
  const [bestSelling, setBestSelling] = useState(initialCache?.bestSelling || []);
  const [exploreProducts, setExploreProducts] = useState(initialCache?.exploreProducts || []);
  const [newArrival, setNewArrival] = useState(initialCache?.newArrival || null);
  const [newReleaseBanners, setNewReleaseBanners] = useState(initialCache?.newReleaseBanners || []);
  const [mobileCategoriesOpen, setMobileCategoriesOpen] = useState(false);
  const [loading, setLoading] = useState(!initialCache);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    if (!readHomeCache()) setLoading(true);
    try {
      const [categoriesRes, flashRes, bestRes, exploreRes, nrBannerRes] =
        await Promise.all([
          categoryAPI.getCategories(),
          productAPI.getProducts({ limit: 8, sortBy: "discount", sortOrder: "desc" }),
          productAPI.getProducts({ limit: 4, sortBy: "rating", sortOrder: "desc" }),
          productAPI.getProducts({ limit: 8 }),
          bannerAPI.getBanners({ type: "new_arrival" }).catch(() => ({ data: { banners: [] } })),
        ]);

      const nextCategories = categoriesRes.data?.categories || [];
      const nextFlash = (flashRes.data?.products || []).filter((p) => p.discount > 0);
      const nextBest = bestRes.data?.products || [];
      const exploreList = exploreRes.data?.products || [];
      const nextNrBanners = nrBannerRes.data?.banners || [];
      const nextNewArrival =
        exploreList.length > 0
          ? { tall: exploreList[0], smalls: exploreList.slice(1, 4) }
          : null;

      setCategories(nextCategories);
      setFlashDeals(nextFlash);
      setBestSelling(nextBest);
      setExploreProducts(exploreList);
      setNewReleaseBanners(nextNrBanners);
      if (nextNewArrival) setNewArrival(nextNewArrival);

      try {
        localStorage.setItem(
          HOME_CACHE_KEY,
          JSON.stringify({
            categories: nextCategories,
            flashDeals: nextFlash,
            bestSelling: nextBest,
            exploreProducts: exploreList,
            newReleaseBanners: nextNrBanners,
            newArrival: nextNewArrival,
            ts: Date.now(),
          })
        );
      } catch {}
    } catch (error) {
      if (!readHomeCache()) {
        toast.error("Failed to load products");
      }
    } finally {
      setLoading(false);
    }
  };

  const scrollFlash = (dir) => {
    const el = document.getElementById("flash-scroll");
    if (el) {
      el.scrollBy({ left: dir * 300, behavior: "smooth" });
    }
  };

  if (loading) {
    return (
      <div className="bg-[#fafafa] min-h-screen">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-4 pt-4 space-y-5 animate-pulse">
          <div className="h-[155px] sm:h-[320px] bg-gray-200 rounded-xl" />
          <div className="h-16 bg-gray-200 rounded-xl" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-white rounded-xl border p-3 space-y-2">
                <div className="aspect-square bg-gray-200 rounded-lg" />
                <div className="h-4 bg-gray-200 rounded w-3/4" />
                <div className="h-4 bg-gray-200 rounded w-1/2" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#fafafa]">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-4">
        {/* HERO SECTION */}
        <HeroSection />

        {/* FLASH SALES */}
        {flashDeals.length > 0 && (
          <section className="mt-6 sm:mt-8 lg:mt-10">
            {/* Mobile Compact Header + Countdown + View All > */}
            <div className="md:hidden mb-3 space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-gray-900">
                  {tr(settings?.flashSalesTitle || "Flash PDF Offers")}
                </h2>
                <Link to="/explore?sortBy=discount" className="text-xs font-semibold text-red-600 hover:underline">
                  {t("viewAll")} &gt;
                </Link>
              </div>
              <CountdownTimer
                compact
                enabled={settings?.flashSaleCountdownEnabled !== false}
                endTime={settings?.flashSaleEndTime}
                label={settings?.flashSaleCountdownLabel || "Ends in"}
              />
            </div>

            {/* Desktop Header */}
            <div className="hidden md:flex items-center justify-between mb-6 gap-4">
              <SectionHeaderBlock
                label={tr(settings?.flashSalesLabel || "Today's Deals")}
                title={tr(settings?.flashSalesTitle || "Flash PDF Offers")}
              />
              <div className="flex items-center gap-6">
                <CountdownTimer
                  enabled={settings?.flashSaleCountdownEnabled !== false}
                  endTime={settings?.flashSaleEndTime}
                  label={settings?.flashSaleCountdownLabel || "Ends in"}
                />
                <div className="flex items-center gap-2">
                  <button
                    className="p-2 rounded-full border hover:bg-gray-100 transition-colors"
                    aria-label="Scroll Left"
                    onClick={() => scrollFlash(-1)}
                  >
                    <svg width="20" height="20" fill="none">
                      <path d="M12 16l-4-4 4-4" stroke="#333" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </button>
                  <button
                    className="p-2 rounded-full border hover:bg-gray-100 transition-colors"
                    aria-label="Scroll Right"
                    onClick={() => scrollFlash(1)}
                  >
                    <svg width="20" height="20" fill="none">
                      <path d="M8 8l4 4-4 4" stroke="#333" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            <div className="relative">
              <div
                id="flash-scroll"
                className="grid grid-cols-2 gap-2.5 md:flex md:gap-4 transition-all duration-300 md:overflow-x-auto scrollbar-hide pb-2"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              >
                {flashDeals.map((p) => (
                  <Link key={p._id} to={`/product/${p._id}`} className="md:flex-shrink-0 md:w-[240px]">
                    <ProductCard product={p} />
                  </Link>
                ))}
              </div>
              <div className="hidden md:flex justify-center mt-6">
                <Link
                  to="/explore"
                  className="px-8 py-3 rounded-md bg-red-500 text-white font-semibold text-base lg:text-lg hover:bg-red-600 transition"
                >
                  {tr(settings?.flashSalesCtaText || "Browse All PDFs")}
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* BROWSE BY CATEGORY (Desktop/Tablet only — mobile already has Categories card right under Hero Banner) */}
        {categories.length > 0 && (
          <section className="hidden md:block mt-10 lg:mt-12">
            <SectionHeaderBlock
              label={tr(settings?.categoriesLabel || "PDF Categories")}
              title={tr(settings?.categoriesTitle || "Browse PDF Library")}
            />
            <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {categories.map((c) => (
                <CategoryCard key={c._id} label={c.name} icon={c.icon} to={`/explore?category=${c.slug}`} />
              ))}
            </div>
          </section>
        )}

        {/* BEST SELLING */}
        {bestSelling.length > 0 && (
          <section className="mt-6 sm:mt-10 lg:mt-12">
            <div className="flex items-center justify-between mb-3 sm:mb-4 md:hidden">
              <h2 className="text-base font-bold text-gray-900">
                {tr(settings?.bestSellingTitle || "Best Selling PDFs")}
              </h2>
              <Link to="/explore?sortBy=rating" className="text-xs font-semibold text-red-600 hover:underline">
                {t("viewAll")} &gt;
              </Link>
            </div>
            <div className="hidden md:block">
              <SectionHeaderBlock
                label={tr(settings?.bestSellingLabel || "This Month")}
                title={tr(settings?.bestSellingTitle || "Best Selling Products")}
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4">
              {bestSelling.map((p) => (
                <Link key={p._id} to={`/product/${p._id}`}>
                  <ProductCard product={p} />
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* BIG PROMO BANNER */}
        <section className="mt-8 sm:mt-10 lg:mt-12">
          <PromoBanner />
        </section>

        {/* EXPLORE PRODUCTS */}
        {exploreProducts.length > 0 && (
          <section className="mt-6 sm:mt-10 lg:mt-12">
            <div className="flex items-center justify-between mb-3 sm:mb-4 md:hidden">
              <h2 className="text-base font-bold text-gray-900">
                {tr(settings?.exploreTitle || "Explore Our PDF Collection")}
              </h2>
              <Link to="/explore" className="text-xs font-semibold text-red-600 hover:underline">
                {t("viewAll")} &gt;
              </Link>
            </div>
            <div className="hidden md:block">
              <SectionHeaderBlock
                label={tr(settings?.exploreLabel || "Our Products")}
                title={tr(settings?.exploreTitle || "Explore Our Products")}
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4">
              {exploreProducts.map((p) => (
                <Link key={p._id} to={`/product/${p._id}`}>
                  <ProductCard product={p} />
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* NEW PDF RELEASES (Admin-controlled via Banners -> New PDF Release Banner, with product fallback) */}
        {settings?.showNewArrivalSection !== false && (newReleaseBanners.length > 0 || newArrival) && (
          <section className="mt-8 sm:mt-10 lg:mt-12">
            <SectionHeaderBlock
              label={tr(settings?.newArrivalLabel || "Newly Released")}
              title={tr(settings?.newArrivalTitle || "New PDF Releases")}
            />
            {(() => {
              const releaseItems =
                newReleaseBanners.length > 0
                  ? newReleaseBanners.map((b) => ({
                      id: b._id,
                      title: b.title,
                      description: b.subtitle,
                      tag: b.tag,
                      image: resolveImageUrl(b.imageUrl),
                      link: b.link || "/explore",
                      ctaText: b.ctaText || "Browse PDF",
                    }))
                  : [
                      ...(newArrival?.tall
                        ? [
                            {
                              id: newArrival.tall._id,
                              title: newArrival.tall.name,
                              description: newArrival.tall.description,
                              tag: "Featured PDF",
                              image: resolveImageUrl(newArrival.tall.images?.[0] || newArrival.tall.image),
                              link: `/product/${newArrival.tall._id}`,
                              ctaText: "Shop Now",
                            },
                          ]
                        : []),
                      ...(newArrival?.smalls || []).map((p) => ({
                        id: p._id,
                        title: p.name,
                        description: p.description,
                        tag: "New Release",
                        image: resolveImageUrl(p.images?.[0] || p.image),
                        link: `/product/${p._id}`,
                        ctaText: "Shop Now",
                      })),
                    ];

              const featured = releaseItems[0];
              const secondary = releaseItems.slice(1, 4);

              if (!featured) return null;

              return (
                <div className="flex flex-col lg:flex-row gap-4 sm:gap-5">
                  {/* Left: Featured Card (Compact on mobile, tall on desktop) */}
                  <div className="flex-1 rounded-xl overflow-hidden bg-black relative group h-56 sm:h-72 lg:h-auto lg:min-h-[400px]">
                    <img
                      src={featured.image}
                      alt={featured.title}
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-black/15"></div>
                    <div className="absolute bottom-0 left-0 right-0 z-10 p-4 sm:p-6 lg:p-8 text-white">
                      {featured.tag && (
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-600 text-white mb-2">
                          {featured.tag}
                        </span>
                      )}
                      <h3 className="text-lg sm:text-2xl lg:text-3xl font-bold mb-1.5 sm:mb-2 line-clamp-2">
                        {featured.title}
                      </h3>
                      {featured.description && (
                        <p className="text-xs sm:text-sm lg:text-base mb-3 line-clamp-2 opacity-90 leading-relaxed">
                          {featured.description}
                        </p>
                      )}
                      <Link
                        to={featured.link}
                        className="inline-flex items-center justify-center px-4 sm:px-6 py-2 sm:py-2.5 rounded-lg bg-white text-gray-900 font-bold text-xs sm:text-sm hover:bg-gray-100 transition shadow-lg"
                      >
                        {featured.ctaText}
                      </Link>
                    </div>
                  </div>

                  {/* Right: Secondary Cards (only rendered if there are 2+ items) */}
                  {secondary.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-col flex-1 gap-3 sm:gap-4">
                      {secondary.map((item) => (
                        <div
                          key={item.id}
                          className="flex-1 rounded-xl overflow-hidden bg-black relative group min-h-[140px] sm:min-h-[165px]"
                        >
                          <img
                            src={item.image}
                            alt={item.title}
                            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-black/15"></div>
                          <div className="absolute bottom-0 left-0 right-0 z-10 p-4 text-white">
                            <h4 className="font-bold text-sm sm:text-base lg:text-lg mb-1 line-clamp-1">
                              {item.title}
                            </h4>
                            {item.description && (
                              <p className="text-xs mb-2 line-clamp-1 sm:line-clamp-2 opacity-90">
                                {item.description}
                              </p>
                            )}
                            <Link
                              to={item.link}
                              className="inline-flex items-center justify-center px-3.5 py-1.5 rounded-lg bg-white text-gray-900 font-bold text-xs hover:bg-gray-100 transition shadow"
                            >
                              {item.ctaText}
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}
          </section>
        )}

        {/* DYNAMIC CUSTOM HOME SECTIONS */}
        {settings?.homeCustomSections?.length > 0 &&
          settings.homeCustomSections.map((sec, idx) => (
            <section
              key={idx}
              className="mt-10 bg-white border border-gray-200 rounded-2xl p-6 sm:p-10 shadow-sm flex flex-col md:flex-row items-center gap-8"
            >
              <div className="flex-1 space-y-3">
                {sec.badge && (
                  <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-red-50 text-red-600">
                    {sec.badge}
                  </span>
                )}
                <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">{sec.title}</h2>
                {sec.subtitle && <p className="text-base font-medium text-gray-700">{sec.subtitle}</p>}
                {sec.body && <p className="text-sm text-gray-600 leading-relaxed">{sec.body}</p>}
                {sec.ctaText && sec.ctaLink && (
                  <div className="pt-2">
                    <Link
                      to={sec.ctaLink}
                      className="inline-block px-6 py-2.5 rounded-lg bg-gray-900 text-white font-semibold text-sm hover:bg-black transition"
                    >
                      {sec.ctaText}
                    </Link>
                  </div>
                )}
              </div>
              {sec.imageUrl && (
                <img
                  src={resolveImageUrl(sec.imageUrl)}
                  alt={sec.title}
                  className="w-full md:w-72 h-52 object-cover rounded-xl border"
                />
              )}
            </section>
          ))}

        {/* SERVICE FEATURES (Dynamic List from Admin) */}
        <section className="mt-12 sm:mt-16 mb-0 relative bg-white border-t border-b border-neutral py-8 sm:py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8 lg:gap-12">
              {(settings?.serviceFeatures?.length
                ? settings.serviceFeatures
                : [
                    { title: settings?.service1Title, desc: settings?.service1Desc, icon: "zap" },
                    { title: settings?.service2Title, desc: settings?.service2Desc, icon: "headset" },
                    { title: settings?.service3Title, desc: settings?.service3Desc, icon: "shield" },
                  ]
              ).map((feat, idx) => {
                const IconComp =
                  feat.icon === "zap"
                    ? MdBolt
                    : feat.icon === "headset"
                    ? MdHeadsetMic
                    : feat.icon === "truck"
                    ? MdLocalShipping
                    : feat.icon === "file"
                    ? MdDescription
                    : MdCheckCircle;
                return (
                  <div key={idx} className="flex flex-col items-center text-center px-4">
                    <div className="rounded-full bg-white border-2 border-neutral p-4 sm:p-5 mb-4 sm:mb-5 w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center shadow-sm hover:shadow-md transition-shadow">
                      <IconComp size={28} className="sm:w-8 sm:h-8 text-primary-dark" />
                    </div>
                    <h3 className="font-bold text-base sm:text-lg mb-2 text-gray-900">{tr(feat.title)}</h3>
                    <p className="text-gray-500 text-sm sm:text-base max-w-xs mx-auto leading-relaxed">
                      {tr(feat.desc)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <div className="h-10" />
      </main>
    </div>
  );
}
