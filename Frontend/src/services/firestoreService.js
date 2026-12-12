import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../config/firebase';

/**
 * Syncs complete customer profile & saved checkout info to Firebase Cloud Firestore.
 * Non-blocking: gracefully ignores Firestore permission errors if rules are restricted.
 */
export async function syncCustomerToFirestore(user) {
  if (!user || !auth.currentUser) return;
  try {
    const docId = user.firebaseUid || auth.currentUser.uid || user.id || user._id;
    if (!docId) return;
    await setDoc(
      doc(db, 'customers', String(docId)),
      {
        id: user.id || user._id || '',
        firebaseUid: auth.currentUser.uid,
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || user.savedCheckout?.phone || '',
        address: user.address || user.savedCheckout?.address || '',
        role: user.role || 'user',
        photoURL: user.photoURL || '',
        savedCheckout: user.savedCheckout || {},
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch {
    // Ignore if Firestore rules disallow client write
  }
}

/**
 * Syncs placed order into Firebase Cloud Firestore under orders/{orderId}.
 */
export async function syncOrderToFirestore(order, user) {
  if (!order || !auth.currentUser) return;
  try {
    const orderId = order._id || `ord_${Date.now()}`;
    await setDoc(
      doc(db, 'orders', String(orderId)),
      {
        orderId: String(orderId),
        firebaseUid: auth.currentUser.uid,
        customerEmail: user?.email || '',
        customerName: order.shippingAddress?.fullName || user?.name || '',
        customerPhone: order.shippingAddress?.phone || user?.phone || '',
        shippingAddress: order.shippingAddress || {},
        paymentMethod: order.paymentMethod || 'cash',
        items: (order.items || []).map((i) => ({
          name: i.name,
          price: i.price,
          quantity: i.quantity,
          productType: i.productType || 'digital',
        })),
        totalPrice: order.totalPrice || 0,
        status: order.status || 'pending',
        isPaid: Boolean(order.isPaid),
        createdAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch {
    // Ignore if Firestore rules disallow client write
  }
}
