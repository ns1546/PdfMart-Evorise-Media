import Banner from '../models/Banner.js';

// @desc    Get public active banners
// @route   GET /api/banners
// @access  Public
export const getPublicBanners = async (req, res) => {
  try {
    const { type } = req.query;
    const query = { isActive: true };
    if (type) query.type = type;

    const banners = await Banner.find(query).sort({ order: 1, createdAt: -1 });

    res.json({
      success: true,
      banners,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to fetch banners' });
  }
};

// @desc    Get all banners (Admin)
// @route   GET /api/admin/banners
// @access  Private/Admin
export const getAllBanners = async (req, res) => {
  try {
    const banners = await Banner.find().sort({ order: 1, createdAt: -1 });
    res.json({
      success: true,
      banners,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to fetch banners' });
  }
};

// @desc    Create banner
// @route   POST /api/admin/banners
// @access  Private/Admin
export const createBanner = async (req, res) => {
  try {
    const { title, subtitle, tag, link, type, ctaText, hideTextOverlay, isActive, order, imageUrl: bodyImageUrl } = req.body;

    let imageUrl = bodyImageUrl;
    if (req.file) {
      imageUrl = `/uploads/${req.file.filename}`;
    }

    if (!title || !imageUrl) {
      return res.status(400).json({ message: 'Title and Image are required' });
    }

    const banner = await Banner.create({
      title,
      subtitle: subtitle || '',
      tag: tag || 'New Collection',
      imageUrl,
      link: link || '/explore',
      type: type || 'hero',
      ctaText: ctaText || 'Shop Now',
      hideTextOverlay: hideTextOverlay === 'true' || hideTextOverlay === true,
      isActive: isActive !== undefined ? (isActive === 'true' || isActive === true) : true,
      order: order ? parseInt(order) : 0,
    });

    res.status(201).json({
      success: true,
      message: 'Banner created successfully',
      banner,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to create banner' });
  }
};

// @desc    Update banner
// @route   PUT /api/admin/banners/:id
// @access  Private/Admin
export const updateBanner = async (req, res) => {
  try {
    const banner = await Banner.findById(req.params.id);
    if (!banner) {
      return res.status(404).json({ message: 'Banner not found' });
    }

    const { title, subtitle, tag, link, type, ctaText, isActive, order, imageUrl: bodyImageUrl } = req.body;

    if (title) banner.title = title;
    if (subtitle !== undefined) banner.subtitle = subtitle;
    if (tag !== undefined) banner.tag = tag;
    if (link !== undefined) banner.link = link;
    if (type !== undefined) banner.type = type;
    if (ctaText !== undefined) banner.ctaText = ctaText;
    if (hideTextOverlay !== undefined) banner.hideTextOverlay = hideTextOverlay === 'true' || hideTextOverlay === true;
    if (isActive !== undefined) banner.isActive = isActive === 'true' || isActive === true;
    if (order !== undefined) banner.order = parseInt(order);

    if (req.file) {
      banner.imageUrl = `/uploads/${req.file.filename}`;
    } else if (bodyImageUrl) {
      banner.imageUrl = bodyImageUrl;
    }

    await banner.save();

    res.json({
      success: true,
      message: 'Banner updated successfully',
      banner,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to update banner' });
  }
};

// @desc    Delete banner
// @route   DELETE /api/admin/banners/:id
// @access  Private/Admin
export const deleteBanner = async (req, res) => {
  try {
    const banner = await Banner.findById(req.params.id);
    if (!banner) {
      return res.status(404).json({ message: 'Banner not found' });
    }

    await banner.deleteOne();

    res.json({
      success: true,
      message: 'Banner deleted successfully',
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to delete banner' });
  }
};

