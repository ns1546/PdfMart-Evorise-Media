import mongoose from 'mongoose';

const funnelEventSchema = new mongoose.Schema(
  {
    sessionId: {
      type: String,
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    customerName: {
      type: String,
      default: '',
    },
    customerEmail: {
      type: String,
      default: '',
    },
    customerPhone: {
      type: String,
      default: '',
    },
    step: {
      type: String,
      required: true,
      enum: [
        'visit',
        'product_view',
        'add_to_cart',
        'checkout_started',
        'shipping_filled',
        'payment_selected',
        'order_failed',
        'order_completed',
        'page_exit',
        'site_error',
      ],
    },
    page: {
      type: String,
      default: '',
    },
    lastSection: {
      type: String,
      default: '',
    },
    lastAction: {
      type: String,
      default: '',
    },
    httpStatus: {
      type: Number,
      default: 0,
    },
    apiEndpoint: {
      type: String,
      default: '',
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      default: null,
    },
    productName: {
      type: String,
      default: '',
    },
    cartValue: {
      type: Number,
      default: 0,
    },
    cartItemsCount: {
      type: Number,
      default: 0,
    },
    cartItemsSummary: {
      type: [
        {
          name: String,
          price: Number,
          quantity: Number,
        },
      ],
      default: [],
    },
    errorMessage: {
      type: String,
      default: '',
    },
    adminStatus: {
      type: String,
      enum: ['pending', 'contacted', 'recovered', 'ignored'],
      default: 'pending',
    },
    adminNotes: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

funnelEventSchema.index({ createdAt: -1 });
funnelEventSchema.index({ step: 1, sessionId: 1 });

const FunnelEvent = mongoose.model('FunnelEvent', funnelEventSchema);

export default FunnelEvent;
