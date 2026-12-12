import mongoose from 'mongoose';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import Banner from '../models/Banner.js';
import SiteSetting from '../models/SiteSetting.js';
import CustomPage from '../models/CustomPage.js';
import Coupon from '../models/Coupon.js';
import {
  setEmbeddedPersistenceMode,
  restoreSnapshotIfAvailable,
  saveSnapshotNow,
} from '../utils/persistence.js';

let mongodInstance = null;

const connectDB = async () => {
  const envUri = process.env.MONGODB_URI;

  // 1. Try remote cloud MongoDB URI if provided (e.g. MongoDB Atlas)
  if (envUri && !envUri.includes('127.0.0.1:27017') && !envUri.includes('localhost:27017')) {
    try {
      console.log('🔄 Attempting connection to Remote MongoDB Cloud instance...');
      await mongoose.connect(envUri, { serverSelectionTimeoutMS: 5000 });
      console.log('✅ Connected to Remote MongoDB Cloud Instance');
      await autoSeedIfNeeded();
      return;
    } catch (err) {
      console.warn('⚠️ Remote MongoDB connection failed, falling back to local/embedded engine:', err.message);
    }
  }

  // 2. Try local MongoDB service on 127.0.0.1:27017
  try {
    await mongoose.connect('mongodb://127.0.0.1:27017/ecommerce', { serverSelectionTimeoutMS: 2000 });
    console.log('✅ Connected to Local MongoDB Service on port 27017');
    await autoSeedIfNeeded();
    return;
  } catch (localErr) {
    console.log('ℹ️ Local MongoDB service not active. Starting high-speed embedded database engine...');
  }

  // 3. Fallback: Embedded In-Memory MongoDB Server (zero external dependencies!)
  try {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    mongodInstance = await MongoMemoryServer.create({
      instance: { dbName: 'ecommerce' }
    });
    const uri = mongodInstance.getUri();
    await mongoose.connect(uri);
    setEmbeddedPersistenceMode(true);
    console.log(`✅ Embedded Native MongoDB Database online at ${uri}`);
    await restoreSnapshotIfAvailable();
    await autoSeedIfNeeded();
    await saveSnapshotNow();
  } catch (embeddedErr) {
    console.error('❌ Failed to start embedded database:', embeddedErr);
  }
};

async function ensureDefaultAdmin() {
  const adminEmail = 'nstasin81@gmail.com';
  const existingAdmin = await User.findOne({ email: adminEmail });
  if (!existingAdmin) {
    await User.create({
      name: 'Store Admin',
      email: adminEmail,
      password: '123456',
      role: 'admin',
    });
    console.log(`👑 Default Admin created: ${adminEmail} / 123456`);
  } else if (existingAdmin.role !== 'admin') {
    existingAdmin.role = 'admin';
    await existingAdmin.save({ validateBeforeSave: false });
  }
}

