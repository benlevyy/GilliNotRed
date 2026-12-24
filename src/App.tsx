import { lazy, Suspense, useState } from 'react';
import { useStore } from './data/StoreContext';
import { go, useRoute } from './lib/router';
import { HomePage, type HomeState } from './pages/HomePage';
import { ProductPage } from './pages/ProductPage';
import { ProductFormPage } from './pages/ProductFormPage';
import { SettingsPage } from './pages/SettingsPage';
import { SignInPage } from './pages/SignInPage';
import { TabBar } from './components/TabBar';

// The barcode reader is large, so load it the first time the camera opens.
const ScanSheet = lazy(() => import('./components/ScanSheet').then((m) => ({ default: m.ScanSheet })));

export default function App() {
  const route = useRoute();
  const { status, error, products } = useStore();
  const [home, setHome] = useState<HomeState>({ query: '', category: 'all', filter: 'all' });
  const [scanning, setScanning] = useState(false);

  if (status === 'loading') return <div className="splash" aria-label="Loading" />;
  if (status === 'signed-out' || status === 'unverified' || status === 'denied') return <SignInPage />;
  if (status === 'error')
    return (
      <main className="signin">
        <h1>Can't reach the database</h1>
        <p className="form-error">{error}</p>
        <button type="button" className="btn" onClick={() => location.reload()}>Try again</button>
      </main>
    );

  function onBarcode(code: string) {
    setScanning(false);
    const found = products.find((p) => p.barcode === code);
    go(found ? `/product/${found.id}` : `/new?barcode=${encodeURIComponent(code)}`);
  }

  return (
    <div className="app">
      {route.name === 'home' && <HomePage state={home} setState={setHome} onCamera={() => setScanning(true)} />}
      {route.name === 'product' && <ProductPage key={route.id} id={route.id} />}
      {route.name === 'edit' && <ProductFormPage key={route.id} id={route.id} />}
      {route.name === 'new' && <ProductFormPage key={route.barcode ?? 'new'} barcode={route.barcode} />}
      {route.name === 'settings' && <SettingsPage />}
      <TabBar route={route} />
      {scanning && (
        <Suspense fallback={<div className="scan" />}>
          <ScanSheet
            products={products}
            onBarcode={onBarcode}
            onPick={(id) => {
              setScanning(false);
              go(`/product/${id}`);
            }}
            onClose={() => setScanning(false)}
          />
        </Suspense>
      )}
    </div>
  );
}
