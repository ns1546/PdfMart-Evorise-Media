import { useState, useEffect, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { orderAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import { useLanguage } from "../context/LanguageContext";
import { SearchSortBar } from "../components/TableControls";
import { toast } from "react-toastify";
import { Package, Download, FileText, ExternalLink, MessageCircle, Copy, CheckCircle2, UserPlus, Clock, ShieldCheck } from "lucide-react";
import { formatPrice } from "../utils/currency";
import { isOrderPdfUnlocked, getPdfViewUrl, triggerPdfDownload, downloadAllPdfs } from "../utils/pdfDownload";

const GUEST_ORDERS_KEY = "pdfmart_guest_orders";

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState("createdAt:desc");
  const [lookupPhone, setLookupPhone] = useState("");
  const [lookingUp, setLookingUp] = useState(false);
  const [searchParams] = useSearchParams();
  const { isAuthenticated, signup } = useAuth();
  const { settings } = useSettings();
  const { t } = useLanguage();

  const [quickName, setQuickName] = useState("");
  const [quickEmail, setQuickEmail] = useState("");
  const [quickPassword, setQuickPassword] = useState("");
  const [creatingAccount, setCreatingAccount] = useState(false);

  const filteredOrders = useMemo(() => {
    let list = [...orders];
    if (statusFilter) list = list.filter((o) => o.status === statusFilter);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (o) =>
          (o._id || "").toLowerCase().includes(q) ||
          (o.items || []).some((i) => (i.name || "").toLowerCase().includes(q))
      );
    }
    const [sb, so] = sortBy.split(":");
    list.sort((a, b) => {
      const mul = so === "asc" ? 1 : -1;
      if (sb === "totalPrice") return ((a.totalPrice || 0) - (b.totalPrice || 0)) * mul;
      return (new Date(a.createdAt) - new Date(b.createdAt)) * mul;
    });
    return list;
  }, [orders, search, statusFilter, sortBy]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchOrders();
    } else if (settings?.enableGuestCheckout !== false) {
      fetchGuestOrders();
    } else {
      setLoading(false);
    }
  }, [isAuthenticated, settings?.enableGuestCheckout]);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const response = await orderAPI.getMyOrders();
      setOrders(response.data.orders || []);
    } catch {
      toast.error("Failed to load orders");
    } finally {
      setLoading(false);
    }
  };

  const fetchGuestOrders = async () => {
    setLoading(true);
    try {
      const urlOrderId = searchParams.get("order");
      const urlToken = searchParams.get("token");
      let tokens = [];
      try {
        tokens = JSON.parse(localStorage.getItem(GUEST_ORDERS_KEY) || "[]");
        if (!Array.isArray(tokens)) tokens = [];
      } catch {
        tokens = [];
      }

      if (urlOrderId && urlToken) {
        const exists = tokens.some((t) => t.orderId === urlOrderId && t.token === urlToken);
        if (!exists) {
          tokens = [{ orderId: urlOrderId, token: urlToken }, ...tokens];
          localStorage.setItem(GUEST_ORDERS_KEY, JSON.stringify(tokens));
        }
      }

      if (tokens.length > 0) {
        const res = await orderAPI.lookupGuestOrders({ tokens });
        setOrders(res.data?.orders || []);
      } else {
        setOrders([]);
      }
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  const handleGuestPhoneLookup = async (e) => {
    e.preventDefault();
    if (!lookupPhone.trim()) return;
    setLookingUp(true);
    try {
      const res = await orderAPI.lookupGuestOrders({ query: lookupPhone.trim() });
      const found = res.data?.orders || [];
      setOrders(found);
      if (found.length === 0) {
        toast.info("No orders found for that Phone, Email, TrxID, or Order ID");
      } else {
        toast.success(`Found ${found.length} order(s)!`);
      }
    } catch {
      toast.error("Failed to look up orders");
    } finally {
      setLookingUp(false);
    }
  };

  const allUnlockedPdfs = useMemo(() => {
    const list = [];
    orders.forEach((order) => {
      if (isOrderPdfUnlocked(order, settings)) {
        (order.items || []).forEach((item) => {
          if (item.productType === "digital" && item.digitalFileUrl) {
            list.push(item);
          }
        });
      }
    });
    return list;
  }, [orders, settings]);

  const urlOrderId = searchParams.get("order");
  const latestOrder = useMemo(() => {
    if (urlOrderId) {
      return orders.find((o) => String(o._id) === String(urlOrderId)) || orders[0] || null;
    }
    return orders[0] || null;
  }, [orders, urlOrderId]);

  useEffect(() => {
    if (!isAuthenticated && latestOrder) {
      if (!quickName) setQuickName(latestOrder.shippingAddress?.fullName || "");
      if (!quickEmail) setQuickEmail(latestOrder.guestEmail || "");
    }
  }, [isAuthenticated, latestOrder]);

  const handleQuickCreateAccount = async (e) => {
    e.preventDefault();
    if (!quickName.trim() || !quickEmail.trim()) {
      toast.error("Please enter your name and email");
      return;
    }
    if (quickPassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    setCreatingAccount(true);
    const res = await signup(quickName.trim(), quickEmail.trim(), quickPassword);
    setCreatingAccount(false);
    if (res?.success) {
      setQuickPassword("");
      await fetchOrders();
    }
  };

  if (!isAuthenticated && settings?.enableGuestCheckout === false) {
    return (
      <div className="container mx-auto px-4 py-12 text-center">
        <Package className="h-14 w-14 text-gray-300 mx-auto mb-3" />
        <p className="text-gray-600 text-lg mb-4">Please sign in to view your orders &amp; downloads</p>
        <Link
          to="/login?redirect=/orders"
          className="inline-block px-6 py-2.5 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-700"
        >
          {t("login")}
        </Link>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500 mx-auto"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3">
          <Package className="h-8 w-8 text-red-500" />
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">{t("myDownloads")}</h1>
            {!isAuthenticated && (
              <p className="text-xs text-gray-500">
                No account needed — your guest purchases are saved here, or look up by phone number anytime.
              </p>
            )}
          </div>
        </div>
        {allUnlockedPdfs.length > 0 && (
          <button
            type="button"
            onClick={() => downloadAllPdfs(allUnlockedPdfs)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-bold shadow-sm transition self-start sm:self-auto"
          >
            <Download className="w-4 h-4" />
            Download All PDFs ({allUnlockedPdfs.length})
          </button>
        )}
      </div>

      {urlOrderId && latestOrder && (
        <div className="mb-6 bg-gradient-to-br from-emerald-50 via-white to-green-50 border border-emerald-200 rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-700 flex-shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-gray-900">
                  Order #{String(latestOrder._id).slice(-8).toUpperCase()} Confirmed!
                </h2>
                <p className="text-xs sm:text-sm text-gray-600 mt-0.5">
                  {isOrderPdfUnlocked(latestOrder, settings)
                    ? "Your purchase is ready! Download or open your files directly below — no extra steps needed."
                    : "Your order is saved automatically. Your downloads unlock right here automatically as soon as payment is verified."}
                </p>
              </div>
            </div>
            <span
              className={`self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                isOrderPdfUnlocked(latestOrder, settings)
                  ? "bg-emerald-600 text-white"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              {isOrderPdfUnlocked(latestOrder, settings) ? (
                <>
                  <ShieldCheck className="w-3.5 h-3.5" /> Ready to Download
                </>
              ) : (
                <>
                  <Clock className="w-3.5 h-3.5" /> Pending Verification
                </>
              )}
            </span>
          </div>

          {isOrderPdfUnlocked(latestOrder, settings) &&
            (latestOrder.items || []).some((it) => it.productType === "digital" && it.digitalFileUrl) && (
              <div className="mt-4 pt-4 border-t border-emerald-200/70 flex flex-wrap gap-2">
                {(latestOrder.items || [])
                  .filter((it) => it.productType === "digital" && it.digitalFileUrl)
                  .map((it, idx) => (
                    <div key={idx} className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => triggerPdfDownload(it.digitalFileUrl, it.digitalFileName || `${it.name}.pdf`)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-bold shadow-xs transition"
                      >
                        <Download className="w-4 h-4" />
                        Download {it.name}
                      </button>
                      <a
                        href={getPdfViewUrl(it.digitalFileUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gray-900 hover:bg-black text-white text-xs sm:text-sm font-semibold transition"
                      >
                        <ExternalLink className="w-4 h-4" />
                        View Online
                      </a>
                    </div>
                  ))}
              </div>
            )}
        </div>
      )}

      {!isAuthenticated && (
        <div className="mb-5 bg-white border border-red-200 rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-red-50 text-red-600 flex-shrink-0">
                <UserPlus className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-gray-900">
                  Save {orders.length > 0 ? "Your Purchased Products" : "Your Orders"} to a Permanent Account
                </h3>
                <p className="text-xs text-gray-600 mt-0.5">
                  Set a password once to access all your purchases and PDFs from any device anytime. Already have an account?{" "}
                  <Link to="/login?redirect=/orders" className="text-red-600 font-bold hover:underline">
                    Sign In
                  </Link>
                </p>
              </div>
            </div>

            <form onSubmit={handleQuickCreateAccount} className="grid grid-cols-1 sm:grid-cols-4 gap-2 w-full lg:w-auto lg:min-w-[540px]">
              <input
                type="text"
                value={quickName}
                onChange={(e) => setQuickName(e.target.value)}
                placeholder="Full Name"
                required
                className="border border-gray-300 rounded-lg px-3 py-2 text-xs sm:text-sm focus:ring-2 focus:ring-red-500 outline-none"
              />
              <input
                type="email"
                value={quickEmail}
                onChange={(e) => setQuickEmail(e.target.value)}
                placeholder="Email Address"
                required
                className="border border-gray-300 rounded-lg px-3 py-2 text-xs sm:text-sm focus:ring-2 focus:ring-red-500 outline-none"
              />
              <input
                type="password"
                value={quickPassword}
                onChange={(e) => setQuickPassword(e.target.value)}
                placeholder="Set Password (6+ chars)"
                minLength={6}
                required
                className="border border-gray-300 rounded-lg px-3 py-2 text-xs sm:text-sm focus:ring-2 focus:ring-red-500 outline-none"
              />
              <button
                type="submit"
                disabled={creatingAccount}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-bold whitespace-nowrap transition disabled:opacity-50"
              >
                {creatingAccount ? "Saving..." : "Save to Account"}
              </button>
            </form>
          </div>
        </div>
      )}

      {!isAuthenticated && (
        <form
          onSubmit={handleGuestPhoneLookup}
          className="mb-6 bg-white border border-gray-200 rounded-xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shadow-xs"
        >
          <div className="flex-1">
            <label className="block text-xs font-bold text-gray-700 mb-1">
              Retrieve Purchased PDFs (by Phone, Email, TrxID, or Order ID)
            </label>
            <input
              type="text"
              value={lookupPhone}
              onChange={(e) => setLookupPhone(e.target.value)}
              placeholder="Enter Phone, Email, TrxID, or Order ID..."
              className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={lookingUp}
            className="px-5 py-2.5 sm:mt-5 rounded-lg bg-gray-900 hover:bg-black text-white text-sm font-semibold whitespace-nowrap disabled:opacity-50"
          >
            {lookingUp ? "Searching..." : "Find My PDFs"}
          </button>
        </form>
      )}

      {orders.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg border">
          <Package className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg mb-4">You haven't placed any orders yet</p>
          <Link
            to="/explore"
            className="inline-block bg-red-500 text-white px-6 py-2 rounded-md hover:bg-red-600 transition"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <SearchSortBar
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search by Order ID or PDF / Product name..."
            sortValue={sortBy}
            onSortChange={setSortBy}
            sortOptions={[
              { value: "createdAt:desc", label: "Newest Orders" },
              { value: "createdAt:asc", label: "Oldest Orders" },
              { value: "totalPrice:desc", label: "Highest Amount" },
            ]}
            filters={
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="border rounded-lg px-2.5 py-1.5 text-sm bg-white"
              >
                <option value="">All Status</option>
                <option value="pending">Pending</option>
                <option value="processing">Processing</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </select>
            }
          />
          {filteredOrders.map((order, orderIdx) => (
            <div key={order._id} className="bg-white rounded-lg border p-4 sm:p-6">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-4 pb-4 border-b">
                <div>
                  <p className="text-sm text-gray-500">Order #{orderIdx + 1} • ID</p>
                  <p className="font-semibold">{order._id.slice(-8).toUpperCase()}</p>
                </div>
                <div className="mt-2 md:mt-0">
                  <p className="text-sm text-gray-500">Order Date</p>
                  <p className="font-semibold">
                    {new Date(order.createdAt).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </p>
                </div>
                <div className="mt-2 md:mt-0">
                  <p className="text-sm text-gray-500">Status</p>
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${
                      order.status === "delivered"
                        ? "bg-green-100 text-green-800"
                        : order.status === "pending"
                        ? "bg-yellow-100 text-yellow-800"
                        : order.status === "cancelled"
                        ? "bg-red-100 text-red-800"
                        : "bg-blue-100 text-blue-800"
                    }`}
                  >
                    {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                  </span>
                </div>
                <div className="mt-2 md:mt-0">
                  <p className="text-sm text-gray-500">Total</p>
                  <p className="font-bold text-lg text-red-500">{formatPrice(order.totalPrice)}</p>
                </div>
                <div className="mt-3 md:mt-0 flex flex-wrap items-center gap-2">
                  {order.isGuest && order.guestAccessToken && (
                    <button
                      type="button"
                      onClick={() => {
                        const portalUrl = `${window.location.origin}/orders?order=${order._id}&token=${order.guestAccessToken}`;
                        navigator.clipboard?.writeText(portalUrl);
                        toast.success("Order link copied!");
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold transition"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Copy Link
                    </button>
                  )}
                  {settings?.enableWhatsappDelivery !== false && (() => {
                      const rawWa = settings?.storeWhatsapp || "https://wa.me/8801607084155";
                      const productNames = (order.items || []).map((i) => i.name).join(", ");
                      const msg = encodeURIComponent(
                        `Hello! I placed order #${order._id.slice(-8).toUpperCase()} (${productNames}) for ${formatPrice(order.totalPrice)}.${
                          order.manualPayment?.senderNumber
                            ? ` Paid from ${order.manualPayment.senderNumber}.`
                            : ""
                        } Please check my order.`
                      );
                      const waLink = rawWa.includes("?") ? `${rawWa}&text=${msg}` : `${rawWa}?text=${msg}`;
                      return (
                        <a
                          href={waLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-green-200 bg-green-50 hover:bg-green-100 text-green-700 text-xs font-semibold transition"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          WhatsApp Support
                        </a>
                      );
                  })()}
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-semibold mb-2">
                  Order Items ({order.items?.length || 0}):
                </h3>
                {order.items.map((item, index) => {
                  const productId = typeof item.product === "object" ? item.product?._id : item.product;
                  return (
                    <div
                      key={index}
                      className="flex items-start sm:items-center gap-3 sm:gap-4 p-3 bg-gray-50 rounded-lg border border-gray-100"
                    >
                      <span className="w-6 h-6 rounded-md bg-gray-900 text-white text-xs font-bold flex items-center justify-center flex-shrink-0 mt-1 sm:mt-0">
                        {index + 1}
                      </span>
                      {productId ? (
                        <Link to={`/product/${productId}`} className="flex-shrink-0 group">
                          <img
                            src={item.image || "https://via.placeholder.com/100"}
                            alt={item.name}
                            className="w-14 h-14 sm:w-16 sm:h-16 object-contain bg-white rounded border group-hover:border-red-400 transition"
                          />
                        </Link>
                      ) : (
                        <img
                          src={item.image || "https://via.placeholder.com/100"}
                          alt={item.name}
                          className="w-14 h-14 sm:w-16 sm:h-16 object-contain bg-white rounded border flex-shrink-0"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          {productId ? (
                            <Link
                              to={`/product/${productId}`}
                              className="font-semibold text-gray-900 hover:text-red-600 transition underline-offset-2 hover:underline"
                            >
                              {item.name}
                            </Link>
                          ) : (
                            <p className="font-semibold text-gray-900">{item.name}</p>
                          )}
                          {item.productType === "digital" && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-700">
                              <FileText className="w-3 h-3" /> Digital Product
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                          <p className="text-sm text-gray-500">Quantity: {item.quantity}</p>
                          {productId && (
                            <Link
                              to={`/product/${productId}`}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-700 hover:underline"
                            >
                              View Details <ExternalLink className="w-3 h-3" />
                            </Link>
                          )}
                        </div>
                        {item.productType === "digital" && item.digitalFileUrl && (
                          <div className="mt-2">
                            {isOrderPdfUnlocked(order, settings) ? (
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => triggerPdfDownload(item.digitalFileUrl, item.digitalFileName || `${item.name}.pdf`)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 text-white text-xs font-semibold hover:bg-purple-700 transition"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                  Download {item.digitalFileName || "PDF"}
                                </button>
                                <a
                                  href={getPdfViewUrl(item.digitalFileUrl)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-900 text-white text-xs font-semibold hover:bg-black transition"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                  Open / View PDF Link
                                </a>
                              </div>
                            ) : (
                              <span className="text-xs text-amber-700 bg-amber-50 px-2.5 py-1 rounded inline-block">
                                {order.manualPayment?.verificationStatus === "rejected"
                                  ? "Payment rejected — please contact support"
                                  : "Download unlocks once payment is verified by Admin"}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      <p className="font-semibold text-sm sm:text-base whitespace-nowrap">
                        {formatPrice(item.price * item.quantity)}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 pt-4 border-t">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-500 mb-1">Shipping Address</p>
                    <p className="font-medium">
                      {order.shippingAddress.fullName}
                      <br />
                      {order.shippingAddress.address}
                      <br />
                      {order.shippingAddress.city}, {order.shippingAddress.postalCode}
                      <br />
                      {order.shippingAddress.country}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-500 mb-1">Payment Method</p>
                    <p className="font-medium capitalize">{order.paymentMethod}</p>
                    <p className="text-gray-500 mt-2 mb-1">Payment Status</p>
                    <p className={`font-medium ${order.isPaid ? "text-green-600" : "text-yellow-600"}`}>
                      {order.isPaid ? "Paid & Verified" : "Pending Verification"}
                    </p>
                    {order.manualPayment?.senderNumber && (
                      <div className="mt-2 text-xs text-gray-600 bg-gray-50 p-2 rounded border">
                        <p>
                          <strong>Sender ({order.manualPayment.provider?.toUpperCase()}):</strong>{" "}
                          <span className="font-mono">{order.manualPayment.senderNumber}</span>
                        </p>
                        {order.manualPayment.receiverNumber && (
                          <p>
                            <strong>Paid To:</strong>{" "}
                            <span className="font-mono">{order.manualPayment.receiverNumber}</span>
                          </p>
                        )}
                        {order.manualPayment.transactionId && (
                          <p>
                            <strong>TrxID:</strong>{" "}
                            <span className="font-mono">{order.manualPayment.transactionId}</span>
                          </p>
                        )}
                        <p className="capitalize">
                          <strong>Verification:</strong> {order.manualPayment.verificationStatus}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