async function autoSeedIfNeeded() {
  try {
    await ensureDefaultAdmin();
    const count = await Product.countDocuments();
    if (count > 0) {
      console.log(`📦 Database contains ${count} products.`);
      return;
    }

    console.log('📦 Database empty. Auto-seeding PDFMart (pdfmart.evorisemedia.com) digital PDF catalog...');

    // 1. Seed Digital PDF Categories
    const categoriesData = [
      { name: 'Business & Marketing PDFs', icon: '📈', slug: 'business-marketing-pdfs', description: 'Growth playbooks, ad funnels, and business PDFs' },
      { name: 'Coding & Tech eBooks', icon: '💻', slug: 'coding-tech-ebooks', description: 'Software engineering, AI, and web dev PDF guides' },
      { name: 'Academic & Exam Guides', icon: '📚', slug: 'academic-exam-guides', description: 'Study notes, cheat sheets, and exam prep PDFs' },
      { name: 'Design & Templates', icon: '🎨', slug: 'design-templates', description: 'Editable PDF planners, checklists, and UI kits' },
      { name: 'Finance & Wealth', icon: '💰', slug: 'finance-wealth', description: 'Personal finance, budgeting, and investing eBooks' },
      { name: 'Music & Creator Guides', icon: '🎧', slug: 'music-creator-guides', description: 'Production, content creation, and media PDFs' },
    ];

    const categoryMap = {};
    for (const cat of categoriesData) {
      const created = await Category.create(cat);
      categoryMap[cat.name] = created;
    }

    // 2. Seed Customer User (Default Admin is already ensured above)
    const userExists = await User.findOne({ email: 'user@example.com' });
    if (!userExists) {
      await User.create({
        name: 'Tanvir Ahmed',
        email: 'user@example.com',
        password: 'user123',
        role: 'user'
      });
    }

    // 3. Seed Digital PDF Products
    const productsData = [
      {
        name: 'Facebook & Google Ads Profit Playbook (2026 PDF)',
        description: 'Complete 140-page step-by-step PDF guide to scaling profitable e-commerce ad campaigns, ROAS optimization, and conversion tracking.',
        price: 490,
        oldPrice: 790,
        costPrice: 50,
        discount: 38,
        stock: 999,
        rating: 4.9,
        reviews: 128,
        brand: 'EvoRise Media',
        productType: 'digital',
        digitalFileName: 'EvoRise-Ads-Profit-Playbook-2026.pdf',
        digitalFileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        digitalInstructions: 'Instant PDF download available in My Downloads after checkout.',
        category: categoryMap['Business & Marketing PDFs']._id,
        isFeatured: true,
        isFlashSale: true,
        features: ['140+ Illustrated Pages', 'Ad Copy Templates Included', 'Instant PDF Download'],
        images: ['https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800&h=800&fit=crop']
      },
      {
        name: 'Full-Stack MERN & Firebase Mastery eBook (PDF)',
        description: 'Production architecture handbook covering React, Node.js, MongoDB, Firebase Auth & Storage, and scalable deployment workflows.',
        price: 590,
        oldPrice: 990,
        costPrice: 60,
        discount: 40,
        stock: 999,
        rating: 4.9,
        reviews: 94,
        brand: 'EvoRise Solutions',
        productType: 'digital',
        digitalFileName: 'MERN-Firebase-Mastery-eBook.pdf',
        digitalFileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        digitalInstructions: 'Download directly from your account orders page.',
        category: categoryMap['Coding & Tech eBooks']._id,
        isFeatured: true,
        isFlashSale: true,
        features: ['220 Pages + Code Snippets', 'Real-World Architecture', 'Lifetime Updates'],
        images: ['https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&h=800&fit=crop']
      },
      {
        name: 'Music Production & Mixing Secrets PDF Handbook',
        description: 'Studio workflow, EQ cheat sheets, vocal chain templates, and mastering checklist curated by EvoRise Media.',
        price: 390,
        oldPrice: 650,
        costPrice: 40,
        discount: 40,
        stock: 999,
        rating: 4.8,
        reviews: 76,
        brand: 'EvoRise Media',
        productType: 'digital',
        digitalFileName: 'Music-Production-Mixing-Handbook.pdf',
        digitalFileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        digitalInstructions: 'Includes printable EQ frequency reference chart PDF.',
        category: categoryMap['Music & Creator Guides']._id,
        isFeatured: true,
        isNewArrival: true,
        features: ['EQ & Compression Charts', 'Vocal Chain Blueprint', 'Instant Access'],
        images: ['https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&h=800&fit=crop']
      },
      {
        name: 'All-in-One Notion & Business Planner Bundle (PDF)',
        description: 'Printable and tablet-ready daily, weekly, and quarterly KPI & financial planner PDF bundle for founders and freelancers.',
        price: 290,
        oldPrice: 450,
        costPrice: 25,
        discount: 35,
        stock: 999,
        rating: 4.7,
        reviews: 63,
        brand: 'PDFHub',
        productType: 'digital',
        digitalFileName: 'Business-KPI-Planner-Bundle.pdf',
        digitalFileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        category: categoryMap['Design & Templates']._id,
        isNewArrival: true,
        features: ['Hyperlinked Tablet PDF', 'Print-Ready A4 & US Letter', 'Budget Trackers'],
        images: ['https://images.unsplash.com/photo-1506784983877-45594efa4cbe?w=800&h=800&fit=crop']
      },
      {
        name: 'Smart Personal Finance & Wealth Building Guide (PDF)',
        description: 'Actionable personal budgeting, emergency fund planning, and passive income frameworks tailored for modern professionals.',
        price: 350,
        oldPrice: 500,
        costPrice: 30,
        discount: 30,
        stock: 999,
        rating: 4.8,
        reviews: 112,
        brand: 'PDFMart',
        productType: 'digital',
        digitalFileName: 'Personal-Finance-Wealth-Guide.pdf',
        digitalFileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        category: categoryMap['Finance & Wealth']._id,
        isFlashSale: true,
        features: ['Savings Calculators', 'Tax & Expense Worksheets', 'Clear Action Steps'],
        images: ['https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=800&h=800&fit=crop']
      },
      {
        name: 'IELTS & Academic Writing Band 8+ Master Pack (PDF)',
        description: 'High-scoring essay templates, vocabulary bank, speaking cue cards, and grammar drills in one structured PDF pack.',
        price: 320,
        oldPrice: 550,
        costPrice: 30,
        discount: 42,
        stock: 999,
        rating: 4.9,
        reviews: 185,
        brand: 'PDFHub',
        productType: 'digital',
        digitalFileName: 'IELTS-Band8-Master-Pack.pdf',
        digitalFileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        category: categoryMap['Academic & Exam Guides']._id,
        isFeatured: true,
        features: ['50+ Band 8+ Sample Essays', 'Speaking Cue Card Bank', 'Printable Study Plan'],
        images: ['https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=800&h=800&fit=crop']
      }
    ];

    for (const p of productsData) {
      await Product.create(p);
    }

    // 4. Seed Banners
    await Banner.create([
      {
        title: 'Instant Digital PDFs That Level Up Your Skills',
        subtitle: 'Explore curated eBooks, marketing playbooks, templates & guides from PDFMart — A Concern of EvoRise Media & EvoRise Solutions.',
        tag: 'pdfmart.evorisemedia.com',
        link: '/explore',
        type: 'hero',
        ctaText: 'Browse All PDFs',
        order: 1,
        isActive: true,
        imageUrl: 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=1200&h=600&fit=crop&q=80'
      },
      {
        title: 'Save Up to 40% on Pro PDF Bundles',
        subtitle: 'Instant Download • Zero Shipping Fees • Verified by EvoRise Media & PDFHub',
        tag: 'Limited Bundle Offer',
        link: '/explore?sortBy=discount',
        type: 'promo',
        ctaText: 'Get Bundle Deals',
        order: 1,
        isActive: true,
        imageUrl: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=1200&h=600&fit=crop&q=80'
      }
    ]);

    // 5. Seed Site Settings (PDFMart + EvoRise Media + EvoRise Solutions)
    await SiteSetting.create({
      storeName: 'PDFMart',
      storeDomain: 'pdfmart.evorisemedia.com',
      storeLogoUrl: '/pdfmart-logo.png',
      storeFaviconUrl: '/pdfmart-logo.png',
      storeTagline: 'Digital PDF Books, Guides & Templates | A Concern of EvoRise Media',
      concernBadgeText: 'A Concern of EvoRise Media • Mother Company: EvoRise Solutions (EvoRise Media & PDFHub)',
      developerName: 'EvoRise Solutions',
      copyrightText: '© 2026 PDFMart (pdfmart.evorisemedia.com) — A Concern of EvoRise Media & EvoRise Solutions. All rights reserved.',
      storeEmail: 'helloevorisesolutions@gmail.com',
      storePhone: '+880 1607 084155',
      storeWhatsapp: 'https://wa.me/8801607084155',
      storeAddress: 'House 127, Road 10, Niketon, Gulshan 1, Dhaka 1212, Bangladesh',
      currencySymbol: '৳',
      freeShippingThreshold: 0,
      standardShippingFee: 0,
      socialFacebook: 'https://www.facebook.com/EvoRiseMedia',
      socialTwitter: 'https://www.facebook.com/EvoRiseSolutions/',
      socialInstagram: 'https://www.instagram.com/evorise.solutions',
      socialYoutube: 'https://youtube.com/@evorisemarketingagency',
      socialLinkedin: 'https://www.facebook.com/EvoRiseSolutions/',
      announcementText: '🔥 Instant PDF Downloads — Use Code EVORISE10 for 10% OFF | A Concern of EvoRise Media & EvoRise Solutions',
      announcementLink: '/explore',
      isAnnouncementActive: true
    });

    // 6. Seed Starter Coupon & Custom Page
    await Coupon.create({
      code: 'EVORISE10',
      discountType: 'percentage',
      discountValue: 10,
      minOrderAmount: 0,
      expiresAt: new Date(Date.now() + 365 * 86400 * 1000),
      isActive: true,
    });

    await CustomPage.create({
      title: 'How Instant PDF Download Works',
      slug: 'how-to-download',
      subtitle: 'Get your digital PDFs in 30 seconds on pdfmart.evorisemedia.com',
      content: '1. Choose any PDF eBook, guide, or template and click Buy Now or Add to Cart.\n2. Complete checkout with bKash, Nagad, or Card.\n3. Visit My Downloads (/orders) in your account to download your PDF immediately.\n\nNeed assistance? Message EvoRise Media on WhatsApp at +880 1607 084155 or email helloevorisesolutions@gmail.com.',
      ctaText: 'Browse All PDFs',
      ctaLink: '/explore',
      showInNavbar: true,
      showInFooter: true,
      isPublished: true,
    });

    console.log('🎉 PDFMart Database seeding successfully completed!');
    console.log('👑 Admin Login: nstasin81@gmail.com / 123456');
    console.log('👤 Customer Login: user@example.com / user123');
  } catch (err) {
    console.error('Error during auto-seed:', err);
  }
}

export default connectDB;
