import CustomPage from '../models/CustomPage.js';

// @desc    Get all published custom pages (Public)
// @route   GET /api/pages
// @access  Public
export const getPublishedPages = async (req, res) => {
  try {
    const pages = await CustomPage.find({ isPublished: true }).sort({ createdAt: 1 });
    res.json({ success: true, pages });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to load pages' });
  }
};

// @desc    Get single published custom page by slug (Public)
// @route   GET /api/pages/:slug
// @access  Public
export const getPageBySlug = async (req, res) => {
  try {
    const page = await CustomPage.findOne({
      slug: req.params.slug.toLowerCase(),
      isPublished: true,
    });
    if (!page) {
      return res.status(404).json({ message: 'Page not found' });
    }
    res.json({ success: true, page });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to load page' });
  }
};

// @desc    Get all custom pages including drafts (Admin)
// @route   GET /api/pages/admin/all
// @access  Private/Admin
export const getAllPagesAdmin = async (req, res) => {
  try {
    const pages = await CustomPage.find().sort({ createdAt: -1 });
    res.json({ success: true, pages });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to load pages' });
  }
};

// @desc    Create custom page (Admin)
// @route   POST /api/pages/admin
// @access  Private/Admin
export const createPage = async (req, res) => {
  try {
    const {
      title,
      slug,
      subtitle,
      bannerImageUrl,
      content,
      ctaText,
      ctaLink,
      showInNavbar,
      showInFooter,
      isPublished,
    } = req.body;

    if (!title || !content) {
      return res.status(400).json({ message: 'Title and content are required' });
    }

    const page = await CustomPage.create({
      title,
      slug,
      subtitle: subtitle || '',
      bannerImageUrl: bannerImageUrl || '',
      content,
      ctaText: ctaText || '',
      ctaLink: ctaLink || '',
      showInNavbar: Boolean(showInNavbar),
      showInFooter: showInFooter !== undefined ? Boolean(showInFooter) : true,
      isPublished: isPublished !== undefined ? Boolean(isPublished) : true,
    });

    res.status(201).json({ success: true, message: 'Page created!', page });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'A page with this slug already exists' });
    }
    res.status(500).json({ message: error.message || 'Failed to create page' });
  }
};

// @desc    Update custom page (Admin)
// @route   PUT /api/pages/admin/:id
// @access  Private/Admin
export const updatePage = async (req, res) => {
  try {
    const page = await CustomPage.findById(req.params.id);
    if (!page) {
      return res.status(404).json({ message: 'Page not found' });
    }

    const fields = [
      'title',
      'slug',
      'subtitle',
      'bannerImageUrl',
      'content',
      'ctaText',
      'ctaLink',
      'showInNavbar',
      'showInFooter',
      'isPublished',
    ];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) page[f] = req.body[f];
    });

    await page.save();
    res.json({ success: true, message: 'Page updated!', page });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to update page' });
  }
};

// @desc    Delete custom page (Admin)
// @route   DELETE /api/pages/admin/:id
// @access  Private/Admin
export const deletePage = async (req, res) => {
  try {
    const page = await CustomPage.findById(req.params.id);
    if (!page) {
      return res.status(404).json({ message: 'Page not found' });
    }
    await page.deleteOne();
    res.json({ success: true, message: 'Page deleted!' });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to delete page' });
  }
};
