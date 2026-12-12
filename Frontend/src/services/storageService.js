import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { storage } from '../config/firebase';
import api from './api';

/**
 * Upload a file to Firebase Storage under the given folder.
 * Falls back to backend /admin/upload if Firebase Storage fails (e.g. unconfigured rules).
 * @param {File} file
 * @param {string} folder e.g. 'products', 'banners', 'branding', 'avatars'
 * @param {(progress: number) => void} [onProgress]
 * @returns {Promise<{ url: string, provider: 'firebase' | 'backend' }>}
 */
export const uploadFileToStorage = async (file, folder = 'uploads', onProgress) => {
  if (!file) throw new Error('No file provided');

  const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const storageRef = ref(storage, `ecommerce/${folder}/${safeName}`);

  try {
    const url = await new Promise((resolve, reject) => {
      const uploadTask = uploadBytesResumable(storageRef, file);
      uploadTask.on(
        'state_changed',
        (snapshot) => {
          if (onProgress && snapshot.totalBytes > 0) {
            const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
            onProgress(pct);
          }
        },
        (error) => reject(error),
        async () => {
          try {
            const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
            resolve(downloadUrl);
          } catch (err) {
            reject(err);
          }
        }
      );
    });
    return { url, provider: 'firebase' };
  } catch (firebaseErr) {
    console.warn('[Storage] Firebase Storage upload failed, falling back to backend upload:', firebaseErr?.message);
    const formData = new FormData();
    formData.append('image', file);
    const res = await api.post('/admin/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    const url = res.data?.url || res.data?.imageUrl;
    if (!url) throw firebaseErr;
    return { url, provider: 'backend' };
  }
};

/**
 * Delete a file from Firebase Storage by its download URL (best-effort).
 */
export const deleteFileFromStorage = async (url) => {
  if (!url || !url.includes('firebasestorage.googleapis.com')) return;
  try {
    const fileRef = ref(storage, url);
    await deleteObject(fileRef);
  } catch (err) {
    console.warn('[Storage] Failed to delete file from Firebase Storage:', err?.message);
  }
};
