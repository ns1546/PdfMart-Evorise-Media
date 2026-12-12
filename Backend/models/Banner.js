import mongoose from 'mongoose';

const bannerSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Banner title is required'] },
    subtitle: { type: String, default: '' },
    tag: { type: String, default: 'New Collection' },
    imageUrl: { type: String, required: [true, 'Image URL or upload path is required'] },
    link: { type: String, default: '/explore' },
    type: {
      type: String,
      enum: ['hero', 'promo', 'new_arrival', 'announcement', 'popup'],
      default: 'hero',
    },
    ctaText: { type: String, default: 'Shop Now' },
    hideTextOverlay: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const Banner = mongoose.model('Banner', bannerSchema);

export default Banner;

