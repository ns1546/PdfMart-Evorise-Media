import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import { useLanguage } from "../context/LanguageContext";
import { orderAPI, couponAPI } from "../services/api";
import { toast } from "react-toastify";
import { formatPrice } from "../utils/currency";
import { resolveImageUrl } from "../utils/imageUrl";
import { trackInitiateCheckout, trackPurchase } from "../services/analytics";
import { trackFunnelStep } from "../services/funnelTracker";
import { syncOrderToFirestore } from "../services/firestoreService";
import { FileText, BookmarkCheck, Tag, Minus, Plus, Trash2 } from "lucide-react";
import DepotOrderButton from "../components/DepotOrderButton";

const APPLIED_COUPON_KEY = "ecom_applied_coupon";
const GUEST_ORDERS_KEY = "pdfmart_guest_orders";
const GUEST_CHECKOUT_KEY = "pdfmart_guest_checkout";
const FAILED_ATTEMPTS_KEY = "pdfmart_checkout_failed_attempts";

const CheckoutPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { cart, fetchCart, clearCart, updateCartItem, removeFromCart } = useCart();
  const buyNowItem = location.state?.buyNowItem;
  const [buyNowQty, setBuyNowQty] = useState(buyNowItem?.quantity || 1);
  const usingCartItems = Boolean(cart.items && cart.items.length > 0);
  const effectiveItems = usingCartItems
    ? cart.items
    : buyNowItem
    ? [{ _id: `buynow_${buyNowItem.product?._id}`, product: buyNowItem.product, quantity: buyNowQty }]
    : [];
  const effectiveTotal = usingCartItems
    ? cart.total
    : effectiveItems.reduce((sum, i) => {
        const p = i.product || {};
        const price = p.discount ? p.price * (1 - p.discount / 100) : p.price || 0;
        return sum + price * (i.quantity || 1);
      }, 0);

  const handleItemQtyChange = async (item, delta) => {
    const nextQty = (item.quantity || 1) + delta;
    const maxStock = Number(item.product?.stock ?? 999);
    if (nextQty < 1) return;
    if (nextQty > maxStock) {
      toast.info(`Only ${maxStock} available in stock`);
      return;
    }
    if (usingCartItems) {
      await updateCartItem(item._id, nextQty);
    } else {
      setBuyNowQty(nextQty);
    }
  };

  const handleItemRemove = async (item) => {
    if (usingCartItems) {
      await removeFromCart(item._id);
      if (cart.items.length <= 1) {
        navigate("/explore");
      }
    } else {
      toast.info("Item removed from checkout");
      navigate("/explore");
    }
  };
  const { user, isAuthenticated, checkAuth } = useAuth();
  const { settings } = useSettings();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [saveDetails, setSaveDetails] = useState(true);
  const [failedAttempts, setFailedAttempts] = useState(() => {
    try {
      return Number(sessionStorage.getItem(FAILED_ATTEMPTS_KEY) || 0);
    } catch {
      return 0;
    }
  });
  const [lastCheckoutError, setLastCheckoutError] = useState("");
  const shippingTrackedRef = useRef(false);
  const formRef = useRef(null);
  const orderSuccessRef = useRef(false);
  const lastOrderRef = useRef(null);

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(() => {
    try {
      const saved = sessionStorage.getItem(APPLIED_COUPON_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [formData, setFormData] = useState({
    fullName: "",
    address: "",
    city: "",
    postalCode: "",
    country: "Bangladesh",
    phone: "",
    guestEmail: "",
  });
  const [paymentMethod, setPaymentMethod] = useState("bkash");
  const [senderNumber, setSenderNumber] = useState("");
  const [transactionId, setTransactionId] = useState("");

  const cartSummary = effectiveItems.map((i) => ({
    name: i.product?.name || "Item",
    price: i.product?.price || 0,
    quantity: i.quantity || 1,
  }));

  useEffect(() => {
    if (orderSuccessRef.current) return;
    if (!isAuthenticated && settings?.enableGuestCheckout === false) {
      navigate("/login?redirect=/checkout");
      toast.info("Please sign in to complete your order");
      return;
    }

    if (effectiveItems.length === 0) {
      navigate("/cart");
      return;
    }

    trackInitiateCheckout({ items: effectiveItems, total: effectiveTotal });
    trackFunnelStep("checkout_started", {
      customerName: user?.name || "",
      customerEmail: user?.email || "",
      customerPhone: user?.phone || user?.savedCheckout?.phone || "",
      cartValue: effectiveTotal || 0,
      cartItemsCount: effectiveItems.length,
      cartItemsSummary: cartSummary,
    });

    if (user) {
      const saved = user.savedCheckout || {};
      setFormData((prev) => ({
        fullName: saved.fullName || user.name || prev.fullName,
        address: saved.address || user.address || prev.address,
        city: saved.city || prev.city,
        postalCode: saved.postalCode || prev.postalCode,
        country: saved.country || prev.country || "Bangladesh",
        phone: saved.phone || user.phone || prev.phone,
        guestEmail: prev.guestEmail || saved.email || user.email || "",
      }));
      if (settings?.paymentMode === "automated") {
        setPaymentMethod("automated");
      } else if (saved.preferredPaymentMethod) {
        setPaymentMethod(saved.preferredPaymentMethod);
      } else if (settings?.enableBkash !== false) {
        setPaymentMethod("bkash");
      } else if (settings?.enableNagad !== false) {
        setPaymentMethod("nagad");
      } else if (settings?.enableCOD) {
        setPaymentMethod("cash");
      }
      if (saved.bkashNumber || saved.phone || user.phone) {
        setSenderNumber(saved.bkashNumber || saved.nagadNumber || saved.phone || user.phone || "");
      }
    } else {
      try {
        const guestSaved = JSON.parse(localStorage.getItem(GUEST_CHECKOUT_KEY) || "null");
        if (guestSaved) {
          setFormData((prev) => ({ ...prev, ...guestSaved }));
          if (guestSaved.senderNumber) setSenderNumber(guestSaved.senderNumber);
        }
      } catch {}
    }
  }, [isAuthenticated, cart.items.length, user, navigate, settings?.paymentMode]);

  const handleChange = (e) => {
    const key = e.target.name === "email" ? "guestEmail" : e.target.name;
    const next = { ...formData, [key]: e.target.value };
    setFormData(next);

    if (!shippingTrackedRef.current && next.fullName && next.phone && next.address) {
      shippingTrackedRef.current = true;
      trackFunnelStep("shipping_filled", {
        customerName: next.fullName,
        customerEmail: user?.email || "",
        customerPhone: next.phone,
        cartValue: cart.total || 0,
        cartItemsCount: cart.items.length,
        cartItemsSummary: cartSummary,
      });
    }
  };

  const handlePaymentSelect = (method) => {
    setPaymentMethod(method);
    trackFunnelStep("payment_selected", {
      customerName: formData.fullName || user?.name || "",
      customerEmail: user?.email || "",
      customerPhone: formData.phone || user?.phone || "",
      cartValue: cart.total || 0,
      cartItemsCount: cart.items.length,
      cartItemsSummary: cartSummary,
    });
  };

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    try {
      const res = await couponAPI.validateCoupon({
        code: couponInput.trim(),
        cartTotal: cart.total,
      });
      if (res.data?.coupon) {
        setAppliedCoupon(res.data.coupon);
        sessionStorage.setItem(APPLIED_COUPON_KEY, JSON.stringify(res.data.coupon));
        toast.success(res.data.message || "Coupon applied!");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Invalid or expired coupon");
    }
  };

  const isDigitalOnly =
    effectiveItems.length > 0 &&
    effectiveItems.every((item) => item.product?.productType === "digital");

  const discountAmount = appliedCoupon?.discountAmount
    ? Math.min(effectiveTotal, Number(appliedCoupon.discountAmount))
    : 0;
  const discountedSubtotal = Math.max(0, effectiveTotal - discountAmount);
  const freeThreshold = settings?.freeShippingThreshold ?? 1400;
  const standardFee = settings?.standardShippingFee ?? 100;
  const shippingPrice = isDigitalOnly ? 0 : discountedSubtotal >= freeThreshold ? 0 : standardFee;
  const totalPrice = discountedSubtotal + shippingPrice;

  const submitOrderCore = async () => {
    setLoading(true);
    try {
      const shippingAddress = {
        fullName: formData.fullName,
        address: formData.address || (isDigitalOnly ? "Digital Delivery" : ""),
        city: formData.city || (isDigitalOnly ? "Online" : ""),
        postalCode: formData.postalCode || (isDigitalOnly ? "0000" : ""),
        country: formData.country || "Bangladesh",
        phone: formData.phone,
      };

      const isManualMobile = ["bkash", "nagad"].includes(paymentMethod);
      const orderPayloadItems = effectiveItems.map((i) => ({
        productId: i.product?._id || i.productId,
        quantity: i.quantity || 1,
      }));

      const deliveryEmail = (formData.guestEmail || user?.email || "").trim().toLowerCase();
      const res = await orderAPI.createOrder({
        items: orderPayloadItems,
        deliveryEmail,
        guestEmail: !isAuthenticated ? deliveryEmail : undefined,
        shippingAddress,
        paymentMethod,
        ...(isManualMobile
          ? {
              manualPayment: {
                senderNumber: senderNumber.trim(),
                transactionId: transactionId.trim(),
              },
            }
          : {}),
        couponCode: appliedCoupon?.code || "",
        saveCheckoutDetails: isAuthenticated ? saveDetails : false,
      });

      if (res.data?.order) {
        const createdOrder = res.data.order;
        lastOrderRef.current = createdOrder;
        if (!isAuthenticated) {
          try {
            const existingGuest = JSON.parse(localStorage.getItem(GUEST_ORDERS_KEY) || "[]");
            const nextGuest = [
              { orderId: createdOrder._id, token: createdOrder.guestAccessToken || "" },
              ...existingGuest.filter((x) => x.orderId !== createdOrder._id),
            ];
            localStorage.setItem(GUEST_ORDERS_KEY, JSON.stringify(nextGuest));
            localStorage.setItem(
              GUEST_CHECKOUT_KEY,
              JSON.stringify({ ...formData, senderNumber: senderNumber.trim() })
            );
          } catch {}
        }

        trackPurchase(createdOrder);
        syncOrderToFirestore(createdOrder, user);
        trackFunnelStep("order_completed", {
          customerName: formData.fullName,
          customerEmail: user?.email || "",
          customerPhone: formData.phone,
          cartValue: createdOrder.totalPrice || totalPrice,
          cartItemsCount: cart.items.length,
          cartItemsSummary: cartSummary,
        });

        if (paymentMethod === "automated") {
          try {
            const gwRes = await orderAPI.initAutomatedPayment(
              createdOrder._id,
              createdOrder.guestAccessToken || ""
            );
            if (gwRes.data?.gatewayUrl) {
              orderSuccessRef.current = true;
      sessionStorage.removeItem(APPLIED_COUPON_KEY);
              if (isAuthenticated) await fetchCart();
              else await clearCart();
              window.location.href = gwRes.data.gatewayUrl;
              return false;
            }
          } catch (gwErr) {
            toast.warning(gwErr.response?.data?.message || "Order created, please complete payment in My Downloads");
          }
        }
      }

      orderSuccessRef.current = true;
      sessionStorage.removeItem(APPLIED_COUPON_KEY);
      sessionStorage.removeItem(FAILED_ATTEMPTS_KEY);
      setFailedAttempts(0);
      setLastCheckoutError("");
      toast.success("Order placed! Your downloads & order details are ready.");
      if (isAuthenticated) {
        await fetchCart();
        await checkAuth();
      } else {
        await clearCart();
      }
      return true;
    } catch (error) {
      const message = error.response?.data?.message || "Failed to place order";
      const nextAttempts = failedAttempts + 1;
      setFailedAttempts(nextAttempts);
      setLastCheckoutError(message);
      try {
        sessionStorage.setItem(FAILED_ATTEMPTS_KEY, String(nextAttempts));
      } catch {}
      trackFunnelStep("order_failed", {
        customerName: formData.fullName || user?.name || "",
        customerEmail: (formData.guestEmail || user?.email || "").trim(),
        customerPhone: formData.phone || user?.phone || "",
        lastSection: "checkout_payment",
        lastAction: `order_failed_attempt_${nextAttempts}`,
        httpStatus: Number(error.response?.status || 0),
        apiEndpoint: "/orders",
        cartValue: totalPrice,
        cartItemsCount: effectiveItems.length,
        cartItemsSummary: cartSummary,
        errorMessage: message,
      });
      toast.error(message);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const ok = await submitOrderCore();
    if (ok) {
      const ord = lastOrderRef.current;
      if (!isAuthenticated && ord?._id && ord?.guestAccessToken) {
        navigate(`/orders?order=${ord._id}&token=${ord.guestAccessToken}`);
      } else {
        navigate("/orders");
      }
    }
  };

  if (
    (!isAuthenticated && settings?.enableGuestCheckout === false) ||
    (effectiveItems.length === 0 && !orderSuccessRef.current)
  ) {
    return null;
  }

  return (
    <section className="px-4 md:px-12 py-10 max-w-7xl mx-auto">
      <div className="text-sm text-gray-500 mb-6">
        Cart / <span className="text-black font-medium">Checkout</span>
      </div>

      {!isAuthenticated && (
        <div className="mb-6 p-4 rounded-xl bg-gray-50 border border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-sm text-gray-800">
            <strong className="text-gray-900">Fast Guest Checkout Active</strong> — No account required! Just enter your email below to receive your product &amp; order portal.
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <Link
              to="/login?redirect=/checkout"
              className="px-3.5 py-1.5 rounded-lg bg-white border border-gray-300 text-gray-800 hover:bg-gray-100 text-xs font-bold"
            >
              Sign In
            </Link>
            <Link
              to="/signup?redirect=/checkout"
              className="px-3.5 py-1.5 rounded-lg bg-gray-900 hover:bg-black text-white text-xs font-bold"
            >
              Create Account
            </Link>
          </div>
        </div>
      )}

      {user?.savedCheckout?.address && (
        <div className="mb-6 p-3.5 rounded-xl bg-green-50 border border-green-200 text-green-800 text-sm flex items-center gap-2">
          <BookmarkCheck className="w-4 h-4 text-green-600 flex-shrink-0" />
          <span>Your saved shipping &amp; payment details have been pre-filled automatically.</span>
        </div>
      )}

      <form ref={formRef} autoComplete="on" onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          {/* Billing Details */}
          <div>
            <h2 className="text-2xl font-bold mb-6">
              {t("billingDetails")}
            </h2>
            <div className="space-y-4">
              <div>
                <label htmlFor="checkout-fullName" className="block text-sm font-medium mb-1">
                  {t("fullName")}*
                </label>
                <input
                  id="checkout-fullName"
                  type="text"
                  name="fullName"
                  autoComplete="name"
                  value={formData.fullName}
                  onChange={handleChange}
                  required
                  className="w-full border rounded-md px-3 py-2 focus:ring-2 focus:ring-red-500 outline-none"
                />
              </div>
              <div>
                <label htmlFor="checkout-phone" className="block text-sm font-medium mb-1">
                  {t("phone")}*
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  name="phone"
                  autoComplete="tel"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                  className="w-full border rounded-md px-3 py-2 focus:ring-2 focus:ring-red-500 outline-none"
                />
              </div>
              <div>
                <label htmlFor="email" className="block text-sm font-medium mb-1">
                  Delivery Email Address*{" "}
                  <span className="text-xs text-gray-500 font-normal">
                    (we will send your product &amp; order updates here)
                  </span>
                </label>
                <input
                  id="email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  inputMode="email"
                  value={formData.guestEmail || ""}
                  onChange={handleChange}
                  placeholder="yourgmail@gmail.com"
                  required
                  className="w-full border rounded-md px-3 py-2 focus:ring-2 focus:ring-red-500 outline-none"
                />
              </div>
              {!isDigitalOnly && (
                <>
                  <div>
                    <label className="block text-sm font-medium mb-1">Street Address*</label>
                    <input
                      type="text"
                      name="address"
                      value={formData.address}
                      onChange={handleChange}
                      required
                      className="w-full border rounded-md px-3 py-2"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">City*</label>
                      <input
                        type="text"
                        name="city"
                        value={formData.city}
                        onChange={handleChange}
                        required
                        className="w-full border rounded-md px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Postal Code*</label>
                      <input
                        type="text"
                        name="postalCode"
                        value={formData.postalCode}
                        onChange={handleChange}
                        required
                        className="w-full border rounded-md px-3 py-2"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Country*</label>
                    <input
                      type="text"
                      name="country"
                      value={formData.country}
                      onChange={handleChange}
                      required
                      className="w-full border rounded-md px-3 py-2"
                    />
                  </div>
                </>
              )}

              <label className="flex items-center gap-2 pt-2 text-sm text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveDetails}
                  onChange={(e) => setSaveDetails(e.target.checked)}
                  className="rounded border-gray-300 text-red-600"
                />
                Save my address &amp; payment preference for faster future checkout
              </label>
            </div>
          </div>

          {/* Order Summary */}
          <div>
            <h2 className="text-2xl font-bold mb-6">Order Summary</h2>
            <div className="space-y-4 bg-white p-6 rounded-xl border">
              {effectiveItems.map((item) => {
                const product = item.product;
                const price = product.discount
                  ? product.price * (1 - product.discount / 100)
                  : product.price;
                const subtotal = price * item.quantity;

                return (
                  <div key={item._id} className="flex justify-between items-start gap-3 border-b pb-4">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <img
                        src={resolveImageUrl(product.images?.[0] || product.image)}
                        alt={product.name}
                        className="w-16 h-16 object-contain rounded border bg-gray-50 flex-shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <span className="font-medium block text-sm sm:text-base leading-snug">{product.name}</span>
                        {product.productType === "digital" && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded mt-1">
                            <FileText className="w-3 h-3" /> Digital PDF / File
                          </span>
                        )}
                        <div className="flex items-center gap-2 mt-2 flex-wrap">
                          <div className="inline-flex items-center border border-gray-300 rounded-md bg-white">
                            <button
                              type="button"
                              onClick={() => handleItemQtyChange(item, -1)}
                              disabled={(item.quantity || 1) <= 1}
                              className="p-1.5 hover:bg-gray-100 disabled:opacity-40 text-gray-700"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2.5 text-xs font-bold text-gray-900 min-w-[24px] text-center">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleItemQtyChange(item, 1)}
                              className="p-1.5 hover:bg-gray-100 text-gray-700"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleItemRemove(item)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold text-red-600 hover:bg-red-50 transition"
                            aria-label="Remove product"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Remove
                          </button>
                        </div>
                      </div>
                    </div>
                    <span className="font-semibold whitespace-nowrap shrink-0 ml-2">{formatPrice(subtotal)}</span>
                  </div>
                );
              })}

              {/* Promo Coupon Box */}
              <div className="pt-2">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Have a coupon code?"
                      className="w-full border rounded-lg pl-9 pr-3 py-2 text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="px-4 py-2 bg-gray-900 text-white rounded-lg text-sm font-semibold hover:bg-black"
                  >
                    Apply
                  </button>
                </div>
                {appliedCoupon && (
                  <div className="mt-2 flex items-center justify-between text-xs bg-green-50 text-green-800 px-3 py-1.5 rounded">
                    <span>
                      Coupon <strong>{appliedCoupon.code}</strong> (-{formatPrice(discountAmount)})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        orderSuccessRef.current = true;
      sessionStorage.removeItem(APPLIED_COUPON_KEY);
                      }}
                      className="text-red-600 font-semibold"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-2 pt-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">Subtotal:</span>
                  <span>{formatPrice(effectiveTotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-green-600 font-medium">
                    <span>Coupon Discount:</span>
                    <span>-{formatPrice(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-600">Shipping:</span>
                  <span className={shippingPrice === 0 ? "text-green-600 font-medium" : ""}>
                    {shippingPrice === 0 ? (isDigitalOnly ? "Digital (Free)" : "Free") : formatPrice(shippingPrice)}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-lg pt-2 border-t">
                  <span>Total:</span>
                  <span className="text-red-600">{formatPrice(totalPrice)}</span>
                </div>
              </div>

              {/* Payment Methods (Manual Trx Verification vs Automated Gateway) */}
              <div className="space-y-3 pt-4 border-t">
                <h3 className="font-semibold">Payment Method</h3>

                {(settings?.paymentMode === "automated" || settings?.paymentMode === "both") && (
                  <label className="flex items-center gap-2 cursor-pointer p-2.5 rounded-lg border border-blue-200 bg-blue-50/50">
                    <input
                      type="radio"
                      name="payment"
                      value="automated"
                      checked={paymentMethod === "automated"}
                      onChange={() => handlePaymentSelect("automated")}
                    />
                    <span className="font-semibold text-sm text-blue-900">
                      {settings?.automatedGatewayLabel || "Pay Online (bKash / Nagad / Card)"}
                    </span>
                  </label>
                )}

                {settings?.paymentMode !== "automated" && (
                  <>
                    {settings?.enableBkash !== false && (
                      <div className="space-y-2">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="payment"
                            value="bkash"
                            checked={paymentMethod === "bkash"}
                            onChange={() => handlePaymentSelect("bkash")}
                          />
                          <span className="font-medium">bKash (Send Money + Verify Number)</span>
                        </label>
                        {paymentMethod === "bkash" && (
                          <div className="ml-6 p-3 rounded-lg bg-pink-50 border border-pink-200 space-y-2">
                            {settings?.bkashNumber && (
                              <p className="text-xs text-pink-800">
                                Send <strong>{formatPrice(totalPrice)}</strong> to bKash:{" "}
                                <strong className="font-mono text-sm">{settings.bkashNumber}</strong>
                              </p>
                            )}
                            <input
                              type="text"
                              value={senderNumber}
                              onChange={(e) => setSenderNumber(e.target.value)}
                              placeholder="bKash Number (017...) *"
                              required
                              className="w-full border border-pink-300 rounded px-3 py-1.5 text-sm bg-white"
                            />
                            <input
                              type="text"
                              value={transactionId}
                              onChange={(e) => setTransactionId(e.target.value)}
                              placeholder={`TrxID ${settings?.requireTrxId ? "*" : "(Optional)"}`}
                              required={!!settings?.requireTrxId}
                              className="w-full border border-pink-300 rounded px-3 py-1.5 text-sm bg-white font-mono"
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {settings?.enableNagad !== false && (
                      <div className="space-y-2">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="payment"
                            value="nagad"
                            checked={paymentMethod === "nagad"}
                            onChange={() => handlePaymentSelect("nagad")}
                          />
                          <span className="font-medium">Nagad (Send Money + Verify Number)</span>
                        </label>
                        {paymentMethod === "nagad" && (
                          <div className="ml-6 p-3 rounded-lg bg-orange-50 border border-orange-200 space-y-2">
                            {settings?.nagadNumber && (
                              <p className="text-xs text-orange-800">
                                Send <strong>{formatPrice(totalPrice)}</strong> to Nagad:{" "}
                                <strong className="font-mono text-sm">{settings.nagadNumber}</strong>
                              </p>
                            )}
                            <input
                              type="text"
                              value={senderNumber}
                              onChange={(e) => setSenderNumber(e.target.value)}
                              placeholder="Nagad Number (018...) *"
                              required
                              className="w-full border border-orange-300 rounded px-3 py-1.5 text-sm bg-white"
                            />
                            <input
                              type="text"
                              value={transactionId}
                              onChange={(e) => setTransactionId(e.target.value)}
                              placeholder={`TrxID ${settings?.requireTrxId ? "*" : "(Optional)"}`}
                              required={!!settings?.requireTrxId}
                              className="w-full border border-orange-300 rounded px-3 py-1.5 text-sm bg-white font-mono"
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {settings?.enableCOD && (
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="payment"
                          value="cash"
                          checked={paymentMethod === "cash"}
                          onChange={() => handlePaymentSelect("cash")}
                        />
                        <span>Cash on Delivery</span>
                      </label>
                    )}

                    {settings?.enableCard && (
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="payment"
                          value="card"
                          checked={paymentMethod === "card"}
                          onChange={() => handlePaymentSelect("card")}
                        />
                        <span>Credit / Debit Card</span>
                      </label>
                    )}
                  </>
                )}
              </div>

              {settings?.checkoutNote && (
                <p className="text-xs text-gray-500 pt-1">{settings.checkoutNote}</p>
              )}

              <div className="pt-3">
                <DepotOrderButton
                  label={loading ? t("placingOrder") : t("placeOrder")}
                  doneLabel="Order Placed"
                  brandName={(settings?.storeName || "PDFMART").toUpperCase().slice(0, 8)}
                  onOrder={async () => {
                    if (loading) return false;
                    if (formRef.current && !formRef.current.reportValidity()) {
                      return false;
                    }
                    return await submitOrderCore();
                  }}
                  onAnimationDone={() => {
                    setTimeout(() => {
                      const ord = lastOrderRef.current;
                      if (!isAuthenticated && ord?._id && ord?.guestAccessToken) {
                        navigate(`/orders?order=${ord._id}&token=${ord.guestAccessToken}`);
                      } else {
                        navigate("/orders");
                      }
                    }, 550);
                  }}
                />
              </div>

              {failedAttempts >= 2 && (() => {
                const rawWa = settings?.storeWhatsapp || "https://wa.me/8801607084155";
                const itemLines = effectiveItems
                  .map((i) => `• ${i.product?.name || "Item"} × ${i.quantity || 1}`)
                  .join("\n");
                const waBackupMsg = encodeURIComponent(
                  `Hello ${settings?.storeName || "PDFMart"}! I tried placing my order ${failedAttempts} times on the website and got an error (${lastCheckoutError || "Checkout issue"}).\n\nPlease help complete my order on WhatsApp:\n${itemLines}\nTotal: ${formatPrice(totalPrice)}\n\nName: ${formData.fullName || "N/A"}\nPhone: ${formData.phone || "N/A"}\nEmail: ${formData.guestEmail || user?.email || "N/A"}\nPayment: ${paymentMethod.toUpperCase()}${senderNumber ? ` from ${senderNumber}` : ""}${transactionId ? ` (TrxID: ${transactionId})` : ""}`
                );
                const waBackupUrl = rawWa.includes("?")
                  ? `${rawWa}&text=${waBackupMsg}`
                  : `${rawWa}?text=${waBackupMsg}`;
                return (
                  <div className="mt-3 p-4 rounded-xl bg-green-600 text-white shadow-md space-y-2">
                    <p className="text-sm font-extrabold">
                      Having trouble placing your order? ({failedAttempts} failed attempts)
                    </p>
                    <p className="text-xs text-green-50 leading-relaxed">
                      No worries! Tap below to send your complete order directly on WhatsApp and get instant manual confirmation.
                    </p>
                    <a
                      href={waBackupUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        trackFunnelStep("payment_selected", {
                          customerName: formData.fullName || user?.name || "",
                          customerEmail: formData.guestEmail || user?.email || "",
                          customerPhone: formData.phone || user?.phone || "",
                          lastSection: "checkout_whatsapp_backup",
                          lastAction: "clicked_whatsapp_backup_after_2_fails",
                          cartValue: totalPrice,
                          cartItemsSummary: cartSummary,
                        })
                      }
                      className="block w-full text-center py-2.5 px-4 rounded-lg bg-white text-green-700 hover:bg-green-50 font-extrabold text-sm transition"
                    >
                      Complete Order via WhatsApp (Backup) →
                    </a>
                  </div>
                );
              })()}

              {settings?.enableWhatsappDelivery !== false && (() => {
                const rawWa = settings?.storeWhatsapp || "https://wa.me/8801607084155";
                const names = effectiveItems.map((i) => i.product?.name || "Item").join(", ");
                const msg = encodeURIComponent(
                  `Hello! I'm checking out on ${settings?.storeName || "PDFMart"} for: ${names} (Total: ${formatPrice(totalPrice)}). I need help with my order.`
                );
                const waUrl = rawWa.includes("?") ? `${rawWa}&text=${msg}` : `${rawWa}?text=${msg}`;
                return (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-center rounded-xl border border-green-200 bg-green-50 hover:bg-green-100 text-green-800 text-xs sm:text-sm font-bold transition"
                  >
                    Need help or want WhatsApp support? Chat on WhatsApp
                  </a>
                );
              })()}
            </div>
          </div>
        </div>
      </form>
    </section>
  );
};

export default CheckoutPage;
