import ContactMessage from '../models/ContactMessage.js';
import Subscriber from '../models/Subscriber.js';

// @desc    Submit contact message from /contact page
// @route   POST /api/contact
// @access  Public
export const submitContactMessage = async (req, res) => {
  try {
    const { name, email, phone, message } = req.body;

    if (!name || !email || !message) {
      return res.status(400).json({ message: 'Name, email, and message are required' });
    }

    const contactMessage = await ContactMessage.create({
      name,
      email,
      phone: phone || '',
      message,
    });

    res.status(201).json({
      success: true,
      message: 'Your message has been sent successfully! We will get back to you soon.',
      contactMessage,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to send message' });
  }
};

// @desc    Get all messages (Admin)
// @route   GET /api/admin/messages
// @access  Private/Admin
export const getAllMessages = async (req, res) => {
  try {
    const messages = await ContactMessage.find().sort({ createdAt: -1 });
    const unreadCount = await ContactMessage.countDocuments({ status: 'unread' });

    res.json({
      success: true,
      messages,
      unreadCount,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to fetch messages' });
  }
};

// @desc    Update message status
// @route   PUT /api/admin/messages/:id
// @access  Private/Admin
export const updateMessageStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const message = await ContactMessage.findById(req.params.id);

    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    if (status) message.status = status;
    await message.save();

    res.json({
      success: true,
      message: 'Message status updated',
      contactMessage: message,
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to update message' });
  }
};

// @desc    Delete message
// @route   DELETE /api/admin/messages/:id
// @access  Private/Admin
export const deleteMessage = async (req, res) => {
  try {
    const message = await ContactMessage.findById(req.params.id);
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }

    await message.deleteOne();

    res.json({
      success: true,
      message: 'Message deleted successfully',
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to delete message' });
  }
};

// @desc    Subscribe email to newsletter
// @route   POST /api/contact/subscribe
// @access  Public
export const subscribeNewsletter = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ message: 'Please provide a valid email address' });
    }
    const normalized = email.toLowerCase().trim();
    const existing = await Subscriber.findOne({ email: normalized });
    if (existing) {
      return res.json({ success: true, message: 'You are already subscribed!' });
    }
    await Subscriber.create({ email: normalized });
    res.status(201).json({
      success: true,
      message: 'Subscribed successfully! Check your inbox for offers.',
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Subscription failed' });
  }
};

// @desc    Get all newsletter subscribers (Admin)
// @route   GET /api/contact/admin/subscribers
// @access  Private/Admin
export const getSubscribers = async (req, res) => {
  try {
    const subscribers = await Subscriber.find().sort({ createdAt: -1 });
    res.json({ success: true, subscribers });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to fetch subscribers' });
  }
};

