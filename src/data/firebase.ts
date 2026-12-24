import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';
import { firebaseConfig } from '../firebaseConfig';

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
// Cache Firestore on the device so the app opens instantly and works offline in a shop.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});
