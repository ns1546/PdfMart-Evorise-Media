import { useRef } from "react";
import { FaHeart, FaRegEye, FaStar, FaTrash, FaShoppingCart } from "react-icons/fa";
import { useCart } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { useSettings } from "../context/SettingsContext";
import { useLanguage } from "../context/LanguageContext";
import { useNavigate } from "react-router-dom";
import { formatPrice } from "../utils/currency";
import { resolveImageUrl } from "../utils/imageUrl";
import { trackAddToCart } from "../services/analytics";
import { flyToCart } from "../utils/flyToCart";

function ProductCard({ product, variant = "default" }) {
  const cardRef = useRef(null);
  const { addToCart } = useCart();
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist();
  const { settings } = useSettings();
  const { t } = useLanguage();
  const navigate = useNavigate();

  // Handle both old and new product structure
  const name = product.name || product.title;
  const image = resolveImageUrl(product.images?.[0] || product.image);
  const price = product.discount
    ? product.price * (1 - product.discount / 100)
    : product.price;
  const oldPrice = product.discount ? product.price : product.oldPrice;
  const discount = product.discount || 0;
  const hasRealReviewsList = Array.isArray(product.reviewsList);
  const reviews = hasRealReviewsList ? product.reviewsList.length : 0;
  const rating =
    reviews > 0
      ? product.reviewsList.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / reviews
      : 0;
  const stock = Number(product.stock ?? 0);
  const reviewsEnabled = settings?.enableReviews !== false;

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    flyToCart(cardRef.current);
    addToCart(product._id || product.id, 1, product);
    trackAddToCart(product, 1);
  };

  const handleBuyNow = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    await addToCart(product._id || product.id, 1, product);
    trackAddToCart(product, 1);
    navigate("/checkout", {
      state: { buyNowItem: { product, quantity: 1 } },
    });
  };

  const handleWishlistToggle = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isInWishlist(product._id || product.id)) {
      removeFromWishlist(product._id || product.id);
    } else {
      addToWishlist(product._id || product.id);
    }
  };

  const handleRemoveFromWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    removeFromWishlist(product._id || product.id);
  };

  const handleView = (e) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(`/product/${product._id || product.id}`);
  };

  return (
    <div
      ref={cardRef}
      className="relative bg-white rounded-xl border border-gray-200 flex flex-col h-full transition-shadow hover:shadow-lg cursor-pointer w-full max-w-[280px] mx-auto overflow-hidden"
    >
      {/* Discount badge */}
      {discount > 0 && (
        <span className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 bg-red-600 text-white text-[10px] sm:text-xs font-bold px-2 py-0.5 rounded-full z-10 shadow-sm">
          -{discount}%
        </span>
      )}

      {/* Action icons */}
      <div className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 flex gap-1.5 z-10">
        {variant === "wishlist" ? (
          <button
            onClick={handleRemoveFromWishlist}
            className="p-1 rounded-full bg-white border hover:bg-gray-100"
          >
            <FaTrash className="text-gray-500" />
          </button>
        ) : variant === "viewOnly" ? (
          <button
            onClick={handleView}
            className="p-1 rounded-full bg-white border hover:bg-gray-100"
          >
            <FaRegEye className="text-gray-500" />
          </button>
        ) : (
          <>
            <button
              onClick={handleWishlistToggle}
              className={`p-1 rounded-full bg-white border hover:bg-gray-100 ${
                isInWishlist(product._id || product.id) ? "text-red-500" : ""
              }`}
            >
              <FaHeart className={isInWishlist(product._id || product.id) ? "fill-current" : ""} />
            </button>
            <button
              onClick={handleView}
              className="p-1 rounded-full bg-white border hover:bg-gray-100"
            >
              <FaRegEye className="text-gray-500" />
            </button>
          </>
        )}
      </div>

      {/* Product image */}
      <div className="flex items-center justify-center p-2.5 sm:p-4 aspect-square sm:aspect-auto sm:min-h-[190px] bg-gray-50/50">
        <img
          src={image || "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&fit=crop"}
          alt={name}
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&fit=crop";
          }}
          className="w-full h-full object-contain max-h-36 sm:max-h-40"
        />
      </div>

      {/* Product info */}
      <div className="px-2.5 sm:px-4 pt-2 pb-2.5 sm:pb-4 flex flex-col flex-1 justify-between">
        <div>
          <div className="font-semibold text-xs sm:text-sm mb-1.5 line-clamp-2 overflow-hidden leading-[1.2rem] sm:leading-[1.35rem] max-h-[2.4rem] sm:max-h-[2.7rem] text-gray-900">
            {name}
          </div>
          <div className="flex items-baseline gap-1.5 sm:gap-2 mb-1.5 flex-wrap">
            <span className="text-red-600 font-bold text-sm sm:text-lg">{formatPrice(price)}</span>
            {oldPrice && oldPrice > price && (
              <span className="text-gray-400 line-through text-[11px] sm:text-sm">
                {formatPrice(oldPrice)}
              </span>
            )}
          </div>
          <div className="flex items-center justify-between gap-1 mb-2 flex-wrap">
            {reviewsEnabled ? (
              <div className="flex items-center gap-0.5 text-yellow-500 text-[10px] sm:text-xs whitespace-nowrap">
                {[...Array(5)].map((_, i) => (
                  <FaStar key={i} className={`h-2.5 w-2.5 sm:h-3.5 sm:w-3.5 ${i < Math.floor(rating) ? "fill-current" : "text-gray-300"}`} />
                ))}
                <span className="text-gray-500 ml-0.5 text-[10px] sm:text-[11px]">({reviews})</span>
              </div>
            ) : (
              <span />
            )}
            <span
              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded whitespace-nowrap flex-shrink-0 ${
                stock > 0 ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"
              }`}
            >
              {stock > 0 ? `${t("qty")}: ${stock}` : t("outOfStock")}
            </span>
          </div>
        </div>

        {/* Always-visible mobile-friendly Cart + Buy Now actions */}
        {variant === "default" && (
          <div className="flex items-center gap-1.5 sm:gap-2 pt-1">
            <button
              type="button"
              onClick={handleAddToCart}
              title={t("addToCart")}
              aria-label={t("addToCart")}
              className="p-2 sm:p-2.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-800 transition flex-shrink-0"
            >
              <FaShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
            <button
              type="button"
              onClick={handleBuyNow}
              className="flex-1 py-1.5 sm:py-2 px-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-xs sm:text-sm transition text-center"
            >
              {t("buyNow")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default ProductCard;
