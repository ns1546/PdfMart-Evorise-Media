import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { productAPI, categoryAPI } from "../services/api";
import { useLanguage } from "../context/LanguageContext";
import ProductCard from "../components/ProductCard";
import { toast } from "react-toastify";
import {
  Package,
  Smartphone,
  Laptop,
  Watch,
  Camera,
  Headphones,
  Gamepad2,
  Grid3x3,
  ChevronDown,
} from "lucide-react";

const iconMap = {
  Phones: Smartphone,
  Computers: Laptop,
  SmartWatch: Watch,
  Camera: Camera,
  Headphones: Headphones,
  Gaming: Gamepad2,
};

export default function Explore() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get("category") || null
  );
  const [searchQuery, setSearchQuery] = useState(searchParams.get("search") || "");
  const [sortBy, setSortBy] = useState(searchParams.get("sortBy") || "createdAt");
  const [sortOrder, setSortOrder] = useState(searchParams.get("sortOrder") || "desc");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [mobileCatOpen, setMobileCatOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const { t } = useLanguage();

  // Sync URL query params when navigating via Navbar/Hero links
  useEffect(() => {
    const cat = searchParams.get("category") || null;
    const q = searchParams.get("search") || "";
    const sb = searchParams.get("sortBy") || "createdAt";
    const so = searchParams.get("sortOrder") || "desc";
    setSelectedCategory(cat);
    setSearchQuery(q);
    setSortBy(sb);
    setSortOrder(so);
    setPage(1);
  }, [searchParams]);

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory, page, searchQuery, sortBy, sortOrder, inStockOnly]);

  const fetchCategories = async () => {
    try {
      const response = await categoryAPI.getCategories();
      setCategories(response.data.categories || []);
    } catch {
      toast.error("Failed to load categories");
    }
  };

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params = {
        page,
        limit: 12,
        sortBy,
        sortOrder,
      };
      if (selectedCategory) params.category = selectedCategory;
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (inStockOnly) params.inStock = "true";

      const response = await productAPI.getProducts(params);
      setProducts(response.data.products || []);
      setTotalPages(response.data.pagination?.pages || 1);
    } catch {
      toast.error("Failed to load products");
    } finally {
      setLoading(false);
    }
  };

  const updateQueryParams = (updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([k, v]) => {
      if (v) next.set(k, v);
      else next.delete(k);
    });
    setSearchParams(next);
  };

  const handleCategoryClick = (categorySlug) => {
    const nextSlug = categorySlug === selectedCategory ? null : categorySlug;
    setSelectedCategory(nextSlug);
    setPage(1);
    setMobileCatOpen(false);
    updateQueryParams({ category: nextSlug });
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    updateQueryParams({ search: searchQuery.trim() || null });
  };

  return (
    <div className="bg-[#fafafa] min-h-screen">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-4 sm:py-6 lg:py-8">
        <div className="flex flex-col lg:flex-row gap-4 sm:gap-6 lg:gap-8">
          {/* Sidebar - Dynamic PDF Categories (Collapsible button on mobile) */}
          <aside className="w-full lg:w-64 flex-shrink-0">
            <div className="bg-white rounded-lg border p-3 sm:p-4 lg:sticky lg:top-4">
              <button
                type="button"
                onClick={() => setMobileCatOpen((prev) => !prev)}
                className="w-full flex items-center justify-between lg:hidden py-1 text-left"
                aria-expanded={mobileCatOpen}
              >
                <span className="flex items-center gap-2 font-bold text-base text-gray-900">
                  <Grid3x3 className="h-4 w-4 text-red-500" />
                  <span>
                    {t("categories")}
                    {selectedCategory
                      ? `: ${categories.find((c) => c.slug === selectedCategory)?.name || selectedCategory}`
                      : ` (${categories.length})`}
                  </span>
                </span>
                <ChevronDown
                  className={`h-5 w-5 text-gray-500 transition-transform duration-200 ${
                    mobileCatOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
              <h2 className="hidden lg:block text-xl font-bold mb-4">{t("categories")}</h2>
              <div className={`${mobileCatOpen ? "block mt-3 pt-3 border-t border-gray-100" : "hidden"} lg:block space-y-1.5 sm:space-y-2 max-h-[360px] lg:max-h-[480px] overflow-y-auto`}>
                <button
                  onClick={() => handleCategoryClick(null)}
                  className={`w-full text-left px-3 sm:px-4 py-2 rounded-md transition flex items-center gap-2 text-sm sm:text-base ${
                    !selectedCategory
                      ? "bg-red-500 text-white"
                      : "bg-gray-100 hover:bg-gray-200"
                  }`}
                >
                  <Grid3x3 className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                  <span>{t("allProducts")}</span>
                </button>
                {categories.map((category) => {
                  const IconComponent = iconMap[category.name] || Package;
                  const hasEmojiIcon = category.icon && category.icon !== "Package";
                  return (
                    <button
                      key={category._id}
                      onClick={() => handleCategoryClick(category.slug)}
                      className={`w-full text-left px-3 sm:px-4 py-2 rounded-md transition flex items-center gap-2 text-sm sm:text-base ${
                        selectedCategory === category.slug
                          ? "bg-red-500 text-white"
                          : "bg-gray-100 hover:bg-gray-200"
                      }`}
                    >
                      {hasEmojiIcon ? (
                        <span className="text-base flex-shrink-0">{category.icon}</span>
                      ) : (
                        <IconComponent className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                      )}
                      <span className="truncate">{category.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Main Content */}
          <main className="flex-1 min-w-0">
            {/* Search & Filters Bar */}
            <div className="flex flex-col sm:flex-row gap-3 mb-4 sm:mb-6">
              <form onSubmit={handleSearch} className="flex gap-2 flex-1">
                <input
                  type="text"
                  placeholder={t("searchPlaceholder")}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="flex-1 border rounded-md px-3 sm:px-4 py-2 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-red-500 bg-white"
                />
                <button
                  type="submit"
                  className="bg-red-500 text-white px-4 sm:px-6 py-2 rounded-md hover:bg-red-600 transition text-sm sm:text-base whitespace-nowrap"
                >
                  {t("search")}
                </button>
              </form>

              <div className="flex items-center gap-3">
                <select
                  value={`${sortBy}:${sortOrder}`}
                  onChange={(e) => {
                    const [sb, so] = e.target.value.split(":");
                    setSortBy(sb);
                    setSortOrder(so);
                    setPage(1);
                  }}
                  className="border rounded-md px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  <option value="createdAt:desc">Newest</option>
                  <option value="price:asc">Price: Low to High</option>
                  <option value="price:desc">Price: High to Low</option>
                  <option value="rating:desc">Top Rated</option>
                  <option value="discount:desc">Biggest Discount</option>
                </select>
                <label className="flex items-center gap-1.5 text-sm text-gray-700 whitespace-nowrap cursor-pointer">
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => {
                      setInStockOnly(e.target.checked);
                      setPage(1);
                    }}
                    className="rounded text-red-500"
                  />
                  In Stock
                </label>
              </div>
            </div>

            {/* Products Grid */}
            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="bg-white rounded-xl border h-[280px] sm:h-[320px] animate-pulse" />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-8 sm:py-12 bg-white rounded-xl border">
                <p className="text-gray-500 text-base sm:text-lg mb-3">No products found</p>
                <button
                  onClick={() => {
                    setSelectedCategory(null);
                    setSearchQuery("");
                    setInStockOnly(false);
                    setSearchParams({});
                  }}
                  className="text-red-500 hover:underline text-sm font-semibold"
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                  {products.map((product) => (
                    <Link key={product._id} to={`/product/${product._id}`}>
                      <ProductCard product={product} />
                    </Link>
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex flex-wrap justify-center gap-2 mt-6 sm:mt-8">
                    <button
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                      className="px-3 sm:px-4 py-2 border rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100 transition text-sm sm:text-base bg-white"
                    >
                      Previous
                    </button>
                    <span className="px-3 sm:px-4 py-2 text-sm sm:text-base flex items-center">
                      Page {page} of {totalPages}
                    </span>
                    <button
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                      className="px-3 sm:px-4 py-2 border rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100 transition text-sm sm:text-base bg-white"
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
