import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ShoppingBag, ChevronUp, ChevronDown, ArrowRight, Trash2 } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useLanguage } from "../context/LanguageContext";
import { formatPrice } from "../utils/currency";
import { resolveImageUrl } from "../utils/imageUrl";

export default function StickyCartBar() {
  const { cart, getCartItemCount, removeFromCart } = useCart();
  const { t } = useLanguage();
  const location = useLocation();
  const [expanded, setExpanded] = useState(false);

  const count = getCartItemCount();
  const items = cart?.items || [];

  // Hide when cart is empty or on cart / checkout / admin pages
  if (
    count === 0 ||
    items.length === 0 ||
    location.pathname.startsWith("/admin") ||
    location.pathname === "/cart" ||
    location.pathname === "/checkout"
  ) {
    return null;
  }

  const latestItem = items[items.length - 1];
  const latestProduct = latestItem?.product || latestItem || {};
  const total =
    typeof cart?.total === "number"
      ? cart.total
      : items.reduce((sum, item) => {
          const p = item.product || item;
          const unitPrice = p.discount
            ? p.price * (1 - p.discount / 100)
            : p.price || item.price || 0;
          return sum + unitPrice * (item.quantity || 1);
        }, 0);

  return (
    <div className="fixed left-0 right-0 bottom-[58px] lg:bottom-4 z-30 px-2 sm:px-4 pointer-events-none">
      <div className="max-w-3xl mx-auto pointer-events-auto">
        {/* Expanded Mini-Cart Drawer */}
        {expanded && (
          <div className="mb-1.5 bg-white border border-gray-200 rounded-xl shadow-2xl p-3 max-h-60 overflow-y-auto space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-gray-700 border-b pb-1.5">
              <span>Items in Your Cart ({count})</span>
              <Link
                to="/cart"
                onClick={() => setExpanded(false)}
                className="text-red-600 hover:underline"
              >
                Edit Cart
              </Link>
            </div>
            {items.map((item, idx) => {
              const p = item.product || item;
              const pid = p._id || item.productId || idx;
              const img = resolveImageUrl(p.images?.[0] || p.image);
              const unitPrice = p.discount
                ? p.price * (1 - p.discount / 100)
                : p.price || item.price || 0;
              return (
                <div
                  key={pid}
                  className="flex items-center gap-2.5 bg-gray-50 p-2 rounded-lg"
                >
                  <img
                    src={img}
                    alt={p.name}
                    className="w-10 h-10 rounded object-contain bg-white border flex-shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-gray-900 truncate">
                      {p.name || item.name}
                    </p>
                    <p className="text-[11px] text-gray-500">
                      Qty: {item.quantity} × {formatPrice(unitPrice)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item._id || p._id || item.productId)}
                    className="p-1.5 text-gray-400 hover:text-red-600"
                    aria-label="Remove item"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Compact Bottom Cart Summary Bar */}
        <div className="bg-gray-900 text-white rounded-xl shadow-2xl px-3 py-2 sm:px-4 sm:py-2.5 flex items-center justify-between gap-2 border border-gray-800">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
          >
            <div className="relative flex-shrink-0">
              <img
                src={resolveImageUrl(latestProduct.images?.[0] || latestProduct.image)}
                alt={latestProduct.name || "Cart item"}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg object-cover bg-white border border-gray-700"
              />
              <span className="absolute -top-1.5 -right-1.5 bg-red-600 text-white text-[10px] font-bold px-1.5 rounded-full min-w-[18px] text-center">
                {count}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1 text-xs sm:text-sm font-bold truncate">
                <ShoppingBag className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />
                <span className="truncate">
                  {items.length === 1
                    ? latestProduct.name || "1 item in cart"
                    : `${count} items • ${latestProduct.name || "PDFs"}`}
                </span>
              </div>
              <div className="text-[11px] sm:text-xs text-gray-300 flex items-center gap-1">
                <span>{t("total")}: <strong className="text-white">{formatPrice(total)}</strong></span>
                {expanded ? (
                  <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                ) : (
                  <ChevronUp className="w-3.5 h-3.5 text-gray-400" />
                )}
              </div>
            </div>
          </button>

          <Link
            to="/checkout"
            className="px-3.5 sm:px-5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-xs sm:text-sm flex items-center gap-1 flex-shrink-0 transition shadow"
          >
            <span>{t("checkout")}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
