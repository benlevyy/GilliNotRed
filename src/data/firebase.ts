import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';
import { firebaseConfig } from '../firebaseConfig';

// When served from Firebase Hosting, sign in through the same domain. Safari blocks
// the cross-site storage that a different auth domain would need on iPhone.
const host = location.hostname;
const onHosting = host.endsWith('.web.app') || host.endsWith('.firebaseapp.com');

export const app = initializeApp({ ...firebaseConfig, authDomain: onHosting ? host : firebaseConfig.authDomain });
export const auth = getAuth(app);
// Cache Firestore on the device so the app opens instantly and works offline in a shop.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});
