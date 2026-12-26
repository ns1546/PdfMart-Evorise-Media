import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  adminAPI,
  productAPI,
  categoryAPI,
  bannerAPI,
  settingsAPI,
  contactAPI,
  couponAPI,
  analyticsAPI,
  pagesAPI,
  authAPI,
  emailAPI,
} from "../services/api";
import { updatePassword } from "firebase/auth";
import { auth } from "../config/firebase";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import { uploadFileToStorage } from "../services/storageService";
import { resolveImageUrl } from "../utils/imageUrl";
import AdminCmsPanel from "../components/AdminCmsPanel";
import AdminAnalyticsPanel from "../components/AdminAnalyticsPanel";
import AdminFunnelPanel from "../components/AdminFunnelPanel";
import AdminCouponsPanel from "../components/AdminCouponsPanel";
import AdminPagesPanel from "../components/AdminPagesPanel";
import AdminPaymentPanel from "../components/AdminPaymentPanel";
import AdminEmailPanel from "../components/AdminEmailPanel";
import CustomerProfileModal from "../components/CustomerProfileModal";
import { SearchSortBar, PaginationBar } from "../components/TableControls";
import { toast } from "react-toastify";
import { formatPrice } from "../utils/currency";
import {
  LayoutDashboard,
  Package,
  FolderTree,
  ShoppingBag,
  Users,
  Image as ImageIcon,
  MessageSquare,
  Settings as SettingsIcon,
  FileText,
  TrendingUp,
  Filter,
  KeyRound,
  Copy,
  Upload,
  Tag,
  CreditCard,
  Plus,
  Edit,
  Trash2,
  Eye,
  Check,
  X,
  ExternalLink,
  Shield,
  Activity,
  Megaphone,
  Mail,
} from "lucide-react";

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [loading, setLoading] = useState(true);
  const { user, loading: authLoading } = useAuth();
  const [showCreateAdminModal, setShowCreateAdminModal] = useState(false);
  const [createAdminForm, setCreateAdminForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [showChangeAdminPassModal, setShowChangeAdminPassModal] = useState(false);
  const [adminPassForm, setAdminPassForm] = useState({ newPassword: "", confirmPassword: "" });
  const [changingAdminPass, setChangingAdminPass] = useState(false);
  const { refreshSettings } = useSettings();
  const navigate = useNavigate();

  // Data states
  const [stats, setStats] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [banners, setBanners] = useState([]);
  const [messages, setMessages] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [customPages, setCustomPages] = useState([]);
  const [unreadMsgCount, setUnreadMsgCount] = useState(0);
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);
  const [systemAlerts, setSystemAlerts] = useState(null);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [funnelData, setFunnelData] = useState(null);
  const [digitalUploading, setDigitalUploading] = useState(false);
  const [busyVerifyOrderId, setBusyVerifyOrderId] = useState(null);
  const [busyEmailOrderId, setBusyEmailOrderId] = useState(null);

  // Server-side Search, Sort & Pagination states (thousands-ready)
  const [prodQuery, setProdQuery] = useState({ search: "", category: "", productType: "", status: "", sort: "createdAt:desc", page: 1 });
  const [prodPagination, setProdPagination] = useState({ page: 1, pages: 1, total: 0 });

  const [orderQuery, setOrderQuery] = useState({ search: "", status: "", isPaid: "", paymentMethod: "", deliveryFilter: "", sort: "createdAt:desc", page: 1 });
  const [orderPagination, setOrderPagination] = useState({ page: 1, pages: 1, total: 0 });

  const [userQuery, setUserQuery] = useState({ search: "", role: "", sort: "createdAt:desc", page: 1 });
  const [userPagination, setUserPagination] = useState({ page: 1, pages: 1, total: 0 });

  const [catSearch, setCatSearch] = useState("");
  const [catSort, setCatSort] = useState("name:asc");
  const [bannerSearch, setBannerSearch] = useState("");
  const [bannerSort, setBannerSort] = useState("order:asc");
  const [msgSearch, setMsgSearch] = useState("");
  const [msgStatusFilter, setMsgStatusFilter] = useState("");
  const [msgSort, setMsgSort] = useState("createdAt:desc");

  // Customer 360 Profile Modal
  const [selectedCustomerProfile, setSelectedCustomerProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [settings, setSettings] = useState({
    storeName: "Exclusive",
    storeTagline: "",
    storeEmail: "",
    storePhone: "",
    storeAddress: "",
    currencySymbol: "Tk",
    freeShippingThreshold: 1400,
    standardShippingFee: 100,
    announcementText: "",
    announcementLink: "",
    isAnnouncementActive: true,
    facebookPixelId: "",
    facebookAccessToken: "",
    facebookDomainVerification: "",
    isFacebookPixelActive: false,
    googleTagId: "",
    googleAdsConversionId: "",
    googleAdsConversionLabel: "",
    googleTagManagerId: "",
    googleSiteVerification: "",
    isGoogleTagActive: false,
    customHeaderScript: "",
    customBodyScript: "",
    socialFacebook: "",
    socialTwitter: "",
    socialInstagram: "",
    socialLinkedin: "",
  });

  // Modal states
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [showBannerModal, setShowBannerModal] = useState(false);
  const [editingBanner, setEditingBanner] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [reviewModalProduct, setReviewModalProduct] = useState(null);
  const [reviewQty, setReviewQty] = useState(5);
  const [customRevName, setCustomRevName] = useState("");
  const [customRevRating, setCustomRevRating] = useState(5);
  const [customRevComment, setCustomRevComment] = useState("");
  const [addingReviews, setAddingReviews] = useState(false);

  // Form states
  const [productForm, setProductForm] = useState({
    name: "",
    description: "",
    price: "",
    oldPrice: "",
    costPrice: "",
    productType: "digital",
    digitalFileUrl: "",
    digitalFileName: "",
    digitalInstructions: "",
    discount: "",
    category: "",
    stock: "999",
    brand: "PDFMart",
    features: "",
    colors: "",
    isFeatured: false,
    isFlashSale: false,
    isNewArrival: false,
    isActive: true,
    initialReviewCount: 0,
  });
  const [productImages, setProductImages] = useState([]);

  const [categoryForm, setCategoryForm] = useState({
    name: "",
    icon: "Package",
    description: "",
  });

  const [bannerForm, setBannerForm] = useState({
    title: "",
    subtitle: "",
    tag: "New Collection",
    link: "/explore",
    type: "hero",
    ctaText: "Shop Now",
    hideTextOverlay: false,
    order: 0,
    isActive: true,
    imageUrl: "",
  });
  const [bannerFile, setBannerFile] = useState(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    if (user.role !== "admin") {
      navigate("/");
      toast.error("Access denied. Admin only.");
      return;
    }
    fetchData();
  }, [user, authLoading, activeTab, prodQuery, orderQuery, userQuery]);

  // Keep Orders notification badge fresh across all tabs
  useEffect(() => {
    if (authLoading || !user || user.role !== "admin") return;
    const refreshBadge = async () => {
      try {
        const res = await adminAPI.getDashboardStats();
        setPendingOrdersCount(res.data?.stats?.pendingOrdersCount || 0);
        if (res.data?.systemAlerts) setSystemAlerts(res.data.systemAlerts);
      } catch {
        // ignore transient errors
      }
    };
    refreshBadge();
    const timer = setInterval(refreshBadge, 60000);
    return () => clearInterval(timer);
  }, [user, authLoading, activeTab]);

  const refreshPendingBadge = async () => {
    try {
      const res = await adminAPI.getDashboardStats();
      setPendingOrdersCount(res.data?.stats?.pendingOrdersCount || 0);
      if (res.data?.systemAlerts) setSystemAlerts(res.data.systemAlerts);
    } catch {
      // ignore transient errors
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === "dashboard") {
        const statsRes = await adminAPI.getDashboardStats();
        setStats(statsRes.data.stats);
        setPendingOrdersCount(statsRes.data.stats?.pendingOrdersCount || 0);
        if (statsRes.data?.systemAlerts) setSystemAlerts(statsRes.data.systemAlerts);
        setOrders(statsRes.data.recentOrders || []);
      } else if (activeTab === "products") {
        const [sortBy, sortOrder] = prodQuery.sort.split(":");
        const [prodRes, catRes] = await Promise.all([
          adminAPI.getProducts({
            search: prodQuery.search,
            category: prodQuery.category,
            productType: prodQuery.productType,
            status: prodQuery.status,
            sortBy,
            sortOrder,
            page: prodQuery.page,
            limit: 25,
          }),
          categoryAPI.getCategories(),
        ]);
        setProducts(prodRes.data.products || []);
        setProdPagination(prodRes.data.pagination || { page: 1, pages: 1, total: prodRes.data.products?.length || 0 });
        setCategories(catRes.data.categories || []);
      } else if (activeTab === "categories") {
        const catRes = await categoryAPI.getCategories();
        setCategories(catRes.data.categories);
      } else if (activeTab === "orders") {
        const [sortBy, sortOrder] = orderQuery.sort.split(":");
        const ordersRes = await adminAPI.getAllOrders({
          search: orderQuery.search,
          status: orderQuery.status,
          isPaid: orderQuery.isPaid,
          paymentMethod: orderQuery.paymentMethod,
          deliveryFilter: orderQuery.deliveryFilter,
          sortBy,
          sortOrder,
          page: orderQuery.page,
          limit: 25,
        });
        setOrders(ordersRes.data.orders || []);
        setOrderPagination(ordersRes.data.pagination || { page: 1, pages: 1, total: ordersRes.data.orders?.length || 0 });
      } else if (activeTab === "users") {
        const [sortBy, sortOrder] = userQuery.sort.split(":");
        const usersRes = await adminAPI.getUsers({
          search: userQuery.search,
          role: userQuery.role,
          sortBy,
          sortOrder,
          page: userQuery.page,
          limit: 25,
        });
        setUsersList(usersRes.data.users || []);
        setUserPagination(usersRes.data.pagination || { page: 1, pages: 1, total: usersRes.data.totalUsers || 0 });
      } else if (activeTab === "banners") {
        const bannerRes = await bannerAPI.getAdminBanners();
        setBanners(bannerRes.data.banners);
      } else if (activeTab === "messages") {
        const [msgRes, subRes] = await Promise.all([
          contactAPI.getMessages(),
          contactAPI.getSubscribers().catch(() => ({ data: { subscribers: [] } })),
        ]);
        setMessages(msgRes.data.messages || []);
        setUnreadMsgCount(msgRes.data.unreadCount || 0);
        setSubscribers(subRes.data?.subscribers || []);
      } else if (activeTab === "coupons") {
        const cRes = await couponAPI.getAdminCoupons();
        setCoupons(cRes.data.coupons || []);
      } else if (activeTab === "pages") {
        const pRes = await pagesAPI.getAdminPages();
        setCustomPages(pRes.data.pages || []);
      } else if (activeTab === "settings" || activeTab === "cms" || activeTab === "payments") {
        const setRes = await settingsAPI.getAdminSettings();
        if (setRes.data.settings) {
          setSettings(setRes.data.settings);
        }
      } else if (activeTab === "analytics") {
        const anRes = await adminAPI.getAnalytics();
        setAnalyticsData(anRes.data.analytics);
      } else if (activeTab === "funnel") {
        const fnRes = await analyticsAPI.getFunnel();
        setFunnelData(fnRes.data);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  // ================= PRODUCTS CRUD =================
  const handleProductSubmit = async (e) => {
    e.preventDefault();
    try {
      // Upload images to Firebase Storage (with backend fallback)
      const uploadedUrls = [];
      for (const file of productImages) {
        const { url } = await uploadFileToStorage(file, "products");
        uploadedUrls.push(url);
      }

      const existingUrls = editingProduct?.images || [];
      const finalImages = [...existingUrls, ...uploadedUrls];

      const payload = {
        name: productForm.name,
        description: productForm.description,
        price: productForm.price,
        ...(productForm.oldPrice ? { oldPrice: productForm.oldPrice } : {}),
        ...(productForm.costPrice !== "" ? { costPrice: productForm.costPrice } : {}),
        productType: productForm.productType || "physical",
        digitalFileUrl: productForm.digitalFileUrl || "",
        digitalFileName: productForm.digitalFileName || "",
        digitalInstructions: productForm.digitalInstructions || "",
        ...(productForm.discount ? { discount: productForm.discount } : {}),
        category: productForm.category,
        stock: productForm.stock,
        ...(productForm.brand ? { brand: productForm.brand } : {}),
        ...(productForm.features ? { features: productForm.features.split(",").map((s) => s.trim()).filter(Boolean) } : {}),
        ...(productForm.colors ? { colors: productForm.colors.split(",").map((s) => s.trim()).filter(Boolean) } : {}),
        isFeatured: productForm.isFeatured,
        isFlashSale: productForm.isFlashSale,
        isNewArrival: productForm.isNewArrival,
        isActive: productForm.isActive,
        imageUrls: finalImages,
        ...(!editingProduct && Number(productForm.initialReviewCount) > 0
          ? { initialReviewCount: Number(productForm.initialReviewCount) }
          : {}),
      };

      if (editingProduct) {
        await adminAPI.updateProduct(editingProduct._id, payload);
        toast.success("Product updated successfully!");
      } else {
        await adminAPI.createProduct(payload);
        toast.success("Product created successfully!");
      }

      setShowProductModal(false);
      setEditingProduct(null);
      resetProductForm();
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to save product");
    }
  };

  const handleEditProduct = (prod) => {
    setEditingProduct(prod);
    setProductForm({
      name: prod.name,
      description: prod.description,
      price: prod.price,
      oldPrice: prod.oldPrice || "",
      costPrice: prod.costPrice || "",
      productType: prod.productType || "physical",
      digitalFileUrl: prod.digitalFileUrl || "",
      digitalFileName: prod.digitalFileName || "",
      digitalInstructions: prod.digitalInstructions || "",
      discount: prod.discount || "",
      category: prod.category?._id || prod.category,
      stock: prod.stock,
      brand: prod.brand || "",
      features: prod.features?.join(", ") || "",
      colors: prod.colors?.join(", ") || "",
      isFeatured: !!prod.isFeatured,
      isFlashSale: !!prod.isFlashSale,
      isNewArrival: !!prod.isNewArrival,
      isActive: prod.isActive !== undefined ? prod.isActive : true,
    });
    setProductImages([]);
    setShowProductModal(true);
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm("Are you sure you want to delete this product?")) return;
    try {
      await adminAPI.deleteProduct(id);
      toast.success("Product deleted successfully!");
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete product");
    }
  };

  const resetProductForm = () => {
    setProductForm({
      name: "",
      description: "",
      price: "",
      oldPrice: "",
      costPrice: "",
      productType: "digital",
      digitalFileUrl: "",
      digitalFileName: "",
      digitalInstructions: "",
      discount: "",
      category: "",
      stock: "999",
      brand: "PDFMart",
      features: "",
      colors: "",
      isFeatured: false,
      isFlashSale: false,
      isNewArrival: false,
      isActive: true,
    });
    setProductImages([]);
  };

  // ================= CATEGORIES CRUD =================
  const handleCategorySubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingCategory) {
        await adminAPI.updateCategory(editingCategory._id, categoryForm);
        toast.success("Category updated successfully!");
      } else {
        await adminAPI.createCategory(categoryForm);
        toast.success("Category created successfully!");
      }
      setShowCategoryModal(false);
      setEditingCategory(null);
      setCategoryForm({ name: "", icon: "Package", description: "" });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to save category");
    }
  };

  const handleEditCategory = (cat) => {
    setEditingCategory(cat);
    setCategoryForm({
      name: cat.name,
      icon: cat.icon || "Package",
      description: cat.description || "",
    });
    setShowCategoryModal(true);
  };

  const handleDeleteCategory = async (id) => {
    if (!window.confirm("Are you sure you want to delete this category?")) return;
    try {
      await adminAPI.deleteCategory(id);
      toast.success("Category deleted successfully!");
      fetchData();
    } catch (error) {
      const msg = error.response?.data?.message || "Failed to delete category";
      if (error.response?.status === 400 && error.response?.data?.productsCount > 0) {
        if (window.confirm(`${msg}\n\nDo you want to force-delete this category and unassign those products?`)) {
          try {
            await adminAPI.deleteCategory(id, true);
            toast.success("Category force-deleted!");
            fetchData();
          } catch {
            toast.error("Failed to force delete category");
          }
        }
      } else {
        toast.error(msg);
      }
    }
  };

  // ================= COUPONS CRUD =================
  const handleCreateCoupon = async (couponData) => {
    try {
      await couponAPI.createCoupon(couponData);
      toast.success("Coupon created!");
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to create coupon");
    }
  };

  const handleDeleteCoupon = async (id) => {
    if (!window.confirm("Delete this coupon?")) return;
    try {
      await couponAPI.deleteCoupon(id);
      toast.success("Coupon deleted!");
      fetchData();
    } catch {
      toast.error("Failed to delete coupon");
    }
  };

  const handleToggleOrderPaid = async (order) => {
    try {
      const res = await adminAPI.updateOrderStatus(order._id, { isPaid: !order.isPaid });
      if (res.data?.emailStatus === "failed") {
        toast.warning(res.data?.message || "Order marked Paid, but delivery email failed.");
      } else {
        toast.success(`Order marked as ${!order.isPaid ? "Paid" : "Unpaid"}`);
      }
      fetchData();
      refreshPendingBadge();
    } catch {
      toast.error("Failed to update payment status");
    }
  };

  const handleVerifyManualPayment = async (orderId, action) => {
    if (busyVerifyOrderId === orderId) return;
    setBusyVerifyOrderId(orderId);
    try {
      const res = await adminAPI.verifyManualPayment(orderId, action);
      if (res.data?.emailStatus === "failed") {
        toast.warning(res.data?.message || "Payment verified, but email failed to send.");
      } else {
        toast.success(res.data?.message || (action === "verify" ? "Transaction verified & order paid!" : "Transaction rejected"));
      }
      fetchData();
      refreshPendingBadge();
    } catch {
      toast.error("Failed to verify transaction");
    } finally {
      setBusyVerifyOrderId(null);
    }
  };

  const handleSendOrderEmail = async (ord) => {
    const orderId = typeof ord === "object" ? ord._id : ord;
    if (busyEmailOrderId === orderId) return;
    if (typeof ord === "object" && ord.deliveryEmailSentAt) {
      if (!window.confirm("A delivery email was already sent for this order. Send again?")) {
        return;
      }
    }
    setBusyEmailOrderId(orderId);
    try {
      const res = await emailAPI.sendOrderEmail(orderId);
      toast.success(res.data?.message || "PDF delivery email sent!");
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to send email");
    } finally {
      setBusyEmailOrderId(null);
    }
  };

  const handleMarkOrderDelivery = async (orderId, channel, sent = true, silent = false) => {
    try {
      await adminAPI.markOrderDelivery(orderId, channel, sent);
      setOrders((prev) =>
        prev.map((o) =>
          o._id === orderId
            ? {
                ...o,
                ...(channel === "whatsapp"
                  ? { whatsappSentAt: sent ? new Date().toISOString() : null }
                  : { deliveryEmailSentAt: sent ? new Date().toISOString() : null }),
              }
            : o
        )
      );
      if (!silent) {
        toast.success(
          channel === "whatsapp"
            ? sent
              ? "Marked WhatsApp Sent ✓"
              : "Marked WhatsApp Not Sent"
            : sent
            ? "Marked Email Sent ✓"
            : "Marked Email Not Sent"
        );
      }
    } catch {
      if (!silent) toast.error("Failed to update delivery status");
    }
  };

  // ================= CUSTOM PAGES CRUD =================
  const handleCreatePage = async (pageData) => {
    try {
      await pagesAPI.createPage(pageData);
      toast.success("Custom page created!");
      await refreshSettings();
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to create page");
    }
  };

  const handleUpdatePage = async (id, pageData) => {
    try {
      await pagesAPI.updatePage(id, pageData);
      toast.success("Custom page updated!");
      await refreshSettings();
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update page");
    }
  };

  const handleDeletePage = async (id) => {
    if (!window.confirm("Delete this custom page?")) return;
    try {
      await pagesAPI.deletePage(id);
      toast.success("Custom page deleted!");
      await refreshSettings();
      fetchData();
    } catch {
      toast.error("Failed to delete page");
    }
  };

  // ================= ORDERS CRUD =================
  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      const res = await adminAPI.updateOrderStatus(orderId, newStatus);
      if (res.data?.emailStatus === "failed") {
        toast.warning(res.data?.message || `Order marked as ${newStatus}, but delivery email failed.`);
      } else {
        toast.success(`Order marked as ${newStatus}`);
      }
      fetchData();
      refreshPendingBadge();
    } catch (error) {
      toast.error("Failed to update status");
    }
  };

  const handleDeleteOrder = async (orderId) => {
    if (!window.confirm("Are you sure you want to permanently delete this order?")) return;
    try {
      await adminAPI.deleteOrder(orderId);
      toast.success("Order deleted successfully!");
      if (selectedOrder?._id === orderId) setSelectedOrder(null);
      fetchData();
      refreshPendingBadge();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete order");
    }
  };

  // ================= USERS CRUD =================
  const handleOpenCustomerProfile = async (userId) => {
    if (!userId) return;
    setProfileLoading(true);
    setSelectedCustomerProfile(null);
    try {
      const res = await adminAPI.getCustomerProfile(userId);
      setSelectedCustomerProfile(res.data.profile);
    } catch {
      toast.error("Failed to load customer profile");
    } finally {
      setProfileLoading(false);
    }
  };

  const handleSaveCustomerNotes = async (userId, data) => {
    try {
      await adminAPI.updateCustomerNotes(userId, data);
      toast.success("Customer notes & tags saved!");
      handleOpenCustomerProfile(userId);
      fetchData();
    } catch {
      toast.error("Failed to save customer notes");
    }
  };

  const handleSetUserPassword = async (targetUser) => {
    const suggested = Math.random().toString(36).slice(-8);
    const newPass = window.prompt(
      `Enter a new password for ${targetUser.email} (min 6 chars):`,
      targetUser.lastIssuedPassword || suggested
    );
    if (!newPass) return;
    if (newPass.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    try {
      await adminAPI.setUserPassword(targetUser._id, newPass);
      toast.success(`Password updated for ${targetUser.email}`);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update user password");
    }
  };

  const handleCreateAdminSubmit = async (e) => {
    e.preventDefault();
    if (!createAdminForm.name.trim() || !createAdminForm.email.trim()) {
      toast.error("Name and email are required");
      return;
    }
    if (createAdminForm.password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    setCreatingAdmin(true);
    try {
      const res = await adminAPI.createAdmin(createAdminForm);
      toast.success(res.data?.message || "New Admin created!");
      setShowCreateAdminModal(false);
      setCreateAdminForm({ name: "", email: "", phone: "", password: "" });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to create admin");
    } finally {
      setCreatingAdmin(false);
    }
  };

  const handleChangeOwnPasswordSubmit = async (e) => {
    e.preventDefault();
    if (adminPassForm.newPassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (adminPassForm.newPassword !== adminPassForm.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    setChangingAdminPass(true);
    try {
      if (auth.currentUser) {
        try {
          await updatePassword(auth.currentUser, adminPassForm.newPassword);
        } catch {
          // Backend password still updates even if Firebase requires recent login
        }
      }
      await authAPI.changePassword(adminPassForm.newPassword);
      toast.success("Your admin password has been changed!");
      setShowChangeAdminPassModal(false);
      setAdminPassForm({ newPassword: "", confirmPassword: "" });
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to change password");
    } finally {
      setChangingAdminPass(false);
    }
  };

  const handleUpdateFunnelStatus = async (id, data) => {
    try {
      await analyticsAPI.updateFunnelStatus(id, data);
      toast.success("Funnel status updated");
      fetchData();
    } catch {
      toast.error("Failed to update funnel status");
    }
  };

  const handleDeleteFunnel = async (id) => {
    if (!window.confirm("Delete this drop-off record?")) return;
    try {
      await analyticsAPI.deleteFunnelRecord(id);
      toast.success("Record deleted");
      fetchData();
    } catch {
      toast.error("Failed to delete record");
    }
  };

  const handleToggleUserRole = async (targetUser) => {
    const newRole = targetUser.role === "admin" ? "user" : "admin";
    if (targetUser._id === user?._id && newRole !== "admin") {
      toast.error("You cannot demote your own account!");
      return;
    }
    if (!window.confirm(`Change role of ${targetUser.email} to ${newRole.toUpperCase()}?`)) return;

    try {
      await adminAPI.updateUserRole(targetUser._id, newRole);
      toast.success(`User role changed to ${newRole}`);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to change user role");
    }
  };

  const handleDeleteUser = async (targetUserId) => {
    if (targetUserId === user?._id) {
      toast.error("You cannot delete your own account!");
      return;
    }
    if (!window.confirm("Are you sure you want to delete this user?")) return;

    try {
      await adminAPI.deleteUser(targetUserId);
      toast.success("User deleted successfully!");
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete user");
    }
  };

  // ================= BANNERS CRUD =================
  const handleBannerSubmit = async (e) => {
    e.preventDefault();
    try {
      let finalImageUrl = bannerForm.imageUrl || "";
      if (bannerFile) {
        const { url } = await uploadFileToStorage(bannerFile, "banners");
        finalImageUrl = url;
      }

      const payload = {
        title: bannerForm.title,
        subtitle: bannerForm.subtitle || "",
        tag: bannerForm.tag || "New Collection",
        link: bannerForm.link || "/explore",
        type: bannerForm.type || "hero",
        ctaText: bannerForm.ctaText || "Shop Now",
        hideTextOverlay: !!bannerForm.hideTextOverlay,
        order: bannerForm.order || 0,
        isActive: bannerForm.isActive,
        imageUrl: finalImageUrl,
      };

      if (editingBanner) {
        await bannerAPI.updateBanner(editingBanner._id, payload);
        toast.success("Banner updated successfully!");
      } else {
        await bannerAPI.createBanner(payload);
        toast.success("Banner created successfully!");
      }

      setShowBannerModal(false);
      setEditingBanner(null);
      setBannerFile(null);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to save banner");
    }
  };

  const handleEditBanner = (b) => {
    setEditingBanner(b);
    setBannerForm({
      title: b.title,
      subtitle: b.subtitle || "",
      tag: b.tag || "New Collection",
      link: b.link || "/explore",
      type: b.type || "hero",
      ctaText: b.ctaText || "Shop Now",
      hideTextOverlay: !!b.hideTextOverlay,
      order: b.order || 0,
      isActive: b.isActive !== undefined ? b.isActive : true,
      imageUrl: b.imageUrl || "",
    });
    setBannerFile(null);
    setShowBannerModal(true);
  };

  const handleDeleteBanner = async (bannerId) => {
    if (!window.confirm("Are you sure you want to delete this banner?")) return;
    try {
      await bannerAPI.deleteBanner(bannerId);
      toast.success("Banner deleted successfully!");
      fetchData();
    } catch (error) {
      toast.error("Failed to delete banner");
    }
  };

  // ================= MESSAGES =================
  const handleUpdateMessageStatus = async (msgId, status) => {
    try {
      await contactAPI.updateStatus(msgId, status);
      toast.success(`Message marked as ${status}`);
      fetchData();
    } catch (error) {
      toast.error("Failed to update status");
    }
  };

  const handleDeleteMessage = async (msgId) => {
    if (!window.confirm("Are you sure you want to delete this inquiry?")) return;
    try {
      await contactAPI.deleteMessage(msgId);
      toast.success("Message deleted");
      if (selectedMessage?._id === msgId) setSelectedMessage(null);
      fetchData();
    } catch (error) {
      toast.error("Failed to delete message");
    }
  };

  // ================= SETTINGS & ADS =================
  const handleSettingsSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await settingsAPI.updateSettings(settings);
      toast.success("Store, CMS & Ads Settings saved successfully!");
      if (res.data?.settings?.currencySymbol) {
        localStorage.setItem("store_currency", res.data.settings.currencySymbol);
      }
      await refreshSettings();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to save settings");
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-red-600" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-gray-100 p-8 text-center space-y-4">
          <Shield className="w-12 h-12 text-red-600 mx-auto" />
          <h2 className="text-2xl font-bold text-gray-900">Admin Sign In Required</h2>
          <p className="text-sm text-gray-600">
            Please sign in with your administrator account (<span className="font-semibold">nstasin81@gmail.com</span>) to access the Admin Command Center.
          </p>
          <button
            onClick={() => navigate("/login")}
            className="w-full py-3 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 transition"
          >
            Go to Sign In
          </button>
        </div>
      </div>
    );
  }

  if (user.role !== "admin") return null;

  return (
    <div className="min-h-screen bg-gray-50 pb-16">
      {/* Top Header */}
      <div className="bg-white border-b px-4 sm:px-8 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
                Admin Command Center
              </h1>
              <span className="text-[11px] font-bold bg-gray-900 text-white px-2 py-0.5 rounded">
                EvoRise Media
              </span>
            </div>
            <p className="text-sm text-gray-500 mt-1">
              Platform Developed & Maintained by <strong className="text-red-500">EvoRise Media</strong> • Full CRUD & Ads Management
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setShowChangeAdminPassModal(true)}
              className="text-xs px-3 py-1.5 bg-gray-900 hover:bg-black text-white font-semibold rounded-lg flex items-center gap-1.5 transition"
            >
              <KeyRound className="w-3.5 h-3.5" /> Change My Password
            </button>
            <button
              type="button"
              onClick={() => setShowCreateAdminModal(true)}
              className="text-xs px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-lg flex items-center gap-1.5 transition"
            >
              <Plus className="w-3.5 h-3.5" /> New Admin
            </button>
            <span className="text-xs px-2.5 py-1 bg-red-100 text-red-700 font-semibold rounded-full flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" /> Logged in: {user?.email}
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-8 mt-6">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b pb-2.5">
          {[
            { id: "dashboard", label: "Overview", icon: LayoutDashboard },
            { id: "analytics", label: "Profit & Analytics", icon: TrendingUp },
            { id: "funnel", label: "Funnel & Drop-offs", icon: Filter },
            { id: "products", label: "Products", icon: Package },
            { id: "categories", label: "Categories", icon: FolderTree },
            { id: "orders", label: "Orders", icon: ShoppingBag, badge: pendingOrdersCount },
            { id: "coupons", label: "Coupons", icon: Tag },
            { id: "users", label: "Users", icon: Users },
            { id: "banners", label: "Banners & Sliders", icon: ImageIcon },
            {
              id: "messages",
              label: `Messages ${unreadMsgCount > 0 ? `(${unreadMsgCount})` : ""}`,
              icon: MessageSquare,
            },
            { id: "cms", label: "Site Content & Text (CMS)", icon: FileText },
            { id: "pages", label: "Pages Builder", icon: Plus },
            { id: "payments", label: "Payment Gateways", icon: CreditCard },
            { id: "email", label: "Email Engine & Campaigns", icon: Mail },
            { id: "settings", label: "Settings & Ads Tracking", icon: SettingsIcon },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all whitespace-nowrap ${
                  isActive
                    ? "bg-red-500 text-white shadow-md shadow-red-500/20"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
                {tab.badge > 0 && (
                  <span
                    className={`ml-0.5 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold ${
                      isActive
                        ? "bg-white text-red-600"
                        : "bg-red-600 text-white animate-pulse"
                    }`}
                    title={`${tab.badge} pending order(s) need verification`}
                  >
                    {tab.badge > 99 ? "99+" : tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Content Area */}
        <div className="mt-6">
          {systemAlerts && (systemAlerts.lastEmailFailed || systemAlerts.dummyPdfProducts > 0) && (
            <div className="mb-5 space-y-2.5">
              {systemAlerts.lastEmailFailed && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-red-50 border border-red-200 text-red-900 rounded-xl px-4 py-3 text-xs sm:text-sm">
                  <div>
                    <span className="font-bold">🚨 Customer Email Delivery Failing:</span>{" "}
                    <span>
                      {systemAlerts.lastEmailError || "SMTP Connection timeout"}. On Render Free Tier, SMTP ports 465/587 are blocked — configure the free 60-second HTTPS Gmail Relay or Brevo API key so emails deliver 100%.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("email")}
                    className="shrink-0 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
                  >
                    Fix in Email Engine →
                  </button>
                </div>
              )}
              {systemAlerts.dummyPdfProducts > 0 && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-4 py-3 text-xs sm:text-sm">
                  <div>
                    <span className="font-bold">⚠️ {systemAlerts.dummyPdfProducts} Product(s) Still Use Placeholder dummy.pdf:</span>{" "}
                    <span>Replace placeholder PDFs with real files or Google Drive links before real customers purchase.</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("products")}
                    className="shrink-0 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
                  >
                    Open Products →
                  </button>
                </div>
              )}
            </div>
          )}

          {loading && (
            <div className="text-center py-20 bg-white rounded-xl shadow-sm">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-red-500 mx-auto"></div>
              <p className="mt-3 text-sm text-gray-500">Loading data...</p>
            </div>
          )}

          {/* ================= 1. DASHBOARD OVERVIEW ================= */}
          {!loading && activeTab === "dashboard" && stats && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total Revenue
                    </p>
                    <p className="text-2xl font-bold text-gray-900 mt-2">
                      {formatPrice(stats.totalRevenue)}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-green-50 text-green-600 rounded-xl flex items-center justify-center font-bold text-xl">
                    Tk
                  </div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total Orders
                    </p>
                    <p className="text-2xl font-bold text-gray-900 mt-2">{stats.totalOrders}</p>
                  </div>
                  <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                    <ShoppingBag className="w-6 h-6" />
                  </div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total Products
                    </p>
                    <p className="text-2xl font-bold text-gray-900 mt-2">{stats.totalProducts}</p>
                  </div>
                  <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center">
                    <Package className="w-6 h-6" />
                  </div>
                </div>

                <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Registered Users
                    </p>
                    <p className="text-2xl font-bold text-gray-900 mt-2">{stats.totalUsers}</p>
                  </div>
                  <div className="w-12 h-12 bg-red-50 text-red-600 rounded-xl flex items-center justify-center">
                    <Users className="w-6 h-6" />
                  </div>
                </div>
              </div>

              {/* Recent Orders Card */}
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-gray-900">Recent Customer Orders</h2>
                  <button
                    onClick={() => setActiveTab("orders")}
                    className="text-sm font-semibold text-red-500 hover:underline"
                  >
                    View All Orders
                  </button>
                </div>
                {orders.length === 0 ? (
                  <p className="text-sm text-gray-500 py-6 text-center">No orders yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-gray-50 text-gray-600 border-b text-xs uppercase">
                        <tr>
                          <th className="p-3">Order ID</th>
                          <th className="p-3">Customer</th>
                          <th className="p-3">Total Amount</th>
                          <th className="p-3">Status</th>
                          <th className="p-3">Date</th>
                          <th className="p-3">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {orders.map((ord) => (
                          <tr key={ord._id} className="hover:bg-gray-50">
                            <td className="p-3 font-mono font-medium">#{ord._id.slice(-8)}</td>
                            <td className="p-3">
                              <p className="font-medium text-gray-900">{ord.user?.name || "Customer"}</p>
                              <p className="text-xs text-gray-500">
                              {ord.deliveryEmail || ord.guestEmail || ord.user?.email || "N/A"}
                            </p>
                            </td>
                            <td className="p-3 font-semibold text-red-600 whitespace-nowrap">
                              {formatPrice(ord.totalPrice)}
                            </td>
                            <td className="p-3">
                              <span
                                className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${
                                  ord.status === "delivered"
                                    ? "bg-green-100 text-green-800"
                                    : ord.status === "shipped"
                                    ? "bg-blue-100 text-blue-800"
                                    : ord.status === "processing"
                                    ? "bg-purple-100 text-purple-800"
                                    : ord.status === "cancelled"
                                    ? "bg-red-100 text-red-800"
                                    : "bg-yellow-100 text-yellow-800"
                                }`}
                              >
                                {ord.status}
                              </span>
                            </td>
                            <td className="p-3 text-gray-500">
                              {new Date(ord.createdAt).toLocaleDateString()}
                            </td>
                            <td className="p-3">
                              <button
                                onClick={() => setSelectedOrder(ord)}
                                className="text-blue-600 hover:text-blue-800 text-xs font-medium flex items-center gap-1"
                              >
                                <Eye className="w-3.5 h-3.5" /> Details
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= 2. PRODUCTS TAB ================= */}
          {!loading && activeTab === "products" && (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Manage Catalog Products</h2>
                  <p className="text-sm text-gray-500">Total Products: {products.length}</p>
                </div>
                <button
                  onClick={() => {
                    setEditingProduct(null);
                    resetProductForm();
                    setShowProductModal(true);
                  }}
                  className="inline-flex items-center gap-2 bg-red-500 text-white px-4 py-2 rounded-lg font-semibold text-sm hover:bg-red-600 transition shadow-sm"
                >
                  <Plus className="w-4 h-4" /> Add Product
                </button>
              </div>

              <SearchSortBar
                search={prodQuery.search}
                onSearchChange={(v) => setProdQuery((q) => ({ ...q, search: v, page: 1 }))}
                searchPlaceholder="Search product name, description, brand..."
                sortValue={prodQuery.sort}
                onSortChange={(v) => setProdQuery((q) => ({ ...q, sort: v, page: 1 }))}
                sortOptions={[
                  { value: "createdAt:desc", label: "Newest Added" },
                  { value: "price:asc", label: "Price: Low to High" },
                  { value: "price:desc", label: "Price: High to Low" },
                  { value: "stock:asc", label: "Lowest Stock" },
                  { value: "name:asc", label: "Name A-Z" },
                ]}
                filters={
                  <>
                    <select
                      value={prodQuery.category}
                      onChange={(e) => setProdQuery((q) => ({ ...q, category: e.target.value, page: 1 }))}
                      className="border rounded-lg px-2.5 py-1.5 text-sm bg-white"
                    >
                      <option value="">All Categories</option>
                      {categories.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={prodQuery.productType}
                      onChange={(e) => setProdQuery((q) => ({ ...q, productType: e.target.value, page: 1 }))}
                      className="border rounded-lg px-2.5 py-1.5 text-sm bg-white"
                    >
                      <option value="">All Types</option>
                      <option value="digital">Digital PDFs</option>
                      <option value="physical">Physical</option>
                    </select>
                    <select
                      value={prodQuery.status}
                      onChange={(e) => setProdQuery((q) => ({ ...q, status: e.target.value, page: 1 }))}
                      className="border rounded-lg px-2.5 py-1.5 text-sm bg-white"
                    >
                      <option value="">All Status</option>
                      <option value="active">Active</option>
                      <option value="hidden">Hidden</option>
                    </select>
                  </>
                }
              />

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 text-gray-600 border-b text-xs uppercase">
                    <tr>
                      <th className="p-3">Product</th>
                      <th className="p-3">Category</th>
                      <th className="p-3">Price</th>
                      <th className="p-3">Stock</th>
                      <th className="p-3">Badges</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {products.map((p) => {
                      const img = resolveImageUrl(p.images?.[0], "https://via.placeholder.com/60");
                      return (
                        <tr key={p._id} className="hover:bg-gray-50">
                          <td className="p-3">
                            <div className="flex items-center gap-3">
                              <img
                                src={img}
                                alt={p.name}
                                className="w-12 h-12 object-contain rounded border bg-white"
                              />
                              <div>
                                <p className="font-semibold text-gray-900 line-clamp-1">{p.name}</p>
                                <p className="text-xs text-gray-400">{p.brand || "Brand N/A"}</p>
                              </div>
                            </div>
                          </td>
                          <td className="p-3 text-gray-700">
                            {p.category?.name || "Uncategorized"}
                          </td>
                          <td className="p-3 font-semibold text-red-600 whitespace-nowrap">
                            {formatPrice(p.price)}
                            {p.oldPrice && p.oldPrice > p.price && (
                              <span className="block text-xs line-through text-gray-400 font-normal">
                                {formatPrice(p.oldPrice)}
                              </span>
                            )}
                          </td>
                          <td className="p-3">
                            <span
                              className={`font-semibold ${
                                p.stock > 5 ? "text-gray-900" : "text-red-500"
                              }`}
                            >
                              {p.stock}
                            </span>
                          </td>
                          <td className="p-3">
                            <div className="flex flex-wrap gap-1">
                              {p.isFeatured && (
                                <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-1.5 py-0.5 rounded">
                                  Featured
                                </span>
                              )}
                              {p.isFlashSale && (
                                <span className="bg-rose-100 text-rose-800 text-[10px] font-bold px-1.5 py-0.5 rounded">
                                  Flash Sale
                                </span>
                              )}
                              {p.discount > 0 && (
                                <span className="bg-red-100 text-red-700 text-[10px] font-bold px-1.5 py-0.5 rounded">
                                  -{p.discount}%
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-3">
                            <span
                              className={`px-2 py-0.5 rounded text-xs font-semibold ${
                                p.isActive
                                  ? "bg-green-100 text-green-800"
                                  : "bg-gray-100 text-gray-600"
                              }`}
                            >
                              {p.isActive ? "Active" : "Hidden"}
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => setReviewModalProduct(p)}
                                className="px-2 py-1 text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 rounded border border-amber-200"
                                title="Manage Authentic Reviews"
                              >
                                ⭐ Reviews ({Array.isArray(p.reviewsList) ? p.reviewsList.length : 0})
                              </button>
                              <button
                                onClick={() => handleEditProduct(p)}
                                className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"
                                title="Edit Product"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteProduct(p._id)}
                                className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                                title="Delete Product"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <PaginationBar
                page={prodPagination.page}
                pages={prodPagination.pages}
                total={prodPagination.total}
                onPageChange={(p) => setProdQuery((q) => ({ ...q, page: p }))}
                itemLabel="products"
              />
            </div>
          )}

          {/* ================= 3. CATEGORIES TAB ================= */}
          {!loading && activeTab === "categories" && (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Manage Store Categories</h2>
                  <p className="text-sm text-gray-500">Total Categories: {categories.length}</p>
                </div>
                <button
                  onClick={() => {
                    setEditingCategory(null);
                    setCategoryForm({ name: "", icon: "📄", description: "" });
                    setShowCategoryModal(true);
                  }}
                  className="inline-flex items-center gap-2 bg-red-500 text-white px-4 py-2 rounded-lg font-semibold text-sm hover:bg-red-600 transition shadow-sm"
                >
                  <Plus className="w-4 h-4" /> Add Category
                </button>
              </div>

              <SearchSortBar
                search={catSearch}
                onSearchChange={setCatSearch}
                searchPlaceholder="Search categories by name, slug, or description..."
                sortValue={catSort}
                onSortChange={setCatSort}
                sortOptions={[
                  { value: "name:asc", label: "Name A-Z" },
                  { value: "name:desc", label: "Name Z-A" },
                  { value: "createdAt:desc", label: "Newest First" },
                ]}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {categories
                  .filter((c) => {
                    if (!catSearch.trim()) return true;
                    const q = catSearch.trim().toLowerCase();
                    return (
                      (c.name || "").toLowerCase().includes(q) ||
                      (c.slug || "").toLowerCase().includes(q) ||
                      (c.description || "").toLowerCase().includes(q)
                    );
                  })
                  .sort((a, b) => {
                    const [sb, so] = catSort.split(":");
                    const mul = so === "asc" ? 1 : -1;
                    if (sb === "name") return (a.name || "").localeCompare(b.name || "") * mul;
                    return (new Date(a.createdAt || 0) - new Date(b.createdAt || 0)) * mul;
                  })
                  .map((c) => (
                  <div
                    key={c._id}
                    className="p-4 rounded-xl border border-gray-200 hover:border-red-400 transition flex items-center justify-between"
                  >
                    <div>
                      <h3 className="font-bold text-gray-900 text-base">{c.name}</h3>
                      <p className="text-xs text-gray-500 mt-1">
                        Slug: <span className="font-mono">{c.slug}</span>
                      </p>
                      {c.description && (
                        <p className="text-xs text-gray-600 mt-1 line-clamp-1">{c.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleEditCategory(c)}
                        className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteCategory(c._id)}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================= 4. ORDERS TAB ================= */}
          {!loading && activeTab === "orders" && (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Order Management</h2>
                  <p className="text-sm text-gray-500">
                    Total Matching Orders: {orderPagination.total} • Click any customer to open full profile
                  </p>
                </div>
              </div>

              <SearchSortBar
                search={orderQuery.search}
                onSearchChange={(v) => setOrderQuery((q) => ({ ...q, search: v, page: 1 }))}
                searchPlaceholder="Search Order ID, customer name, email, phone, product, coupon..."
                sortValue={orderQuery.sort}
                onSortChange={(v) => setOrderQuery((q) => ({ ...q, sort: v, page: 1 }))}
                sortOptions={[
                  { value: "createdAt:desc", label: "Newest Orders" },
                  { value: "createdAt:asc", label: "Oldest Orders" },
                  { value: "totalPrice:desc", label: "Highest Amount" },
                  { value: "totalPrice:asc", label: "Lowest Amount" },
                  { value: "netProfit:desc", label: "Highest Profit" },
                ]}
                filters={
                  <>
                    <select
                      value={orderQuery.status}
                      onChange={(e) => setOrderQuery((q) => ({ ...q, status: e.target.value, page: 1 }))}
                      className="border rounded-lg px-2.5 py-1.5 text-sm bg-white"
                    >
                      <option value="">All Status</option>
                      <option value="pending">Pending</option>
                      <option value="processing">Processing</option>
                      <option value="shipped">Shipped</option>
                      <option value="delivered">Delivered</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                    <select
                      value={orderQuery.isPaid}
                      onChange={(e) => setOrderQuery((q) => ({ ...q, isPaid: e.target.value, page: 1 }))}
                      className="border rounded-lg px-2.5 py-1.5 text-sm bg-white"
                    >
                      <option value="">All Payment Status</option>
                      <option value="true">Paid Only</option>
                      <option value="false">Unpaid Only</option>
                    </select>
                    <select
                      value={orderQuery.paymentMethod}
                      onChange={(e) => setOrderQuery((q) => ({ ...q, paymentMethod: e.target.value, page: 1 }))}
                      className="border rounded-lg px-2.5 py-1.5 text-sm bg-white"
                    >
                      <option value="">All Methods</option>
                      <option value="bkash">bKash</option>
                      <option value="nagad">Nagad</option>
                      <option value="card">Card</option>
                      <option value="cash">Cash</option>
                    </select>
                    <select
                      value={orderQuery.deliveryFilter}
                      onChange={(e) => setOrderQuery((q) => ({ ...q, deliveryFilter: e.target.value, page: 1 }))}
                      className="border rounded-lg px-2.5 py-1.5 text-sm bg-white"
                    >
                      <option value="">All Delivery</option>
                      <option value="email_pending">Not Mailed Yet</option>
                      <option value="email_sent">Email Sent ✓</option>
                      <option value="wa_pending">WA Not Sent Yet</option>
                      <option value="wa_sent">WhatsApp Sent ✓</option>
                    </select>
                  </>
                }
              />

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 text-gray-600 border-b text-xs uppercase">
                    <tr>
                      <th className="p-3">#</th>
                      <th className="p-3">Order ID</th>
                      <th className="p-3">Customer</th>
                      <th className="p-3">Items</th>
                      <th className="p-3">Total Amount</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Delivery Sent</th>
                      <th className="p-3">Date &amp; Time</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {orders.map((ord, idx) => (
                      <tr key={ord._id} className="hover:bg-gray-50">
                        <td className="p-3 font-bold text-gray-500 text-xs">
                          {((orderPagination.page || 1) - 1) * 25 + idx + 1}
                        </td>
                        <td className="p-3 font-mono font-medium">#{ord._id.slice(-8)}</td>
                        <td className="p-3">
                          <button
                            type="button"
                            onClick={() => ord.user?._id && handleOpenCustomerProfile(ord.user._id)}
                            className="text-left group"
                          >
                            <p className="font-semibold text-gray-900 group-hover:text-red-600 underline-offset-2 group-hover:underline">
                              {ord.user?.name || ord.shippingAddress?.fullName || "Customer"}
                            </p>
                            <p className="text-xs text-gray-500">
                              {ord.deliveryEmail || ord.guestEmail || ord.user?.email || "N/A"}
                            </p>
                            {ord.shippingAddress?.phone && (
                              <p className="text-[11px] text-gray-400">{ord.shippingAddress.phone}</p>
                            )}
                          </button>
                        </td>
                        <td className="px-2.5 py-2.5 font-medium whitespace-nowrap">{ord.items?.length || 0} item(s)</td>
                        <td className="px-2.5 py-2.5 font-semibold text-red-600 whitespace-nowrap">
                          {formatPrice(ord.totalPrice)}
                        </td>
                        <td className="p-3">
                          <div className="flex flex-col gap-1">
                            <select
                              value={ord.status}
                              onChange={(e) => handleUpdateOrderStatus(ord._id, e.target.value)}
                              className="text-xs border rounded-lg px-2 py-1 font-semibold focus:outline-none focus:ring-1 focus:ring-red-500"
                            >
                              <option value="pending">Pending</option>
                              <option value="processing">Processing</option>
                              <option value="shipped">Shipped</option>
                              <option value="delivered">Delivered</option>
                              <option value="cancelled">Cancelled</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => handleToggleOrderPaid(ord)}
                              className={`text-[11px] px-2 py-0.5 rounded font-bold w-max ${
                                ord.isPaid
                                  ? "bg-green-100 text-green-700 hover:bg-green-200"
                                  : "bg-amber-100 text-amber-800 hover:bg-amber-200"
                              }`}
                            >
                              {ord.isPaid ? "✓ Paid (Click to toggle)" : "⏳ Unpaid (Mark Paid)"}
                            </button>
                            {ord.manualPayment?.senderNumber && (
                              <div className="mt-1 p-1.5 rounded bg-pink-50 border border-pink-200 text-[11px] space-y-1">
                                <p className="font-semibold text-pink-900">
                                  From ({ord.manualPayment.provider?.toUpperCase()}):{" "}
                                  <span className="font-mono">{ord.manualPayment.senderNumber}</span>
                                </p>
                                {ord.manualPayment.receiverNumber && (
                                  <p className="font-semibold text-blue-900">
                                    Paid To:{" "}
                                    <span className="font-mono">{ord.manualPayment.receiverNumber}</span>
                                  </p>
                                )}
                                {ord.manualPayment.transactionId && (
                                  <p className="font-mono text-pink-800">
                                    TrxID: {ord.manualPayment.transactionId}
                                  </p>
                                )}
                                <div className="flex items-center gap-1">
                                  {ord.manualPayment.verificationStatus === "verified" ? (
                                    <span className="text-green-700 font-bold">✓ Trx Verified</span>
                                  ) : ord.manualPayment.verificationStatus === "rejected" ? (
                                    <span className="text-red-700 font-bold">✕ Trx Rejected</span>
                                  ) : (
                                    <>
                                      <button
                                        type="button"
                                        disabled={busyVerifyOrderId === ord._id}
                                        onClick={() => handleVerifyManualPayment(ord._id, "verify")}
                                        className="px-2 py-0.5 bg-green-600 text-white rounded font-bold hover:bg-green-700 disabled:opacity-50"
                                      >
                                        {busyVerifyOrderId === ord._id ? "Verifying..." : "Verify ✓"}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleVerifyManualPayment(ord._id, "reject")}
                                        className="px-2 py-0.5 bg-red-600 text-white rounded font-bold hover:bg-red-700"
                                      >
                                        Reject
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="flex flex-col gap-1.5 min-w-[125px]">
                            <button
                              type="button"
                              onClick={() => handleMarkOrderDelivery(ord._id, "email", !ord.deliveryEmailSentAt)}
                              title="Click to toggle Email Sent status"
                              className={`text-[11px] px-2 py-0.5 rounded font-bold text-left transition ${
                                ord.deliveryEmailSentAt
                                  ? "bg-indigo-100 text-indigo-800 hover:bg-indigo-200"
                                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                              }`}
                            >
                              {ord.deliveryEmailSentAt ? "✉ Mailed ✓" : "✉ Not Mailed"}
                              {ord.deliveryEmailSentAt && (
                                <span className="block text-[9px] font-normal opacity-80 whitespace-nowrap">
                                  {new Date(ord.deliveryEmailSentAt).toLocaleString("en-US", {
                                    month: "short",
                                    day: "numeric",
                                    hour: "numeric",
                                    minute: "2-digit",
                                  })}
                                </span>
                              )}
                              {!ord.deliveryEmailSentAt && ord.lastEmailStatus === "failed" && (
                                <span
                                  className="block text-[9px] font-bold text-red-600 whitespace-nowrap mt-0.5"
                                  title={ord.lastEmailError || "Email send failed"}
                                >
                                  ⚠ Failed ({ord.lastEmailError || "Check Email Engine"})
                                </span>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMarkOrderDelivery(ord._id, "whatsapp", !ord.whatsappSentAt)}
                              title="Click to toggle WhatsApp Sent status"
                              className={`text-[11px] px-2 py-0.5 rounded font-bold text-left transition ${
                                ord.whatsappSentAt
                                  ? "bg-green-100 text-green-800 hover:bg-green-200"
                                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                              }`}
                            >
                              {ord.whatsappSentAt ? "WA Sent ✓" : "WA Not Sent"}
                              {ord.whatsappSentAt && (
                                <span className="block text-[9px] font-normal opacity-80 whitespace-nowrap">
                                  {new Date(ord.whatsappSentAt).toLocaleString("en-US", {
                                    month: "short",
                                    day: "numeric",
                                    hour: "numeric",
                                    minute: "2-digit",
                                  })}
                                </span>
                              )}
                            </button>
                          </div>
                        </td>
                        <td className="p-3 text-gray-700 text-xs whitespace-nowrap">
                          <div className="font-semibold">
                            {new Date(ord.createdAt).toLocaleDateString("en-US", {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            })}
                          </div>
                          <div className="text-[11px] text-gray-500">
                            {new Date(ord.createdAt).toLocaleTimeString("en-US", {
                              hour: "numeric",
                              minute: "2-digit",
                              hour12: true,
                            })}
                          </div>
                        </td>
                        <td className="px-2 py-2.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            {(() => {
                              const rawPhone = String(
                                ord.shippingAddress?.phone ||
                                  ord.manualPayment?.senderNumber ||
                                  ord.user?.phone ||
                                  ""
                              ).replace(/\D/g, "");
                              const waPhone = rawPhone.startsWith("0")
                                ? `88${rawPhone}`
                                : rawPhone.startsWith("88")
                                ? rawPhone
                                : rawPhone
                                ? `880${rawPhone}`
                                : "";
                              const pdfLinks = (ord.items || [])
                                .map((i) =>
                                  i.digitalFileUrl
                                    ? `• ${i.name}: ${i.digitalFileUrl}`
                                    : `• ${i.name}`
                                )
                                .join("\n");
                              const waText = encodeURIComponent(
                                `Hello ${ord.shippingAddress?.fullName || ord.user?.name || "Customer"},\nThank you for your order #${ord._id.slice(-8).toUpperCase()} on PDFMart!\n\nYour Product(s):\n${pdfLinks}\n\nYou can also download anytime from your portal: https://pdfmart.evorisemedia.com/orders`
                              );
                              return waPhone ? (
                                <a
                                  href={`https://wa.me/${waPhone}?text=${waText}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => handleMarkOrderDelivery(ord._id, "whatsapp", true, true)}
                                  className="px-2.5 py-1 bg-green-600 hover:bg-green-700 text-white rounded text-xs font-semibold flex items-center gap-1"
                                  title="Send Product / PDF directly to Customer on WhatsApp (auto-marks WA Sent)"
                                >
                                  WhatsApp
                                </a>
                              ) : null;
                            })()}
                            <button
                              type="button"
                              disabled={
                                busyEmailOrderId === ord._id ||
                                !(ord.deliveryEmail || ord.guestEmail || ord.user?.email)
                              }
                              onClick={() => handleSendOrderEmail(ord)}
                              className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-semibold whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed"
                              title={
                                ord.deliveryEmail || ord.guestEmail || ord.user?.email
                                  ? "Send branded PDF delivery email to customer"
                                  : "No email address on this order"
                              }
                            >
                              {busyEmailOrderId === ord._id ? "Sending..." : "Mail PDF"}
                            </button>
                            <button
                              onClick={() => setSelectedOrder(ord)}
                              className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded text-xs font-semibold flex items-center gap-1"
                            >
                              <Eye className="w-3.5 h-3.5" /> Details
                            </button>
                            <button
                              onClick={() => handleDeleteOrder(ord._id)}
                              className="p-1 text-red-500 hover:bg-red-50 rounded"
                              title="Delete Order"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <PaginationBar
                page={orderPagination.page}
                pages={orderPagination.pages}
                total={orderPagination.total}
                onPageChange={(p) => setOrderQuery((q) => ({ ...q, page: p }))}
                itemLabel="orders"
              />
            </div>
          )}

          {/* ================= 5. USERS TAB ================= */}
          {!loading && activeTab === "users" && (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Customers &amp; Staff Accounts (360° CRM)</h2>
                  <p className="text-sm text-gray-500">
                    Total Matching Accounts: {userPagination.total} • Click &quot;Full Profile&quot; for complete purchase history, saved checkout &amp; activity
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setShowChangeAdminPassModal(true)}
                    className="px-3.5 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-xs font-semibold text-gray-800 flex items-center gap-1.5"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-red-500" /> Change My Password
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreateAdminModal(true)}
                    className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> Create New Admin
                  </button>
                </div>
              </div>

              <SearchSortBar
                search={userQuery.search}
                onSearchChange={(v) => setUserQuery((q) => ({ ...q, search: v, page: 1 }))}
                searchPlaceholder="Search customer name, email, phone, city, address, or tag..."
                sortValue={userQuery.sort}
                onSortChange={(v) => setUserQuery((q) => ({ ...q, sort: v, page: 1 }))}
                sortOptions={[
                  { value: "createdAt:desc", label: "Newest Joined" },
                  { value: "totalSpentAmount:desc", label: "Highest Lifetime Spent" },
                  { value: "totalOrdersCount:desc", label: "Most Orders" },
                  { value: "lastLoginAt:desc", label: "Recently Active" },
                  { value: "name:asc", label: "Name A-Z" },
                ]}
                filters={
                  <select
                    value={userQuery.role}
                    onChange={(e) => setUserQuery((q) => ({ ...q, role: e.target.value, page: 1 }))}
                    className="border rounded-lg px-2.5 py-1.5 text-sm bg-white"
                  >
                    <option value="">All Roles</option>
                    <option value="user">Customers Only</option>
                    <option value="admin">Admins Only</option>
                  </select>
                }
              />

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 text-gray-600 border-b text-xs uppercase">
                    <tr>
                      <th className="p-3">#</th>
                      <th className="p-3">Customer</th>
                      <th className="p-3">Phone &amp; City</th>
                      <th className="p-3">Orders / Spent</th>
                      <th className="p-3">Role</th>
                      <th className="p-3">Issued Password</th>
                      <th className="p-3">Joined Date &amp; Time</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {usersList.map((u, idx) => (
                      <tr key={u._id} className="hover:bg-gray-50">
                        <td className="p-3 font-bold text-gray-500 text-xs">
                          {((userPagination.page || 1) - 1) * 25 + idx + 1}
                        </td>
                        <td className="p-3">
                          <button
                            type="button"
                            onClick={() => handleOpenCustomerProfile(u._id)}
                            className="text-left group"
                          >
                            <p className="font-semibold text-gray-900 group-hover:text-red-600 group-hover:underline">
                              {u.name}
                            </p>
                            <p className="text-gray-500 font-mono text-xs">{u.email}</p>
                          </button>
                        </td>
                        <td className="p-3 text-xs text-gray-600">
                          <p>{u.savedCheckout?.phone || u.phone || "No phone"}</p>
                          <p className="text-gray-400">{u.savedCheckout?.city || ""}</p>
                        </td>
                        <td className="p-3 text-xs">
                          <p className="font-bold text-gray-900">
                            {u.totalOrdersCount || 0} {u.totalOrdersCount === 1 ? "order" : "orders"}
                          </p>
                          <p className="text-green-600 font-semibold">{formatPrice(u.totalSpentAmount || 0)}</p>
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                              u.role === "admin"
                                ? "bg-red-100 text-red-700"
                                : "bg-blue-100 text-blue-700"
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="p-3">
                          {u.lastIssuedPassword ? (
                            <div className="flex items-center gap-1.5">
                              <code className="px-2 py-0.5 bg-gray-100 rounded text-xs font-mono text-gray-800">
                                {u.lastIssuedPassword}
                              </code>
                              <button
                                onClick={() => {
                                  navigator.clipboard.writeText(u.lastIssuedPassword);
                                  toast.success("Password copied!");
                                }}
                                className="p-1 text-gray-500 hover:text-gray-900"
                                title="Copy password"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-gray-400">Not set by admin</span>
                          )}
                        </td>
                        <td className="p-3 text-gray-700 text-xs whitespace-nowrap">
                          <div className="font-semibold">
                            {new Date(u.createdAt).toLocaleDateString("en-US", {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            })}
                          </div>
                          <div className="text-[11px] text-gray-500">
                            {new Date(u.createdAt).toLocaleTimeString("en-US", {
                              hour: "numeric",
                              minute: "2-digit",
                              hour12: true,
                            })}
                          </div>
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            <button
                              onClick={() => handleOpenCustomerProfile(u._id)}
                              className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded text-xs font-semibold flex items-center gap-1"
                            >
                              <Eye className="w-3.5 h-3.5" /> Full Profile
                            </button>
                            <button
                              onClick={() => handleSetUserPassword(u)}
                              className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded text-xs font-semibold flex items-center gap-1"
                              title="Set or reset password for this customer"
                            >
                              <KeyRound className="w-3.5 h-3.5" /> Password
                            </button>
                            <button
                              onClick={() => handleToggleUserRole(u)}
                              className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded text-xs font-semibold"
                            >
                              {u.role === "admin" ? "Demote" : "Make Admin"}
                            </button>
                            <button
                              onClick={() => handleDeleteUser(u._id)}
                              disabled={u._id === user?._id}
                              className="p-1 text-red-500 hover:bg-red-50 rounded disabled:opacity-30"
                              title="Delete User"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <PaginationBar
                page={userPagination.page}
                pages={userPagination.pages}
                total={userPagination.total}
                onPageChange={(p) => setUserQuery((q) => ({ ...q, page: p }))}
                itemLabel="accounts"
              />
            </div>
          )}

          {/* ================= 6. BANNERS & SLIDERS TAB ================= */}
          {!loading && activeTab === "banners" && (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">
                    Homepage Banners & Hero Sliders
                  </h2>
                  <p className="text-sm text-gray-500">
                    Add or edit slides, marketing banners, and promotional CTAs
                  </p>
                </div>
                <button
                  onClick={() => {
                    setEditingBanner(null);
                    setBannerForm({
                      title: "",
                      subtitle: "",
                      tag: "New Collection",
                      link: "/explore",
                      type: "hero",
                      ctaText: "Shop Now",
                      order: 0,
                      isActive: true,
                      imageUrl: "",
                    });
                    setBannerFile(null);
                    setShowBannerModal(true);
                  }}
                  className="inline-flex items-center gap-2 bg-red-500 text-white px-4 py-2 rounded-lg font-semibold text-sm hover:bg-red-600 transition shadow-sm"
                >
                  <Plus className="w-4 h-4" /> Add New Banner
                </button>
              </div>

              <SearchSortBar
                search={bannerSearch}
                onSearchChange={setBannerSearch}
                searchPlaceholder="Search banner title, subtitle, tag..."
                sortValue={bannerSort}
                onSortChange={setBannerSort}
                sortOptions={[
                  { value: "order:asc", label: "Display Order" },
                  { value: "createdAt:desc", label: "Newest First" },
                  { value: "title:asc", label: "Title A-Z" },
                ]}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {banners
                  .filter((b) => {
                    if (!bannerSearch.trim()) return true;
                    const q = bannerSearch.trim().toLowerCase();
                    return (
                      (b.title || "").toLowerCase().includes(q) ||
                      (b.subtitle || "").toLowerCase().includes(q) ||
                      (b.tag || "").toLowerCase().includes(q)
                    );
                  })
                  .sort((a, b) => {
                    const [sb, so] = bannerSort.split(":");
                    const mul = so === "asc" ? 1 : -1;
                    if (sb === "order") return ((a.order || 0) - (b.order || 0)) * mul;
                    if (sb === "title") return (a.title || "").localeCompare(b.title || "") * mul;
                    return (new Date(a.createdAt || 0) - new Date(b.createdAt || 0)) * mul;
                  })
                  .map((b) => {
                  const bImg = resolveImageUrl(b.imageUrl);
                  return (
                    <div
                      key={b._id}
                      className="border rounded-xl overflow-hidden shadow-sm flex flex-col justify-between"
                    >
                      <div className="relative h-44 bg-gray-900">
                        <img
                          src={bImg}
                          alt={b.title}
                          className="w-full h-full object-cover opacity-60"
                        />
                        <div className="absolute inset-0 p-4 flex flex-col justify-end text-white">
                          <span className="text-xs uppercase tracking-wider font-semibold bg-red-600 px-2 py-0.5 rounded w-max mb-1">
                            {b.type.toUpperCase()} • {b.tag}
                          </span>
                          <h3 className="font-bold text-lg leading-snug line-clamp-1">{b.title}</h3>
                          <p className="text-xs text-white/80 line-clamp-1">{b.subtitle}</p>
                        </div>
                      </div>
                      <div className="p-4 bg-white flex items-center justify-between border-t">
                        <div className="text-xs text-gray-500">
                          <span>Link: {b.link}</span> | <span>Order: {b.order}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleEditBanner(b)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteBanner(b._id)}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================= COUPONS TAB ================= */}
          {!loading && activeTab === "coupons" && (
            <AdminCouponsPanel
              coupons={coupons}
              onCreate={handleCreateCoupon}
              onDelete={handleDeleteCoupon}
            />
          )}

          {/* ================= 7. CUSTOMER MESSAGES & SUBSCRIBERS TAB ================= */}
          {!loading && activeTab === "messages" && (
            <div className="space-y-6">
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Customer Inquiries</h2>
                  <p className="text-sm text-gray-500">Messages sent via the Contact Us page</p>
                </div>
              </div>

              <SearchSortBar
                search={msgSearch}
                onSearchChange={setMsgSearch}
                searchPlaceholder="Search sender name, email, phone, or message..."
                sortValue={msgSort}
                onSortChange={setMsgSort}
                sortOptions={[
                  { value: "createdAt:desc", label: "Newest Messages" },
                  { value: "createdAt:asc", label: "Oldest Messages" },
                ]}
                filters={
                  <select
                    value={msgStatusFilter}
                    onChange={(e) => setMsgStatusFilter(e.target.value)}
                    className="border rounded-lg px-2.5 py-1.5 text-sm bg-white"
                  >
                    <option value="">All Status</option>
                    <option value="unread">Unread</option>
                    <option value="read">Read</option>
                  </select>
                }
              />

              {messages.length === 0 ? (
                <p className="text-center py-12 text-sm text-gray-500">No inquiries yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50 text-gray-600 border-b text-xs uppercase">
                      <tr>
                        <th className="p-3">Sender Name</th>
                        <th className="p-3">Email & Phone</th>
                        <th className="p-3">Message Preview</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Date</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {messages
                        .filter((m) => {
                          if (msgStatusFilter && m.status !== msgStatusFilter) return false;
                          if (!msgSearch.trim()) return true;
                          const q = msgSearch.trim().toLowerCase();
                          return (
                            (m.name || "").toLowerCase().includes(q) ||
                            (m.email || "").toLowerCase().includes(q) ||
                            (m.phone || "").toLowerCase().includes(q) ||
                            (m.message || "").toLowerCase().includes(q)
                          );
                        })
                        .sort((a, b) => {
                          const mul = msgSort.endsWith(":asc") ? 1 : -1;
                          return (new Date(a.createdAt) - new Date(b.createdAt)) * mul;
                        })
                        .map((m) => (
                        <tr
                          key={m._id}
                          className={`hover:bg-gray-50 ${
                            m.status === "unread" ? "bg-red-50/40 font-medium" : ""
                          }`}
                        >
                          <td className="p-3 font-semibold text-gray-900">{m.name}</td>
                          <td className="p-3">
                            <p className="text-gray-900 text-xs font-mono">{m.email}</p>
                            {m.phone && <p className="text-xs text-gray-500">{m.phone}</p>}
                          </td>
                          <td className="p-3 max-w-xs truncate text-gray-700">{m.message}</td>
                          <td className="p-3">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                                m.status === "unread"
                                  ? "bg-red-100 text-red-700"
                                  : "bg-green-100 text-green-700"
                              }`}
                            >
                              {m.status}
                            </span>
                          </td>
                          <td className="p-3 text-xs text-gray-500">
                            {new Date(m.createdAt).toLocaleDateString()}
                          </td>
                          <td className="p-3 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => {
                                  setSelectedMessage(m);
                                  if (m.status === "unread") {
                                    handleUpdateMessageStatus(m._id, "read");
                                  }
                                }}
                                className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded text-xs font-semibold"
                              >
                                View
                              </button>
                              <button
                                onClick={() => handleDeleteMessage(m._id)}
                                className="p-1 text-red-500 hover:bg-red-50 rounded"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

              <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-2">
                  Newsletter Subscribers ({subscribers.length})
                </h3>
                {subscribers.length === 0 ? (
                  <p className="text-sm text-gray-500">No newsletter subscribers yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {subscribers.map((s) => (
                      <span
                        key={s._id}
                        className="px-3 py-1 bg-gray-100 rounded-full text-xs font-mono text-gray-800"
                      >
                        {s.email}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= ANALYTICS & PROFIT TAB ================= */}
          {!loading && activeTab === "analytics" && (
            <AdminAnalyticsPanel analytics={analyticsData} />
          )}

          {/* ================= FUNNEL & DROP-OFFS TAB ================= */}
          {!loading && activeTab === "funnel" && (
            <AdminFunnelPanel
              funnelData={funnelData}
              onUpdateStatus={handleUpdateFunnelStatus}
              onDelete={handleDeleteFunnel}
            />
          )}

          {/* ================= CUSTOM PAGES BUILDER TAB ================= */}
          {!loading && activeTab === "pages" && (
            <AdminPagesPanel
              pages={customPages}
              onCreate={handleCreatePage}
              onUpdate={handleUpdatePage}
              onDelete={handleDeletePage}
            />
          )}

          {/* ================= PAYMENT GATEWAYS TAB ================= */}
          {!loading && activeTab === "payments" && (
            <AdminPaymentPanel
              settings={settings}
              setSettings={setSettings}
              onSave={handleSettingsSubmit}
            />
          )}

          {/* ================= EMAIL ENGINE & CAMPAIGNS TAB ================= */}
          {!loading && activeTab === "email" && <AdminEmailPanel />}

          {/* ================= 8. SITE CONTENT & TEXT (CMS) TAB ================= */}
          {!loading && activeTab === "cms" && (
            <AdminCmsPanel
              settings={settings}
              setSettings={setSettings}
              onSave={handleSettingsSubmit}
            />
          )}

          {/* ================= 9. SETTINGS & ADS TRACKING TAB ================= */}
          {!loading && activeTab === "settings" && (
            <form onSubmit={handleSettingsSubmit} className="space-y-6">
              {/* FACEBOOK & GOOGLE ADS TRACKING CARD */}
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
                <div className="flex items-center gap-3 mb-4 pb-3 border-b">
                  <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                    <Activity className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">
                      Marketing, Facebook Ads & Google Ads Pixel Tracking
                    </h2>
                    <p className="text-xs text-gray-500">
                      Add your Pixel ID, Conversions API Access Token (Security Key), GA4, and Google Ads Tags
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Meta / Facebook Section */}
                  <div className="p-5 bg-blue-50/50 rounded-xl border border-blue-100 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-blue-900 flex items-center gap-2 text-base">
                        Meta / Facebook Ads
                      </h3>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.isFacebookPixelActive}
                          onChange={(e) =>
                            setSettings({ ...settings, isFacebookPixelActive: e.target.checked })
                          }
                          className="w-4 h-4 text-red-600 rounded focus:ring-red-500"
                        />
                        <span className="text-xs font-semibold text-gray-700">Pixel Active</span>
                      </label>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Facebook Pixel ID
                      </label>
                      <input
                        type="text"
                        value={settings.facebookPixelId || ""}
                        onChange={(e) =>
                          setSettings({ ...settings, facebookPixelId: e.target.value })
                        }
                        placeholder="e.g. 123456789012345"
                        className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Conversions API (CAPI) Access Token / Security Key
                      </label>
                      <textarea
                        rows={2}
                        value={settings.facebookAccessToken || ""}
                        onChange={(e) =>
                          setSettings({ ...settings, facebookAccessToken: e.target.value })
                        }
                        placeholder="Paste your EAAB... Meta Graph API Access Token here"
                        className="w-full border rounded-lg px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-blue-500 outline-none bg-white resize-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Meta Domain Verification Tag (Content Value)
                      </label>
                      <input
                        type="text"
                        value={settings.facebookDomainVerification || ""}
                        onChange={(e) =>
                          setSettings({ ...settings, facebookDomainVerification: e.target.value })
                        }
                        placeholder="e.g. abcdef0123456789xyz"
                        className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                      />
                    </div>
                  </div>

                  {/* Google Ads & Analytics Section */}
                  <div className="p-5 bg-amber-50/50 rounded-xl border border-amber-100 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-amber-900 flex items-center gap-2 text-base">
                        Google Ads & Analytics
                      </h3>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings.isGoogleTagActive}
                          onChange={(e) =>
                            setSettings({ ...settings, isGoogleTagActive: e.target.checked })
                          }
                          className="w-4 h-4 text-red-600 rounded focus:ring-red-500"
                        />
                        <span className="text-xs font-semibold text-gray-700">Google Tag Active</span>
                      </label>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Google Tag / GA4 Measurement ID
                      </label>
                      <input
                        type="text"
                        value={settings.googleTagId || ""}
                        onChange={(e) => setSettings({ ...settings, googleTagId: e.target.value })}
                        placeholder="e.g. G-XXXXXXXXXX or AW-XXXXXXXXX"
                        className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-amber-500 outline-none bg-white"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">
                          Google Ads Conversion ID
                        </label>
                        <input
                          type="text"
                          value={settings.googleAdsConversionId || ""}
                          onChange={(e) =>
                            setSettings({ ...settings, googleAdsConversionId: e.target.value })
                          }
                          placeholder="AW-123456789"
                          className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-amber-500 outline-none bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">
                          Conversion Label
                        </label>
                        <input
                          type="text"
                          value={settings.googleAdsConversionLabel || ""}
                          onChange={(e) =>
                            setSettings({ ...settings, googleAdsConversionLabel: e.target.value })
                          }
                          placeholder="AbC-D_efG12345"
                          className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-amber-500 outline-none bg-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Google Tag Manager (GTM) Container ID
                      </label>
                      <input
                        type="text"
                        value={settings.googleTagManagerId || ""}
                        onChange={(e) =>
                          setSettings({ ...settings, googleTagManagerId: e.target.value })
                        }
                        placeholder="e.g. GTM-XXXXXXX"
                        className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-amber-500 outline-none bg-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Custom Scripts */}
                <div className="mt-4 pt-4 border-t grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Custom Header Tracking Code (&lt;head&gt; injection)
                    </label>
                    <textarea
                      rows={2}
                      value={settings.customHeaderScript || ""}
                      onChange={(e) =>
                        setSettings({ ...settings, customHeaderScript: e.target.value })
                      }
                      placeholder="TikTok pixel, Pinterest tag, Hotjar snippet..."
                      className="w-full border rounded-lg px-3 py-2 text-xs font-mono focus:ring-2 focus:ring-red-500 outline-none resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Google Search Console Site Verification Tag
                    </label>
                    <input
                      type="text"
                      value={settings.googleSiteVerification || ""}
                      onChange={(e) =>
                        setSettings({ ...settings, googleSiteVerification: e.target.value })
                      }
                      placeholder="e.g. meta content verification key"
                      className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* STORE IDENTITY & GENERAL SETTINGS CARD */}
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
                <div className="flex items-center gap-3 mb-4 pb-3 border-b">
                  <div className="p-2 bg-red-100 text-red-600 rounded-lg">
                    <Megaphone className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">
                      General Store Details & Announcement Bar
                    </h2>
                    <p className="text-xs text-gray-500">
                      Configure store name, hotline, currency format, and top banner
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Store Name</label>
                    <input
                      type="text"
                      value={settings.storeName || ""}
                      onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
                      className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Currency Symbol
                    </label>
                    <input
                      type="text"
                      value={settings.currencySymbol || "Tk"}
                      onChange={(e) =>
                        setSettings({ ...settings, currencySymbol: e.target.value })
                      }
                      className="w-full border rounded-lg px-3 py-2 text-sm font-bold focus:ring-2 focus:ring-red-500 outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Hotline Phone Number
                    </label>
                    <input
                      type="text"
                      value={settings.storePhone || ""}
                      onChange={(e) => setSettings({ ...settings, storePhone: e.target.value })}
                      className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Customer Support Email
                    </label>
                    <input
                      type="email"
                      value={settings.storeEmail || ""}
                      onChange={(e) => setSettings({ ...settings, storeEmail: e.target.value })}
                      className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Free Shipping Threshold ({settings.currencySymbol})
                    </label>
                    <input
                      type="number"
                      value={settings.freeShippingThreshold || 0}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          freeShippingThreshold: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Standard Delivery Fee ({settings.currencySymbol})
                    </label>
                    <input
                      type="number"
                      value={settings.standardShippingFee || 0}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          standardShippingFee: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Store Physical Address
                  </label>
                  <input
                    type="text"
                    value={settings.storeAddress || ""}
                    onChange={(e) => setSettings({ ...settings, storeAddress: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                  />
                </div>

                {/* Top Announcement Bar Setup */}
                <div className="mt-6 pt-6 border-t space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-gray-900 text-sm">Top Announcement Bar</h3>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.isAnnouncementActive}
                        onChange={(e) =>
                          setSettings({ ...settings, isAnnouncementActive: e.target.checked })
                        }
                        className="w-4 h-4 text-red-600 rounded focus:ring-red-500"
                      />
                      <span className="text-xs font-semibold text-gray-700">Display Top Bar</span>
                    </label>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        Announcement Text
                      </label>
                      <input
                        type="text"
                        value={settings.announcementText || ""}
                        onChange={(e) =>
                          setSettings({ ...settings, announcementText: e.target.value })
                        }
                        placeholder="e.g. Summer Sale - All Products 50% OFF!"
                        className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        Target Page Link
                      </label>
                      <input
                        type="text"
                        value={settings.announcementLink || ""}
                        onChange={(e) =>
                          setSettings({ ...settings, announcementLink: e.target.value })
                        }
                        placeholder="/explore"
                        className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex justify-end">
                  <button
                    type="submit"
                    className="bg-red-500 text-white px-8 py-3 rounded-lg font-bold hover:bg-red-600 transition shadow-lg shadow-red-500/20"
                  >
                    Save All Settings & Ads Changes
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* ================= MODAL: PRODUCT CREATE / EDIT ================= */}
      {showProductModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b">
              <h2 className="text-xl font-bold">
                {editingProduct ? "Edit Product" : "Create New Product"}
              </h2>
              <button
                onClick={() => setShowProductModal(false)}
                className="p-1 hover:bg-gray-100 rounded-full"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <form onSubmit={handleProductSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Description *
                </label>
                <textarea
                  rows={3}
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Selling Price ({settings.currencySymbol || "Tk"}) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Cost Price (Profit Calc)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={productForm.costPrice}
                    onChange={(e) => setProductForm({ ...productForm, costPrice: e.target.value })}
                    placeholder="0"
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Regular / Old Price
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={productForm.oldPrice}
                    onChange={(e) => setProductForm({ ...productForm, oldPrice: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Discount (%)
                  </label>
                  <input
                    type="number"
                    value={productForm.discount}
                    onChange={(e) => setProductForm({ ...productForm, discount: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                  />
                </div>
              </div>

              {/* Product Type: Physical vs Digital (PDF / Downloadable) */}
              <div className="p-3 rounded-xl border bg-gray-50 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-gray-800">Product Type</label>
                  <select
                    value={productForm.productType}
                    onChange={(e) => setProductForm({ ...productForm, productType: e.target.value })}
                    className="border rounded-lg px-3 py-1.5 text-sm font-semibold bg-white"
                  >
                    <option value="physical">Physical Product (Shipped)</option>
                    <option value="digital">Digital Product (PDF / eBook / File)</option>
                  </select>
                </div>
                {productForm.productType === "digital" && (
                  <div className="space-y-2 pt-2 border-t">
                    <div className="flex gap-2 items-center">
                      <input
                        type="text"
                        value={productForm.digitalFileUrl}
                        onChange={(e) => setProductForm({ ...productForm, digitalFileUrl: e.target.value })}
                        placeholder="Digital PDF / File URL (or upload to Firebase Storage)"
                        className="flex-1 border rounded-lg px-3 py-2 text-sm bg-white"
                      />
                      <label className="px-3 py-2 bg-purple-600 text-white rounded-lg text-xs font-semibold cursor-pointer hover:bg-purple-700 flex items-center gap-1.5 whitespace-nowrap">
                        <Upload className="w-3.5 h-3.5" />
                        {digitalUploading ? "Uploading..." : "Upload PDF/File"}
                        <input
                          type="file"
                          className="hidden"
                          disabled={digitalUploading}
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            setDigitalUploading(true);
                            try {
                              const { url } = await uploadFileToStorage(f, "digital");
                              setProductForm((prev) => ({
                                ...prev,
                                digitalFileUrl: url,
                                digitalFileName: prev.digitalFileName || f.name,
                              }));
                              toast.success("Digital file uploaded to Firebase Storage!");
                            } catch {
                              toast.error("Failed to upload digital file");
                            } finally {
                              setDigitalUploading(false);
                            }
                          }}
                        />
                      </label>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={productForm.digitalFileName}
                        onChange={(e) => setProductForm({ ...productForm, digitalFileName: e.target.value })}
                        placeholder="Download Filename (e.g. guide.pdf)"
                        className="border rounded-lg px-3 py-1.5 text-sm bg-white"
                      />
                      <input
                        type="text"
                        value={productForm.digitalInstructions}
                        onChange={(e) => setProductForm({ ...productForm, digitalInstructions: e.target.value })}
                        placeholder="Access instructions (optional)"
                        className="border rounded-lg px-3 py-1.5 text-sm bg-white"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Category *
                  </label>
                  <select
                    value={productForm.category}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                    required
                  >
                    <option value="">Select Category</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Stock Quantity *
                  </label>
                  <input
                    type="number"
                    value={productForm.stock}
                    onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Brand</label>
                  <input
                    type="text"
                    value={productForm.brand}
                    onChange={(e) => setProductForm({ ...productForm, brand: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Upload Product Images (Max 5) — Recommended: 800 × 800 px (1:1 Square)
                </label>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={(e) => setProductImages(Array.from(e.target.files))}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>

              {!editingProduct && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <label className="block text-xs font-bold text-amber-900">
                      Add Authentic Humanistic Reviews on Creation (Quantity)
                    </label>
                    <p className="text-[11px] text-amber-700">
                      Enter 0 for none, or 1–50 to attach realistic buyer reviews immediately.
                    </p>
                  </div>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    value={productForm.initialReviewCount}
                    onChange={(e) =>
                      setProductForm({ ...productForm, initialReviewCount: e.target.value })
                    }
                    className="w-24 border rounded-lg px-3 py-1.5 text-sm bg-white font-semibold"
                  />
                </div>
              )}

              {/* Badges & Flags */}
              <div className="p-3 bg-gray-50 rounded-lg flex flex-wrap gap-4 text-xs font-medium text-gray-700">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.isFeatured}
                    onChange={(e) =>
                      setProductForm({ ...productForm, isFeatured: e.target.checked })
                    }
                    className="rounded text-red-500"
                  />
                  Featured Product
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.isFlashSale}
                    onChange={(e) =>
                      setProductForm({ ...productForm, isFlashSale: e.target.checked })
                    }
                    className="rounded text-red-500"
                  />
                  Flash Sale Item
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.isNewArrival}
                    onChange={(e) =>
                      setProductForm({ ...productForm, isNewArrival: e.target.checked })
                    }
                    className="rounded text-red-500"
                  />
                  New Arrival
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.isActive}
                    onChange={(e) =>
                      setProductForm({ ...productForm, isActive: e.target.checked })
                    }
                    className="rounded text-red-500"
                  />
                  Active (Visible on store)
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowProductModal(false)}
                  className="px-4 py-2 border rounded-lg text-sm font-semibold hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-red-500 text-white rounded-lg text-sm font-bold hover:bg-red-600 shadow"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: CATEGORY CREATE / EDIT ================= */}
      {showCategoryModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between pb-4 border-b">
              <h2 className="text-xl font-bold">
                {editingCategory ? "Edit Category" : "Add Category"}
              </h2>
              <button
                onClick={() => setShowCategoryModal(false)}
                className="p-1 hover:bg-gray-100 rounded-full"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <form onSubmit={handleCategorySubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Category Name *
                </label>
                <input
                  type="text"
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                  placeholder="e.g. SmartWatch"
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Category Icon (Emoji e.g. 📱 💻 📄 🎮 👕)
                </label>
                <input
                  type="text"
                  value={categoryForm.icon}
                  onChange={(e) => setCategoryForm({ ...categoryForm, icon: e.target.value })}
                  placeholder="📦"
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={categoryForm.description}
                  onChange={(e) =>
                    setCategoryForm({ ...categoryForm, description: e.target.value })
                  }
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowCategoryModal(false)}
                  className="px-4 py-2 border rounded-lg text-sm font-semibold hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-red-500 text-white rounded-lg text-sm font-bold hover:bg-red-600 shadow"
                >
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: BANNER CREATE / EDIT ================= */}
      {showBannerModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b">
              <h2 className="text-xl font-bold">{editingBanner ? "Edit Banner" : "Add Banner"}</h2>
              <button
                onClick={() => setShowBannerModal(false)}
                className="p-1 hover:bg-gray-100 rounded-full"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <form onSubmit={handleBannerSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Banner Title *
                </label>
                <input
                  type="text"
                  value={bannerForm.title}
                  onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })}
                  placeholder="e.g. Discover Amazing Products"
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Subtitle</label>
                <input
                  type="text"
                  value={bannerForm.subtitle}
                  onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })}
                  placeholder="e.g. Shop the latest technology and lifestyle products"
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Tag</label>
                  <input
                    type="text"
                    value={bannerForm.tag}
                    onChange={(e) => setBannerForm({ ...bannerForm, tag: e.target.value })}
                    placeholder="New Collection"
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Banner Placement Type
                  </label>
                  <select
                    value={bannerForm.type}
                    onChange={(e) => setBannerForm({ ...bannerForm, type: e.target.value })}
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                  >
                    <option value="hero">Hero Carousel Slide</option>
                    <option value="promo">Middle Promo Banner</option>
                    <option value="new_arrival">New PDF Release Banner</option>
                    <option value="announcement">Announcement Bar</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">CTA Text</label>
                  <input
                    type="text"
                    value={bannerForm.ctaText}
                    onChange={(e) => setBannerForm({ ...bannerForm, ctaText: e.target.value })}
                    placeholder="Shop Now"
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Target Link</label>
                  <input
                    type="text"
                    value={bannerForm.link}
                    onChange={(e) => setBannerForm({ ...bannerForm, link: e.target.value })}
                    placeholder="/explore"
                    className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Banner Image File (Upload)
                </label>
                <div className="mb-2 px-3 py-2 rounded-lg bg-blue-50 border border-blue-200 text-[11px] text-blue-800">
                  <strong>Recommended Size:</strong>{" "}
                  {bannerForm.type === "hero"
                    ? "1200 × 480 px (2.5:1 wide landscape — fits mobile & desktop cleanly)"
                    : bannerForm.type === "promo"
                    ? "1200 × 380 px (3.1:1 wide landscape)"
                    : bannerForm.type === "new_arrival"
                    ? "600 × 750 px (Featured left card) or 800 × 400 px (Side cards)"
                    : "Text-only (no image required)"}
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setBannerFile(e.target.files[0])}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Or Image Direct URL
                </label>
                <input
                  type="text"
                  value={bannerForm.imageUrl}
                  onChange={(e) => setBannerForm({ ...bannerForm, imageUrl: e.target.value })}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="bannerHideOverlay"
                    checked={!!bannerForm.hideTextOverlay}
                    onChange={(e) => setBannerForm({ ...bannerForm, hideTextOverlay: e.target.checked })}
                    className="rounded text-red-500"
                  />
                  <label htmlFor="bannerHideOverlay" className="text-xs font-semibold text-gray-700">
                    Image-Only Banner (Hide Text &amp; Button Overlay — best for pre-designed banners)
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="bannerActive"
                    checked={bannerForm.isActive}
                    onChange={(e) => setBannerForm({ ...bannerForm, isActive: e.target.checked })}
                    className="rounded text-red-500"
                  />
                  <label htmlFor="bannerActive" className="text-xs font-semibold text-gray-700">
                    Active (Visible on Storefront)
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowBannerModal(false)}
                  className="px-4 py-2 border rounded-lg text-sm font-semibold hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-red-500 text-white rounded-lg text-sm font-bold hover:bg-red-600 shadow"
                >
                  Save Banner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: ORDER DETAILS INSPECTOR ================= */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b">
              <div>
                <h2 className="text-lg font-bold">Order Details</h2>
                <p className="text-xs text-gray-500 font-mono">ID: #{selectedOrder._id}</p>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="p-1 hover:bg-gray-100 rounded-full"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm">
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="font-semibold text-gray-900 mb-1">Customer & Delivery Info</p>
                <p className="text-gray-700">
                  <span className="font-medium">Name:</span>{" "}
                  {selectedOrder.shippingAddress?.fullName || selectedOrder.user?.name}
                </p>
                <p className="text-gray-700">
                  <span className="font-medium">Email:</span> {selectedOrder.user?.email || "N/A"}
                </p>
                <p className="text-gray-700">
                  <span className="font-medium">Phone:</span>{" "}
                  {selectedOrder.shippingAddress?.phone || "N/A"}
                </p>
                <p className="text-gray-700">
                  <span className="font-medium">Address:</span>{" "}
                  {selectedOrder.shippingAddress?.address}, {selectedOrder.shippingAddress?.city},{" "}
                  {selectedOrder.shippingAddress?.postalCode},{" "}
                  {selectedOrder.shippingAddress?.country}
                </p>
              </div>

              <div>
                <p className="font-semibold text-gray-900 mb-2">Purchased Items</p>
                <div className="space-y-2">
                  {selectedOrder.items?.map((it, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between p-2 border rounded-lg bg-white"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={it.product?.images?.[0] || it.image || "https://via.placeholder.com/40"}
                          alt={it.name}
                          className="w-10 h-10 object-contain rounded border"
                        />
                        <div>
                          <p className="font-medium line-clamp-1">{it.name}</p>
                          <p className="text-xs text-gray-500">Qty: {it.quantity}</p>
                        </div>
                      </div>
                      <span className="font-semibold text-red-600">
                        {formatPrice(it.price * it.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t flex items-center justify-between font-bold text-base">
                <span>Total Amount:</span>
                <span className="text-red-600">{formatPrice(selectedOrder.totalPrice)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: MESSAGE VIEWER ================= */}
      {selectedMessage && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between pb-4 border-b">
              <h2 className="text-lg font-bold">Inquiry From {selectedMessage.name}</h2>
              <button
                onClick={() => setSelectedMessage(null)}
                className="p-1 hover:bg-gray-100 rounded-full"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <p>
                <span className="font-medium text-gray-600">Email:</span>{" "}
                <a
                  href={`mailto:${selectedMessage.email}`}
                  className="text-red-500 font-mono underline"
                >
                  {selectedMessage.email}
                </a>
              </p>
              {selectedMessage.phone && (
                <p>
                  <span className="font-medium text-gray-600">Phone:</span>{" "}
                  <a
                    href={`tel:${selectedMessage.phone}`}
                    className="text-gray-900 font-semibold"
                  >
                    {selectedMessage.phone}
                  </a>
                </p>
              )}
              <div className="p-3 bg-gray-50 rounded-lg border mt-2">
                <p className="text-xs font-semibold text-gray-500 mb-1">Message Content:</p>
                <p className="text-gray-800 whitespace-pre-wrap">{selectedMessage.message}</p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setSelectedMessage(null)}
                className="px-4 py-2 border rounded-lg text-sm font-semibold hover:bg-gray-50"
              >
                Close
              </button>
              <a
                href={`mailto:${selectedMessage.email}?subject=Reply to your inquiry on Exclusive`}
                className="px-4 py-2 bg-red-500 text-white rounded-lg text-sm font-semibold hover:bg-red-600"
              >
                Reply via Email
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: CREATE NEW ADMIN ================= */}
      {showCreateAdminModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between border-b pb-3">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Shield className="w-5 h-5 text-red-600" /> Create New Admin
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateAdminModal(false)}
                className="p-1 text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateAdminSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Admin Full Name *</label>
                <input
                  type="text"
                  required
                  value={createAdminForm.name}
                  onChange={(e) => setCreateAdminForm({ ...createAdminForm, name: e.target.value })}
                  placeholder="e.g. Co-Admin Name"
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Admin Email *</label>
                <input
                  type="email"
                  required
                  value={createAdminForm.email}
                  onChange={(e) => setCreateAdminForm({ ...createAdminForm, email: e.target.value })}
                  placeholder="admin2@evorisemedia.com"
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Phone (Optional)</label>
                <input
                  type="tel"
                  value={createAdminForm.phone}
                  onChange={(e) => setCreateAdminForm({ ...createAdminForm, phone: e.target.value })}
                  placeholder="01841411474"
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Password * (min 6 chars)</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={createAdminForm.password}
                  onChange={(e) => setCreateAdminForm({ ...createAdminForm, password: e.target.value })}
                  placeholder="Min 6 characters"
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateAdminModal(false)}
                  className="px-4 py-2 rounded-lg border text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingAdmin}
                  className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold disabled:opacity-50"
                >
                  {creatingAdmin ? "Creating..." : "Create Admin"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: CHANGE MY ADMIN PASSWORD ================= */}
      {showChangeAdminPassModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between border-b pb-3">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-red-600" /> Change My Admin Password
              </h2>
              <button
                type="button"
                onClick={() => setShowChangeAdminPassModal(false)}
                className="p-1 text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleChangeOwnPasswordSubmit} className="mt-4 space-y-3.5">
              <p className="text-xs text-gray-500">
                Updating password for <strong>{user?.email}</strong>
              </p>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">New Password * (min 6 chars)</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={adminPassForm.newPassword}
                  onChange={(e) => setAdminPassForm({ ...adminPassForm, newPassword: e.target.value })}
                  placeholder="Enter new password"
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Confirm New Password *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={adminPassForm.confirmPassword}
                  onChange={(e) => setAdminPassForm({ ...adminPassForm, confirmPassword: e.target.value })}
                  placeholder="Re-enter new password"
                  className="w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowChangeAdminPassModal(false)}
                  className="px-4 py-2 rounded-lg border text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={changingAdminPass}
                  className="px-5 py-2 rounded-lg bg-gray-900 hover:bg-black text-white text-sm font-semibold disabled:opacity-50"
                >
                  {changingAdminPass ? "Saving..." : "Update My Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL: AUTHENTIC REVIEWS MANAGER ================= */}
      {reviewModalProduct && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Authentic Reviews — {reviewModalProduct.name}
                </h2>
                <p className="text-xs text-gray-500">
                  Total Written Reviews: {reviewModalProduct.reviewsList?.length || 0} • Avg Rating:{" "}
                  {(reviewModalProduct.rating || 0).toFixed(1)} ★
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewModalProduct(null)}
                className="p-1 text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Generate Authentic Humanistic Reviews by Quantity */}
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
              <p className="text-xs font-bold text-amber-900">
                Add Authentic Humanistic Reviews by Quantity
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={reviewQty}
                  onChange={(e) => setReviewQty(e.target.value)}
                  className="w-24 border rounded-lg px-3 py-1.5 text-sm bg-white font-semibold"
                />
                <button
                  type="button"
                  disabled={addingReviews}
                  onClick={async () => {
                    setAddingReviews(true);
                    try {
                      const res = await adminAPI.addProductReviews(reviewModalProduct._id, {
                        count: Number(reviewQty) || 1,
                      });
                      setReviewModalProduct(res.data.product);
                      toast.success(res.data.message);
                      fetchData();
                    } catch (err) {
                      toast.error(err.response?.data?.message || "Failed to add reviews");
                    } finally {
                      setAddingReviews(false);
                    }
                  }}
                  className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold disabled:opacity-50"
                >
                  {addingReviews ? "Adding..." : `Add ${reviewQty} Authentic Reviews`}
                </button>
              </div>
            </div>

            {/* Add Custom Single Review */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!customRevComment.trim()) return;
                setAddingReviews(true);
                try {
                  const res = await adminAPI.addProductReviews(reviewModalProduct._id, {
                    reviewerName: customRevName.trim() || "Verified Buyer",
                    rating: Number(customRevRating),
                    comment: customRevComment.trim(),
                  });
                  setReviewModalProduct(res.data.product);
                  setCustomRevName("");
                  setCustomRevComment("");
                  toast.success("Custom authentic review added!");
                  fetchData();
                } catch {
                  toast.error("Failed to add custom review");
                } finally {
                  setAddingReviews(false);
                }
              }}
              className="p-4 rounded-xl bg-gray-50 border space-y-2.5"
            >
              <p className="text-xs font-bold text-gray-800">Or Write a Custom Review</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={customRevName}
                  onChange={(e) => setCustomRevName(e.target.value)}
                  placeholder="Buyer Name (e.g. Nusrat Jahan)"
                  className="sm:col-span-2 border rounded-lg px-3 py-1.5 text-sm bg-white"
                />
                <select
                  value={customRevRating}
                  onChange={(e) => setCustomRevRating(e.target.value)}
                  className="border rounded-lg px-3 py-1.5 text-sm bg-white"
                >
                  <option value="5">5 Stars</option>
                  <option value="4">4 Stars</option>
                  <option value="3">3 Stars</option>
                  <option value="2">2 Stars</option>
                  <option value="1">1 Star</option>
                </select>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={customRevComment}
                  onChange={(e) => setCustomRevComment(e.target.value)}
                  placeholder="Write realistic review comment..."
                  className="flex-1 border rounded-lg px-3 py-1.5 text-sm bg-white"
                />
                <button
                  type="submit"
                  disabled={addingReviews}
                  className="px-4 py-1.5 rounded-lg bg-gray-900 hover:bg-black text-white text-xs font-bold"
                >
                  Add
                </button>
              </div>
            </form>

            {/* Existing Reviews List */}
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {(reviewModalProduct.reviewsList || []).length === 0 ? (
                <p className="text-xs text-gray-500 text-center py-4">
                  No reviews yet on this product.
                </p>
              ) : (
                reviewModalProduct.reviewsList.map((r, i) => (
                  <div
                    key={r._id || i}
                    className="p-3 rounded-lg border bg-white flex items-start justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-gray-900">{r.userName}</span>
                        <span className="text-yellow-500 text-xs">{"⭐".repeat(r.rating)}</span>
                      </div>
                      <p className="text-xs text-gray-600 mt-0.5">{r.comment}</p>
                    </div>
                    {r._id && (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const res = await adminAPI.deleteProductReview(
                              reviewModalProduct._id,
                              r._id
                            );
                            setReviewModalProduct(res.data.product);
                            toast.success("Review deleted");
                            fetchData();
                          } catch {
                            toast.error("Failed to delete review");
                          }
                        }}
                        className="p-1 text-red-500 hover:bg-red-50 rounded"
                        title="Delete review"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: CUSTOMER 360 PROFILE ================= */}
      {(selectedCustomerProfile || profileLoading) && (
        <CustomerProfileModal
          profile={selectedCustomerProfile}
          loading={profileLoading}
          onClose={() => {
            setSelectedCustomerProfile(null);
            setProfileLoading(false);
          }}
          onSaveNotes={handleSaveCustomerNotes}
          onSetPassword={handleSetUserPassword}
        />
      )}

      {/* Admin Panel Footer Attribution */}
      <footer className="mt-12 text-center text-xs text-gray-500 py-6 border-t bg-white">
        <p>
          © Copyright 2026 <strong className="text-gray-900 font-semibold">EvoRise Media</strong>. All rights reserved.
        </p>
        <p className="mt-1 text-gray-400">
          Enterprise E-Commerce Suite • Designed & Developed by <strong className="text-red-500">EvoRise Media</strong>
        </p>
      </footer>
    </div>
  );
}
