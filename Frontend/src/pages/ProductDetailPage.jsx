import { useState, useEffect, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { productAPI, adminAPI } from "../services/api";
import ProductCard from "../components/ProductCard";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import { useLanguage } from "../context/LanguageContext";
import { toast } from "react-toastify";
import { formatPrice } from "../utils/currency";
import { resolveImageUrl } from "../utils/imageUrl";
import { flyToCart } from "../utils/flyToCart";
import { trackViewContent, trackAddToCart } from "../services/analytics";
import { trackFunnelStep } from "../services/funnelTracker";
import { FileText, Zap, Star, CheckCircle2, Trash2 } from "lucide-react";

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedColor, setSelectedColor] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const imgRef = useRef(null);

  const { addToCart } = useCart();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const { user, isAuthenticated } = useAuth();
  const { settings } = useSettings();
  const { t } = useLanguage();
  const reviewsEnabled = settings?.enableReviews !== false;

  useEffect(() => {
    fetchProduct();
    setActiveImage(0);
    setQuantity(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const fetchProduct = async () => {
    setLoading(true);
    try {
      const response = await productAPI.getProductById(id);
      const prod = response.data.product;
      setProduct(prod);
      setSelectedColor(prod.colors?.[0] || "");
      trackViewContent(prod);
      trackFunnelStep("product_view", {
        productId: prod._id,
        productName: prod.name,
      });

      if (prod.category?.slug) {
        const relatedRes = await productAPI.getProductsByCategory(prod.category.slug);
        setRelatedProducts(
          (relatedRes.data.products || []).filter((p) => p._id !== id).slice(0, 4)
        );
      }
    } catch {
      toast.error("Product not found");
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = async () => {
    flyToCart(imgRef.current);
    await addToCart(product._id, quantity, product);
    trackAddToCart(product, quantity);
  };

  const handleBuyNow = async () => {
    const res = await addToCart(product._id, quantity, product);
    trackAddToCart(product, quantity);
    if (res?.success) {
      if (!isAuthenticated && settings?.enableGuestCheckout === false) {
        navigate("/login?redirect=/checkout");
      } else {
        navigate("/checkout");
      }
    }
  };

  const handleWishlistToggle = async () => {
    if (isInWishlist(product._id)) {
      await removeFromWishlist(product._id);
    } else {
      await addToWishlist(product._id);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.info("Please sign in to post a review");
      navigate(`/login?redirect=/product/${id}`);
      return;
    }
    if (!reviewComment.trim()) return;
    setSubmittingReview(true);
    try {
      const res = await productAPI.addReview(product._id, {
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      if (res.data?.product) {
        setProduct(res.data.product);
      }
      setReviewComment("");
      toast.success("Thank you for your review!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to submit review");
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="animate-pulse">
          <div className="h-96 bg-gray-200 rounded-lg mb-8"></div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <h1 className="text-2xl font-bold mb-4">Product not found</h1>
        <Link to="/explore" className="text-red-500 hover:underline">
          Browse Products
        </Link>
      </div>
    );
  }

  const finalPrice = product.discount
    ? product.price * (1 - product.discount / 100)
    : product.price;
  const gallery = product.images?.length ? product.images : [product.image].filter(Boolean);
  const mainImg = resolveImageUrl(gallery[activeImage] || gallery[0]);

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Left: Interactive Image Gallery */}
        <div>
          <img
            ref={imgRef}
            src={mainImg}
            alt={product.name}
            className="w-full rounded-xl border bg-white object-contain h-72 sm:h-96 p-4"
          />
          {gallery.length > 1 && (
            <div className="flex gap-3 mt-4 overflow-x-auto pb-1">
              {gallery.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveImage(i)}
                  className={`w-20 h-20 border-2 rounded-lg overflow-hidden bg-white flex-shrink-0 ${
                    activeImage === i ? "border-red-500" : "border-gray-200"
                  }`}
                >
                  <img
                    src={resolveImageUrl(img)}
                    alt={`${product.name} ${i + 1}`}
                    className="w-full h-full object-contain p-1"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Details */}
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <h1 className="text-3xl font-bold">{product.name}</h1>
            {product.productType === "digital" && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-700">
                <FileText className="w-3.5 h-3.5" /> Digital Download (PDF / File)
              </span>
            )}
          </div>

          {reviewsEnabled && (product.reviewsList?.length > 0 || product.rating > 0) && (
            <div className="flex items-center gap-2 mb-3">
              <span className="text-yellow-500 font-semibold">
                ⭐ {(product.rating || 0).toFixed(1)}
              </span>
              <span className="text-gray-500 text-sm">
                ({product.reviewsList?.length || 0} authentic reviews)
              </span>
            </div>
          )}

          <div className="flex items-center gap-3 mb-2">
            <p className="text-red-500 text-2xl font-bold">{formatPrice(finalPrice)}</p>
            {(product.discount ? product.price : product.oldPrice) > finalPrice && (
              <p className="text-gray-400 line-through text-lg">
                {formatPrice(product.discount ? product.price : product.oldPrice)}
              </p>
            )}
            {product.discount > 0 && (
              <span className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded">
                -{product.discount}%
              </span>
            )}
          </div>

          {product.stock > 0 ? (
            <p className="text-green-600 font-medium mb-4">
              {t("inStock")} ({product.stock} {t("available")})
            </p>
          ) : (
            <p className="text-red-600 font-medium mb-4">{t("outOfStock")}</p>
          )}

          <p className="text-gray-600 mb-4 leading-relaxed">{product.description}</p>

          {product.category && (
            <p className="text-sm text-gray-500 mb-2">
              <strong>Category:</strong> {product.category.name}
            </p>
          )}
          {product.brand && (
            <p className="text-sm text-gray-500 mb-4">
              <strong>Brand:</strong> {product.brand}
            </p>
          )}

          {/* Colors */}
          {product.colors && product.colors.length > 0 && (
            <div className="mb-4">
              <h3 className="font-semibold mb-2 text-sm">Select Color:</h3>
              <div className="flex gap-2">
                {product.colors.map((c, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelectedColor(c)}
                    className={`w-8 h-8 rounded-full border-2 transition ${
                      selectedColor === c ? "ring-2 ring-red-500 ring-offset-2 border-white" : "border-gray-300"
                    }`}
                    style={{ backgroundColor: c }}
                    aria-label={`Color ${c}`}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Quantity + Actions */}
          <div className="flex flex-wrap items-center gap-3 mb-6">
            <div className="flex items-center border rounded-lg bg-white">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3.5 py-2 font-bold"
                disabled={quantity <= 1}
              >
                -
              </button>
              <span className="px-4 py-2 font-semibold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(product.stock || 1, q + 1))}
                className="px-3.5 py-2 font-bold"
                disabled={quantity >= product.stock}
              >
                +
              </button>
            </div>
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={product.stock === 0}
              className="bg-gray-900 text-white px-6 py-2.5 rounded-lg font-semibold hover:bg-black disabled:opacity-50"
            >
              {t("addToCart")}
            </button>
            <button
              type="button"
              onClick={handleBuyNow}
              disabled={product.stock === 0}
              className="bg-red-600 text-white px-6 py-2.5 rounded-lg font-semibold hover:bg-red-700 disabled:opacity-50 flex items-center gap-1.5"
            >
              <Zap className="w-4 h-4" /> {t("buyNow")}
            </button>
            <button
              type="button"
              onClick={handleWishlistToggle}
              className={`px-4 py-2.5 rounded-lg font-medium ${
                isInWishlist(product._id)
                  ? "bg-red-100 text-red-600"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {isInWishlist(product._id) ? "Saved ♥" : "♡ Wishlist"}
            </button>
          </div>

          {product.features && product.features.length > 0 && (
            <div className="mb-6">
              <h3 className="font-semibold mb-2">Key Features:</h3>
              <ul className="list-disc list-inside text-gray-600 space-y-1 text-sm">
                {product.features.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="border rounded-xl p-4 space-y-2 text-sm text-gray-600 bg-white">
            {product.productType === "digital" ? (
              <>
                <p>⚡ Instant Digital Delivery in My Orders</p>
                <p>📄 Downloadable PDF / Digital File Access</p>
              </>
            ) : (
              <p>
                🚚 Free Delivery on orders above{" "}
                {formatPrice(settings?.freeShippingThreshold ?? 1400)}
              </p>
            )}
            <p>🔄 {settings?.service3Desc || "30-Day Money Back Guarantee"}</p>
            <p>🎧 {settings?.service2Desc || "24/7 Customer Support"}</p>
          </div>
        </div>
      </div>

      {/* Authentic Customer Reviews (Admin-toggleable, text + star rating only, no image sharing) */}
      {reviewsEnabled && (
        <div className="mt-12 bg-white rounded-xl border p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-xl font-bold">
                {t("customerReviews")} ({product.reviewsList?.length || 0})
              </h2>
              <p className="text-xs text-gray-500">
                Verified text &amp; star ratings from real PDFMart members
              </p>
            </div>
            {product.reviewsList?.length > 0 && (
              <div className="text-right">
                <span className="text-2xl font-extrabold text-gray-900">
                  {(
                    product.reviewsList.reduce((s, r) => s + r.rating, 0) /
                    product.reviewsList.length
                  ).toFixed(1)}
                </span>
                <span className="text-sm text-gray-500"> / 5.0</span>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmitReview} className="mb-6 pb-6 border-b space-y-3">
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold text-gray-700">Your Rating:</span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className={star <= reviewRating ? "text-yellow-400" : "text-gray-300"}
                  >
                    <Star className="w-5 h-5 fill-current" />
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder={
                  isAuthenticated
                    ? "Write your honest review (text only)..."
                    : "Sign in to write an authentic review..."
                }
                required
                className="flex-1 border rounded-lg px-3 py-2 text-sm"
              />
              <button
                type="submit"
                disabled={submittingReview}
                className="px-5 py-2 bg-gray-900 text-white rounded-lg text-sm font-semibold hover:bg-black disabled:opacity-50"
              >
                {submittingReview ? "..." : t("submitReview")}
              </button>
            </div>
          </form>

          {product.reviewsList?.length > 0 ? (
            <div className="space-y-4">
              {product.reviewsList.map((r, i) => (
                <div key={r._id || i} className="border-b pb-3 last:border-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-gray-900">{r.userName}</span>
                      {r.verifiedPurchase && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-green-100 text-green-700">
                          <CheckCircle2 className="w-3 h-3" /> Verified Buyer
                        </span>
                      )}
                      {r.createdAt && (
                        <span className="text-[11px] text-gray-400">
                          {new Date(r.createdAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-yellow-500 text-xs">{"⭐".repeat(r.rating)}</span>
                      {user?.role === "admin" && r._id && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const res = await adminAPI.deleteProductReview(product._id, r._id);
                              if (res.data?.product) setProduct(res.data.product);
                              toast.success("Review removed");
                            } catch {
                              toast.error("Failed to remove review");
                            }
                          }}
                          className="p-1 text-red-500 hover:bg-red-50 rounded"
                          title="Delete Review (Admin)"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">{r.comment}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500">No written reviews yet. Be the first to review!</p>
          )}
        </div>
      )}

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <div className="mt-12">
          <h2 className="text-xl font-bold mb-4">{t("relatedItems")}</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {relatedProducts.map((p) => (
              <Link key={p._id} to={`/product/${p._id}`}>
                <ProductCard product={p} />
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
