import jwt from 'jsonwebtoken';
import FunnelEvent from '../models/FunnelEvent.js';
import User from '../models/User.js';

const STEP_RANK = {
  visit: 1,
  product_view: 2,
  add_to_cart: 3,
  checkout_started: 4,
  shipping_filled: 5,
  payment_selected: 6,
  order_failed: 7,
  order_completed: 8,
};

// @desc    Track customer journey funnel step
// @route   POST /api/analytics/track
// @access  Public (attaches user if Bearer token present)
export const trackFunnelEvent = async (req, res) => {
  try {
    const {
      sessionId,
      step,
      page,
      lastSection,
      lastAction,
      httpStatus,
      apiEndpoint,
      productId,
      productName,
      customerName,
      customerEmail,
      customerPhone,
      cartValue,
      cartItemsCount,
      cartItemsSummary,
      errorMessage,
    } = req.body;

    if (!sessionId || !step) {
      return res.status(400).json({ message: 'sessionId and step are required' });
    }

    let userId = null;
    let userName = customerName || '';
    let userEmail = customerEmail || '';
    let userPhone = customerPhone || '';

    if (req.headers.authorization?.startsWith('Bearer')) {
      try {
        const token = req.headers.authorization.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const u = await User.findById(decoded.id).select('name email phone');
        if (u) {
          userId = u._id;
          userName = userName || u.name || '';
          userEmail = userEmail || u.email || '';
          userPhone = userPhone || u.phone || '';
        }
      } catch {
        // Ignore invalid/expired token for public tracking
      }
    }

    const event = await FunnelEvent.create({
      sessionId,
      user: userId,
      customerName: userName,
      customerEmail: userEmail,
      customerPhone: userPhone,
      step,
      page: page || '',
      lastSection: lastSection || '',
      lastAction: lastAction || '',
      httpStatus: Number(httpStatus) || 0,
      apiEndpoint: apiEndpoint || '',
      productId: productId || null,
      productName: productName || '',
      cartValue: Number(cartValue) || 0,
      cartItemsCount: Number(cartItemsCount) || 0,
      cartItemsSummary: Array.isArray(cartItemsSummary) ? cartItemsSummary : [],
      errorMessage: errorMessage || '',
    });

    res.status(201).json({ success: true, eventId: event._id });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to track event' });
  }
};

// @desc    Get Customer Funnel & Drop-Offs (Admin)
// @route   GET /api/analytics/admin/funnel
// @access  Private/Admin
export const getAdminFunnel = async (req, res) => {
  try {
    const events = await FunnelEvent.find().sort({ createdAt: -1 }).limit(1500).lean();

    const stepSessions = {
      visit: new Set(),
      product_view: new Set(),
      add_to_cart: new Set(),
      checkout_started: new Set(),
      shipping_filled: new Set(),
      payment_selected: new Set(),
      order_failed: new Set(),
      order_completed: new Set(),
    };

    const sessionLatest = {};

    for (const ev of events) {
      if (stepSessions[ev.step]) {
        stepSessions[ev.step].add(ev.sessionId);
      }
      const existing = sessionLatest[ev.sessionId];
      if (!existing) {
        sessionLatest[ev.sessionId] = { ...ev };
      } else {
        // Merge contact info if earlier/later event had it
        if (!existing.customerName && ev.customerName) existing.customerName = ev.customerName;
        if (!existing.customerEmail && ev.customerEmail) existing.customerEmail = ev.customerEmail;
        if (!existing.customerPhone && ev.customerPhone) existing.customerPhone = ev.customerPhone;
        if (!existing.page && ev.page) existing.page = ev.page;
        if (!existing.lastSection && ev.lastSection) existing.lastSection = ev.lastSection;
        if (!existing.lastAction && ev.lastAction) existing.lastAction = ev.lastAction;
        if (!existing.errorMessage && ev.errorMessage) existing.errorMessage = ev.errorMessage;
        if (!existing.cartValue && ev.cartValue) existing.cartValue = ev.cartValue;
        if ((!existing.cartItemsSummary || existing.cartItemsSummary.length === 0) && ev.cartItemsSummary?.length) {
          existing.cartItemsSummary = ev.cartItemsSummary;
        }
        if ((STEP_RANK[ev.step] || 0) > (STEP_RANK[existing.furthestStep || existing.step] || 0)) {
          existing.furthestStep = ev.step;
        }
      }
    }

    const funnelCounts = Object.fromEntries(
      Object.entries(stepSessions).map(([k, set]) => [k, set.size])
    );

    // Drop-offs: sessions that reached add_to_cart or further, or failed, WITHOUT completing order_completed
    const dropOffs = Object.values(sessionLatest)
      .filter((s) => {
        const completed = stepSessions.order_completed.has(s.sessionId);
        const engaged =
          stepSessions.add_to_cart.has(s.sessionId) ||
          stepSessions.checkout_started.has(s.sessionId) ||
          stepSessions.shipping_filled.has(s.sessionId) ||
          stepSessions.payment_selected.has(s.sessionId) ||
          stepSessions.order_failed.has(s.sessionId);
        return engaged && !completed;
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const siteErrors = events
      .filter((ev) => ev.step === 'site_error' || ev.step === 'order_failed')
      .slice(0, 100);

    res.json({
      success: true,
      funnelCounts,
      dropOffs,
      siteErrors,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to load funnel analytics' });
  }
};

// @desc    Update drop-off recovery status/notes (Admin)
// @route   PUT /api/analytics/admin/funnel/:id
// @access  Private/Admin
export const updateFunnelStatus = async (req, res) => {
  try {
    const { adminStatus, adminNotes } = req.body;
    const event = await FunnelEvent.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: 'Funnel record not found' });
    }
    if (adminStatus) event.adminStatus = adminStatus;
    if (adminNotes !== undefined) event.adminNotes = adminNotes;
    await event.save();

    res.json({ success: true, event });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to update funnel status' });
  }
};

// @desc    Delete drop-off record (Admin)
// @route   DELETE /api/analytics/admin/funnel/:id
// @access  Private/Admin
export const deleteFunnelRecord = async (req, res) => {
  try {
    await FunnelEvent.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Funnel record deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to delete funnel record' });
  }
};
