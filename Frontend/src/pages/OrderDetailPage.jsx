import { useState, useEffect } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { orderAPI } from "../services/api";
import { useSettings } from "../context/SettingsContext";
import { formatPrice } from "../utils/currency";
import { resolveImageUrl } from "../utils/imageUrl";
import {
  isOrderPdfUnlocked,
  getPdfViewUrl,
  triggerPdfDownload,
  downloadAllPdfs,
} from "../utils/pdfDownload";
import { toast } from "react-toastify";
import {
  ArrowLeft,
  Package,
  Download,
  ExternalLink,
  FileText,
  CheckCircle2,
  Clock,
  XCircle,
  Copy,
  MessageCircle,
  MapPin,
  CreditCard,
} from "lucide-react";

const GUEST_ORDERS_KEY = "pdfmart_guest_orders";

export default function OrderDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { settings } = useSettings();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadOrder = async () => {
      setLoading(true);
      setError("");
      try {
        let token = searchParams.get("token") || "";
        if (!token) {
          try {
            const saved = JSON.parse(localStorage.getItem(GUEST_ORDERS_KEY) || "[]");
            const match = Array.isArray(saved)
              ? saved.find((x) => String(x.orderId) === String(id))
              : null;
            if (match?.token) token = match.token;
          } catch {
            // ignore
          }
        }
        const res = await orderAPI.getOrderById(id, token);
        setOrder(res.data?.order || null);
      } catch (err) {
        setError(err.response?.data?.message || "Order not found or access denied");
      } finally {
        setLoading(false);
      }
    };
    loadOrder();
  }, [id, searchParams]);

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-12 max-w-4xl">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-red-600 mx-auto" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="container mx-auto px-4 py-12 max-w-4xl text-center">
        <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
        <h1 className="text-xl font-bold text-gray-900 mb-2">{error || "Order not found"}</h1>
        <Link
          to="/orders"
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700"
        >
          <ArrowLeft className="w-4 h-4" /> Back to My Orders
        </Link>
      </div>
    );
  }

  const unlocked = isOrderPdfUnlocked(order, settings);
  const unlockedPdfs = unlocked
    ? (order.items || []).filter((it) => it.productType === "digital" && it.digitalFileUrl)
    : [];
  const verificationStatus = order.manualPayment?.verificationStatus;

  return (
    <div className="container mx-auto px-4 py-6 sm:py-8 max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/orders"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-700 hover:text-red-600 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to My Orders
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {unlockedPdfs.length > 1 && (
            <button
              type="button"
              onClick={() => downloadAllPdfs(unlockedPdfs)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition"
            >
              <Download className="w-3.5 h-3.5" />
              Download All ({unlockedPdfs.length})
            </button>
          )}
          {order.isGuest && order.guestAccessToken && (
            <button
              type="button"
              onClick={() => {
                const portalUrl = `${window.location.origin}/orders/${order._id}?token=${order.guestAccessToken}`;
                navigator.clipboard?.writeText(portalUrl);
                toast.success("Order link copied!");
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-semibold transition"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy Order Link
            </button>
          )}
          {settings?.enableWhatsappDelivery !== false && (() => {
            const rawWa = settings?.storeWhatsapp || "https://wa.me/8801607084155";
            const productNames = (order.items || []).map((i) => i.name).join(", ");
            const msg = encodeURIComponent(
              `Hello! Order #${String(order._id).slice(-8).toUpperCase()} (${productNames}) - ${formatPrice(order.totalPrice)}. Please help with my order.`
            );
            const waLink = rawWa.includes("?") ? `${rawWa}&text=${msg}` : `${rawWa}?text=${msg}`;
            return (
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-green-200 bg-green-50 hover:bg-green-100 text-green-700 text-xs font-semibold transition"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp Support
              </a>
            );
          })()}
        </div>
      </div>

      {/* Order Summary Header */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Order ID</p>
            <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900">
              #{String(order._id).slice(-8).toUpperCase()}
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              Placed on{" "}
              {new Date(order.createdAt).toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                order.isPaid || unlocked
                  ? "bg-emerald-100 text-emerald-800"
                  : verificationStatus === "rejected"
                  ? "bg-red-100 text-red-700"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              {order.isPaid || unlocked ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                </>
              ) : verificationStatus === "rejected" ? (
                <>
                  <XCircle className="w-3.5 h-3.5" /> Rejected
                </>
              ) : (
                <>
                  <Clock className="w-3.5 h-3.5" /> Pending Verification
                </>
              )}
            </span>

            <span className="px-3 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-800 capitalize">
              {order.status}
            </span>

            <span className="text-lg sm:text-xl font-extrabold text-red-600 ml-1">
              {formatPrice(order.totalPrice)}
            </span>
          </div>
        </div>

        {/* Ordered Items */}
        <div className="mt-5 space-y-3">
          <h2 className="text-sm font-bold text-gray-800">
            Order Items ({order.items?.length || 0})
          </h2>
          {(order.items || []).map((item, idx) => {
            const productId = typeof item.product === "object" ? item.product?._id : item.product;
            return (
              <div
                key={idx}
                className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-3.5 rounded-xl bg-gray-50 border border-gray-100"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <span className="w-6 h-6 rounded-md bg-gray-900 text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                    {idx + 1}
                  </span>
                  {productId ? (
                    <Link to={`/product/${productId}`} className="flex-shrink-0">
                      <img
                        src={resolveImageUrl(item.image)}
                        alt={item.name}
                        className="w-14 h-14 object-contain bg-white rounded-lg border hover:border-red-400 transition"
                      />
                    </Link>
                  ) : (
                    <img
                      src={resolveImageUrl(item.image)}
                      alt={item.name}
                      className="w-14 h-14 object-contain bg-white rounded-lg border flex-shrink-0"
                    />
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      {productId ? (
                        <Link
                          to={`/product/${productId}`}
                          className="font-bold text-sm text-gray-900 hover:text-red-600 transition"
                        >
                          {item.name}
                        </Link>
                      ) : (
                        <p className="font-bold text-sm text-gray-900">{item.name}</p>
                      )}
                      {item.productType === "digital" && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-purple-100 text-purple-700">
                          <FileText className="w-3 h-3" /> Digital
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-gray-500 mt-0.5 flex-wrap">
                      <span>Qty: {item.quantity}</span>
                      <span>•</span>
                      <span className="font-semibold text-gray-800">
                        {formatPrice(item.price * item.quantity)}
                      </span>
                      {productId && (
                        <Link
                          to={`/product/${productId}`}
                          className="inline-flex items-center gap-1 text-red-600 font-semibold hover:underline"
                        >
                          View Product <ExternalLink className="w-3 h-3" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>

                {item.productType === "digital" && item.digitalFileUrl && (
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    {unlocked ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            triggerPdfDownload(
                              item.digitalFileUrl,
                              item.digitalFileName || `${item.name}.pdf`
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold transition"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download PDF
                        </button>
                        <a
                          href={getPdfViewUrl(item.digitalFileUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-black text-white text-xs font-semibold transition"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Open Link
                        </a>
                      </>
                    ) : (
                      <span className="text-xs text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg">
                        {verificationStatus === "rejected"
                          ? "Payment rejected"
                          : "Unlocks once verified"}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Shipping & Payment Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6 pt-5 border-t border-gray-100 text-sm">
          <div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
            <h3 className="font-bold text-gray-900 flex items-center gap-1.5 mb-2">
              <MapPin className="w-4 h-4 text-red-500" />
              Customer &amp; Delivery Details
            </h3>
            <p className="text-gray-700 font-medium">{order.shippingAddress?.fullName}</p>
            {order.shippingAddress?.phone && (
              <p className="text-gray-600 text-xs mt-0.5">Phone: {order.shippingAddress.phone}</p>
            )}
            {order.guestEmail && (
              <p className="text-gray-600 text-xs mt-0.5">Email: {order.guestEmail}</p>
            )}
            <p className="text-gray-600 text-xs mt-1">
              {order.shippingAddress?.address}, {order.shippingAddress?.city}{" "}
              {order.shippingAddress?.postalCode}, {order.shippingAddress?.country}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
            <h3 className="font-bold text-gray-900 flex items-center gap-1.5 mb-2">
              <CreditCard className="w-4 h-4 text-red-500" />
              Payment &amp; Verification
            </h3>
            <p className="text-xs text-gray-700 capitalize">
              <strong>Method:</strong> {order.paymentMethod}
            </p>
            <p className="text-xs mt-1">
              <strong>Status:</strong>{" "}
              <span className={order.isPaid ? "text-green-600 font-semibold" : "text-amber-600 font-semibold"}>
                {order.isPaid ? "Paid & Verified" : "Pending Verification"}
              </span>
            </p>
            {order.manualPayment?.senderNumber && (
              <div className="mt-2 pt-2 border-t border-gray-200 text-xs text-gray-600 space-y-0.5">
                <p>
                  <strong>Sender:</strong>{" "}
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
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

