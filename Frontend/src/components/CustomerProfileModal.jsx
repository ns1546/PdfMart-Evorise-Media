import { useState, useEffect } from "react";
import { formatPrice } from "../utils/currency";
import { toast } from "react-toastify";
import {
  X,
  User,
  Mail,
  Phone,
  MapPin,
  CreditCard,
  KeyRound,
  Copy,
  ShoppingBag,
  Heart,
  ShoppingCart,
  Activity,
  MessageSquare,
  Save,
  Globe,
} from "lucide-react";

export default function CustomerProfileModal({
  profile,
  loading,
  onClose,
  onSaveNotes,
  onSetPassword,
}) {
  const [notes, setNotes] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);

  useEffect(() => {
    if (profile?.user) {
      setNotes(profile.user.adminNotes || "");
      setTagsText((profile.user.customerTags || []).join(", "));
    }
  }, [profile]);

  if (!profile && !loading) return null;

  const user = profile?.user || {};
  const stats = profile?.stats || {};
  const orders = profile?.orders || [];
  const cartItems = profile?.cartItems || [];
  const wishlistProducts = profile?.wishlistProducts || [];
  const funnelEvents = profile?.funnelEvents || [];
  const messages = profile?.messages || [];
  const saved = user.savedCheckout || {};

  const handleSaveNotes = async (e) => {
    e.preventDefault();
    setSavingNotes(true);
    await onSaveNotes(user._id, { adminNotes: notes, customerTags: tagsText });
    setSavingNotes(false);
  };

  return (
    <div className="fixed inset-0 bg-black/65 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[92vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <img
              src={
                user.photoURL ||
                `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || "User")}&background=ef4444&color=fff`
              }
              alt={user.name || "Customer"}
              className="w-12 h-12 rounded-full object-cover border"
            />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-bold text-gray-900">
                  {loading ? "Loading Customer Profile..." : user.name}
                </h2>
                {user.role && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                      user.role === "admin" ? "bg-red-100 text-red-700" : "bg-blue-100 text-blue-700"
                    }`}
                  >
                    {user.role}
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500 font-mono">{user.email}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
            <X className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        {loading ? (
          <div className="p-12 text-center">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-red-600 mx-auto" />
          </div>
        ) : (
          <div className="p-6 space-y-6">
            {/* 1. Lifetime Value KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div className="p-3 rounded-xl border bg-gray-50">
                <p className="text-[11px] text-gray-500 font-semibold">Total Spent</p>
                <p className="text-lg font-bold text-red-600">{formatPrice(stats.totalSpent || 0)}</p>
              </div>
              <div className="p-3 rounded-xl border bg-green-50/60 border-green-200">
                <p className="text-[11px] text-green-700 font-semibold">Net Profit Gen.</p>
                <p className="text-lg font-bold text-green-700">
                  {formatPrice(stats.totalProfitGenerated || 0)}
                </p>
              </div>
              <div className="p-3 rounded-xl border bg-gray-50">
                <p className="text-[11px] text-gray-500 font-semibold">Total Orders</p>
                <p className="text-lg font-bold text-gray-900">{stats.totalOrders || 0}</p>
              </div>
              <div className="p-3 rounded-xl border bg-gray-50">
                <p className="text-[11px] text-gray-500 font-semibold">Paid Orders</p>
                <p className="text-lg font-bold text-gray-900">{stats.paidOrders || 0}</p>
              </div>
              <div className="p-3 rounded-xl border bg-gray-50">
                <p className="text-[11px] text-gray-500 font-semibold">Avg Order Value</p>
                <p className="text-lg font-bold text-gray-900">
                  {formatPrice(stats.avgOrderValue || 0)}
                </p>
              </div>
              <div className="p-3 rounded-xl border bg-purple-50/60 border-purple-200">
                <p className="text-[11px] text-purple-700 font-semibold">Digital PDFs</p>
                <p className="text-lg font-bold text-purple-800">{stats.digitalItemsBought || 0}</p>
              </div>
            </div>

            {/* 2. Identity, Saved Checkout, Security & Technical Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border rounded-xl p-4 space-y-2 text-sm bg-white">
                <h3 className="font-bold text-gray-900 flex items-center gap-2 border-b pb-2">
                  <User className="w-4 h-4 text-red-500" /> Complete Contact &amp; Saved Checkout Info
                </h3>
                <p>
                  <Mail className="inline w-3.5 h-3.5 mr-1.5 text-gray-400" />
                  <strong>Email:</strong> {user.email}
                </p>
                <p>
                  <Phone className="inline w-3.5 h-3.5 mr-1.5 text-gray-400" />
                  <strong>Phone:</strong> {saved.phone || user.phone || "Not provided"}
                </p>
                <p>
                  <MapPin className="inline w-3.5 h-3.5 mr-1.5 text-gray-400" />
                  <strong>Address:</strong> {saved.address || user.address || "Not provided"}
                  {saved.city ? `, ${saved.city}` : ""}
                  {saved.postalCode ? ` (${saved.postalCode})` : ""}
                  {saved.country ? `, ${saved.country}` : ""}
                </p>
                <p>
                  <CreditCard className="inline w-3.5 h-3.5 mr-1.5 text-gray-400" />
                  <strong>Preferred Payment:</strong>{" "}
                  <span className="capitalize font-semibold">{saved.preferredPaymentMethod || "cash"}</span>
                </p>
                <p className="text-xs text-gray-500">
                  <strong>Joined:</strong> {user.createdAt ? new Date(user.createdAt).toLocaleString() : "N/A"}
                </p>
                <p className="text-xs text-gray-500">
                  <strong>Last Login:</strong>{" "}
                  {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : "N/A"}
                </p>
              </div>

              <div className="border rounded-xl p-4 space-y-2 text-sm bg-white">
                <h3 className="font-bold text-gray-900 flex items-center gap-2 border-b pb-2">
                  <Globe className="w-4 h-4 text-blue-500" /> Account, Password &amp; Acquisition Info
                </h3>
                <div className="flex items-center justify-between gap-2 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                  <div>
                    <p className="text-xs font-bold text-amber-900 flex items-center gap-1">
                      <KeyRound className="w-3.5 h-3.5" /> Issued / Last Set Password
                    </p>
                    <p className="font-mono text-xs text-gray-800 mt-0.5">
                      {user.lastIssuedPassword || "Not set by admin yet"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {user.lastIssuedPassword && (
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(user.lastIssuedPassword);
                          toast.success("Password copied!");
                        }}
                        className="p-1.5 bg-white border rounded hover:bg-gray-50"
                        title="Copy password"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onSetPassword(user)}
                      className="px-2.5 py-1.5 bg-gray-900 text-white rounded text-xs font-semibold hover:bg-black"
                    >
                      Set / Reset
                    </button>
                  </div>
                </div>
                <p className="text-xs text-gray-600">
                  <strong>Firebase UID:</strong>{" "}
                  <span className="font-mono">{user.firebaseUid || "Not linked"}</span>
                </p>
                <p className="text-xs text-gray-600">
                  <strong>Registration Source:</strong> {user.registrationSource || "direct"}
                </p>
                <p className="text-xs text-gray-600">
                  <strong>Last IP:</strong> <span className="font-mono">{user.lastKnownIp || "N/A"}</span>
                </p>
                <p className="text-xs text-gray-600 truncate" title={user.lastUserAgent}>
                  <strong>Device / Browser:</strong> {user.lastUserAgent || "N/A"}
                </p>
              </div>
            </div>

            {/* 3. Admin CRM Notes & Tags */}
            <form onSubmit={handleSaveNotes} className="border rounded-xl p-4 bg-gray-50 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-gray-900">Admin CRM Notes &amp; Customer Tags</h3>
                <button
                  type="submit"
                  disabled={savingNotes}
                  className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700 flex items-center gap-1"
                >
                  <Save className="w-3.5 h-3.5" /> {savingNotes ? "Saving..." : "Save CRM Notes"}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="Tags (comma separated: VIP, PDF-Buyer, Repeat)"
                  className="border rounded-lg px-3 py-2 text-xs bg-white"
                />
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Internal admin notes about this customer..."
                  className="border rounded-lg px-3 py-2 text-xs bg-white"
                />
              </div>
            </form>

            {/* 4. Complete Purchase History */}
            <div className="border rounded-xl p-4 bg-white">
              <h3 className="font-bold text-gray-900 flex items-center gap-2 mb-3">
                <ShoppingBag className="w-4 h-4 text-red-500" /> Full Purchase History ({orders.length} Orders)
              </h3>
              {orders.length === 0 ? (
                <p className="text-xs text-gray-500 py-3">This customer has not placed any orders yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-gray-50 text-gray-600 border-b">
                      <tr>
                        <th className="p-2">Order ID</th>
                        <th className="p-2">Date</th>
                        <th className="p-2">Items Purchased</th>
                        <th className="p-2">Payment</th>
                        <th className="p-2">Status</th>
                        <th className="p-2">Total</th>
                        <th className="p-2">Net Profit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {orders.map((o) => (
                        <tr key={o._id}>
                          <td className="p-2 font-mono font-bold">#{o._id.slice(-8)}</td>
                          <td className="p-2 text-gray-500">{new Date(o.createdAt).toLocaleString()}</td>
                          <td className="p-2">
                            {(o.items || []).map((i, idx) => (
                              <div key={idx}>
                                {i.name} × {i.quantity}{" "}
                                {i.productType === "digital" && (
                                  <span className="text-purple-700 font-semibold">[PDF]</span>
                                )}
                              </div>
                            ))}
                          </td>
                          <td className="p-2 capitalize">
                            <span className="font-semibold">{o.paymentMethod}</span> ({o.isPaid ? "Paid" : "Unpaid"})
                            {o.manualPayment?.senderNumber && (
                              <div className="text-[10px] text-gray-600 mt-0.5 font-mono">
                                From: {o.manualPayment.senderNumber}
                                {o.manualPayment.receiverNumber && (
                                  <span className="block text-blue-700 font-semibold">
                                    Paid To: {o.manualPayment.receiverNumber}
                                  </span>
                                )}
                                {o.manualPayment.transactionId && (
                                  <span className="block">TrxID: {o.manualPayment.transactionId}</span>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="p-2 capitalize font-semibold">{o.status}</td>
                          <td className="p-2 font-bold text-red-600">{formatPrice(o.totalPrice)}</td>
                          <td className="p-2 font-bold text-green-600">{formatPrice(o.netProfit || 0)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* 5. Current Cart, Wishlist & Funnel Activity */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="border rounded-xl p-4 bg-white">
                <h4 className="font-bold text-xs uppercase text-gray-700 flex items-center gap-1.5 mb-2">
                  <ShoppingCart className="w-4 h-4 text-orange-500" /> Current Cart ({cartItems.length})
                </h4>
                {cartItems.length === 0 ? (
                  <p className="text-xs text-gray-400">Cart is empty</p>
                ) : (
                  <ul className="space-y-1 text-xs">
                    {cartItems.map((ci, i) => (
                      <li key={i} className="flex justify-between">
                        <span className="truncate">{ci.product?.name || "Item"}</span>
                        <span className="font-semibold">×{ci.quantity}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="border rounded-xl p-4 bg-white">
                <h4 className="font-bold text-xs uppercase text-gray-700 flex items-center gap-1.5 mb-2">
                  <Heart className="w-4 h-4 text-red-500" /> Wishlist ({wishlistProducts.length})
                </h4>
                {wishlistProducts.length === 0 ? (
                  <p className="text-xs text-gray-400">Wishlist is empty</p>
                ) : (
                  <ul className="space-y-1 text-xs">
                    {wishlistProducts.map((wp, i) => (
                      <li key={i} className="truncate">
                        {wp.name} ({formatPrice(wp.price)})
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="border rounded-xl p-4 bg-white">
                <h4 className="font-bold text-xs uppercase text-gray-700 flex items-center gap-1.5 mb-2">
                  <MessageSquare className="w-4 h-4 text-blue-500" /> Inquiries ({messages.length})
                </h4>
                {messages.length === 0 ? (
                  <p className="text-xs text-gray-400">No support messages</p>
                ) : (
                  <ul className="space-y-1.5 text-xs">
                    {messages.slice(0, 5).map((m) => (
                      <li key={m._id} className="border-b pb-1 last:border-0">
                        <p className="truncate font-medium">{m.message}</p>
                        <span className="text-[10px] text-gray-400">
                          {new Date(m.createdAt).toLocaleDateString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* 6. Funnel & Activity Timeline */}
            <div className="border rounded-xl p-4 bg-white">
              <h3 className="font-bold text-sm text-gray-900 flex items-center gap-2 mb-2">
                <Activity className="w-4 h-4 text-purple-600" /> Customer Journey &amp; Activity Timeline ({funnelEvents.length})
              </h3>
              {funnelEvents.length === 0 ? (
                <p className="text-xs text-gray-400">No recorded funnel events yet.</p>
              ) : (
                <div className="max-h-48 overflow-y-auto divide-y text-xs">
                  {funnelEvents.map((ev) => (
                    <div key={ev._id} className="py-1.5 flex items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold capitalize">{ev.step.replace(/_/g, " ")}</span>
                        {ev.productName && <span className="text-gray-600"> — {ev.productName}</span>}
                        {ev.errorMessage && (
                          <span className="text-red-600 ml-2">({ev.errorMessage})</span>
                        )}
                      </div>
                      <span className="text-gray-400 whitespace-nowrap">
                        {new Date(ev.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
