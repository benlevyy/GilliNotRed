import { lazy, Suspense, useState } from 'react';
import { useStore } from './data/StoreContext';
import { go, useRoute } from './lib/router';
import { setPendingLookup, type LookupRequest } from './lib/lookup';
import { photoToJpeg } from './lib/image';
import { HomePage, type HomeState } from './pages/HomePage';
import { ProductPage } from './pages/ProductPage';
import { ProductFormPage } from './pages/ProductFormPage';
import { SettingsPage } from './pages/SettingsPage';
import { SignInPage } from './pages/SignInPage';
import { LookupPage } from './pages/LookupPage';

// The barcode reader is large, so load it the first time the camera opens.
const ScanSheet = lazy(() => import('./components/ScanSheet').then((m) => ({ default: m.ScanSheet })));

export default function App() {
  const route = useRoute();
  const { status, error, products } = useStore();
  const [home, setHome] = useState<HomeState>({ query: '', category: 'all', sort: 'az' });
  const [scanning, setScanning] = useState(false);
  const [lookupKey, setLookupKey] = useState(0);

  if (status === 'loading') return <div className="splash" aria-label="Loading" />;
  if (status === 'signed-out' || status === 'unverified' || status === 'denied') return <SignInPage />;
  if (status === 'error')
    return (
      <main className="signin">
        <div className="signin-hero">
          <h1>Can't reach the database</h1>
        </div>
        <div className="signin-body">
          <p className="form-error">{error}</p>
          <button type="button" className="btn" onClick={() => location.reload()}>Try again</button>
        </div>
      </main>
    );

  function startLookup(req: LookupRequest) {
    setPendingLookup(req);
    setLookupKey((k) => k + 1);
    go('/lookup');
  }

  function onBarcode(code: string) {
    setScanning(false);
    const found = products.find((p) => p.barcode === code);
    if (found) go(`/product/${found.id}`);
    else startLookup({ mode: 'barcode', barcode: code });
  }

  async function onPhoto(file: File) {
    setScanning(false);
    const { base64, preview } = await photoToJpeg(file);
    startLookup({ mode: 'photo', image: base64, mimeType: 'image/jpeg', preview });
  }

  return (
    <div className="app">
      {route.name === 'home' && (
        <HomePage
          state={home}
          setState={setHome}
          onCamera={() => setScanning(true)}
          onSearchOnline={(query) => startLookup({ mode: 'text', query })}
        />
      )}
      {route.name === 'product' && <ProductPage key={route.id} id={route.id} onLookup={startLookup} />}
      {route.name === 'edit' && <ProductFormPage key={route.id} id={route.id} />}
      {route.name === 'new' && <ProductFormPage key={route.barcode ?? 'new'} barcode={route.barcode} />}
      {route.name === 'settings' && <SettingsPage />}
      {route.name === 'lookup' && <LookupPage key={lookupKey} />}
      {scanning && (
        <Suspense fallback={<div className="scan" />}>
          <ScanSheet onBarcode={onBarcode} onPhoto={(f) => void onPhoto(f)} onClose={() => setScanning(false)} />
        </Suspense>
      )}
    </div>
  );
}
