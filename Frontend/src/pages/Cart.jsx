import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { FaTrash } from "react-icons/fa";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import { couponAPI } from "../services/api";
import { formatPrice } from "../utils/currency";
import { resolveImageUrl } from "../utils/imageUrl";
import { toast } from "react-toastify";

const APPLIED_COUPON_KEY = "ecom_applied_coupon";

const CartPage = () => {
  const navigate = useNavigate();
  const { cart, loading, updateCartItem, removeFromCart, fetchCart } = useCart();
  const { isAuthenticated } = useAuth();
  const { settings } = useSettings();
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(() => {
    try {
      const saved = sessionStorage.getItem(APPLIED_COUPON_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      fetchCart();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  const cartItems = cart?.items || [];
  const cartTotal = cart?.total || 0;
  const isDigitalOnly =
    cartItems.length > 0 &&
    cartItems.every((item) => (item.product || item)?.productType === "digital");

  const discountAmount = appliedCoupon?.discountAmount
    ? Math.min(cartTotal, Number(appliedCoupon.discountAmount))
    : 0;
  const discountedSubtotal = Math.max(0, cartTotal - discountAmount);
  const freeThreshold = settings?.freeShippingThreshold ?? 1400;
  const standardFee = settings?.standardShippingFee ?? 100;
  const shippingPrice = isDigitalOnly ? 0 : discountedSubtotal >= freeThreshold ? 0 : standardFee;
  const finalTotal = discountedSubtotal + shippingPrice;

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setApplyingCoupon(true);
    try {
      const res = await couponAPI.validateCoupon({
        code: couponCode.trim(),
        cartTotal,
      });
      if (res.data?.coupon) {
        setAppliedCoupon(res.data.coupon);
        sessionStorage.setItem(APPLIED_COUPON_KEY, JSON.stringify(res.data.coupon));
        toast.success(res.data.message || "Coupon applied!");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Invalid or expired coupon");
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode("");
    sessionStorage.removeItem(APPLIED_COUPON_KEY);
  };

  const handleProceedToCheckout = () => {
    if (!isAuthenticated && settings?.enableGuestCheckout === false) {
      toast.info("Please sign in or create an account to complete checkout");
      navigate("/login?redirect=/checkout");
      return;
    }
    navigate("/checkout");
  };

  if (loading) {
    return (
      <section className="px-4 md:px-12 py-10">
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500 mx-auto"></div>
        </div>
      </section>
    );
  }

  return (
    <section className="px-4 md:px-12 py-10 max-w-7xl mx-auto">
      <div className="text-sm text-gray-500 mb-6">
        Home / <span className="text-black font-medium">Cart</span>
      </div>

      {cartItems.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border">
          <p className="text-gray-500 text-lg mb-4">Your cart is empty</p>
          <Link to="/explore" className="text-red-500 hover:underline font-semibold">
            Continue Shopping
          </Link>
        </div>
      ) : (
        <>
          {/* Cart Table */}
          <div className="bg-white border rounded-lg shadow-sm p-4 md:p-6">
            <div className="grid grid-cols-4 font-semibold text-gray-700 pb-3 border-b hidden md:grid">
              <span>Product</span>
              <span className="text-center">Price</span>
              <span className="text-center">Quantity</span>
              <span className="text-right">Subtotal</span>
            </div>

            {cartItems.map((item) => {
              const product = item.product || item;
              const productPrice = product?.price || 0;
              const discount = product?.discount || 0;
              const price = discount > 0 ? productPrice * (1 - discount / 100) : productPrice;
              const quantity = item?.quantity || 1;
              const subtotal = price * quantity;

              return (
                <div
                  key={item._id || item.id}
                  className="grid grid-cols-1 md:grid-cols-4 items-center py-4 border-b gap-4"
                >
                  <div className="flex items-center gap-4">
                    <img
                      src={resolveImageUrl(product?.images?.[0] || product?.image)}
                      alt={product?.name || "Product"}
                      className="w-16 h-16 object-contain"
                    />
                    <div>
                      <span className="font-medium">{product?.name || "Product"}</span>
                      {product?.brand && (
                        <p className="text-sm text-gray-500">{product.brand}</p>
                      )}
                    </div>
                  </div>

                  <div className="text-center">
                    <span className="text-red-500 font-semibold">{formatPrice(price)}</span>
                    {product?.oldPrice && product.oldPrice > price && (
                      <span className="text-gray-400 line-through text-sm ml-2">
                        {formatPrice(product.oldPrice)}
                      </span>
                    )}
                  </div>

                  <div className="flex justify-center">
                    <select
                      value={quantity}
                      onChange={(e) => updateCartItem(item._id || item.id, parseInt(e.target.value))}
                      className="border rounded-md px-2 py-1"
                    >
                      {[...Array(Math.max(1, Math.min(product?.stock || 10, 10)))].map((_, i) => (
                        <option key={i + 1} value={i + 1}>
                          {i + 1}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center justify-end gap-3">
                    <span className="font-semibold">{formatPrice(subtotal)}</span>
                    <button
                      onClick={() => removeFromCart(item._id || item.id)}
                      className="text-red-500 hover:text-red-700"
                      aria-label="Remove item"
                    >
                      <FaTrash />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap justify-between mt-6 gap-3">
            <Link to="/explore" className="border px-4 py-2 rounded-md hover:bg-gray-100 bg-white">
              Return To Shop
            </Link>
            <button onClick={fetchCart} className="border px-4 py-2 rounded-md hover:bg-gray-100 bg-white">
              Update Cart
            </button>
          </div>

          {/* Coupon + Cart Total */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-8">
            <div>
              <form onSubmit={handleApplyCoupon} className="flex gap-3">
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="Coupon code (e.g. EVORISE10)"
                  className="flex-1 min-w-0 border rounded-md h-12 px-3 text-sm bg-white"
                />
                <button
                  type="submit"
                  disabled={applyingCoupon}
                  className="bg-red-500 text-white px-4 py-1 rounded-md hover:bg-red-600 h-12 text-sm font-semibold whitespace-nowrap disabled:opacity-50"
                >
                  {applyingCoupon ? "Checking..." : "Apply Coupon"}
                </button>
              </form>
              {appliedCoupon && (
                <div className="mt-2 flex items-center justify-between bg-green-50 border border-green-200 text-green-800 px-3 py-2 rounded-md text-xs">
                  <span>
                    Coupon <strong>{appliedCoupon.code}</strong> applied (-{formatPrice(discountAmount)})
                  </span>
                  <button onClick={handleRemoveCoupon} className="text-red-600 font-semibold hover:underline">
                    Remove
                  </button>
                </div>
              )}
            </div>

            <div className="border rounded-lg p-6 bg-white">
              <h3 className="font-semibold text-lg mb-4">Cart Total</h3>
              <div className="flex justify-between py-2 border-b">
                <span>Subtotal:</span>
                <span>{formatPrice(cartTotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between py-2 border-b text-green-600 font-medium">
                  <span>Coupon Discount ({appliedCoupon.code}):</span>
                  <span>-{formatPrice(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between py-2 border-b">
                <span>Shipping:</span>
                <span className={shippingPrice === 0 ? "text-green-600 font-medium" : ""}>
                  {shippingPrice === 0 ? (isDigitalOnly ? "Digital (Free)" : "Free") : formatPrice(shippingPrice)}
                </span>
              </div>
              <div className="flex justify-between py-2 font-bold text-lg">
                <span>Total:</span>
                <span className="text-red-600">{formatPrice(finalTotal)}</span>
              </div>
              <button
                onClick={handleProceedToCheckout}
                className="w-full bg-red-500 text-white py-3 rounded-md mt-4 font-semibold hover:bg-red-600 transition"
              >
                Proceed to checkout
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
};

export default CartPage;
