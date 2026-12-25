import { createContext, useContext, useState, useEffect } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  sendPasswordResetEmail,
  signOut,
  updateProfile as fbUpdateProfile,
  onAuthStateChanged,
} from 'firebase/auth';
import { auth, googleProvider } from '../config/firebase';
import { authAPI, orderAPI } from '../services/api';
import { syncCustomerToFirestore } from '../services/firestoreService';
import { toast } from 'react-toastify';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const claimAnyGuestOrders = async () => {
    try {
      const raw = localStorage.getItem('pdfmart_guest_orders');
      const tokens = raw ? JSON.parse(raw) : [];
      const res = await orderAPI.claimGuestOrders({ tokens: Array.isArray(tokens) ? tokens : [] });
      if (res.data?.claimedCount > 0) {
        localStorage.removeItem('pdfmart_guest_orders');
      }
    } catch {
      // ignore background claim errors
    }
  };

  const syncFirebaseUserToBackend = async (fbUser, fallbackName) => {
    const response = await authAPI.firebaseSync({
      firebaseUid: fbUser.uid,
      email: fbUser.email,
      name: fbUser.displayName || fallbackName || fbUser.email?.split('@')[0],
      photoURL: fbUser.photoURL || '',
    });
    const { token, refreshToken, user: backendUser } = response.data;
    if (token) localStorage.setItem('token', token);
    if (refreshToken) localStorage.setItem('refreshToken', refreshToken);
    setUser(backendUser);
    setIsAuthenticated(true);
    syncCustomerToFirestore(backendUser);
    await claimAnyGuestOrders();
    return backendUser;
  };

  useEffect(() => {
    let mounted = true;
    const init = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const response = await authAPI.getMe();
          if (mounted && response.data?.user) {
            setUser(response.data.user);
            setIsAuthenticated(true);
            claimAnyGuestOrders();
          }
        } catch {
          localStorage.removeItem('token');
          localStorage.removeItem('refreshToken');
          if (mounted) {
            setUser(null);
            setIsAuthenticated(false);
          }
        }
      }
      if (mounted) setLoading(false);
    };

    init();

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!mounted) return;
      if (fbUser && !localStorage.getItem('token')) {
        try {
          await syncFirebaseUserToBackend(fbUser);
        } catch {
          // Ignore silent background sync errors
        }
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const checkAuth = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setUser(null);
      setIsAuthenticated(false);
      setLoading(false);
      return;
    }
    try {
      const response = await authAPI.getMe();
      setUser(response.data.user);
      setIsAuthenticated(true);
    } catch {
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      setUser(null);
      setIsAuthenticated(false);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
      const syncedUser = await syncFirebaseUserToBackend(credential.user);
      toast.success('Login successful!');
      return { success: true, user: syncedUser };
    } catch (fbError) {
      // If user exists in backend DB (e.g., seeded default admin) but not yet in Firebase Auth,
      // verify against backend and auto-provision into Firebase Auth.
      const code = fbError?.code || '';
      if (
        code === 'auth/user-not-found' ||
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password'
      ) {
        try {
          const backendRes = await authAPI.login({ email: email.trim(), password });
          const { token, refreshToken, user: backendUser } = backendRes.data;
          localStorage.setItem('token', token);
          localStorage.setItem('refreshToken', refreshToken);
          setUser(backendUser);
          setIsAuthenticated(true);
          await claimAnyGuestOrders();

          // Try provisioning in Firebase Auth in background if user didn't exist in Firebase
          try {
            const created = await createUserWithEmailAndPassword(auth, email.trim(), password);
            if (backendUser?.name) {
              await fbUpdateProfile(created.user, { displayName: backendUser.name });
            }
            await syncFirebaseUserToBackend(created.user, backendUser?.name);
          } catch {
            // If Firebase email-already-in-use (different password), backend login still succeeded
          }

          toast.success('Login successful!');
          return { success: true, user: backendUser };
        } catch (backendErr) {
          const msg = backendErr.response?.data?.message || 'Invalid email or password';
          toast.error(msg);
          return { success: false, error: msg };
        }
      }

      const message = fbError?.message || 'Login failed';
      toast.error(message);
      return { success: false, error: message };
    }
  };

  const signup = async (name, email, password) => {
    try {
      let fbUser = null;
      try {
        const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await fbUpdateProfile(credential.user, { displayName: name.trim() });
        fbUser = credential.user;
      } catch (fbErr) {
        if (fbErr?.code === 'auth/email-already-in-use') {
          try {
            const existingCred = await signInWithEmailAndPassword(auth, email.trim(), password);
            fbUser = existingCred.user;
          } catch {
            toast.error('An account with this email already exists. Please Sign In instead.');
            return { success: false, error: 'Email already in use' };
          }
        } else {
          throw fbErr;
        }
      }

      try {
        const syncedUser = await syncFirebaseUserToBackend(fbUser, name.trim());
        toast.success('Account created successfully!');
        return { success: true, user: syncedUser };
      } catch {
        // Fallback to direct backend register if firebaseSync fails
        const regRes = await authAPI.register({
          name: name.trim(),
          email: email.trim(),
          password,
        });
        const { token, refreshToken, user: backendUser } = regRes.data;
        if (token) localStorage.setItem('token', token);
        if (refreshToken) localStorage.setItem('refreshToken', refreshToken);
        setUser(backendUser);
        setIsAuthenticated(true);
        await claimAnyGuestOrders();
        toast.success('Account created successfully!');
        return { success: true, user: backendUser };
      }
    } catch (error) {
      let message = error?.response?.data?.message || error?.message || 'Signup failed';
      if (error?.code === 'auth/email-already-in-use') {
        message = 'An account with this email already exists.';
      } else if (error?.code === 'auth/weak-password') {
        message = 'Password must be at least 6 characters.';
      }
      toast.error(message);
      return { success: false, error: message };
    }
  };

  const loginWithGoogle = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const syncedUser = await syncFirebaseUserToBackend(result.user);
      toast.success('Signed in with Google!');
      return { success: true, user: syncedUser };
    } catch (error) {
      const message = error?.message || 'Google sign-in failed';
      toast.error(message);
      return { success: false, error: message };
    }
  };

  const resetPassword = async (email) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
      toast.success('Password reset email sent! Check your inbox.');
      return { success: true };
    } catch (error) {
      let message = error?.message || 'Failed to send password reset email';
      if (error?.code === 'auth/user-not-found') {
        message = 'No account found with this email address.';
      }
      toast.error(message);
      return { success: false, error: message };
    }
  };

  const updateUserProfile = async (profileData) => {
    try {
      if (auth.currentUser && (profileData.name || profileData.photoURL)) {
        await fbUpdateProfile(auth.currentUser, {
          ...(profileData.name ? { displayName: profileData.name } : {}),
          ...(profileData.photoURL ? { photoURL: profileData.photoURL } : {}),
        });
      }
      const res = await authAPI.updateProfile(profileData);
      if (res.data?.user) {
        setUser(res.data.user);
        syncCustomerToFirestore(res.data.user);
      }
      toast.success('Profile updated!');
      return { success: true, user: res.data?.user };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to update profile';
      toast.error(message);
      return { success: false, error: message };
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch {
      // Ignore Firebase signOut errors
    }
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    setUser(null);
    setIsAuthenticated(false);
    toast.info('Logged out successfully');
  };

  const value = {
    user,
    loading,
    isAuthenticated,
    login,
    signup,
    loginWithGoogle,
    resetPassword,
    updateUserProfile,
    logout,
    checkAuth,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
