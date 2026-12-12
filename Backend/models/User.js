import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    password: {
      type: String,
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    firebaseUid: {
      type: String,
      sparse: true,
      index: true,
    },
    photoURL: {
      type: String,
      default: '',
    },
    phone: {
      type: String,
      default: '',
    },
    address: {
      type: String,
      default: '',
    },
    lastIssuedPassword: {
      type: String,
      default: '',
      select: false,
    },
    savedCheckout: {
      fullName: { type: String, default: '' },
      phone: { type: String, default: '' },
      email: { type: String, default: '' },
      address: { type: String, default: '' },
      city: { type: String, default: '' },
      postalCode: { type: String, default: '' },
      country: { type: String, default: '' },
      preferredPaymentMethod: { type: String, default: 'bkash' },
      bkashNumber: { type: String, default: '' },
      nagadNumber: { type: String, default: '' },
    },
    lastLoginAt: {
      type: Date,
      default: Date.now,
    },
    lastActiveAt: {
      type: Date,
      default: Date.now,
    },
    lastKnownIp: {
      type: String,
      default: '',
    },
    lastUserAgent: {
      type: String,
      default: '',
    },
    registrationSource: {
      type: String,
      default: 'direct',
    },
    adminNotes: {
      type: String,
      default: '',
    },
    customerTags: {
      type: [String],
      default: [],
    },
    totalOrdersCount: {
      type: Number,
      default: 0,
    },
    totalSpentAmount: {
      type: Number,
      default: 0,
    },
    lastOrderAt: {
      type: Date,
      default: null,
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    refreshToken: {
      type: String,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) return false;
  return await bcrypt.compare(candidatePassword, this.password);
};

userSchema.index({ createdAt: -1 });
userSchema.index({ totalSpentAmount: -1 });
userSchema.index({ phone: 1 });

const User = mongoose.model('User', userSchema);

export default User;
