import crypto from 'crypto';
import { saveCustomerEmail, sendOrderPlacedEmail, sendAdminNewOrderEmail } from '../services/emailService.js';
import Order from '../models/Order.js';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import Coupon from '../models/Coupon.js';
import SiteSetting from '../models/SiteSetting.js';

// @desc    Create new order (atomic stock deduction + coupon validation + digital support)
// @route   POST /api/orders
// @access  Private
export const createOrder = async (req, res) => {
  const decrementedItems = [];
  try {
    const {
      shippingAddress,
      paymentMethod,
      manualPayment,
      couponCode,
      saveCheckoutDetails = true,
    } = req.body;

    if (!shippingAddress || !paymentMethod) {
      return res.status(400).json({ message: 'Shipping address and payment method are required' });
    }

    const settings = await SiteSetting.findOne();
    if (!req.user && settings && settings.enableGuestCheckout === false) {
      return res.status(401).json({ message: 'Please sign in to place an order (Guest checkout is currently disabled).' });
    }

    // Require valid email address for every purchase (guest or account) so we can deliver PDFs & updates
    const buyerEmail = String(req.body.deliveryEmail || req.body.guestEmail || req.user?.email || '').trim().toLowerCase();
    if (!buyerEmail || !/^\S+@\S+\.\S+$/.test(buyerEmail)) {
      return res.status(400).json({
        message: 'Please provide a valid email address so we can send your order confirmation and product downloads.',
      });
    }
    const isManualMobilePay = ['bkash', 'nagad'].includes(paymentMethod);
    const manualAllowed = !settings || settings.paymentMode !== 'automated';

    if (isManualMobilePay && !manualAllowed) {
      return res.status(400).json({ message: 'Manual payment is currently deactivated. Please use Automated Online Payment.' });
    }

    if (isManualMobilePay && !manualPayment?.senderNumber?.trim()) {
      return res.status(400).json({ message: `Please enter your ${paymentMethod.toUpperCase()} sender number for transaction verification` });
    }

    if (isManualMobilePay && settings?.requireTrxId && !manualPayment?.transactionId?.trim()) {
      return res.status(400).json({ message: 'Transaction ID (TrxID) is required' });
    }

    // Get cart items (authenticated user DB cart OR guest cart items from request body)
    let sourceItems = [];
    let userCartDoc = null;
    if (req.user) {
      userCartDoc = await Cart.findOne({ user: req.user.id }).populate('items.product');
      if (userCartDoc && userCartDoc.items.length > 0) {
        sourceItems = userCartDoc.items;
      }
    }
    if (sourceItems.length === 0 && Array.isArray(req.body.items) && req.body.items.length > 0) {
      const productIds = req.body.items.map((i) => i.productId).filter(Boolean);
      const products = await Product.find({ _id: { $in: productIds } });
      const prodMap = new Map(products.map((p) => [p._id.toString(), p]));
      sourceItems = req.body.items
        .map((i) => ({
          product: prodMap.get(String(i.productId)),
          quantity: Math.max(1, parseInt(i.quantity) || 1),
        }))
        .filter((i) => i.product);
    }

    if (sourceItems.length === 0) {
      return res.status(400).json({ message: 'Cart is empty' });
    }

    let itemsPrice = 0;
    let costTotal = 0;
    const orderItems = [];

    // Atomic stock check & decrement per item with rollback protection
    for (const item of sourceItems) {
      const productRef = item.product;
      if (!productRef || !productRef.isActive) {
        throw new Error(`Product ${productRef?.name || 'Unknown'} is no longer available`);
      }

      const updatedProduct = await Product.findOneAndUpdate(
        { _id: productRef._id, isActive: true, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        { new: true }
      );

      if (!updatedProduct) {
        throw new Error(`Insufficient stock for ${productRef.name}`);
      }

      decrementedItems.push({ productId: updatedProduct._id, quantity: item.quantity });

      const price = updatedProduct.discount
        ? updatedProduct.price * (1 - updatedProduct.discount / 100)
        : updatedProduct.price;
      const itemCost = updatedProduct.costPrice || 0;

      itemsPrice += price * item.quantity;
      costTotal += itemCost * item.quantity;

      orderItems.push({
        product: updatedProduct._id,
        name: updatedProduct.name,
        image: updatedProduct.images[0] || '',
        price,
        costPrice: itemCost,
        productType: updatedProduct.productType || 'physical',
        digitalFileUrl: updatedProduct.digitalFileUrl || '',
        digitalFileName: updatedProduct.digitalFileName || '',
        quantity: item.quantity,
      });
    }

    // Validate & apply coupon if supplied
    let appliedCouponCode = '';
    let discountAmount = 0;
    if (couponCode && couponCode.trim()) {
      const coupon = await Coupon.findOne({
        code: couponCode.trim().toUpperCase(),
        isActive: true,
        expiresAt: { $gt: new Date() },
      });
      if (!coupon) {
        throw new Error('Invalid or expired coupon code');
      }
      if (itemsPrice < (coupon.minOrderAmount || 0)) {
        throw new Error(`Coupon requires minimum order of ${coupon.minOrderAmount}`);
      }
      discountAmount =
        coupon.discountType === 'percentage'
          ? (itemsPrice * coupon.discountValue) / 100
          : coupon.discountValue;
      discountAmount = Math.min(itemsPrice, Math.round(discountAmount * 100) / 100);
      appliedCouponCode = coupon.code;
      coupon.usedCount = (coupon.usedCount || 0) + 1;
      await coupon.save();
    }

    const hasDigitalItems = orderItems.some((i) => i.productType === 'digital');
    const isDigitalOnly = orderItems.every((i) => i.productType === 'digital');

    const freeThreshold = settings?.freeShippingThreshold ?? 1400;
    const standardFee = settings?.standardShippingFee ?? 100;

    const discountedSubtotal = Math.max(0, itemsPrice - discountAmount);
    const shippingPrice = isDigitalOnly ? 0 : discountedSubtotal >= freeThreshold ? 0 : standardFee;
    const taxPrice = 0;
    const totalPrice = discountedSubtotal + shippingPrice + taxPrice;
    const netProfit = discountedSubtotal - costTotal;

    const isGuest = !req.user;
    const guestAccessToken = isGuest ? crypto.randomBytes(16).toString('hex') : '';

    const order = await Order.create({
      ...(req.user ? { user: req.user.id } : {}),
      isGuest,
      guestEmail: isGuest ? buyerEmail : '',
      deliveryEmail: buyerEmail,
      guestAccessToken,
      items: orderItems,
      shippingAddress,
      paymentMethod,
      ...(isManualMobilePay
        ? {
            manualPayment: {
              provider: paymentMethod,
              receiverNumber:
                paymentMethod === 'bkash'
                  ? settings?.bkashNumber || '01841411474'
                  : settings?.nagadNumber || '01841411474',
              senderNumber: manualPayment?.senderNumber?.trim() || '',
              transactionId: manualPayment?.transactionId?.trim() || '',
              verificationStatus: 'pending',
            },
          }
        : {}),
      itemsPrice,
      couponCode: appliedCouponCode,
      discountAmount,
      shippingPrice,
      taxPrice,
      totalPrice,
      costTotal,
      netProfit,
      hasDigitalItems,
      isDigitalOnly,
    });

    if (req.user) {
      if (saveCheckoutDetails) {
        await User.findByIdAndUpdate(req.user.id, {
          phone: shippingAddress.phone || undefined,
          address: shippingAddress.address || undefined,
          lastActiveAt: new Date(),
          lastOrderAt: new Date(),
          $inc: { totalOrdersCount: 1, totalSpentAmount: totalPrice },
          savedCheckout: {
            fullName: shippingAddress.fullName || '',
            phone: shippingAddress.phone || '',
            email: req.user.email || '',
            address: shippingAddress.address || '',
            city: shippingAddress.city || '',
            postalCode: shippingAddress.postalCode || '',
            country: shippingAddress.country || '',
            preferredPaymentMethod: paymentMethod,
            ...(paymentMethod === 'bkash' && manualPayment?.senderNumber
              ? { bkashNumber: manualPayment.senderNumber.trim() }
              : {}),
            ...(paymentMethod === 'nagad' && manualPayment?.senderNumber
              ? { nagadNumber: manualPayment.senderNumber.trim() }
              : {}),
          },
        });
      } else {
        await User.findByIdAndUpdate(req.user.id, {
          lastActiveAt: new Date(),
          lastOrderAt: new Date(),
          $inc: { totalOrdersCount: 1, totalSpentAmount: totalPrice },
        });
      }

      if (userCartDoc) {
        userCartDoc.items = [];
        await userCartDoc.save();
      }
    }

    // Automatically save customer email into permanent email directory
    if (buyerEmail) {
      saveCustomerEmail({
        email: buyerEmail,
        name: shippingAddress?.fullName || req.user?.name || '',
        source: isGuest ? 'guest_order' : 'user_order',
      }).catch(() => {});
    }
    sendOrderPlacedEmail(order).catch(() => {});
    sendAdminNewOrderEmail(order).catch(() => {});

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      order,
    });
  } catch (error) {
    // Rollback atomic stock decrements if order failed midway
    for (const dec of decrementedItems) {
      await Product.findByIdAndUpdate(dec.productId, { $inc: { stock: dec.quantity } }).catch(() => {});
    }
    const status = error.message?.includes('stock') || error.message?.includes('Coupon') || error.message?.includes('available') ? 400 : 500;
    res.status(status).json({ message: error.message || 'Server error' });
  }
};

