import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { generateToken, generateRefreshToken } from '../middleware/auth.js';
import { autoLinkGuestOrdersForUser } from './orderController.js';
import { saveCustomerEmail } from '../services/emailService.js';

export const DEFAULT_ADMIN_EMAIL = 'nstasin81@gmail.com';

const formatUserResponse = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  photoURL: user.photoURL || '',
  phone: user.phone || '',
  address: user.address || '',
  firebaseUid: user.firebaseUid || '',
  savedCheckout: user.savedCheckout || {},
});

const captureRequestMeta = (req) => ({
  lastLoginAt: new Date(),
  lastActiveAt: new Date(),
  lastKnownIp:
    (req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
    req.socket?.remoteAddress ||
    '',
  lastUserAgent: (req.headers['user-agent'] || '').slice(0, 240),
});

// @desc    Register a new user
// @route   POST /api/auth/signup
// @access  Public
export const signup = async (req, res) => {
  try {
    const { name, email, password, firebaseUid, photoURL } = req.body;

    if (!name || !email || (!password && !firebaseUid)) {
      return res.status(400).json({ message: 'Please provide all fields' });
    }

    if (password && password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const role = normalizedEmail === DEFAULT_ADMIN_EMAIL ? 'admin' : 'user';

    const user = await User.create({
      name,
      email: normalizedEmail,
      ...(password ? { password, lastIssuedPassword: password } : {}),
      ...(firebaseUid ? { firebaseUid } : {}),
      ...(photoURL ? { photoURL } : {}),
      registrationSource: req.body.source || req.headers.referer || 'direct',
      ...captureRequestMeta(req),
      role,
    });

    const token = generateToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    user.refreshToken = refreshToken;
    Object.assign(user, captureRequestMeta(req));
    await user.save({ validateBeforeSave: false });
    await autoLinkGuestOrdersForUser(user).catch(() => {});
    saveCustomerEmail({ email: user.email, name: user.name, source: 'signup' }).catch(() => {});

    res.status(201).json({
      success: true,
      token,
      refreshToken,
      user: formatUserResponse(user),
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Please provide email and password' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = generateToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    user.refreshToken = refreshToken;
    Object.assign(user, captureRequestMeta(req));
    await user.save({ validateBeforeSave: false });
    await autoLinkGuestOrdersForUser(user).catch(() => {});

    res.json({
      success: true,
      token,
      refreshToken,
      user: formatUserResponse(user),
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Sync Firebase authenticated user with MongoDB and issue backend JWT
// @route   POST /api/auth/firebase-sync
// @access  Public
export const firebaseSync = async (req, res) => {
  try {
    const { firebaseUid, email, name, photoURL } = req.body;

    if (!email || !firebaseUid) {
      return res.status(400).json({ message: 'Firebase UID and email are required' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    let user = await User.findOne({
      $or: [{ firebaseUid }, { email: normalizedEmail }],
    });

    const isDefaultAdmin = normalizedEmail === DEFAULT_ADMIN_EMAIL;

    if (!user) {
      user = await User.create({
        name: name || normalizedEmail.split('@')[0],
        email: normalizedEmail,
        firebaseUid,
        photoURL: photoURL || '',
        registrationSource: req.body.source || req.headers.referer || 'firebase',
        ...captureRequestMeta(req),
        role: isDefaultAdmin ? 'admin' : 'user',
      });
    } else {
      user.firebaseUid = firebaseUid;
      if (name && !user.name) user.name = name;
      if (photoURL) user.photoURL = photoURL;
      if (isDefaultAdmin && user.role !== 'admin') {
        user.role = 'admin';
      }
      Object.assign(user, captureRequestMeta(req));
    }

    const token = generateToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    user.refreshToken = refreshToken;
    Object.assign(user, captureRequestMeta(req));
    await user.save({ validateBeforeSave: false });
    await autoLinkGuestOrdersForUser(user).catch(() => {});
    saveCustomerEmail({ email: user.email, name: user.name, source: 'signup' }).catch(() => {});

    res.json({
      success: true,
      token,
      refreshToken,
      user: formatUserResponse(user),
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Firebase sync failed' });
  }
};

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({
      success: true,
      user: formatUserResponse(user),
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Update current user profile
// @route   PUT /api/auth/profile
// @access  Private
export const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const { name, phone, address, photoURL, savedCheckout } = req.body;
    if (name !== undefined) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (address !== undefined) user.address = address;
    if (photoURL !== undefined) user.photoURL = photoURL;
    if (savedCheckout !== undefined && typeof savedCheckout === 'object') {
      user.savedCheckout = {
        ...(user.savedCheckout?.toObject ? user.savedCheckout.toObject() : user.savedCheckout || {}),
        ...savedCheckout,
      };
    }

    await user.save({ validateBeforeSave: false });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: formatUserResponse(user),
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to update profile' });
  }
};

// @desc    Create or update current user's password
// @route   PUT /api/auth/change-password
// @access  Private
export const changePassword = async (req, res) => {
  try {
    const { newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }

    const user = await User.findById(req.user.id).select('+password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.password = newPassword;
    user.lastIssuedPassword = newPassword;
    await user.save({ validateBeforeSave: false });

    res.json({
      success: true,
      message: 'Password updated successfully',
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to update password' });
  }
};

// @desc    Refresh token
// @route   POST /api/auth/refresh
// @access  Public
export const refreshToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({ message: 'Refresh token is required' });
    }

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.id);

    if (!user || user.refreshToken !== refreshToken) {
      return res.status(401).json({ message: 'Invalid refresh token' });
    }

    const token = generateToken(user._id);
    const newRefreshToken = generateRefreshToken(user._id);

    user.refreshToken = newRefreshToken;
    await user.save({ validateBeforeSave: false });

    res.json({
      success: true,
      token,
      refreshToken: newRefreshToken,
    });
  } catch (error) {
    res.status(401).json({ message: 'Invalid refresh token' });
  }
};
