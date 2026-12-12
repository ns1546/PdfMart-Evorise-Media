import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { cartAPI, productAPI } from '../services/api';
import { toast } from 'react-toastify';
import { useAuth } from './AuthContext';
import { trackFunnelStep } from '../services/funnelTracker';

const CartContext = createContext();
const GUEST_CART_KEY = 'ecom_guest_cart_v1';

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

function readGuestCart() {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    return raw ? JSON.parse(raw) : { items: [], total: 0 };
  } catch {
    return { items: [], total: 0 };
  }
}

function calcGuestTotal(items) {
  return items.reduce((sum, item) => {
    const p = item.product || {};
    const unit = p.discount ? p.price * (1 - p.discount / 100) : p.price || 0;
    return sum + unit * (item.quantity || 1);
  }, 0);
}

function writeGuestCart(items) {
  const cart = { items, total: calcGuestTotal(items) };
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(cart));
  } catch {
    // ignore quota errors
  }
  return cart;
}

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(false);
  const { isAuthenticated } = useAuth();

  const fetchCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(readGuestCart());
      return;
    }

    setLoading(true);
    try {
      // Merge any guest cart items upon authentication
      const guest = readGuestCart();
      if (guest.items?.length > 0) {
        for (const gItem of guest.items) {
          const pid = gItem.product?._id || gItem.productId;
          if (pid) {
            await cartAPI.addToCart(pid, gItem.quantity || 1).catch(() => {});
          }
        }
        localStorage.removeItem(GUEST_CART_KEY);
      }

      const response = await cartAPI.getCart();
      setCart(response.data.cart || { items: [], total: 0 });
    } catch (error) {
      console.error('Error fetching cart:', error);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const addToCart = async (productId, quantity = 1, productSnapshot = null) => {
    if (!isAuthenticated) {
      try {
        let prod = productSnapshot;
        if (!prod) {
          const res = await productAPI.getProductById(productId);
          prod = res.data?.product;
        }
        if (!prod) {
          toast.error('Product unavailable');
          return { success: false };
        }
        const current = readGuestCart().items || [];
        const existingIdx = current.findIndex(
          (i) => (i.product?._id || i.productId) === productId
        );
        if (existingIdx >= 0) {
          current[existingIdx].quantity += quantity;
        } else {
          current.push({ _id: `guest_${productId}`, productId, product: prod, quantity });
        }
        const nextCart = writeGuestCart(current);
        setCart(nextCart);
        trackFunnelStep('add_to_cart', {
          productId,
          productName: prod.name,
          cartValue: nextCart.total,
          cartItemsCount: nextCart.items.length,
          cartItemsSummary: nextCart.items.map((i) => ({
            name: i.product?.name || 'Item',
            price: i.product?.price || 0,
            quantity: i.quantity || 1,
          })),
        });
        toast.success('Item added to cart!');
        return { success: true };
      } catch {
        toast.error('Failed to add to cart');
        return { success: false };
      }
    }

    setLoading(true);
    try {
      const response = await cartAPI.addToCart(productId, quantity);
      const updatedCart = response.data.cart;
      setCart(updatedCart);
      trackFunnelStep('add_to_cart', {
        productId,
        cartValue: updatedCart?.total || 0,
        cartItemsCount: updatedCart?.items?.length || 1,
        cartItemsSummary: (updatedCart?.items || []).map((i) => ({
          name: i.product?.name || 'Item',
          price: i.product?.price || 0,
          quantity: i.quantity || 1,
        })),
      });
      toast.success('Item added to cart!');
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to add to cart';
      toast.error(message);
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  };

  const updateCartItem = async (itemId, quantity) => {
    if (!isAuthenticated) {
      const current = readGuestCart().items || [];
      const next = current
        .map((i) => (i._id === itemId ? { ...i, quantity } : i))
        .filter((i) => i.quantity > 0);
      const nextCart = writeGuestCart(next);
      setCart(nextCart);
      toast.success('Cart updated');
      return { success: true };
    }

    setLoading(true);
    try {
      const response = await cartAPI.updateCartItem(itemId, quantity);
      setCart(response.data.cart);
      toast.success('Cart updated');
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to update cart';
      toast.error(message);
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  };

  const removeFromCart = async (itemId) => {
    if (!isAuthenticated) {
      const current = readGuestCart().items || [];
      const next = current.filter((i) => i._id !== itemId);
      const nextCart = writeGuestCart(next);
      setCart(nextCart);
      toast.success('Item removed from cart');
      return { success: true };
    }

    setLoading(true);
    try {
      const response = await cartAPI.removeFromCart(itemId);
      setCart(response.data.cart);
      toast.success('Item removed from cart');
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to remove item';
      toast.error(message);
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  };

  const clearCart = async () => {
    if (!isAuthenticated) {
      localStorage.removeItem(GUEST_CART_KEY);
      setCart({ items: [], total: 0 });
      return { success: true };
    }

    setLoading(true);
    try {
      await cartAPI.clearCart();
      setCart({ items: [], total: 0 });
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to clear cart';
      toast.error(message);
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  };

  const getCartItemCount = () => {
    return cart.items?.reduce((total, item) => total + item.quantity, 0) || 0;
  };

  const value = {
    cart,
    loading,
    addToCart,
    updateCartItem,
    removeFromCart,
    clearCart,
    fetchCart,
    getCartItemCount,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};
