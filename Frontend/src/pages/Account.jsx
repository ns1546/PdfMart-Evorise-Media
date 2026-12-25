import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { updatePassword } from "firebase/auth";
import { auth } from "../config/firebase";
import { authAPI, orderAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import { uploadFileToStorage } from "../services/storageService";
import { formatPrice } from "../utils/currency";
import { resolveImageUrl } from "../utils/imageUrl";
import { isOrderPdfUnlocked, getPdfViewUrl, triggerPdfDownload, downloadAllPdfs } from "../utils/pdfDownload";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Camera,
  Package,
  Heart,
  LogOut,
  ShieldCheck,
  Lock,
  FileText,
  Download,
  ExternalLink,
  CreditCard,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { toast } from "react-toastify";

export default function Account() {
  const { user, isAuthenticated, loading, updateUserProfile, logout } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [country, setCountry] = useState("Bangladesh");
  const [preferredPaymentMethod, setPreferredPaymentMethod] = useState("bkash");
  const [bkashNumber, setBkashNumber] = useState("");
  const [nagadNumber, setNagadNumber] = useState("");
  const [photoURL, setPhotoURL] = useState("");
  const [myOrders, setMyOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [claimKey, setClaimKey] = useState("");
  const [claiming, setClaiming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPass, setChangingPass] = useState(false);

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      navigate("/login");
    }
    if (user) {
      const saved = user.savedCheckout || {};
      setName(user.name || "");
      setPhone(saved.phone || user.phone || "");
      setAddress(saved.address || user.address || "");
      setCity(saved.city || "");
      setPostalCode(saved.postalCode || "");
      setCountry(saved.country || "Bangladesh");
      setPreferredPaymentMethod(saved.preferredPaymentMethod || "bkash");
      setBkashNumber(saved.bkashNumber || "");
      setNagadNumber(saved.nagadNumber || "");
      setPhotoURL(user.photoURL || "");
    }
  }, [user, loading, isAuthenticated, navigate]);

  useEffect(() => {
    if (!isAuthenticated) return;
    setOrdersLoading(true);
    const loadAccountOrders = async () => {
      try {
        const raw = localStorage.getItem("pdfmart_guest_orders");
        const tokens = raw ? JSON.parse(raw) : [];
        if (Array.isArray(tokens) && tokens.length > 0) {
          const claimRes = await orderAPI.claimGuestOrders({ tokens }).catch(() => null);
          if (claimRes?.data?.claimedCount > 0) {
            localStorage.removeItem("pdfmart_guest_orders");
          }
        }
        const res = await orderAPI.getMyOrders();
        setMyOrders(res.data?.orders || []);
      } catch {
        // ignore
      } finally {
        setOrdersLoading(false);
      }
    };
    loadAccountOrders();
  }, [isAuthenticated]);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { url } = await uploadFileToStorage(file, "avatars");
      setPhotoURL(url);
      await updateUserProfile({ photoURL: url });
    } catch {
      toast.error("Failed to upload avatar");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    await updateUserProfile({
      name,
      phone,
      address,
      photoURL,
      savedCheckout: {
        fullName: name,
        phone,
        email: user.email,
        address,
        city,
        postalCode,
        country,
        preferredPaymentMethod,
        bkashNumber,
        nagadNumber,
      },
    });
    setSaving(false);
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    setChangingPass(true);
    try {
      if (auth.currentUser) {
        try {
          await updatePassword(auth.currentUser, newPassword);
        } catch {
          // Backend password still updates even if Firebase requires recent login
        }
      }
      await authAPI.changePassword(newPassword);
      toast.success("Your new password has been saved!");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update password");
    } finally {
      setChangingPass(false);
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fafafa]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-red-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fafafa] py-10 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6">
          <div className="relative">
            <img
              src={
                photoURL ||
                `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || "User")}&background=ef4444&color=fff&size=128`
              }
              alt={user.name}
              className="w-24 h-24 rounded-full object-cover border-4 border-red-50"
            />
            <label className="absolute bottom-0 right-0 bg-gray-900 text-white p-2 rounded-full cursor-pointer hover:bg-black transition shadow">
              <Camera className="h-4 w-4" />
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleAvatarUpload}
                disabled={uploading}
              />
            </label>
          </div>
          <div className="flex-1 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <h1 className="text-2xl font-bold text-gray-900">{user.name}</h1>
              {user.role === "admin" && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-700">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin
                </span>
              )}
            </div>
            <p className="text-gray-500 text-sm mt-1">{user.email}</p>
            <div className="flex flex-wrap justify-center sm:justify-start gap-3 mt-4">
              <Link
                to="/orders"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-sm font-medium text-gray-800"
              >
                <Package className="h-4 w-4" /> My Orders
              </Link>
              <Link
                to="/wishlist"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-sm font-medium text-gray-800"
              >
                <Heart className="h-4 w-4" /> Wishlist
              </Link>
              {user.role === "admin" && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gray-900 hover:bg-black text-sm font-medium text-white"
                >
                  Admin Panel
                </Link>
              )}
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate("/");
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-50 hover:bg-red-100 text-sm font-medium text-red-600"
              >
                <LogOut className="h-4 w-4" /> Logout
              </button>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSave}
          className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8 space-y-5"
        >
          <h2 className="text-xl font-bold text-gray-900">Profile & Shipping Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                <User className="inline h-4 w-4 mr-1 text-red-500" /> Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                <Mail className="inline h-4 w-4 mr-1 text-red-500" /> Email Address
              </label>
              <input
                type="email"
                value={user.email}
                disabled
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl bg-gray-50 text-gray-500"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                <Phone className="inline h-4 w-4 mr-1 text-red-500" /> Phone Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+880..."
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                <MapPin className="inline h-4 w-4 mr-1 text-red-500" /> Default Shipping Address
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street, City, Postal Code"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Dhaka"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Postal Code</label>
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                placeholder="1200"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Country</label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Preferred Payment Method</label>
              <select
                value={preferredPaymentMethod}
                onChange={(e) => setPreferredPaymentMethod(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white"
              >
                <option value="bkash">bKash</option>
                <option value="nagad">Nagad</option>
                <option value="card">Credit / Debit Card</option>
                <option value="cash">Cash on Delivery</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Saved bKash Number</label>
              <input
                type="tel"
                value={bkashNumber}
                onChange={(e) => setBkashNumber(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Saved Nagad Number</label>
              <input
                type="tel"
                value={nagadNumber}
                onChange={(e) => setNagadNumber(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-3 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 transition disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Profile & Checkout Details"}
            </button>
          </div>
        </form>

        {/* Create / Update Password */}
        <form
          onSubmit={handlePasswordChange}
          className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8 space-y-5"
        >
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Lock className="w-5 h-5 text-red-500" />
            Create / Change Password
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">New Password</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={6}
                required
                placeholder="Min 6 characters"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Confirm New Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={6}
                required
                placeholder="Re-enter password"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={changingPass}
              className="px-6 py-3 rounded-xl bg-gray-900 text-white font-semibold hover:bg-black transition disabled:opacity-50"
            >
              {changingPass ? "Updating..." : "Update Password"}
            </button>
          </div>
        </form>

        {/* Permanent PDF Library (Saved for all time in Profile Dashboard) */}
        <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-purple-600" />
                My Permanent PDF Library
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                All your purchased PDFs &amp; links are permanently saved here so you can view or re-download anytime.
              </p>
            </div>
            <div className="flex items-center gap-3">
              {(() => {
                const unlockedItems = [];
                myOrders.forEach((o) => {
                  if (isOrderPdfUnlocked(o, settings)) {
                    (o.items || []).forEach((it) => {
                      if (it.productType === "digital" && it.digitalFileUrl) unlockedItems.push(it);
                    });
                  }
                });
                return unlockedItems.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => downloadAllPdfs(unlockedItems)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download All ({unlockedItems.length})
                  </button>
                ) : null;
              })()}
              <Link to="/orders" className="text-xs font-semibold text-red-600 hover:underline">
                Full Downloads Page →
              </Link>
            </div>
          </div>

          {ordersLoading ? (
            <div className="py-6 text-center text-sm text-gray-500">Loading your PDF library...</div>
          ) : (
            (() => {
              const pdfEntries = [];
              myOrders.forEach((order) => {
                (order.items || []).forEach((item, idx) => {
                  if (item.productType === "digital" || item.digitalFileUrl) {
                    pdfEntries.push({
                      key: `${order._id}-${idx}`,
                      order,
                      item,
                      unlocked: isOrderPdfUnlocked(order, settings),
                    });
                  }
                });
              });

              if (pdfEntries.length === 0) {
                return (
                  <div className="p-6 rounded-xl bg-gray-50 border border-dashed text-center text-sm text-gray-500">
                    No digital PDFs purchased yet.{" "}
                    <Link to="/explore" className="text-red-600 font-semibold hover:underline">
                      Browse PDF Library
                    </Link>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {pdfEntries.map(({ key, order, item, unlocked }) => (
                    <div key={key} className="p-4 rounded-xl border border-gray-200 bg-gray-50/70 flex flex-col justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <img
                          src={resolveImageUrl(item.image)}
                          alt={item.name}
                          className="w-14 h-14 rounded-lg object-contain bg-white border flex-shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <h3 className="font-bold text-sm text-gray-900 line-clamp-2">{item.name}</h3>
                          <p className="text-xs text-gray-500 mt-0.5">
                            Order #{String(order._id).slice(-8)} • {new Date(order.createdAt).toLocaleDateString()}
                          </p>
                          <div className="mt-1.5">
                            {unlocked ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-green-700 bg-green-100 px-2 py-0.5 rounded-full">
                                <CheckCircle2 className="w-3 h-3" /> Unlocked
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                                <Clock className="w-3 h-3" /> Pending Verification
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {item.digitalFileUrl && unlocked ? (
                        <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-200">
                          <button
                            type="button"
                            onClick={() => triggerPdfDownload(item.digitalFileUrl, item.digitalFileName || `${item.name}.pdf`)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-purple-600 text-white text-xs font-semibold hover:bg-purple-700 transition"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Download PDF
                          </button>
                          <a
                            href={getPdfViewUrl(item.digitalFileUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-gray-900 text-white text-xs font-semibold hover:bg-black transition"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            Open / View Link
                          </a>
                        </div>
                      ) : (
                        <p className="text-xs text-amber-700 bg-amber-50 px-3 py-2 rounded-lg">
                          {order.manualPayment?.verificationStatus === "rejected"
                            ? "Payment rejected — please contact support."
                            : "Download & PDF link unlock automatically once payment is verified."}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              );
            })()
          )}
        </section>

        {/* Permanent Saved Order & Payment History */}
        <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sm:p-8 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-red-500" />
              Saved Order &amp; Payment History
            </h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!claimKey.trim()) return;
                setClaiming(true);
                try {
                  const res = await orderAPI.claimGuestOrders({ lookupKey: claimKey.trim() });
                  if (res.data?.claimedCount > 0) {
                    toast.success(`Linked ${res.data.claimedCount} past guest order(s) to your account!`);
                    setClaimKey("");
                    const refreshed = await orderAPI.getMyOrders();
                    setMyOrders(refreshed.data?.orders || []);
                  } else {
                    toast.info("No unclaimed guest order matched that ID, Phone, Email, or TrxID");
                  }
                } catch {
                  toast.error("Failed to link guest order");
                } finally {
                  setClaiming(false);
                }
              }}
              className="flex items-center gap-2 w-full sm:w-auto"
            >
              <input
                type="text"
                value={claimKey}
                onChange={(e) => setClaimKey(e.target.value)}
                placeholder="Link past guest order (Order ID, old phone, email, or TrxID)"
                className="flex-1 sm:w-72 border rounded-lg px-3 py-1.5 text-xs bg-gray-50 focus:bg-white focus:ring-2 focus:ring-red-500 outline-none"
              />
              <button
                type="submit"
                disabled={claiming}
                className="px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-black text-white text-xs font-semibold whitespace-nowrap disabled:opacity-50"
              >
                {claiming ? "Linking..." : "Link Order"}
              </button>
            </form>
          </div>
          {ordersLoading ? (
            <div className="py-4 text-sm text-gray-500">Loading history...</div>
          ) : myOrders.length === 0 ? (
            <p className="text-sm text-gray-500">No orders placed yet.</p>
          ) : (
            <div className="space-y-3">
              {myOrders.map((order) => (
                <div key={order._id} className="p-4 rounded-xl border border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-gray-900">Order #{String(order._id).slice(-8)}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 font-semibold capitalize">
                        {order.status}
                      </span>
                      <span className="text-xs text-gray-500">
                        {new Date(order.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600">
                      {(order.items || []).map((i) => `${i.name} ×${i.quantity}`).join(", ")}
                    </p>
                    <p className="text-xs text-gray-500">
                      Payment: <strong className="uppercase">{order.paymentMethod}</strong>
                      {order.manualPayment?.senderNumber ? ` • From: ${order.manualPayment.senderNumber}` : ""}
                      {order.manualPayment?.receiverNumber ? ` → To: ${order.manualPayment.receiverNumber}` : ""}
                      {order.manualPayment?.transactionId ? ` • TrxID: ${order.manualPayment.transactionId}` : ""}
                    </p>
                  </div>
                  <div className="text-left sm:text-right flex-shrink-0">
                    <p className="font-bold text-base text-red-600">{formatPrice(order.totalPrice)}</p>
                    <p className="text-[11px] text-gray-500">
                      {order.isPaid ? "Paid" : "Payment Pending"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