export const autoLinkGuestOrdersForUser = async (user) => {
  if (!user?._id) return 0;
  const orFilters = [];
  if (user.email) {
    orFilters.push({ guestEmail: String(user.email).toLowerCase().trim() });
  }
  const phoneDigits = String(user.phone || '').replace(/\D/g, '');
  if (phoneDigits.length >= 6) {
    const tail = phoneDigits.slice(-8);
    const regex = new RegExp(tail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    orFilters.push({ 'shippingAddress.phone': regex });
    orFilters.push({ 'manualPayment.senderNumber': regex });
  }
  if (orFilters.length === 0) return 0;

  const toClaim = await Order.find({ isGuest: true, $or: orFilters });
  if (toClaim.length === 0) return 0;

  let claimedAmount = 0;
  for (const ord of toClaim) {
    ord.user = user._id;
    ord.isGuest = false;
    await ord.save();
    claimedAmount += ord.totalPrice || 0;
  }
  await User.findByIdAndUpdate(user._id, {
    $inc: { totalOrdersCount: toClaim.length, totalSpentAmount: claimedAmount },
  });
  return toClaim.length;
};

// Hydrate digital product file URLs from live Product docs so updating a product PDF in Admin
// immediately reflects in customer My Orders / Order Detail portal too
async function hydrateOrdersWithLiveProducts(ordersInput) {
  const isArray = Array.isArray(ordersInput);
  const list = isArray ? ordersInput : ordersInput ? [ordersInput] : [];
  if (list.length === 0) return ordersInput;

  const productIds = [];
  for (const ord of list) {
    for (const it of ord.items || []) {
      const pid = typeof it.product === 'object' ? it.product?._id : it.product;
      if (pid) productIds.push(pid);
    }
  }
  if (productIds.length === 0) return ordersInput;

  const liveProds = await Product.find({ _id: { $in: productIds } })
    .select('images digitalFileUrl digitalFileName productType')
    .lean();
  const prodMap = new Map(liveProds.map((p) => [String(p._id), p]));

  const mapped = list.map((ord) => {
    const obj = ord.toObject ? ord.toObject() : { ...ord };
    obj.items = (obj.items || []).map((it) => {
      const pid = String(typeof it.product === 'object' ? it.product?._id : it.product || '');
      const live = prodMap.get(pid);
      if (!live) return it;
      return {
        ...it,
        image: live.images?.[0] || it.image || '',
        digitalFileUrl: live.digitalFileUrl || it.digitalFileUrl || '',
        digitalFileName: live.digitalFileName || it.digitalFileName || '',
        productType: live.productType || it.productType || 'physical',
      };
    });
    return obj;
  });

  return isArray ? mapped : mapped[0];
}

// @desc    Get user's orders
// @route   GET /api/orders
// @access  Private
export const getMyOrders = async (req, res) => {
  try {
    await autoLinkGuestOrdersForUser(req.user).catch(() => {});
    const rawOrders = await Order.find({ user: req.user.id })
      .populate('items.product', 'name images')
      .sort({ createdAt: -1 });
    const orders = await hydrateOrdersWithLiveProducts(rawOrders);

    res.json({
      success: true,
      orders,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Get single order
// @route   GET /api/orders/:id
// @access  Private
export const getOrderById = async (req, res) => {
  try {
    const rawOrder = await Order.findById(req.params.id).populate('items.product', 'name images');

    if (!rawOrder) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const tokenMatch = req.query.token && rawOrder.guestAccessToken && req.query.token === rawOrder.guestAccessToken;
    const ownerMatch = req.user && rawOrder.user && rawOrder.user.toString() === req.user.id;
    const isAdmin = req.user && req.user.role === 'admin';
    if (!tokenMatch && !ownerMatch && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to view this order' });
    }

    const order = await hydrateOrdersWithLiveProducts(rawOrder);
    res.json({
      success: true,
      order,
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(404).json({ message: 'Order not found' });
    }
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Lookup guest orders by saved browser tokens OR by phone number (+ optional orderId)
// @route   POST /api/orders/guest-lookup
// @access  Public
export const lookupGuestOrders = async (req, res) => {
  try {
    const { tokens, phone, orderId, query: searchKey } = req.body;
    const foundOrders = [];
    const seenIds = new Set();

    if (Array.isArray(tokens) && tokens.length > 0) {
      const validPairs = tokens.filter((t) => t?.orderId && t?.token);
      if (validPairs.length > 0) {
        const docs = await Order.find({
          _id: { $in: validPairs.map((p) => p.orderId) },
        }).sort({ createdAt: -1 });
        for (const doc of docs) {
          const match = validPairs.find(
            (p) => String(p.orderId) === doc._id.toString() && p.token === doc.guestAccessToken
          );
          if (match && !seenIds.has(doc._id.toString())) {
            seenIds.add(doc._id.toString());
            foundOrders.push(doc);
          }
        }
      }
    }

    const rawKey = String(searchKey || phone || orderId || '').trim();
    if (rawKey.length >= 4) {
      const orClauses = [];

      if (rawKey.includes('@')) {
        orClauses.push({ guestEmail: rawKey.toLowerCase() });
        orClauses.push({ deliveryEmail: rawKey.toLowerCase() });
      }
      if (/^[a-fA-F0-9]{24}$/.test(rawKey)) {
        orClauses.push({ _id: rawKey });
      }
      const cleanDigits = rawKey.replace(/\D/g, '');
      if (cleanDigits.length >= 6) {
        const tail = cleanDigits.slice(-8);
        const regex = new RegExp(tail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        orClauses.push({ 'shippingAddress.phone': regex });
        orClauses.push({ 'manualPayment.senderNumber': regex });
      }
      // Also allow exact TrxID lookup
      const escapedTrx = rawKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      orClauses.push({ 'manualPayment.transactionId': new RegExp(`^${escapedTrx}$`, 'i') });

      if (orClauses.length > 0) {
        const matchedDocs = await Order.find({ $or: orClauses }).sort({ createdAt: -1 }).limit(30);
        for (const doc of matchedDocs) {
          if (!seenIds.has(doc._id.toString())) {
            seenIds.add(doc._id.toString());
            foundOrders.push(doc);
          }
        }
      }
    }

    const hydratedOrders = await hydrateOrdersWithLiveProducts(foundOrders);

    res.json({
      success: true,
      orders: hydratedOrders,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to lookup orders' });
  }
};

// @desc    Claim/attach guest orders to the authenticated user's permanent account
// @route   POST /api/orders/claim-guest
// @access  Private
export const claimGuestOrders = async (req, res) => {
  try {
    const { tokens, lookupKey } = req.body;
    const candidateIds = new Set();

    if (Array.isArray(tokens) && tokens.length > 0) {
      const validPairs = tokens.filter((t) => t?.orderId && t?.token);
      if (validPairs.length > 0) {
        const docs = await Order.find({
          _id: { $in: validPairs.map((p) => p.orderId) },
          isGuest: true,
        });
        for (const doc of docs) {
          const match = validPairs.find(
            (p) => String(p.orderId) === doc._id.toString() && p.token === doc.guestAccessToken
          );
          if (match) candidateIds.add(doc._id.toString());
        }
      }
    }

    // Also match guest orders by user's email, phone, or manual lookupKey (Order ID / TrxID / old phone)
    const orFilters = [];
    if (req.user.email) {
      orFilters.push({ guestEmail: req.user.email.toLowerCase() });
    }
    if (req.user.phone && String(req.user.phone).replace(/\D/g, '').length >= 6) {
      const tail = String(req.user.phone).replace(/\D/g, '').slice(-8);
      const regex = new RegExp(tail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      orFilters.push({ 'shippingAddress.phone': regex });
      orFilters.push({ 'manualPayment.senderNumber': regex });
    }
    const key = String(lookupKey || '').trim();
    if (key.length >= 4) {
      if (key.includes('@')) orFilters.push({ guestEmail: key.toLowerCase() });
      if (/^[a-fA-F0-9]{24}$/.test(key)) orFilters.push({ _id: key });
      const keyDigits = key.replace(/\D/g, '');
      if (keyDigits.length >= 6) {
        const tail = keyDigits.slice(-8);
        const regex = new RegExp(tail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        orFilters.push({ 'shippingAddress.phone': regex });
        orFilters.push({ 'manualPayment.senderNumber': regex });
      }
      const escapedTrx = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      orFilters.push({ 'manualPayment.transactionId': new RegExp(`^${escapedTrx}$`, 'i') });
    }

    if (orFilters.length > 0) {
      const matched = await Order.find({ isGuest: true, $or: orFilters });
      matched.forEach((d) => candidateIds.add(d._id.toString()));
    }

    let claimedCount = 0;
    let claimedAmount = 0;
    if (candidateIds.size > 0) {
      const toClaim = await Order.find({
        _id: { $in: Array.from(candidateIds) },
        isGuest: true,
      });
      for (const ord of toClaim) {
        ord.user = req.user.id;
        ord.isGuest = false;
        await ord.save();
        claimedCount += 1;
        claimedAmount += ord.totalPrice || 0;
      }
      if (claimedCount > 0) {
        await User.findByIdAndUpdate(req.user.id, {
          $inc: { totalOrdersCount: claimedCount, totalSpentAmount: claimedAmount },
        });
      }
    }

    res.json({
      success: true,
      claimedCount,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to claim guest orders' });
  }
};

// @desc    Initialize automated payment gateway session for an order
// @route   POST /api/orders/:id/automated-pay
// @access  Private
export const initAutomatedPayment = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    const ownerMatch = req.user && order.user && order.user.toString() === req.user.id;
    const isAdmin = req.user && req.user.role === 'admin';
    const tokenMatch = req.body.guestAccessToken && order.guestAccessToken && req.body.guestAccessToken === order.guestAccessToken;
    if (!ownerMatch && !isAdmin && !tokenMatch && !order.isGuest) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const settings = await SiteSetting.findOne();
    if (!settings || settings.paymentMode === 'manual') {
      return res.status(400).json({ message: 'Automated payment gateway is not enabled' });
    }

    const provider = settings.automatedGatewayProvider || 'sslcommerz';
    const frontendOrigin = req.headers.origin || 'http://localhost:5173';
    const backendOrigin = `${req.protocol}://${req.get('host')}`;

    if (provider === 'sslcommerz') {
      if (!settings.sslcommerzStoreId || !settings.sslcommerzStorePassword) {
        return res.status(400).json({ message: 'SSLCommerz credentials are not configured in Admin Panel yet' });
      }
      const endpoint = settings.automatedGatewaySandbox
        ? 'https://sandbox.sslcommerz.com/gwprocess/v4/api.php'
        : 'https://securepay.sslcommerz.com/gwprocess/v4/api.php';

      const params = new URLSearchParams({
        store_id: settings.sslcommerzStoreId,
        store_passwd: settings.sslcommerzStorePassword,
        total_amount: String(order.totalPrice),
        currency: 'BDT',
        tran_id: order._id.toString(),
        success_url: `${backendOrigin}/api/orders/payment-callback/${order._id}?status=VALID&redirect=${encodeURIComponent(frontendOrigin + '/orders')}`,
        fail_url: `${frontendOrigin}/orders?payment=failed`,
        cancel_url: `${frontendOrigin}/orders?payment=cancelled`,
        cus_name: order.shippingAddress?.fullName || 'Customer',
        cus_email: req.user.email || 'customer@pdfmart.evorisemedia.com',
        cus_add1: order.shippingAddress?.address || 'Dhaka',
        cus_city: order.shippingAddress?.city || 'Dhaka',
        cus_country: order.shippingAddress?.country || 'Bangladesh',
        cus_phone: order.shippingAddress?.phone || '01607084155',
        shipping_method: 'NO',
        product_name: 'PDFMart Digital Order',
        product_category: 'Digital',
        product_profile: 'non-physical-goods',
      });

      const gwRes = await fetch(endpoint, { method: 'POST', body: params });
      const gwData = await gwRes.json();
      if (gwData?.GatewayPageURL) {
        return res.json({ success: true, gatewayUrl: gwData.GatewayPageURL, provider });
      }
      return res.status(400).json({ message: gwData?.failedreason || 'SSLCommerz initialization failed' });
    }

    if (provider === 'custom' && settings.customGatewayCheckoutUrl) {
      const sep = settings.customGatewayCheckoutUrl.includes('?') ? '&' : '?';
      const gatewayUrl = `${settings.customGatewayCheckoutUrl}${sep}orderId=${order._id}&amount=${order.totalPrice}`;
      return res.json({ success: true, gatewayUrl, provider });
    }

    return res.status(400).json({
      message: `Gateway "${provider}" credentials must be completed in Admin Panel → Payment Gateways`,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Automated payment initialization failed' });
  }
};

// @desc    Payment gateway callback handler
// @route   POST /api/orders/payment-callback/:orderId
// @access  Public (Gateway callback)
export const paymentCallback = async (req, res) => {
  try {
    const order = await Order.findById(req.params.orderId);
    if (order) {
      order.isPaid = true;
      order.paidAt = new Date();
      order.status = order.isDigitalOnly ? 'delivered' : 'processing';
      if (order.isDigitalOnly) {
        order.isDelivered = true;
        order.deliveredAt = new Date();
      }
      order.paymentResult = {
        id: req.body?.val_id || req.body?.tran_id || req.params.orderId,
        status: req.query.status || 'VALID',
        update_time: new Date().toISOString(),
      };
      await order.save();
    }
    const redirectUrl = req.query.redirect || '/';
    res.redirect(redirectUrl);
  } catch {
    res.redirect('/');
  }
};
